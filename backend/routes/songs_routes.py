"""
Songs routes: CRUD operations, import from YouTube, search
"""
import logging
import asyncio
from typing import Dict, Any, List
from datetime import datetime
from fastapi import APIRouter, HTTPException, Depends
import numpy as np
from sklearn.metrics.pairwise import cosine_similarity

from dependencies import verify_firebase_token
from models import (
    YouTubeImportRequest,
    YouTubePlaylistImportRequest,
    SongUpdateRequest,
    ThemeSearchRequest,
    Song,
    SongMetadata
)
from services.firebase_service import db
from google.cloud.firestore_v1 import FieldFilter
from services.youtube_service import extract_video_id
from services.cache_service import get_or_create_analysis
from services.batch_service import process_songs_in_batches, get_import_progress
from services.ai_service import generate_embedding
from config import BATCH_SIZE, DELAY_BETWEEN_BATCHES

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/songs", tags=["Songs"])


@router.post("/import")
async def import_song_from_youtube(
    request: YouTubeImportRequest,
    user: Dict[str, Any] = Depends(verify_firebase_token)
):
    """Import a song from YouTube URL and analyze it with AI (using shared cache)"""
    try:
        # Small delay to avoid rate limiting
        await asyncio.sleep(0.5)
        
        # Extract video ID
        video_id = extract_video_id(request.youtube_url)
        
        # Use shared analysis cache (will fetch and analyze if not cached)
        result = await get_or_create_analysis(request.youtube_url, video_id)
        
        # Create song object with AI-generated description
        song_metadata = SongMetadata(
            title=result['metadata']['title'],
            artist=result['metadata']['artist'],
            youtube_url=request.youtube_url,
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
            user_id=user['uid'],
            metadata=song_metadata,
            created_at=datetime.now(),
            updated_at=datetime.now()
        )
        
        # Save to Firestore
        song_ref = db.collection('songs').document()
        song_dict = song.model_dump()
        song_dict['id'] = song_ref.id
        song_ref.set(song_dict)
        
        cache_message = " (análisis reutilizado del cache)" if result['from_cache'] else " (nuevo análisis creado)"
        
        return {
            "success": True,
            "song": song_dict,
            "from_cache": result['from_cache'],
            "message": f"Canción importada exitosamente{cache_message}. Puedes editar los metadatos si es necesario."
        }
        
    except Exception as e:
        logger.error(f"Import failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/import-batch")
async def import_songs_batch(
    urls: List[str],
    user: Dict[str, Any] = Depends(verify_firebase_token)
):
    """Import multiple songs from YouTube URLs in batch with parallel processing"""
    try:
        # Pre-fetch existing URLs to avoid duplicates
        existing_urls_query = db.collection('songs').where(filter=FieldFilter('user_id', '==', user['uid'])).stream()
        existing_urls = set()
        for doc in existing_urls_query:
            doc_dict = doc.to_dict()
            if 'metadata' in doc_dict and 'youtube_url' in doc_dict['metadata']:
                existing_urls.add(doc_dict['metadata']['youtube_url'])
        
        logger.info(f"🚀 Starting batch import of {len(urls)} songs (batches of {BATCH_SIZE})...")
        
        # Process songs in parallel batches
        results = await process_songs_in_batches(urls, user['uid'], existing_urls)
        
        imported_songs = results['imported_songs']
        failed_songs = results['failed_songs']
        cache_hits = results['cache_hits']
        new_analyses = results['new_analyses']
        ai_failures = results.get('ai_failures', 0)
        
        logger.info(f"📊 Batch import stats: {cache_hits} from cache, {new_analyses} new analyses")
        
        # Build message with AI failure warning if needed
        message = f"Se importaron {len(imported_songs)} canciones exitosamente. {cache_hits} reutilizadas del cache, {new_analyses} analizadas nuevas."
        if ai_failures > 0:
            message += f" ⚠️ {ai_failures} canciones importadas con análisis por defecto."
        
        return {
            "success": True,
            "imported": len(imported_songs),
            "failed": len(failed_songs),
            "cache_hits": cache_hits,
            "new_analyses": new_analyses,
            "ai_failures": ai_failures,
            "songs": imported_songs,
            "failures": failed_songs,
            "message": message
        }
        
    except Exception as e:
        logger.error(f"Batch import failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/import-playlist")
