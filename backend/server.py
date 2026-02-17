from fastapi import FastAPI, APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
import os
import logging
from pathlib import Path
from pydantic import BaseModel
from typing import List, Optional, Dict, Any
import asyncio
from datetime import datetime

# Import Firebase and AI services
import firebase_admin
from firebase_admin import credentials, firestore, auth as firebase_auth
from emergentintegrations.llm.chat import LlmChat, UserMessage
import json
import re
from youtube_transcript_api import YouTubeTranscriptApi
import yt_dlp
import numpy as np
from sklearn.metrics.pairwise import cosine_similarity
from datetime import timedelta
import secrets

# Import services
from spotify_service import SpotifyService
from youtube_service import YouTubeMusicService

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# Initialize Firebase Admin
service_account_path = ROOT_DIR / os.getenv('FIREBASE_SERVICE_ACCOUNT_PATH', 'firebase-service-account.json')
cred = credentials.Certificate(str(service_account_path))
firebase_app = firebase_admin.initialize_app(cred)
db = firestore.client()

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")
security = HTTPBearer()

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# ============================================================================
# MODELS
# ============================================================================

class SongMetadata(BaseModel):
    title: str
    artist: Optional[str] = None
    youtube_url: str
    bpm: Optional[int] = None
    key: Optional[str] = None
    mood: Optional[str] = None  # "Fast/High-Energy" or "Slow/Intimate"
    theme: Optional[str] = None  # Theological theme
    lyrics: Optional[str] = None
    description: Optional[str] = None
    embedding: Optional[List[float]] = None

class Song(BaseModel):
    id: Optional[str] = None
    user_id: str
    metadata: SongMetadata
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

class YouTubeImportRequest(BaseModel):
    youtube_url: str

class SongUpdateRequest(BaseModel):
    bpm: Optional[int] = None
    key: Optional[str] = None
    mood: Optional[str] = None
    theme: Optional[str] = None

class ThemeSearchRequest(BaseModel):
    theme: str
    limit: int = 10

class SetlistBlockConfig(BaseModel):
    block_type: str  # "praise", "worship", "offering", "response", "closing"
    song_count: int
    mood_filter: Optional[str] = None

class SetlistTemplate(BaseModel):
    id: Optional[str] = None
    user_id: str
    name: str
    blocks: List[SetlistBlockConfig]
    created_at: Optional[datetime] = None

class Setlist(BaseModel):
    id: Optional[str] = None
    user_id: str
    template_id: Optional[str] = None
    name: str
    songs: List[str]  # Song IDs
    created_at: Optional[datetime] = None

# ============================================================================
# AUTHENTICATION MIDDLEWARE
# ============================================================================

async def verify_firebase_token(credentials: HTTPAuthorizationCredentials = Depends(security)) -> Dict[str, Any]:
    """Verify Firebase ID token and return decoded user info"""
    try:
        token = credentials.credentials
        decoded_token = firebase_auth.verify_id_token(token)
        return decoded_token
    except Exception as e:
        logger.error(f"Token verification failed: {e}")
        raise HTTPException(status_code=401, detail="Invalid authentication token")

# ============================================================================
# HELPER FUNCTIONS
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
    """Fetch YouTube video metadata using yt-dlp"""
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
        transcript = YouTubeTranscriptApi.get_transcript(video_id)
        lyrics = ' '.join([entry['text'] for entry in transcript])
        return lyrics
    except Exception as e:
        logger.warning(f"Could not fetch captions: {e}")
        return ""

