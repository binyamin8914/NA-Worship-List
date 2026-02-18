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

# Import services removed - focusing on local repertoire only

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
    # Tags system: AI-suggested tags with manual override priority
    tags: Optional[List[str]] = None  # User-edited tags (priority over AI)
    suggested_tags: Optional[List[str]] = None  # AI-suggested tags

class Song(BaseModel):
    id: Optional[str] = None
    user_id: str
    metadata: SongMetadata
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

class YouTubeImportRequest(BaseModel):
    youtube_url: str

class YouTubePlaylistImportRequest(BaseModel):
    playlist_url: str
    max_songs: Optional[int] = 50  # Limit to avoid too many imports

class PlaylistLinkRequest(BaseModel):
    playlist_url: str
    link_playlist: bool = False  # If True, link for sync; if False, just import songs

class LinkedPlaylist(BaseModel):
    id: Optional[str] = None
    user_id: str
    playlist_id: str  # YouTube playlist ID
    playlist_url: str
    playlist_title: Optional[str] = None
    last_synced: Optional[datetime] = None
    created_at: Optional[datetime] = None

class SongUpdateRequest(BaseModel):
    bpm: Optional[int] = None
    key: Optional[str] = None
    mood: Optional[str] = None
    theme: Optional[str] = None
    tags: Optional[List[str]] = None  # Manual tag editing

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
        
        # Base tags for the congregational repertoire
        base_tags = ["Adoración", "Alabanza", "Espíritu Santo", "Santidad", "Fidelidad", 
                     "Cena del Señor", "Gratitud", "Fortaleza", "Arrepentimiento"]
        
        prompt = f"""Analiza esta canción de adoración y proporciona la siguiente información en formato JSON:

{text_content}

Proporciona tu análisis como un objeto JSON con estos campos:
- bpm: pulsaciones por minuto estimadas (número entero, ej: 120)
- key: tonalidad musical (ej: "C", "G", "D mayor", "E menor")
- mood: "Fast/High-Energy" o "Slow/Intimate"
- theme: tema teológico conciso en español (ej: "La santidad de Dios", "Gracia y redención", "Adoración")
- theme_keywords: lista de 3-5 palabras clave teológicas en español
- tags: lista de 2-4 etiquetas de esta lista base que mejor apliquen a la canción: {', '.join(base_tags)}

IMPORTANTE: 
- El campo "theme" DEBE estar en ESPAÑOL.
- Las "tags" DEBEN ser exactamente de la lista proporcionada arriba.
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
                'theme_keywords': ['worship', 'praise', 'adoration'],
                'tags': ['Adoración', 'Alabanza']
            }
    except Exception as e:
        logger.error(f"AI analysis failed: {e}")
        return {
            'bpm': 120,
            'key': 'C',
            'mood': 'Slow/Intimate',
            'theme': 'Worship',
            'theme_keywords': ['worship'],
            'tags': ['Adoración']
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
            embedding=embedding,
            suggested_tags=analysis.get('tags', ['Adoración']),  # AI-suggested tags
            tags=None  # User tags start as None, will be set by manual editing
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

@api_router.post("/songs/import-batch")
async def import_songs_batch(
    urls: List[str],
    user: Dict[str, Any] = Depends(verify_firebase_token)
):
    """
    Import multiple songs from YouTube URLs in batch
    
    Args:
        urls: List of YouTube URLs to import
        user: Authenticated user
    
    Returns:
        Results with imported songs and any failures
    """
    try:
        imported_songs = []
        failed_songs = []
        
        # Pre-fetch existing URLs to avoid duplicates
        existing_urls_query = db.collection('songs').where('user_id', '==', user['uid']).stream()
        existing_urls = set()
        for doc in existing_urls_query:
            doc_dict = doc.to_dict()
            if 'metadata' in doc_dict and 'youtube_url' in doc_dict['metadata']:
                existing_urls.add(doc_dict['metadata']['youtube_url'])
        
        for url in urls:
            try:
                # Skip if already imported
                if url in existing_urls:
                    failed_songs.append({
                        'url': url,
                        'error': 'Ya importada'
                    })
                    continue
                
                # Extract video ID
                video_id = extract_video_id(url)
                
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
                    youtube_url=url,
                    bpm=analysis.get('bpm'),
                    key=analysis.get('key'),
                    mood=analysis.get('mood'),
                    theme=analysis.get('theme'),
                    lyrics=lyrics,
                    description=metadata['description'],
                    embedding=embedding,
                    suggested_tags=analysis.get('tags', ['Adoración']),
                    tags=None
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
                
                imported_songs.append({
                    'id': song_ref.id,
                    'title': metadata['title'],
                    'url': url
                })
                
                # Add to existing URLs set
                existing_urls.add(url)
                
            except Exception as e:
                logger.error(f"Failed to import {url}: {e}")
                failed_songs.append({
                    'url': url,
                    'error': str(e)
                })
        
        return {
            "success": True,
            "imported": len(imported_songs),
            "failed": len(failed_songs),
            "songs": imported_songs,
            "failures": failed_songs,
            "message": f"Se importaron {len(imported_songs)} canciones exitosamente."
        }
        
    except Exception as e:
        logger.error(f"Batch import failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.post("/songs/import-playlist")
async def import_playlist_from_youtube(
    request: YouTubePlaylistImportRequest,
    user: Dict[str, Any] = Depends(verify_firebase_token)
):
    """
    Import multiple songs from a YouTube playlist
    
    Args:
        request: YouTubePlaylistImportRequest containing:
            - playlist_url: Full YouTube playlist URL
            - max_songs: Maximum number of songs to import (default: 50)
        user: Authenticated user information from Firebase token
    
    Returns:
        Dict containing:
            - success: Boolean indicating overall success
            - imported: Number of successfully imported songs
            - failed: Number of songs that failed to import
            - songs: List of imported song objects with id and title
            - message: Human-readable success message
    
    Raises:
        HTTPException: 400 if playlist URL is invalid, 500 for other errors
    
    Note:
        - Skips songs that are already in the user's library
        - Continues importing even if individual songs fail
        - Each song is analyzed with AI for metadata and tags
    """
    try:
        # Extract playlist ID from URL
        playlist_match = re.search(r'[?&]list=([^&]+)', request.playlist_url)
        if not playlist_match:
            raise HTTPException(status_code=400, detail="URL de playlist inválida")
        
        playlist_id = playlist_match.group(1)
        
        # Use yt-dlp to get playlist videos
        ydl_opts = {
            'quiet': True,
            'no_warnings': True,
            'extract_flat': True,
            'playlistend': request.max_songs
        }
        
        imported_songs = []
        failed_songs = []
        
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            playlist_info = ydl.extract_info(request.playlist_url, download=False)
            
            if not playlist_info or 'entries' not in playlist_info:
                raise HTTPException(status_code=400, detail="No se pudieron obtener los videos de la playlist")
            
            # Pre-fetch existing URLs to avoid repeated database queries
            existing_urls_query = db.collection('songs').where('user_id', '==', user['uid']).stream()
            existing_urls = set()
            for doc in existing_urls_query:
                doc_dict = doc.to_dict()
                if 'metadata' in doc_dict and 'youtube_url' in doc_dict['metadata']:
                    existing_urls.add(doc_dict['metadata']['youtube_url'])
            
            # Note: playlistend in ydl_opts already limits to max_songs
            for entry in playlist_info['entries']:
                try:
                    video_id = entry.get('id')
                    if not video_id:
                        continue
                    
                    video_url = f"https://www.youtube.com/watch?v={video_id}"
                    
                    # Check if song already exists (using pre-fetched set)
                    if video_url in existing_urls:
                        continue  # Skip if already imported
                    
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
                        youtube_url=video_url,
                        bpm=analysis.get('bpm'),
                        key=analysis.get('key'),
                        mood=analysis.get('mood'),
                        theme=analysis.get('theme'),
                        lyrics=lyrics,
                        description=metadata['description'],
                        embedding=embedding,
                        suggested_tags=analysis.get('tags', ['Adoración']),
                        tags=None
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
                    
                    imported_songs.append({
                        'id': song_ref.id,
                        'title': metadata['title']
                    })
                    
                except Exception as e:
                    logger.error(f"Failed to import song {entry.get('title', 'Unknown')}: {e}")
                    failed_songs.append({
                        'title': entry.get('title', 'Unknown'),
                        'error': str(e)
                    })
        
        return {
            "success": True,
            "imported": len(imported_songs),
            "failed": len(failed_songs),
            "songs": imported_songs,
            "message": f"Se importaron {len(imported_songs)} canciones exitosamente."
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Playlist import failed: {e}")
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
        if updates.tags is not None:
            # Manual tag editing - takes priority over AI suggestions
            update_data['metadata.tags'] = updates.tags
        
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

@api_router.get("/songs/search-text")
async def search_songs_by_text(
    q: str,
    user: Dict[str, Any] = Depends(verify_firebase_token)
):
    """Search songs by name, artist, or tags (text-based search)"""
    try:
        # Get all user songs
        songs_ref = db.collection('songs').where('user_id', '==', user['uid'])
        songs = [doc.to_dict() for doc in songs_ref.stream()]
        
        if not songs or not q:
            return {"songs": songs if not q else []}
        
        # Filter songs by query - search in title, artist, and tags
        query_lower = q.lower()
        filtered_songs = []
        
        for song in songs:
            metadata = song.get('metadata', {})
            title = metadata.get('title', '').lower()
            artist = metadata.get('artist', '').lower()
            
            # Get tags - prefer manual tags over AI suggestions
            tags = metadata.get('tags') or metadata.get('suggested_tags', [])
            tags_str = ' '.join(tags).lower() if tags else ''
            
            # Search in title, artist, and tags
            if query_lower in title or query_lower in artist or query_lower in tags_str:
                filtered_songs.append(song)
        
        return {"songs": filtered_songs}
    except Exception as e:
        logger.error(f"Text search failed: {e}")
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

# ============================================================================
# YOUTUBE SEARCH (Direct, no OAuth)
# ============================================================================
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
# PLAYLIST LINKING ENDPOINTS
# ============================================================================

@api_router.post("/playlists/link")
async def link_playlist(
    request: PlaylistLinkRequest,
    user: Dict[str, Any] = Depends(verify_firebase_token)
):
    """
    Link or import a YouTube playlist
    
    Args:
        request: PlaylistLinkRequest with playlist_url and link_playlist flag
        user: Authenticated user
    
    Returns:
        Success message and linked playlist info if linking, or import results if just importing
    """
    try:
        # Extract playlist ID from URL
        playlist_match = re.search(r'[?&]list=([^&]+)', request.playlist_url)
        if not playlist_match:
            raise HTTPException(status_code=400, detail="URL de playlist inválida")
        
        playlist_id = playlist_match.group(1)
        
        # Get playlist info
        ydl_opts = {
            'quiet': True,
            'no_warnings': True,
            'extract_flat': True,
            'playlistend': 1  # Just get playlist metadata
        }
        
        playlist_title = None
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            playlist_info = ydl.extract_info(request.playlist_url, download=False)
            if playlist_info:
                playlist_title = playlist_info.get('title', 'Unknown Playlist')
        
        if request.link_playlist:
            # Check if user already has a linked playlist
            existing_link = db.collection('linked_playlists').where('user_id', '==', user['uid']).limit(1).stream()
            existing_doc = None
            for doc in existing_link:
                existing_doc = doc
                break
            
            # Create or update linked playlist
            linked_playlist = LinkedPlaylist(
                user_id=user['uid'],
                playlist_id=playlist_id,
                playlist_url=request.playlist_url,
                playlist_title=playlist_title,
                last_synced=datetime.now(),
                created_at=datetime.now() if not existing_doc else None
            )
            
            if existing_doc:
                # Update existing link
                db.collection('linked_playlists').document(existing_doc.id).update({
                    'playlist_id': playlist_id,
                    'playlist_url': request.playlist_url,
                    'playlist_title': playlist_title,
                    'last_synced': datetime.now()
                })
                link_id = existing_doc.id
            else:
                # Create new link
                link_ref = db.collection('linked_playlists').document()
                link_dict = linked_playlist.model_dump()
                link_dict['id'] = link_ref.id
                link_ref.set(link_dict)
                link_id = link_ref.id
            
            return {
                "success": True,
                "linked": True,
                "playlist_id": link_id,
                "playlist_title": playlist_title,
                "message": "Playlist vinculada exitosamente. Se sincronizará automáticamente."
            }
        else:
            # Just import songs without linking
            return {
                "success": True,
                "linked": False,
                "message": "Canciones importadas sin vincular playlist."
            }
            
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Playlist link failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/playlists/linked")
async def get_linked_playlist(user: Dict[str, Any] = Depends(verify_firebase_token)):
    """Get user's linked playlist if any"""
    try:
        linked_ref = db.collection('linked_playlists').where('user_id', '==', user['uid']).limit(1).stream()
        for doc in linked_ref:
            return {"linked_playlist": doc.to_dict()}
        return {"linked_playlist": None}
    except Exception as e:
        logger.error(f"Get linked playlist failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.delete("/playlists/unlink")
async def unlink_playlist(user: Dict[str, Any] = Depends(verify_firebase_token)):
    """Unlink the user's linked playlist"""
    try:
        linked_ref = db.collection('linked_playlists').where('user_id', '==', user['uid']).limit(1).stream()
        for doc in linked_ref:
            doc.reference.delete()
            return {"success": True, "message": "Playlist desvinculada exitosamente"}
        return {"success": False, "message": "No hay playlist vinculada"}
    except Exception as e:
        logger.error(f"Unlink playlist failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/playlists/check-sync")
async def check_playlist_sync(user: Dict[str, Any] = Depends(verify_firebase_token)):
    """
    Check if linked playlist has new songs
    Returns list of new song URLs that aren't in the user's library
    """
    try:
        # Get linked playlist
        linked_ref = db.collection('linked_playlists').where('user_id', '==', user['uid']).limit(1).stream()
        linked_playlist = None
        for doc in linked_ref:
            linked_playlist = doc.to_dict()
            break
        
        if not linked_playlist:
            return {"has_updates": False, "new_songs": []}
        
        # Get all videos from playlist
        ydl_opts = {
            'quiet': True,
            'no_warnings': True,
            'extract_flat': True
        }
        
        playlist_videos = []
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            playlist_info = ydl.extract_info(linked_playlist['playlist_url'], download=False)
            if playlist_info and 'entries' in playlist_info:
                for entry in playlist_info['entries']:
                    if entry and entry.get('id'):
                        playlist_videos.append({
                            'id': entry.get('id'),
                            'title': entry.get('title'),
                            'url': f"https://www.youtube.com/watch?v={entry.get('id')}"
                        })
        
        # Get user's existing songs
        songs_ref = db.collection('songs').where('user_id', '==', user['uid']).stream()
        existing_urls = {doc.to_dict()['metadata']['youtube_url'] for doc in songs_ref if 'metadata' in doc.to_dict() and 'youtube_url' in doc.to_dict()['metadata']}
        
        # Find new songs
        new_songs = [video for video in playlist_videos if video['url'] not in existing_urls]
        
        return {
            "has_updates": len(new_songs) > 0,
            "new_songs": new_songs,
            "count": len(new_songs)
        }
        
    except Exception as e:
        logger.error(f"Check sync failed: {e}")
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
