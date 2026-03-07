"""
Shared analysis cache service
"""
import logging
from typing import Optional, Dict, Any, List
from datetime import datetime

from firebase_admin import firestore
from google.cloud.firestore_v1 import FieldFilter
from services.firebase_service import db
from services.youtube_service import extract_video_id, fetch_youtube_metadata, fetch_youtube_captions
from services.ai_service import analyze_song_with_ai, generate_embedding

logger = logging.getLogger(__name__)


def normalize_youtube_url(video_id: str) -> str:
    """Normalize YouTube URL to canonical format"""
    return f"https://www.youtube.com/watch?v={video_id}"


async def get_shared_analysis(video_id: str, youtube_url: str) -> Optional[Dict[str, Any]]:
    """
    Check if an analysis already exists for this YouTube URL in the shared cache
    
    Args:
        video_id: YouTube video ID
        youtube_url: The YouTube URL to look up
    
    Returns:
        The cached analysis dict if found, None otherwise
    """
    try:
        # Query shared_analyses collection by video_id first (most reliable)
        docs = db.collection('shared_analyses').where(filter=FieldFilter('video_id', '==', video_id)).limit(1).stream()
        
        for doc in docs:
            data = doc.to_dict()
            logger.info(f"✅ Found cached analysis for {video_id} (used {data.get('usage_count', 0)} times)")
            
            # Increment usage count
            doc.reference.update({
                'usage_count': firestore.Increment(1),
                'last_used_at': datetime.now()
            })
            
            return data
        
        # Fallback: try matching by youtube_url (legacy data)
        fallback_docs = db.collection('shared_analyses').where(filter=FieldFilter('youtube_url', '==', youtube_url)).limit(1).stream()
        for doc in fallback_docs:
            data = doc.to_dict()
            logger.info(f"✅ Found cached analysis by URL for {youtube_url} (used {data.get('usage_count', 0)} times)")
            
            doc.reference.update({
                'usage_count': firestore.Increment(1),
                'last_used_at': datetime.now()
            })
            
            return data
        
        logger.info(f"❌ No cached analysis found for {video_id}")
        return None
        
    except Exception as e:
        logger.error(f"Error checking shared analysis cache: {e}")
        return None


async def save_shared_analysis(
    youtube_url: str, 
    video_id: str, 
    title: str, 
    artist: str,
    description: str, 
    duration: int, 
    lyrics: str,
    analysis: Dict[str, Any], 
    embedding: List[float]
) -> bool:
    """
    Save a new analysis to the shared cache
    
    Args:
        youtube_url: The YouTube URL
        video_id: The YouTube video ID
        title: Song title
        artist: Song artist
        description: Video description
        duration: Video duration in seconds
        lyrics: Song lyrics
        analysis: The AI analysis result
        embedding: The generated embedding
    
    Returns:
        True if saved successfully, False otherwise
    """
    try:
        # Create shared analysis document
        shared_doc = {
            'youtube_url': youtube_url,
            'video_id': video_id,
            'title': title,
            'artist': artist,
            'description': description,
            'duration': duration,
            'lyrics': lyrics,
            'analysis_data': analysis,
            'embedding': embedding,
            'created_at': datetime.now(),
            'last_used_at': datetime.now(),
            'usage_count': 1  # First usage is the creator
        }
        
        # Save to shared_analyses collection
        db.collection('shared_analyses').add(shared_doc)
        logger.info(f"💾 Saved new shared analysis for {youtube_url}: {title}")
        
        return True
        
    except Exception as e:
        logger.error(f"Error saving shared analysis: {e}")
        return False


