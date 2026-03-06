"""
YouTube service: OAuth, playlists, metadata fetching
"""
import logging
import re
from typing import Optional, Dict, Any, List
from datetime import datetime
import yt_dlp
import httpx
from google.oauth2.credentials import Credentials
from google_auth_oauthlib.flow import Flow
from googleapiclient.discovery import build
from google.auth.transport.requests import Request
from fastapi import HTTPException
from youtube_transcript_api import YouTubeTranscriptApi

from config import YOUTUBE_SCOPES, YOUTUBE_CLIENT_CONFIG, YOUTUBE_API_KEY
from services.firebase_service import db

logger = logging.getLogger(__name__)


# ============================================================================
# YOUTUBE OAUTH FUNCTIONS
# ============================================================================

async def get_youtube_oauth_token(user_id: str) -> Optional[Dict[str, Any]]:
    """Get YouTube OAuth token for a user from Firestore"""
    try:
        token_ref = db.collection('youtube_tokens').document(user_id)
        token_doc = token_ref.get()
        if token_doc.exists:
            return token_doc.to_dict()
        return None
    except Exception as e:
        logger.error(f"Failed to get YouTube token: {e}")
        return None


async def save_youtube_oauth_token(user_id: str, token_data: Dict[str, Any]):
    """Save YouTube OAuth token to Firestore"""
    try:
        token_ref = db.collection('youtube_tokens').document(user_id)
        token_data['user_id'] = user_id
        token_data['updated_at'] = datetime.now()
        token_ref.set(token_data)
    except Exception as e:
        logger.error(f"Failed to save YouTube token: {e}")
        raise


async def refresh_youtube_token(user_id: str) -> Optional[Credentials]:
    """Refresh YouTube OAuth token if expired"""
    try:
        token_data = await get_youtube_oauth_token(user_id)
        if not token_data:
            return None
        
        creds = Credentials(
            token=token_data.get('token'),
            refresh_token=token_data.get('refresh_token'),
            token_uri=YOUTUBE_CLIENT_CONFIG['web']['token_uri'],
            client_id=YOUTUBE_CLIENT_CONFIG['web']['client_id'],
            client_secret=YOUTUBE_CLIENT_CONFIG['web']['client_secret'],
            scopes=YOUTUBE_SCOPES
        )
        
        # Check if token is expired and refresh if needed
        if creds.expired and creds.refresh_token:
            creds.refresh(Request())
            # Save refreshed token
            await save_youtube_oauth_token(user_id, {
                'token': creds.token,
                'refresh_token': creds.refresh_token,
                'token_expiry': creds.expiry.isoformat() if creds.expiry else None,
            })
        
        return creds
    except Exception as e:
        logger.error(f"Failed to refresh YouTube token: {e}")
        return None


async def get_youtube_service(user_id: str):
    """Get authenticated YouTube service for a user"""
    try:
        creds = await refresh_youtube_token(user_id)
        if not creds:
            return None
        return build('youtube', 'v3', credentials=creds)
    except Exception as e:
        logger.error(f"Failed to build YouTube service: {e}")
        return None


async def fetch_playlist_with_oauth(
    playlist_url: str, 
    user_id: str, 
    max_songs: int = 50
) -> List[Dict[str, Any]]:
    """Fetch playlist videos using OAuth (for private playlists)"""
    try:
        youtube = await get_youtube_service(user_id)
        if not youtube:
            raise HTTPException(
                status_code=401,
                detail="No estás autenticado con YouTube. Por favor, autoriza el acceso a tu cuenta."
            )
        
        # Extract playlist ID
        playlist_match = re.search(r'[?&]list=([^&]+)', playlist_url)
        if not playlist_match:
            raise HTTPException(status_code=400, detail="URL de playlist inválida")
        
        playlist_id = playlist_match.group(1)
        
        videos = []
        next_page_token = None
        
        while len(videos) < max_songs:
            request = youtube.playlistItems().list(
                part='snippet',
                playlistId=playlist_id,
                maxResults=min(50, max_songs - len(videos)),
                pageToken=next_page_token
            )
            response = request.execute()
            
            for item in response.get('items', []):
                video_id = item['snippet']['resourceId']['videoId']
                videos.append({
                    'id': video_id,
                    'title': item['snippet']['title'],
                    'url': f"https://www.youtube.com/watch?v={video_id}"
                })
            
            next_page_token = response.get('nextPageToken')
            if not next_page_token:
                break
        
        return videos
    except Exception as e:
        logger.error(f"Failed to fetch playlist with OAuth: {e}")
        raise


