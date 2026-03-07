"""
Playlist routes: linking, syncing, checking updates
"""
import logging
import re
from typing import Dict, Any
from datetime import datetime
from fastapi import APIRouter, HTTPException, Depends
import yt_dlp

from dependencies import verify_firebase_token
from models import PlaylistLinkRequest, LinkedPlaylist
from services.firebase_service import db
from google.cloud.firestore_v1 import FieldFilter
from services.youtube_service import fetch_playlist_with_oauth, get_youtube_service
from services.batch_service import process_songs_in_batches, get_import_progress
from config import BATCH_SIZE, MAX_PLAYLIST_SONGS

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/playlists", tags=["Playlists"])


@router.post("/link")
async def link_playlist(
    request: PlaylistLinkRequest,
    user: Dict[str, Any] = Depends(verify_firebase_token)
):
    """Link or import a YouTube playlist"""
    try:
        logger.info(f"Link playlist request - URL: {request.playlist_url}, Link: {request.link_playlist}")
        
        playlist_match = re.search(r'[?&]list=([^&]+)', request.playlist_url)
        if not playlist_match:
            raise HTTPException(status_code=400, detail="URL de playlist inválida")
        
        playlist_id = playlist_match.group(1)
        
        playlist_title = None
        playlist_videos = []
        used_oauth = False
        
        # Try OAuth first
        try:
            logger.info(f"Attempting to access playlist {playlist_id} with OAuth...")
            playlist_videos = await fetch_playlist_with_oauth(request.playlist_url, user['uid'], max_songs=MAX_PLAYLIST_SONGS)
            if playlist_videos:
                youtube = await get_youtube_service(user['uid'])
                playlist_response = youtube.playlists().list(part='snippet', id=playlist_id).execute()
                
                if 'items' in playlist_response and len(playlist_response['items']) > 0:
                    playlist_title = playlist_response['items'][0]['snippet']['title']
                    used_oauth = True
                    logger.info(f"Successfully accessed playlist '{playlist_title}' with OAuth")
        except HTTPException as e:
            logger.info(f"OAuth not available ({e.detail}), trying public access...")
        except Exception as e:
            logger.warning(f"OAuth fetch failed ({str(e)}), falling back to public access...")
        
        # If OAuth failed, try yt-dlp
        if not playlist_videos:
            ydl_opts = {'quiet': True, 'no_warnings': True, 'extract_flat': True, 'playlistend': MAX_PLAYLIST_SONGS}
            
            try:
                with yt_dlp.YoutubeDL(ydl_opts) as ydl:
                    playlist_info = ydl.extract_info(request.playlist_url, download=False)
                    if not playlist_info:
                        raise HTTPException(status_code=400, detail="No se pudo acceder a la playlist.")
                    
                    playlist_title = playlist_info.get('title', 'Unknown Playlist')
                    
                    if 'entries' in playlist_info:
                        for entry in playlist_info['entries']:
                            if entry and entry.get('id'):
                                playlist_videos.append({
                                    'id': entry.get('id'),
                                    'title': entry.get('title', 'Unknown'),
                                    'url': f"https://www.youtube.com/watch?v={entry.get('id')}"
                                })
                    
            except yt_dlp.utils.DownloadError as e:
                error_msg = str(e).lower()
                if 'private' in error_msg or 'unavailable' in error_msg or 'forbidden' in error_msg:
                    raise HTTPException(status_code=403, detail="La playlist es privada.")
                else:
                    raise HTTPException(status_code=400, detail=f"Error al acceder a la playlist.")
        
        # Pre-fetch existing URLs
        existing_urls_query = db.collection('songs').where(filter=FieldFilter('user_id', '==', user['uid'])).stream()
        existing_urls = set()
        for doc in existing_urls_query:
            doc_dict = doc.to_dict()
            if 'metadata' in doc_dict and 'youtube_url' in doc_dict['metadata']:
                existing_urls.add(doc_dict['metadata']['youtube_url'])
        
        video_urls = [video['url'] for video in playlist_videos]
        
        logger.info(f"🚀 Starting playlist import of {len(video_urls)} songs...")
        
        results = await process_songs_in_batches(video_urls, user['uid'], existing_urls, update_progress=True)
        
        imported_songs = results['imported_songs']
        failed_songs_from_batch = results['failed_songs']
        cache_hits = results['cache_hits']
        new_analyses = results['new_analyses']
        ai_failures = results['ai_failures']
        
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
        
        logger.info(f"📊 Playlist link stats: {cache_hits} from cache, {new_analyses} new analyses")
        
        # If linking, save playlist reference
        if request.link_playlist:
            existing_link = db.collection('linked_playlists').where(filter=FieldFilter('user_id', '==', user['uid'])).limit(1).stream()
            existing_doc = None
            for doc in existing_link:
                existing_doc = doc
                break
            
            if existing_doc:
                db.collection('linked_playlists').document(existing_doc.id).update({
                    'playlist_id': playlist_id,
                    'playlist_url': request.playlist_url,
                    'playlist_title': playlist_title,
                    'last_synced': datetime.now()
                })
                link_id = existing_doc.id
            else:
                linked_playlist = LinkedPlaylist(
                    user_id=user['uid'],
                    playlist_id=playlist_id,
                    playlist_url=request.playlist_url,
                    playlist_title=playlist_title,
                    last_synced=datetime.now(),
                    created_at=datetime.now()
                )
                link_ref = db.collection('linked_playlists').document()
                link_dict = linked_playlist.model_dump()
                link_dict['id'] = link_ref.id
                link_ref.set(link_dict)
                link_id = link_ref.id
            
            return {
                "success": True,
                "linked": True,
                "imported": len(imported_songs),
                "failed": len(failed_songs),
                "failed_songs": failed_songs,
                "playlist_id": link_id,
                "playlist_title": playlist_title,
                "cache_hits": cache_hits,
                "new_analyses": new_analyses,
                "ai_failures": ai_failures,
                "message": f"Playlist vinculada. Se importaron {len(imported_songs)} canciones."
            }
        else:
            return {
                "success": True,
                "linked": False,
                "imported": len(imported_songs),
                "failed": len(failed_songs),
                "failed_songs": failed_songs,
                "cache_hits": cache_hits,
                "new_analyses": new_analyses,
                "ai_failures": ai_failures,
                "message": f"Se importaron {len(imported_songs)} canciones."
            }
            
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Playlist link failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/linked")
async def get_linked_playlist(user: Dict[str, Any] = Depends(verify_firebase_token)):
    """Get user's linked playlist if any"""
    try:
        linked_ref = db.collection('linked_playlists').where(filter=FieldFilter('user_id', '==', user['uid'])).limit(1).stream()
        for doc in linked_ref:
            return {"linked_playlist": doc.to_dict()}
        return {"linked_playlist": None}
    except Exception as e:
        logger.error(f"Get linked playlist failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/unlink")