async def get_analysis_from_songs_cache(video_id: str, youtube_url: str) -> Optional[Dict[str, Any]]:
    """
    Try to reuse analysis from existing songs collection when shared cache is empty.
    This backfills shared_analyses from any user's previously imported songs.
    """
    try:
        queries = [
            db.collection('songs').where(filter=FieldFilter('metadata.youtube_url', '==', youtube_url)).limit(1),
        ]

        for query in queries:
            docs = query.stream()
            for doc in docs:
                data = doc.to_dict()
                metadata = data.get('metadata', {})
                title = metadata.get('title', 'Unknown')

                analysis = {
                    'song_description': metadata.get('description', ''),
                    'bpm': metadata.get('bpm'),
                    'key': metadata.get('key'),
                    'mood': metadata.get('mood'),
                    'theme': metadata.get('theme'),
                    'theme_keywords': [],
                    'tags': metadata.get('suggested_tags') or metadata.get('tags') or ['Adoración'],
                }

                embedding = metadata.get('embedding') or []

                # Backfill shared cache for future requests
                await save_shared_analysis(
                    youtube_url=youtube_url,
                    video_id=video_id,
                    title=title,
                    artist=metadata.get('artist', 'Unknown'),
                    description=metadata.get('description', ''),
                    duration=metadata.get('duration', 0),
                    lyrics=metadata.get('lyrics', ''),
                    analysis=analysis,
                    embedding=embedding,
                )

                return {
                    'metadata': {
                        'title': title,
                        'artist': metadata.get('artist', 'Unknown'),
                        'description': metadata.get('description', ''),
                        'duration': metadata.get('duration', 0),
                    },
                    'lyrics': metadata.get('lyrics', ''),
                    'analysis': analysis,
                    'embedding': embedding,
                    'from_cache': True,
                }

        # Fallback: scan songs collection to match video_id from non-canonical URLs
        for doc in db.collection('songs').stream():
            data = doc.to_dict()
            metadata = data.get('metadata', {})
            url = metadata.get('youtube_url', '')
            if not url:
                continue
            try:
                if extract_video_id(url) != video_id:
                    continue
            except Exception:
                continue

            title = metadata.get('title', 'Unknown')

            analysis = {
                'song_description': metadata.get('description', ''),
                'bpm': metadata.get('bpm'),
                'key': metadata.get('key'),
                'mood': metadata.get('mood'),
                'theme': metadata.get('theme'),
                'theme_keywords': [],
                'tags': metadata.get('suggested_tags') or metadata.get('tags') or ['Adoración'],
            }

            embedding = metadata.get('embedding') or []

            await save_shared_analysis(
                youtube_url=youtube_url,
                video_id=video_id,
                title=title,
                artist=metadata.get('artist', 'Unknown'),
                description=metadata.get('description', ''),
                duration=metadata.get('duration', 0),
                lyrics=metadata.get('lyrics', ''),
                analysis=analysis,
                embedding=embedding,
            )

            return {
                'metadata': {
                    'title': title,
                    'artist': metadata.get('artist', 'Unknown'),
                    'description': metadata.get('description', ''),
                    'duration': metadata.get('duration', 0),
                },
                'lyrics': metadata.get('lyrics', ''),
                'analysis': analysis,
                'embedding': embedding,
                'from_cache': True,
            }

        return None
    except Exception as e:
        logger.error(f"Error checking songs cache: {e}")
        return None


async def get_or_create_analysis(youtube_url: str, video_id: str) -> Dict[str, Any]:
    """
    Get analysis from cache or create new one if not exists
    
    This is the main function that handles the shared analysis logic:
    1. Check if analysis exists in shared cache
    2. If exists, return it (saving a prompt!)
    3. If not, fetch metadata, analyze with AI, save to cache, return it
    
    Args:
        youtube_url: The YouTube URL
        video_id: The YouTube video ID
    
    Returns:
        Dict containing: metadata, lyrics, analysis, embedding, from_cache (bool)
    """
    try:
        # Step 1: Check cache first
        canonical_url = normalize_youtube_url(video_id)
        cached_analysis = await get_shared_analysis(video_id, canonical_url)
        
        if cached_analysis:
            # Cache hit! Return cached data
            
            # Backward compatibility for legacy cache format
            legacy_payload = cached_analysis.get('analysis', {}) if not cached_analysis.get('analysis_data') else {}
            legacy_metadata = legacy_payload if legacy_payload else {}
            legacy_analysis = legacy_payload.get('analysis_data', {}) if legacy_payload else {}
            legacy_lyrics = legacy_payload.get('lyrics', '') if legacy_payload else ''
            legacy_embedding = legacy_payload.get('embedding', []) if legacy_payload else []
            
            # Reconstruct the full result from cache
            return {
                'metadata': {
                    'title': cached_analysis.get('title', legacy_metadata.get('title', 'Unknown')),
                    'artist': cached_analysis.get('artist', legacy_metadata.get('artist', 'Unknown')),
                    'description': cached_analysis.get('description', legacy_metadata.get('description', '')),
                    'duration': cached_analysis.get('duration', legacy_metadata.get('duration', 0))
                },
                'lyrics': cached_analysis.get('lyrics', legacy_lyrics),
                'analysis': cached_analysis.get('analysis_data', legacy_analysis),
                'embedding': cached_analysis.get('embedding', legacy_embedding),
                'from_cache': True
            }

        # Step 1.5: Try to reuse from existing songs collection
        songs_cache = await get_analysis_from_songs_cache(video_id, canonical_url)
        if songs_cache:
            return songs_cache
        
        # Step 2: Cache miss - need to analyze
        
        # Fetch metadata
        metadata = await fetch_youtube_metadata(video_id)
        
        # Fetch captions
        lyrics = await fetch_youtube_captions(video_id)
        
        # Analyze with AI
        analysis = await analyze_song_with_ai(
            metadata['title'],
            lyrics,
            metadata['description']
        )
        
        # Generate embedding
        embedding_text = f"{metadata['title']} {lyrics} {analysis.get('song_description', '')} {analysis.get('theme', '')}"
        embedding = await generate_embedding(embedding_text)
        
        # Step 3: Save to shared cache for future use
        await save_shared_analysis(
            youtube_url=canonical_url,
            video_id=video_id,
            title=metadata['title'],
            artist=metadata['artist'],
            description=metadata.get('description', ''),
            duration=metadata.get('duration', 0),
            lyrics=lyrics,
            analysis=analysis,
            embedding=embedding
        )
        
        return {
            'metadata': metadata,
            'lyrics': lyrics,
            'analysis': analysis,
            'embedding': embedding,
            'from_cache': False
        }
        
    except Exception as e:
        logger.error(f"Error in get_or_create_analysis: {e}")
        raise