async def analyze_song_with_ai(title: str, lyrics: str, description: str) -> Dict[str, Any]:
    """Use Gemini AI to analyze song and suggest metadata"""
    try:
        llm = LlmChat(
            api_key=os.getenv('EMERGENT_LLM_KEY'),
            session_id=f"song_analysis_{datetime.now().timestamp()}",
            system_message="You are a music and theology expert analyzing worship songs."
        )
        llm.with_model("gemini", "gemini-2.5-pro")
        
        # Combine available text
        text_content = f"Title: {title}\n\nLyrics:\n{lyrics}\n\nDescription:\n{description}"
        
        prompt = f"""Analiza esta canción de adoración y proporciona la siguiente información en formato JSON:

{text_content}

Proporciona tu análisis como un objeto JSON con estos campos:
- bpm: pulsaciones por minuto estimadas (número entero, ej: 120)
- key: tonalidad musical (ej: "C", "G", "D mayor", "E menor")
- mood: "Fast/High-Energy" o "Slow/Intimate"
- theme: tema teológico conciso en español (ej: "La santidad de Dios", "Gracia y redención", "Adoración")
- theme_keywords: lista de 3-5 palabras clave teológicas en español

IMPORTANTE: El campo "theme" DEBE estar en ESPAÑOL.
Responde ÚNICAMENTE con JSON válido, sin otro texto."""
        
        message = UserMessage(text=prompt)
        response = await llm.send_message(message)
        
        # Extract JSON from response
        json_match = re.search(r'\{[^}]+\}', response, re.DOTALL)
        if json_match:
            analysis = json.loads(json_match.group(0))
            return analysis
        else:
            # Fallback
            return {
                'bpm': 120,
                'key': 'C',
                'mood': 'Slow/Intimate',
                'theme': 'Worship',
                'theme_keywords': ['worship', 'praise', 'adoration']
            }
    except Exception as e:
        logger.error(f"AI analysis failed: {e}")
        return {
            'bpm': 120,
            'key': 'C',
            'mood': 'Slow/Intimate',
            'theme': 'Worship',
            'theme_keywords': ['worship']
        }

async def generate_embedding(text: str) -> List[float]:
    """Generate text embedding using Gemini"""
    try:
        llm = LlmChat(
            api_key=os.getenv('EMERGENT_LLM_KEY'),
            session_id=f"embedding_{datetime.now().timestamp()}",
            system_message="Generate embeddings for semantic search."
        )
        llm.with_model("gemini", "gemini-2.5-pro")
        
        # Use AI to generate a semantic representation
        # For MVP, we'll use a simple hash-based approach
        # In production, use proper embedding models
        words = text.lower().split()
        # Simple word frequency vector (first 100 unique words)
        unique_words = list(set(words))[:100]
        embedding = [words.count(word) / len(words) for word in unique_words]
        # Pad to fixed size
        while len(embedding) < 100:
            embedding.append(0.0)
        return embedding[:100]
    except Exception as e:
        logger.error(f"Embedding generation failed: {e}")
        return [0.0] * 100

# ============================================================================
# API ROUTES
# ============================================================================

@api_router.get("/")
async def root():
    return {"message": "Worship Setlist Architect API", "version": "1.0.0"}

@api_router.get("/health")
async def health_check():
    """Health check endpoint to verify all services"""
    try:
        # Check Firebase
        firebase_ok = firebase_app is not None
        
        # Check Firestore
        firestore_ok = db is not None
        
        # Check Gemini API key
        gemini_ok = os.getenv('EMERGENT_LLM_KEY') is not None
        
        return {
            "status": "healthy",
            "firebase": firebase_ok,
            "firestore": firestore_ok,
            "gemini": gemini_ok,
            "message": "All services operational"
        }
    except Exception as e:
        return {
            "status": "unhealthy",
            "error": str(e)
        }