async def import_playlist_from_youtube(
    request: YouTubePlaylistImportRequest,
    user: Dict[str, Any] = Depends(verify_firebase_token)
):
    """Import multiple songs from a YouTube playlist"""
    try:
        import re
        import yt_dlp
        from services.youtube_service import fetch_playlist_with_oauth
        
        # Extract playlist ID from URL
        playlist_match = re.search(r'[?&]list=([^&]+)', request.playlist_url)
        if not playlist_match:
            raise HTTPException(status_code=400, detail="URL de playlist inválida")
        
        playlist_id = playlist_match.group(1)
        
        playlist_videos = []
        used_oauth = False
        
        # Try OAuth first if user is authenticated with YouTube
        try:
            logger.info(f"Attempting to fetch playlist {playlist_id} with OAuth...")
            playlist_videos = await fetch_playlist_with_oauth(request.playlist_url, user['uid'], request.max_songs)
            used_oauth = True
            logger.info(f"Successfully fetched {len(playlist_videos)} videos with OAuth")
        except HTTPException as e:
            logger.info(f"OAuth not available ({e.detail}), trying public access...")
        except Exception as e:
            logger.warning(f"OAuth fetch failed ({str(e)}), falling back to public access...")
        
        # If OAuth failed, try yt-dlp (public/unlisted playlists)
        if not playlist_videos:
            ydl_opts = {
                'quiet': True,
                'no_warnings': True,
                'extract_flat': True,
                'playlistend': request.max_songs
            }
            
            try:
                with yt_dlp.YoutubeDL(ydl_opts) as ydl:
                    playlist_info = ydl.extract_info(request.playlist_url, download=False)
                    
                    if not playlist_info or 'entries' not in playlist_info or not playlist_info['entries']:
                        raise HTTPException(
                            status_code=400,
                            detail="No se pudieron obtener los videos de la playlist. Si es privada, autoriza tu cuenta de YouTube primero."
                        )
                    
                    # Convert to standard format
                    for entry in playlist_info['entries']:
                        video_id = entry.get('id')
                        if video_id:
                            playlist_videos.append({
                                'id': video_id,
                                'title': entry.get('title', 'Unknown'),
                                'url': f"https://www.youtube.com/watch?v={video_id}"
                            })
                    
            except yt_dlp.utils.DownloadError as e:
                error_msg = str(e).lower()
                if 'private' in error_msg or 'unavailable' in error_msg or 'forbidden' in error_msg:
                    raise HTTPException(
                        status_code=403,
                        detail="La playlist es privada. Por favor, autoriza tu cuenta de YouTube en la app."
                    )
                else:
                    raise HTTPException(
                        status_code=400,
                        detail=f"Error al acceder a la playlist: {str(e)}."
                    )
            except HTTPException:
                raise
            except Exception as e:
                logger.error(f"Error extracting playlist: {e}")
                raise HTTPException(status_code=500, detail="Error al procesar la playlist.")
        
        # Pre-fetch existing URLs
        existing_urls_query = db.collection('songs').where(filter=FieldFilter('user_id', '==', user['uid'])).stream()
        existing_urls = set()
        for doc in existing_urls_query:
            doc_dict = doc.to_dict()
            if 'metadata' in doc_dict and 'youtube_url' in doc_dict['metadata']:
                existing_urls.add(doc_dict['metadata']['youtube_url'])
        
        # Extract URLs from playlist videos
        video_urls = [video['url'] for video in playlist_videos]
        
        logger.info(f"🚀 Starting playlist import of {len(video_urls)} songs...")
        
        # Process songs in parallel batches
        results = await process_songs_in_batches(video_urls, user['uid'], existing_urls)
        
        imported_songs = results['imported_songs']
        failed_songs_from_batch = results['failed_songs']
        cache_hits = results['cache_hits']
        new_analyses = results['new_analyses']
        ai_failures = results.get('ai_failures', 0)
        
        # Format failed songs
        failed_songs = []
        for failed in failed_songs_from_batch:
            video_title = 'Unknown'
            for video in playlist_videos:
                if video['url'] == failed['url']:
                    video_title = video.get('title', 'Unknown')
                    break
            
            failed_songs.append({
                'title': video_title,
                'url': failed['url'],
                'error': failed['error']
            })
        
        logger.info(f"📊 Playlist import stats: {cache_hits} from cache, {new_analyses} new analyses")
        
        message = f"Se importaron {len(imported_songs)} canciones exitosamente."
        if ai_failures > 0:
            message += f" ⚠️ {ai_failures} con análisis por defecto."
        
        return {
            "success": True,
            "imported": len(imported_songs),
            "failed": len(failed_songs),
            "cache_hits": cache_hits,
            "new_analyses": new_analyses,
            "ai_failures": ai_failures,
            "failed_songs": failed_songs,
            "songs": imported_songs,
            "message": message
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Playlist import failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/import-progress")
async def get_import_progress_endpoint(user: Dict[str, Any] = Depends(verify_firebase_token)):
    """Get the current import progress for the authenticated user"""
    try:
        return get_import_progress(user['uid'])
    except Exception as e:
        logger.error(f"Error getting import progress: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("")
async def get_user_songs(user: Dict[str, Any] = Depends(verify_firebase_token)):
    """Get all songs for the authenticated user"""
    try:
        songs_ref = db.collection('songs').where(filter=FieldFilter('user_id', '==', user['uid']))
        songs = [doc.to_dict() for doc in songs_ref.stream()]
        return {"songs": songs}
    except Exception as e:
        logger.error(f"Failed to fetch songs: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{song_id}")
async def get_song(song_id: str, user: Dict[str, Any] = Depends(verify_firebase_token)):
    """Get a specific song"""
    try:
        song_ref = db.collection('songs').document(song_id)
        song = song_ref.get()
        
        if not song.exists:
            raise HTTPException(status_code=404, detail="Song not found")
        
        song_data = song.to_dict()
        if song_data['user_id'] != user['uid']:
            raise HTTPException(status_code=403, detail="Unauthorized")
        
        return song_data
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to fetch song: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/{song_id}")
async def update_song(
    song_id: str,
    updates: SongUpdateRequest,
    user: Dict[str, Any] = Depends(verify_firebase_token)
):
    """Update song metadata"""
    try:
        song_ref = db.collection('songs').document(song_id)
        song = song_ref.get()
        
        if not song.exists:
            raise HTTPException(status_code=404, detail="Song not found")
        
        song_data = song.to_dict()
        if song_data['user_id'] != user['uid']:
            raise HTTPException(status_code=403, detail="Unauthorized")
        
        # Update fields
        update_data = {}
        
        # Auto-adjust BPM when mood changes (if BPM not manually changed)
        current_mood = song_data.get('metadata', {}).get('mood')
        current_bpm = song_data.get('metadata', {}).get('bpm', 90)
        
        bpm_manually_changed = updates.bpm is not None and updates.bpm != current_bpm
        
        if updates.mood is not None and updates.mood != current_mood and not bpm_manually_changed:
            # Mood changed but BPM not manually changed - auto-adjust
            if current_mood == 'Fast/High-Energy' and updates.mood == 'Slow/Intimate':
                new_bpm = current_bpm // 2
                if current_bpm % 2 != 0:
                    new_bpm += 1
                update_data['metadata.bpm'] = new_bpm
                logger.info(f"Auto-adjusted BPM {current_bpm} → {new_bpm} (Fast→Slow)")
            elif current_mood == 'Slow/Intimate' and updates.mood == 'Fast/High-Energy':
                new_bpm = current_bpm * 2
                update_data['metadata.bpm'] = new_bpm
                logger.info(f"Auto-adjusted BPM {current_bpm} → {new_bpm} (Slow→Fast)")
            update_data['metadata.mood'] = updates.mood
        else:
            if updates.bpm is not None and updates.bpm != current_bpm:
                update_data['metadata.bpm'] = updates.bpm
            if updates.mood is not None:
                update_data['metadata.mood'] = updates.mood
        
        if updates.key is not None:
            update_data['metadata.key'] = updates.key
        if updates.theme is not None:
            update_data['metadata.theme'] = updates.theme
        if updates.tags is not None:
            update_data['metadata.tags'] = updates.tags
        if updates.suggested_tags is not None:
            update_data['metadata.suggested_tags'] = updates.suggested_tags
        
        update_data['updated_at'] = datetime.now()
        
        song_ref.update(update_data)
        
        return {"success": True, "message": "Canción actualizada exitosamente"}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to update song: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/{song_id}")
async def delete_song(song_id: str, user: Dict[str, Any] = Depends(verify_firebase_token)):
    """Delete a song"""
    try:
        song_ref = db.collection('songs').document(song_id)
        song = song_ref.get()
        
        if not song.exists:
            raise HTTPException(status_code=404, detail="Song not found")
        
        song_data = song.to_dict()
        if song_data['user_id'] != user['uid']:
            raise HTTPException(status_code=403, detail="Unauthorized")
        
        song_ref.delete()
        
        return {"success": True, "message": "Canción eliminada exitosamente"}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to delete song: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/search")
async def search_songs_by_theme(
    request: ThemeSearchRequest,
    user: Dict[str, Any] = Depends(verify_firebase_token)
):
    """Search songs by theological theme using semantic similarity"""
    try:
        songs_ref = db.collection('songs').where(filter=FieldFilter('user_id', '==', user['uid']))
        songs = [doc.to_dict() for doc in songs_ref.stream()]
        
        if not songs:
            return {"songs": []}
        
        # Generate embedding for search query
        query_embedding = await generate_embedding(request.theme)
        
        # Calculate similarities
        similarities = []
        for song in songs:
            if song.get('metadata', {}).get('embedding'):
                song_embedding = song['metadata']['embedding']
                similarity = cosine_similarity([query_embedding], [song_embedding])[0][0]
                similarities.append((song, similarity))
        
        # Sort by similarity and return top results
        similarities.sort(key=lambda x: x[1], reverse=True)
        results = [song for song, _ in similarities[:request.limit]]
        
        return {"songs": results}
    except Exception as e:
        logger.error(f"Search failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/search-text")
async def search_songs_by_text(q: str, user: Dict[str, Any] = Depends(verify_firebase_token)):
    """Search songs by name, artist, or tags (text-based search)"""
    try:
        songs_ref = db.collection('songs').where(filter=FieldFilter('user_id', '==', user['uid']))
        songs = [doc.to_dict() for doc in songs_ref.stream()]
        
        if not songs or not q:
            return {"songs": songs if not q else []}
        
        query_lower = q.lower().strip()
        filtered_songs = []
        is_single_word = ' ' not in query_lower
        
        for song in songs:
            metadata = song.get('metadata', {})
            title = metadata.get('title', '').lower()
            artist = metadata.get('artist', '').lower()
            
            tags = metadata.get('tags') or metadata.get('suggested_tags', [])
            tags_lower = [tag.lower() for tag in tags] if tags else []
            
            if is_single_word and query_lower in tags_lower:
                filtered_songs.append(song)
            elif query_lower in title or query_lower in artist or any(query_lower in tag for tag in tags_lower):
                filtered_songs.append(song)
        
        return {"songs": filtered_songs}
    except Exception as e:
        logger.error(f"Text search failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/suggest")
async def suggest_similar_songs(song_id: str, user: Dict[str, Any] = Depends(verify_firebase_token)):
    """Suggest songs similar to a given song"""
    try:
        song_ref = db.collection('songs').document(song_id)
        ref_song_doc = song_ref.get()
        
        if not ref_song_doc.exists:
            raise HTTPException(status_code=404, detail="Song not found")
        
        ref_song = ref_song_doc.to_dict()
        
        songs_ref = db.collection('songs').where(filter=FieldFilter('user_id', '==', user['uid']))
        all_songs = [doc.to_dict() for doc in songs_ref.stream()]
        
        all_songs = [s for s in all_songs if s.get('id') != song_id]
        
        scored_songs = []
        for song in all_songs:
            score = 0
            
            if song.get('metadata', {}).get('artist') == ref_song.get('metadata', {}).get('artist'):
                score += 50
            
            ref_bpm = ref_song.get('metadata', {}).get('bpm', 0)
            song_bpm = song.get('metadata', {}).get('bpm', 0)
            if ref_bpm and song_bpm:
                bpm_diff = abs(ref_bpm - song_bpm)
                if bpm_diff <= 10:
                    score += 30
                elif bpm_diff <= 20:
                    score += 15
            
            if song.get('metadata', {}).get('key') == ref_song.get('metadata', {}).get('key'):
                score += 20
            
            if song.get('metadata', {}).get('mood') == ref_song.get('metadata', {}).get('mood'):
                score += 15
            
            if song.get('metadata', {}).get('embedding') and ref_song.get('metadata', {}).get('embedding'):
                similarity = cosine_similarity(
                    [ref_song['metadata']['embedding']],
                    [song['metadata']['embedding']]
                )[0][0]
                score += similarity * 10
            
            if score > 0:
                scored_songs.append((song, score))
        
        scored_songs.sort(key=lambda x: x[1], reverse=True)
        suggestions = [song for song, _ in scored_songs[:10]]
        
        return {"songs": suggestions}
        
    except Exception as e:
        logger.error(f"Suggestion failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))