async def unlink_playlist(user: Dict[str, Any] = Depends(verify_firebase_token)):
    """Unlink the user's linked playlist"""
    try:
        linked_ref = db.collection('linked_playlists').where(filter=FieldFilter('user_id', '==', user['uid'])).limit(1).stream()
        for doc in linked_ref:
            doc.reference.delete()
            return {"success": True, "message": "Playlist desvinculada exitosamente"}
        return {"success": False, "message": "No hay playlist vinculada"}
    except Exception as e:
        logger.error(f"Unlink playlist failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/check-sync")
async def check_playlist_sync(user: Dict[str, Any] = Depends(verify_firebase_token)):
    """Check if linked playlist has new songs"""
    try:
        linked_ref = db.collection('linked_playlists').where(filter=FieldFilter('user_id', '==', user['uid'])).limit(1).stream()
        linked_playlist = None
        for doc in linked_ref:
            linked_playlist = doc.to_dict()
            break
        
        if not linked_playlist:
            return {"has_updates": False, "new_songs": []}
        
        # Get all videos from playlist (up to MAX_PLAYLIST_SONGS)
        ydl_opts = {'quiet': True, 'no_warnings': True, 'extract_flat': True, 'playlistend': MAX_PLAYLIST_SONGS}
        
        playlist_videos = []
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            playlist_info = ydl.extract_info(linked_playlist['playlist_url'], download=False)
            if playlist_info and 'entries' in playlist_info:
                for entry in playlist_info['entries']:
                    if entry and entry.get('id'):
                        video_url = f"https://www.youtube.com/watch?v={entry.get('id')}"
                        playlist_videos.append({
                            'id': entry.get('id'),
                            'title': entry.get('title'),
                            'url': video_url
                        })
        
        # Build set of existing URLs (optimized query)
        # Only fetch youtube_url field to reduce data transfer
        songs_ref = db.collection('songs').where(filter=FieldFilter('user_id', '==', user['uid'])).stream()
        existing_urls = set()
        for doc in songs_ref:
            doc_dict = doc.to_dict()
            if 'metadata' in doc_dict and 'youtube_url' in doc_dict['metadata']:
                existing_urls.add(doc_dict['metadata']['youtube_url'])
        
        # Find new songs (songs in playlist but not in user's library)
        new_songs = [video for video in playlist_videos if video['url'] not in existing_urls]
        
        return {
            "has_updates": len(new_songs) > 0,
            "new_songs": new_songs,
            "count": len(new_songs)
        }
        
    except Exception as e:
        logger.error(f"Check sync failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/import-progress")
async def get_playlist_import_progress(user: Dict[str, Any] = Depends(verify_firebase_token)):
    """Get the current playlist import progress for the authenticated user"""
    try:
        return get_import_progress(user['uid'])
    except Exception as e:
        logger.error(f"Error getting import progress: {e}")
        raise HTTPException(status_code=500, detail=str(e))