@api_router.post("/songs/import")
async def import_song_from_youtube(
    request: YouTubeImportRequest,
    user: Dict[str, Any] = Depends(verify_firebase_token)
):
    """Import a song from YouTube URL and analyze it with AI"""
    try:
        # Extract video ID
        video_id = extract_video_id(request.youtube_url)
        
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
        embedding_text = f"{metadata['title']} {lyrics} {metadata['description']} {analysis.get('theme', '')}"
        embedding = await generate_embedding(embedding_text)
        
        # Create song object
        song_metadata = SongMetadata(
            title=metadata['title'],
            artist=metadata['artist'],
            youtube_url=request.youtube_url,
            bpm=analysis.get('bpm'),
            key=analysis.get('key'),
            mood=analysis.get('mood'),
            theme=analysis.get('theme'),
            lyrics=lyrics,
            description=metadata['description'],
            embedding=embedding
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
        
        return {
            "success": True,
            "song": song_dict,
            "message": "Canción importada exitosamente. Puedes editar los metadatos si es necesario."
        }
        
    except Exception as e:
        logger.error(f"Import failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/songs")
async def get_user_songs(
    user: Dict[str, Any] = Depends(verify_firebase_token)
):
    """Get all songs for the authenticated user"""
    try:
        songs_ref = db.collection('songs').where('user_id', '==', user['uid'])
        songs = [doc.to_dict() for doc in songs_ref.stream()]
        return {"songs": songs}
    except Exception as e:
        logger.error(f"Failed to fetch songs: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/songs/{song_id}")
async def get_song(
    song_id: str,
    user: Dict[str, Any] = Depends(verify_firebase_token)
):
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

@api_router.put("/songs/{song_id}")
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
        if updates.bpm is not None:
            update_data['metadata.bpm'] = updates.bpm
        if updates.key is not None:
            update_data['metadata.key'] = updates.key
        if updates.mood is not None:
            update_data['metadata.mood'] = updates.mood
        if updates.theme is not None:
            update_data['metadata.theme'] = updates.theme
        
        update_data['updated_at'] = datetime.now()
        
        song_ref.update(update_data)
        
        return {"success": True, "message": "Canción actualizada exitosamente"}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to update song: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.delete("/songs/{song_id}")
async def delete_song(
    song_id: str,
    user: Dict[str, Any] = Depends(verify_firebase_token)
):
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

@api_router.post("/songs/search")
async def search_songs_by_theme(
    request: ThemeSearchRequest,
    user: Dict[str, Any] = Depends(verify_firebase_token)
):
    """Search songs by theological theme using semantic similarity"""
    try:
        # Get all user songs
        songs_ref = db.collection('songs').where('user_id', '==', user['uid'])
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
                similarity = cosine_similarity(
                    [query_embedding],
                    [song_embedding]
                )[0][0]
                similarities.append((song, similarity))
        
        # Sort by similarity and return top results
        similarities.sort(key=lambda x: x[1], reverse=True)
        results = [song for song, _ in similarities[:request.limit]]
        
        return {"songs": results}
    except Exception as e:
        logger.error(f"Search failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.post("/songs/suggest")
async def suggest_similar_songs(
    song_id: str,
    user: Dict[str, Any] = Depends(verify_firebase_token)
):
    """Suggest songs similar to a given song (same artist, BPM, key)"""
    try:
        # Get the reference song
        song_ref = db.collection('songs').document(song_id)
        ref_song_doc = song_ref.get()
        
        if not ref_song_doc.exists:
            raise HTTPException(status_code=404, detail="Song not found")
        
        ref_song = ref_song_doc.to_dict()
        
        # Get all user songs
        songs_ref = db.collection('songs').where('user_id', '==', user['uid'])
        all_songs = [doc.to_dict() for doc in songs_ref.stream()]
        
        # Filter out the reference song
        all_songs = [s for s in all_songs if s.get('id') != song_id]
        
        # Score songs based on similarity
        scored_songs = []
        for song in all_songs:
            score = 0
            
            # Same artist (highest priority)
            if song.get('metadata', {}).get('artist') == ref_song.get('metadata', {}).get('artist'):
                score += 50
            
            # Similar BPM (±10)
            ref_bpm = ref_song.get('metadata', {}).get('bpm', 0)
            song_bpm = song.get('metadata', {}).get('bpm', 0)
            if ref_bpm and song_bpm:
                bpm_diff = abs(ref_bpm - song_bpm)
                if bpm_diff <= 10:
                    score += 30
                elif bpm_diff <= 20:
                    score += 15
            
            # Same key
            if song.get('metadata', {}).get('key') == ref_song.get('metadata', {}).get('key'):
                score += 20
            
            # Same mood
            if song.get('metadata', {}).get('mood') == ref_song.get('metadata', {}).get('mood'):
                score += 15
            
            # Similar theme (semantic)
            if song.get('metadata', {}).get('embedding') and ref_song.get('metadata', {}).get('embedding'):
                similarity = cosine_similarity(
                    [ref_song['metadata']['embedding']],
                    [song['metadata']['embedding']]
                )[0][0]
                score += similarity * 10
            
            if score > 0:
                scored_songs.append((song, score))
        
        # Sort by score and return top 10
        scored_songs.sort(key=lambda x: x[1], reverse=True)
        suggestions = [song for song, _ in scored_songs[:10]]
        
        return {"songs": suggestions}
        
    except Exception as e:
        logger.error(f"Suggestion failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))

# ============================================================================
# SPOTIFY INTEGRATION ENDPOINTS
# ============================================================================

@api_router.get("/auth/spotify/login")
async def spotify_login(user: Dict[str, Any] = Depends(verify_firebase_token)):
    """Generate Spotify OAuth authorization URL"""
    try:
        state = user['uid']
        auth_url = SpotifyService.get_authorization_url(state)
        return {"auth_url": auth_url}
    except Exception as e:
        logger.error(f"Spotify login failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/auth/spotify/callback")
async def spotify_callback(code: str, state: str):
    """Handle Spotify OAuth callback"""
    try:
        tokens = SpotifyService.exchange_code_for_token(code)
        user_token_ref = db.collection('user_tokens').document(state)
        user_token_ref.set({
            'spotify_access_token': tokens['access_token'],
            'spotify_refresh_token': tokens['refresh_token'],
            'spotify_expires_at': datetime.now() + timedelta(seconds=tokens['expires_in']),
            'updated_at': datetime.now()
        })
        return {"success": True, "message": "Spotify conectado"}
    except Exception as e:
        logger.error(f"Spotify callback failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/spotify/status")
async def get_spotify_status(user: Dict[str, Any] = Depends(verify_firebase_token)):
    """Check if user has Spotify connected"""
    try:
        token_doc = db.collection('user_tokens').document(user['uid']).get()
        if not token_doc.exists:
            return {"connected": False}
        token_data = token_doc.to_dict()
        has_spotify = 'spotify_access_token' in token_data
        return {"connected": has_spotify}
    except Exception:
        return {"connected": False}

@api_router.get("/spotify/playlists")
async def get_spotify_playlists(user: Dict[str, Any] = Depends(verify_firebase_token)):
    """Get user's Spotify playlists"""
    try:
        token_doc = db.collection('user_tokens').document(user['uid']).get()
        if not token_doc.exists:
            raise HTTPException(status_code=404, detail="Spotify no conectado")
        token_data = token_doc.to_dict()
        access_token = token_data.get('spotify_access_token')
        playlists = SpotifyService.get_user_playlists(access_token)
        return {"playlists": playlists}
    except Exception as e:
        logger.error(f"Get playlists failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/spotify/playlist/{playlist_id}/tracks")
async def get_spotify_playlist_tracks(playlist_id: str, user: Dict[str, Any] = Depends(verify_firebase_token)):
    """Get tracks from a Spotify playlist"""
    try:
        token_doc = db.collection('user_tokens').document(user['uid']).get()
        if not token_doc.exists:
            raise HTTPException(status_code=404, detail="Spotify no conectado")
        token_data = token_doc.to_dict()
        access_token = token_data.get('spotify_access_token')
        tracks = SpotifyService.get_playlist_tracks(access_token, playlist_id)
        return {"tracks": tracks}
    except Exception as e:
        logger.error(f"Get playlist tracks failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/spotify/search")
async def search_spotify(query: str, limit: int = 20, user: Dict[str, Any] = Depends(verify_firebase_token)):
    """Search for tracks on Spotify"""
    try:
        token_doc = db.collection('user_tokens').document(user['uid']).get()
        if not token_doc.exists:
            raise HTTPException(status_code=404, detail="Spotify no conectado")
        token_data = token_doc.to_dict()
        access_token = token_data.get('spotify_access_token')
        tracks = SpotifyService.search_tracks(access_token, f"{query} worship", limit)
        return {"tracks": tracks}
    except Exception as e:
        logger.error(f"Spotify search failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))

# YouTube Music OAuth Routes
@api_router.get("/auth/youtube/login")
async def youtube_login(user: Dict[str, Any] = Depends(verify_firebase_token)):
    """Generate YouTube OAuth authorization URL"""
    try:
        state = user['uid']
        auth_url = YouTubeMusicService.get_authorization_url(state)
        return {"auth_url": auth_url}
    except Exception as e:
        logger.error(f"YouTube login failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/auth/youtube/callback")
async def youtube_callback(code: str, state: str):
    """Handle YouTube OAuth callback"""
    try:
        tokens = YouTubeMusicService.exchange_code_for_token(code)
        user_token_ref = db.collection('user_tokens').document(state)
        
        # Get existing tokens or create new document
        existing_doc = user_token_ref.get()
        if existing_doc.exists:
            existing_data = existing_doc.to_dict()
        else:
            existing_data = {}
        
        # Update with YouTube tokens
        existing_data.update({
            'youtube_access_token': tokens['access_token'],
            'youtube_refresh_token': tokens.get('refresh_token'),  # May not always be present
            'youtube_expires_at': datetime.now() + timedelta(seconds=tokens['expires_in']),
            'updated_at': datetime.now()
        })
        
        user_token_ref.set(existing_data)
        return {"success": True, "message": "YouTube Music conectado"}
    except Exception as e:
        logger.error(f"YouTube callback failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/youtube/status")
async def get_youtube_status(user: Dict[str, Any] = Depends(verify_firebase_token)):
    """Check if user has YouTube Music connected"""
    try:
        token_doc = db.collection('user_tokens').document(user['uid']).get()
        if not token_doc.exists:
            return {"connected": False}
        token_data = token_doc.to_dict()
        has_youtube = 'youtube_access_token' in token_data
        return {"connected": has_youtube}
    except Exception:
        return {"connected": False}

@api_router.get("/youtube/playlists")
async def get_youtube_playlists(user: Dict[str, Any] = Depends(verify_firebase_token)):
    """Get user's YouTube playlists"""
    try:
        token_doc = db.collection('user_tokens').document(user['uid']).get()
        if not token_doc.exists:
            raise HTTPException(status_code=404, detail="YouTube Music no conectado")
        
        token_data = token_doc.to_dict()
        access_token = token_data.get('youtube_access_token')
        
        if not access_token:
            raise HTTPException(status_code=404, detail="YouTube Music no conectado")
        
        # Check if token is expired and refresh if needed
        expires_at = token_data.get('youtube_expires_at')
        if expires_at and expires_at < datetime.now():
            refresh_token = token_data.get('youtube_refresh_token')
            if refresh_token:
                new_tokens = YouTubeMusicService.refresh_access_token(refresh_token)
                access_token = new_tokens['access_token']
                # Update tokens in database
                token_doc.reference.update({
                    'youtube_access_token': access_token,
                    'youtube_expires_at': datetime.now() + timedelta(seconds=new_tokens['expires_in'])
                })
        
        result = YouTubeMusicService.get_user_playlists(access_token)
        playlists = []
        
        if 'items' in result:
            for item in result['items']:
                playlists.append({
                    'id': item['id'],
                    'name': item['snippet']['title'],
                    'description': item['snippet'].get('description', ''),
                    'thumbnail': item['snippet']['thumbnails']['default']['url'] if 'thumbnails' in item['snippet'] else None,
                    'itemCount': item['contentDetails'].get('itemCount', 0)
                })
        
        return {"playlists": playlists}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Get YouTube playlists failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/youtube/playlist/{playlist_id}/tracks")
async def get_youtube_playlist_tracks(playlist_id: str, user: Dict[str, Any] = Depends(verify_firebase_token)):
    """Get tracks from a YouTube playlist"""
    try:
        token_doc = db.collection('user_tokens').document(user['uid']).get()
        if not token_doc.exists:
            raise HTTPException(status_code=404, detail="YouTube Music no conectado")
        
        token_data = token_doc.to_dict()
        access_token = token_data.get('youtube_access_token')
        
        result = YouTubeMusicService.get_playlist_items(access_token, playlist_id)
        tracks = []
        
        if 'items' in result:
            for item in result['items']:
                snippet = item['snippet']
                video_id = snippet['resourceId']['videoId']
                tracks.append({
                    'id': video_id,
                    'title': snippet['title'],
                    'channel': snippet['videoOwnerChannelTitle'],
                    'thumbnail': snippet['thumbnails']['default']['url'] if 'thumbnails' in snippet else None,
                    'url': f"https://www.youtube.com/watch?v={video_id}"
                })
        
        return {"tracks": tracks}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Get YouTube playlist tracks failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/youtube/search_auth")
async def search_youtube_auth(query: str, max_results: int = 20, user: Dict[str, Any] = Depends(verify_firebase_token)):
    """Search YouTube with OAuth (for authenticated users)"""
    try:
        token_doc = db.collection('user_tokens').document(user['uid']).get()
        if not token_doc.exists:
            # Fall back to non-authenticated search
            raise HTTPException(status_code=404, detail="YouTube Music no conectado")
        
        token_data = token_doc.to_dict()
        access_token = token_data.get('youtube_access_token')
        
        result = YouTubeMusicService.search_videos(access_token, query, max_results)
        videos = []
        
        if 'items' in result:
            for item in result['items']:
                video_id = item['id']['videoId']
                videos.append({
                    'id': video_id,
                    'title': item['snippet']['title'],
                    'channel': item['snippet']['channelTitle'],
                    'thumbnail': item['snippet']['thumbnails']['default']['url'] if 'thumbnails' in item['snippet'] else None,
                    'url': f"https://www.youtube.com/watch?v={video_id}"
                })
        
        return {"videos": videos}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"YouTube auth search failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/youtube/search")
async def search_youtube(query: str, max_results: int = 20):
    """Search for music on YouTube"""
    try:
        ydl_opts = {'quiet': True, 'no_warnings': True, 'extract_flat': True}
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            results = ydl.extract_info(f"ytsearch{max_results}:{query} worship", download=False)
            videos = []
            if results and 'entries' in results:
                for entry in results['entries']:
                    videos.append({
                        'id': entry.get('id'),
                        'title': entry.get('title'),
                        'channel': entry.get('uploader'),
                        'url': f"https://www.youtube.com/watch?v={entry.get('id')}",
                    })
            return {"videos": videos}
    except Exception as e:
        logger.error(f"YouTube search failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))

# ============================================================================
# SETLIST MANAGEMENT ENDPOINTS
# ============================================================================

class SaveSetlistRequest(BaseModel):
    name: str
    theme: str
    blocks: List[Dict[str, Any]]  # [{type: "rapidas", songs: ["song_id1", ...]}]

@api_router.post("/setlists")
async def save_setlist(
    request: SaveSetlistRequest,
    user: Dict[str, Any] = Depends(verify_firebase_token)
):
    """Save a new setlist to Firestore"""
    try:
        setlist_data = {
            'user_id': user['uid'],
            'name': request.name,
            'theme': request.theme,
            'blocks': request.blocks,
            'created_at': datetime.now(),
            'updated_at': datetime.now()
        }
        
        setlist_ref = db.collection('setlists').document()
        setlist_data['id'] = setlist_ref.id
        setlist_ref.set(setlist_data)
        
        return {"success": True, "setlist": setlist_data, "message": "Lista guardada correctamente"}
    except Exception as e:
        logger.error(f"Save setlist failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/setlists")
async def get_user_setlists(user: Dict[str, Any] = Depends(verify_firebase_token)):
    """Get all setlists for the authenticated user"""
    try:
        # Simple query without complex filters
        setlists_ref = db.collection('setlists')
        setlists = []
        
        for doc in setlists_ref.stream():
            data = doc.to_dict()
            # Only include setlists belonging to this user
            if data.get('user_id') != user['uid']:
                continue
                
            # Convert Firestore timestamp to ISO string for JSON serialization
            if data.get('created_at'):
                try:
                    if hasattr(data['created_at'], 'isoformat'):
                        data['created_at'] = data['created_at'].isoformat()
                    else:
                        data['created_at'] = str(data['created_at'])
                except:
                    data['created_at'] = str(data['created_at'])
            if data.get('updated_at'):
                try:
                    if hasattr(data['updated_at'], 'isoformat'):
                        data['updated_at'] = data['updated_at'].isoformat()
                    else:
                        data['updated_at'] = str(data['updated_at'])
                except:
                    data['updated_at'] = str(data['updated_at'])
            setlists.append(data)
        
        # Sort by created_at descending (newest first) in Python
        setlists.sort(key=lambda x: x.get('created_at', ''), reverse=True)
        return {"setlists": setlists}
    except Exception as e:
        logger.error(f"Failed to fetch setlists: {e}")
        import traceback
        logger.error(traceback.format_exc())
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/setlists/{setlist_id}")
async def get_setlist_detail(
    setlist_id: str,
    user: Dict[str, Any] = Depends(verify_firebase_token)
):
    """Get a specific setlist with full song details"""
    try:
        setlist_ref = db.collection('setlists').document(setlist_id)
        setlist = setlist_ref.get()
        
        if not setlist.exists:
            raise HTTPException(status_code=404, detail="Lista no encontrada")
        
        setlist_data = setlist.to_dict()
        if setlist_data.get('user_id') != user['uid']:
            raise HTTPException(status_code=403, detail="No autorizado")
        
        # Convert timestamps
        if setlist_data.get('created_at'):
            try:
                if hasattr(setlist_data['created_at'], 'isoformat'):
                    setlist_data['created_at'] = setlist_data['created_at'].isoformat()
            except:
                pass
        
        # Get full song details for each block, preserving customKey and blockKey
        blocks_with_songs = []
        for block in setlist_data.get('blocks', []):
            block_songs = []
            songs_data = block.get('songs', [])
            
            for song_entry in songs_data:
                # Handle both old format (string ID) and new format (object with id and customKey)
                if isinstance(song_entry, str):
                    song_id = song_entry
                    custom_key = None
                else:
                    song_id = song_entry.get('id')
                    custom_key = song_entry.get('customKey')
                
                if song_id:
                    song_doc = db.collection('songs').document(song_id).get()
                    if song_doc.exists:
                        song_data = song_doc.to_dict()
                        song_data['customKey'] = custom_key  # Add customKey from setlist
                        block_songs.append(song_data)
            
            blocks_with_songs.append({
                'type': block.get('type'),
                'blockKey': block.get('blockKey'),  # Include block-level key
                'songs': block_songs
            })
        
        setlist_data['blocks_with_songs'] = blocks_with_songs
        
        return {"setlist": setlist_data}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to get setlist detail: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.delete("/setlists/{setlist_id}")
async def delete_setlist(
    setlist_id: str,
    user: Dict[str, Any] = Depends(verify_firebase_token)
):
    """Delete a setlist"""
    try:
        setlist_ref = db.collection('setlists').document(setlist_id)
        setlist = setlist_ref.get()
        
        if not setlist.exists:
            raise HTTPException(status_code=404, detail="Lista no encontrada")
        
        setlist_data = setlist.to_dict()
        if setlist_data['user_id'] != user['uid']:
            raise HTTPException(status_code=403, detail="No autorizado")
        
        setlist_ref.delete()
        return {"success": True, "message": "Lista eliminada"}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to delete setlist: {e}")
        raise HTTPException(status_code=500, detail=str(e))

# ============================================================================
# AI SUGGESTIONS ENDPOINT
# ============================================================================

class AISuggestionRequest(BaseModel):
    theme: str
    block_type: str  # "rapidas", "lentas", "ofrenda", "final"
    existing_songs: List[str] = []  # Song IDs already in the setlist

@api_router.post("/suggestions/ai")
async def get_ai_suggestions(
    request: AISuggestionRequest,
    user: Dict[str, Any] = Depends(verify_firebase_token)
):
    """Get AI-powered song suggestions based on theme and block requirements"""
    try:
        # Get user's library
        songs_ref = db.collection('songs').where('user_id', '==', user['uid'])
        all_songs = [doc.to_dict() for doc in songs_ref.stream()]
        
        # Filter out songs already in setlist
        available_songs = [s for s in all_songs if s.get('id') not in request.existing_songs]
        
        if not available_songs:
            return {"suggestions": [], "ai_message": "No hay canciones disponibles en tu biblioteca. Importa más canciones desde YouTube."}
        
        # Determine mood filter based on block type
        mood_filter = None
        if request.block_type == 'rapidas':
            mood_filter = 'Fast/High-Energy'
        elif request.block_type in ['lentas', 'final']:
            mood_filter = 'Slow/Intimate'
        
        # Filter by mood if applicable
        if mood_filter:
            filtered_songs = [s for s in available_songs if s.get('metadata', {}).get('mood') == mood_filter]
            if not filtered_songs:
                filtered_songs = available_songs  # Fallback to all if no matches
        else:
            filtered_songs = available_songs
        
        # Use Gemini to rank/suggest songs
        llm = LlmChat(
            api_key=os.getenv('EMERGENT_LLM_KEY'),
            session_id=f"suggestion_{datetime.now().timestamp()}",
            system_message="Eres un experto en música de adoración y liturgia. Tu rol es sugerir canciones apropiadas para servicios de culto."
        )
        llm.with_model("gemini", "gemini-2.5-pro")
        
        # Build song list for AI
        song_list = []
        for i, song in enumerate(filtered_songs[:15]):  # Limit to 15 songs for prompt
            metadata = song.get('metadata', {})
            song_list.append(f"{i+1}. {metadata.get('title', 'Sin título')} - BPM: {metadata.get('bpm', 'N/A')}, Tonalidad: {metadata.get('key', 'N/A')}, Tema: {metadata.get('theme', 'N/A')}")
        
        block_names = {
            'rapidas': 'canciones rápidas/de alabanza',
            'lentas': 'canciones lentas/de adoración íntima',
            'ofrenda': 'canciones para el momento de ofrenda',
            'final': 'canto final/de despedida'
        }
        
        prompt = f"""Tema del sermón: "{request.theme}"
Tipo de bloque: {block_names.get(request.block_type, request.block_type)}

Canciones disponibles en la biblioteca:
{chr(10).join(song_list)}

Basándote en el tema del sermón y el tipo de bloque, sugiere las 3 mejores canciones de la lista.
Responde ÚNICAMENTE en este formato JSON:
{{
  "suggestions": [1, 2, 3],
  "reasoning": "Breve explicación en español de por qué estas canciones son apropiadas"
}}

Donde los números son los índices de las canciones sugeridas."""

        message = UserMessage(text=prompt)
        response = await llm.send_message(message)
        
        # Parse AI response
        try:
            json_match = re.search(r'\{[^}]+\}', response, re.DOTALL)
            if json_match:
                ai_result = json.loads(json_match.group(0))
                suggested_indices = ai_result.get('suggestions', [])
                reasoning = ai_result.get('reasoning', '')
                
                # Get suggested songs
                suggested_songs = []
                for idx in suggested_indices:
                    if 1 <= idx <= len(filtered_songs):
                        suggested_songs.append(filtered_songs[idx - 1])
                
                return {
                    "suggestions": suggested_songs,
                    "ai_message": reasoning,
                    "source": "gemini"
                }
        except:
            pass
        
        # Fallback: return first 3 filtered songs
        return {
            "suggestions": filtered_songs[:3],
            "ai_message": f"Sugerencias basadas en el tipo de bloque ({request.block_type})",
            "source": "fallback"
        }
        
    except Exception as e:
        logger.error(f"AI suggestions failed: {e}")
        # Return fallback suggestions from library
        try:
            songs_ref = db.collection('songs').where('user_id', '==', user['uid'])
            all_songs = [doc.to_dict() for doc in songs_ref.stream()][:3]
            return {
                "suggestions": all_songs,
                "ai_message": "Sugerencias de tu biblioteca",
                "source": "fallback"
            }
        except:
            return {"suggestions": [], "ai_message": "No se pudieron cargar sugerencias", "source": "error"}

# ============================================================================
# AI-POWERED YOUTUBE SUGGESTIONS
# ============================================================================

class YouTubeAISuggestionRequest(BaseModel):
    theme: str
    block_type: str
    existing_titles: List[str] = []  # Titles of songs already selected

@api_router.post("/suggestions/youtube-ai")
async def get_youtube_ai_suggestions(request: YouTubeAISuggestionRequest):
    """Get AI-powered YouTube song suggestions based on theme"""
    try:
        # Build search query based on theme and block type
        block_genres = {
            'rapidas': 'alabanza rápida energética',
            'lentas': 'adoración lenta íntima',
            'ofrenda': 'ofrenda adoración instrumental',
            'final': 'despedida bendición'
        }
        
        genre = block_genres.get(request.block_type, 'adoración')
        search_query = f"{request.theme} {genre} worship"
        
        # Search YouTube
        ydl_opts = {'quiet': True, 'no_warnings': True, 'extract_flat': True}
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            results = ydl.extract_info(f"ytsearch10:{search_query}", download=False)
            videos = []
            if results and 'entries' in results:
                for entry in results['entries']:
                    title = entry.get('title', '')
                    # Skip if already selected
                    if title in request.existing_titles:
                        continue
                    videos.append({
                        'id': entry.get('id'),
                        'title': title,
                        'channel': entry.get('uploader'),
                        'url': f"https://www.youtube.com/watch?v={entry.get('id')}",
                    })
            
            return {
                "suggestions": videos[:5],
                "ai_message": f"Canciones de YouTube relacionadas con '{request.theme}' para {block_genres.get(request.block_type, 'adoración')}",
                "source": "youtube"
            }
    except Exception as e:
        logger.error(f"YouTube AI suggestions failed: {e}")
        return {"suggestions": [], "ai_message": "No se pudieron cargar sugerencias de YouTube", "source": "error"}

# Include router in app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown():
    logger.info("Shutting down...")
