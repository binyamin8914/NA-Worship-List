"""
Batch processing service for importing multiple songs
"""
import logging
import asyncio
from typing import List, Dict, Any, Set
from datetime import datetime

from config import BATCH_SIZE, DELAY_BETWEEN_BATCHES
from models import Song, SongMetadata
from services.firebase_service import db
from services.youtube_service import extract_video_id
from services.cache_service import get_or_create_analysis

logger = logging.getLogger(__name__)

# In-memory cache for tracking import progress
# Structure: { user_id: { 'current': int, 'total': int, 'current_song': str, 'processed_songs': list, 'status': str } }
import_progress_cache = {}


async def process_single_song(
    url: str,
    user_id: str,
    existing_urls: Set[str]
) -> Dict[str, Any]:
    """
    Process a single song: extract video ID, analyze, and save to Firestore.
    Returns dict with success status and song data or error.
    """
    try:
        # Skip if already imported
        if url in existing_urls:
            return {
                'success': False,
                'url': url,
                'error': 'Ya importada'
            }
        
        # Extract video ID
        video_id = extract_video_id(url)
        
        # Use shared analysis cache (will fetch and analyze if not cached)
        result = await get_or_create_analysis(url, video_id)
        
        # Create song object with AI-generated description
        song_metadata = SongMetadata(
            title=result['metadata']['title'],
            artist=result['metadata']['artist'],
            youtube_url=url,
            bpm=result['analysis'].get('bpm'),
            key=result['analysis'].get('key'),
            mood=result['analysis'].get('mood'),
            theme=result['analysis'].get('theme'),
            lyrics=result['lyrics'],
            description=result['analysis'].get('song_description', 'Canción de adoración'),
            embedding=result['embedding'],
            suggested_tags=result['analysis'].get('tags', ['Adoración']),
            tags=result['analysis'].get('tags', ['Adoración'])  # Start with AI tags active
        )
        
        song = Song(
            user_id=user_id,
            metadata=song_metadata,
            created_at=datetime.now(),
            updated_at=datetime.now()
        )
        
        # Save to Firestore
        song_ref = db.collection('songs').document()
        song_dict = song.model_dump()
        song_dict['id'] = song_ref.id
        song_ref.set(song_dict)
        
        return {
            'success': True,
            'id': song_ref.id,
            'title': result['metadata']['title'],
            'url': url,
            'from_cache': result['from_cache'],
            'ai_failed': result['analysis'].get('ai_analysis_failed', False)
        }
        
    except Exception as e:
        logger.error(f"Failed to process {url}: {e}")
        return {
            'success': False,
            'url': url,
            'error': str(e)
        }


async def process_songs_in_batches(
    urls: List[str],
    user_id: str,
    existing_urls: Set[str],
    update_progress: bool = True
) -> Dict[str, Any]:
    """
    Process multiple songs in parallel batches.
    
    Args:
        urls: List of YouTube URLs to process
        user_id: User ID for Firestore
        existing_urls: Set of already imported URLs
        update_progress: Whether to update progress cache for real-time tracking
    
    Returns:
        Dict with imported_songs, failed_songs, cache_hits, new_analyses
    """
    imported_songs = []
    failed_songs = []
    cache_hits = 0
    new_analyses = 0
    ai_failures = 0
    
    # Initialize progress tracking
    if update_progress:
        import_progress_cache[user_id] = {
            'current': 0,
            'total': len(urls),
            'current_song': 'Iniciando...',
            'processed_songs': [],
            'status': 'processing'
        }
    
    # Process in batches
    for i in range(0, len(urls), BATCH_SIZE):
        batch = urls[i:i + BATCH_SIZE]
        batch_num = (i // BATCH_SIZE) + 1
        total_batches = (len(urls) + BATCH_SIZE - 1) // BATCH_SIZE
        
        logger.info(f"🔄 Processing batch {batch_num}/{total_batches} ({len(batch)} songs)...")
        
        # Update progress: currently processing this batch
        if update_progress and user_id in import_progress_cache:
            import_progress_cache[user_id]['current_song'] = f'Procesando lote {batch_num}/{total_batches}...'
        
        # Process batch in parallel
        tasks = [process_single_song(url, user_id, existing_urls) for url in batch]
        results = await asyncio.gather(*tasks, return_exceptions=True)
        
        # Collect results
        for result in results:
            if isinstance(result, Exception):
                logger.error(f"Batch processing exception: {result}")
                failed_songs.append({
                    'url': 'unknown',
                    'error': str(result)
                })
                continue
            
            if result['success']:
                imported_songs.append({
                    'id': result['id'],
                    'title': result['title'],
                    'url': result['url']
                })
                # Track cache stats
                if result.get('from_cache', False):
                    cache_hits += 1
                else:
                    new_analyses += 1
                
                # Track AI failures
                if result.get('ai_failed', False):
                    ai_failures += 1
                
                # Add to existing URLs to avoid duplicates in same batch
                existing_urls.add(result['url'])
                
                # Update progress
                if update_progress and user_id in import_progress_cache:
                    import_progress_cache[user_id]['current'] += 1
                    import_progress_cache[user_id]['processed_songs'].append(result['title'])
                    import_progress_cache[user_id]['current_song'] = result['title']
            else:
                failed_songs.append({
                    'url': result['url'],
                    'error': result['error']
                })
                # Still count as processed for progress tracking
                if update_progress and user_id in import_progress_cache:
                    import_progress_cache[user_id]['current'] += 1
        
        # Delay between batches (except for the last batch)
        if i + BATCH_SIZE < len(urls):
            logger.info(f"⏸️  Waiting {DELAY_BETWEEN_BATCHES}s before next batch...")
            if update_progress and user_id in import_progress_cache:
                import_progress_cache[user_id]['current_song'] = f'Esperando {DELAY_BETWEEN_BATCHES}s...'
            await asyncio.sleep(DELAY_BETWEEN_BATCHES)
    
    # Mark as completed
    if update_progress and user_id in import_progress_cache:
        import_progress_cache[user_id]['status'] = 'completed'
        import_progress_cache[user_id]['current_song'] = '¡Completado!'
    
    # Log summary with AI failure warnings
    if ai_failures > 0:
        logger.warning(f"⚠️ {ai_failures} songs imported with default analysis (AI failed)")
    
    return {
        'imported_songs': imported_songs,
        'failed_songs': failed_songs,
        'cache_hits': cache_hits,
        'new_analyses': new_analyses,
        'ai_failures': ai_failures
    }


def get_import_progress(user_id: str) -> Dict[str, Any]:
    """Get the current import progress for a user"""
    if user_id not in import_progress_cache:
        return {
            "has_progress": False,
            "message": "No hay importación en proceso"
        }
    
    progress = import_progress_cache[user_id]
    
    return {
        "has_progress": True,
        "current": progress.get('current', 0),
        "total": progress.get('total', 0),
        "current_song": progress.get('current_song', ''),
        "processed_songs": progress.get('processed_songs', [])[-10:],
        "status": progress.get('status', 'processing')
    }