# ============================================================================
# YOUTUBE METADATA FUNCTIONS
# ============================================================================

def extract_video_id(url: str) -> str:
    """Extract YouTube video ID from URL"""
    patterns = [
        r'(?:youtube\.com\/watch\?v=)([\w-]+)',
        r'(?:youtu\.be\/)([\w-]+)',
        r'(?:youtube\.com\/embed\/)([\w-]+)'
    ]
    for pattern in patterns:
        match = re.search(pattern, url)
        if match:
            return match.group(1)
    raise ValueError("Invalid YouTube URL")


async def fetch_youtube_metadata(video_id: str) -> Dict[str, Any]:
    """Fetch YouTube video metadata using YouTube Data API v3 (works from cloud IPs)"""
    if YOUTUBE_API_KEY:
        try:
            url = "https://www.googleapis.com/youtube/v3/videos"
            params = {
                'part': 'snippet,contentDetails',
                'id': video_id,
                'key': YOUTUBE_API_KEY,
            }
            async with httpx.AsyncClient(timeout=15) as client:
                resp = await client.get(url, params=params)
                resp.raise_for_status()
                data = resp.json()

            items = data.get('items', [])
            if not items:
                logger.warning(f"YouTube API returned no items for {video_id}")
                return {'title': 'Unknown', 'artist': 'Unknown', 'description': '', 'duration': 0}

            snippet = items[0].get('snippet', {})
            content = items[0].get('contentDetails', {})

            # Parse ISO 8601 duration (PT4M13S → seconds)
            import re as _re
            duration_str = content.get('duration', 'PT0S')
            m = _re.match(r'PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?', duration_str)
            duration_secs = 0
            if m:
                duration_secs = (int(m.group(1) or 0) * 3600 +
                                 int(m.group(2) or 0) * 60 +
                                 int(m.group(3) or 0))

            return {
                'title': snippet.get('title', 'Unknown'),
                'artist': snippet.get('channelTitle', 'Unknown'),
                'description': snippet.get('description', ''),
                'duration': duration_secs,
            }
        except Exception as e:
            logger.error(f"Failed to fetch YouTube metadata via Data API: {e}")
            return {'title': 'Unknown', 'artist': 'Unknown', 'description': '', 'duration': 0}
    else:
        # Fallback: yt-dlp (may be blocked on cloud IPs)
        logger.warning("YOUTUBE_API_KEY not set — falling back to yt-dlp (may fail on cloud)")
        try:
            ydl_opts = {
                'quiet': True,
                'no_warnings': True,
                'extract_flat': False,
            }
            with yt_dlp.YoutubeDL(ydl_opts) as ydl:
                info = ydl.extract_info(f"https://www.youtube.com/watch?v={video_id}", download=False)
                return {
                    'title': info.get('title', ''),
                    'artist': info.get('uploader', ''),
                    'description': info.get('description', ''),
                    'duration': info.get('duration', 0)
                }
        except Exception as e:
            logger.error(f"Failed to fetch YouTube metadata: {e}")
            return {'title': 'Unknown', 'artist': 'Unknown', 'description': '', 'duration': 0}


async def fetch_youtube_captions(video_id: str) -> str:
    """Fetch YouTube video captions/subtitles"""
    try:
        # Crear instancia de la API
        ytt_api = YouTubeTranscriptApi()
        
        # Obtener lista de transcripciones disponibles
        transcript_list = ytt_api.list(video_id)
        
        # Intentar obtener transcripción en español primero, luego inglés
        transcript = None
        try:
            transcript = transcript_list.find_transcript(['es', 'es-ES', 'es-MX'])
        except:
            try:
                transcript = transcript_list.find_transcript(['en', 'en-US', 'en-GB'])
            except:
                # Si no hay en esos idiomas, tomar el primero disponible
                for t in transcript_list:
                    transcript = t
                    break
        
        if transcript:
            # Obtener el contenido de la transcripción
            transcript_data = transcript.fetch()
            # Los objetos son FetchedTranscriptSnippet con atributo .text (no dict)
            lyrics = ' '.join([entry.text for entry in transcript_data])
            logger.info(f"✅ Captions fetched for {video_id} in {transcript.language_code}")
            return lyrics
        else:
            logger.warning(f"No transcripts available for {video_id}")
            return ""
            
    except Exception as e:
        logger.warning(f"Could not fetch captions for {video_id}: {e}")
        return ""
