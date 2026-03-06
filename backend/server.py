from fastapi import FastAPI, APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.responses import RedirectResponse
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
from llm_wrapper import LlmChat, UserMessage
import json
import re
from youtube_transcript_api import YouTubeTranscriptApi
import yt_dlp
import numpy as np
from sklearn.metrics.pairwise import cosine_similarity

# Google OAuth and YouTube API
from google.oauth2.credentials import Credentials
from google_auth_oauthlib.flow import Flow
from googleapiclient.discovery import build
from google.auth.transport.requests import Request

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# Initialize Firebase Admin (with protection against multiple initializations)
try:
    firebase_app = firebase_admin.get_app()
except ValueError:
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
# BATCH PROCESSING CONFIGURATION
# ============================================================================

# Parallel processing settings (optimized for Gemini Free tier: 15 RPM)
BATCH_SIZE = 3  # Process 3 songs simultaneously per batch
DELAY_BETWEEN_BATCHES = 5  # 5 seconds between batches (~9 RPM = 60% of limit)
# This gives us: 55 songs in ~6 minutes vs ~20 minutes sequential

# ============================================================================
# IMPORT PROGRESS TRACKING
# ============================================================================

# In-memory cache for tracking import progress
# Structure: { user_id: { 'current': int, 'total': int, 'current_song': str, 'processed_songs': list } }
import_progress_cache = {}

# ============================================================================
# YOUTUBE OAUTH CONFIGURATION
# ============================================================================

# OAuth 2.0 configuration for YouTube
YOUTUBE_SCOPES = ['https://www.googleapis.com/auth/youtube.readonly']
YOUTUBE_CLIENT_CONFIG = {
    "web": {
        "client_id": os.getenv('YOUTUBE_CLIENT_ID'),
        "client_secret": os.getenv('YOUTUBE_CLIENT_SECRET'),
        "redirect_uris": [os.getenv('YOUTUBE_REDIRECT_URI')],
        "auth_uri": "https://accounts.google.com/o/oauth2/auth",
        "token_uri": "https://oauth2.googleapis.com/token"
    }
}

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
    tags: Optional[List[str]] = None  # Manual tag editing (user's additional tags)
    suggested_tags: Optional[List[str]] = None  # AI tags (user can remove incorrect ones)

class ThemeSearchRequest(BaseModel):
    theme: str
    limit: int = 10

class YouTubeCodeExchangeRequest(BaseModel):
    code: str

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

# YouTube OAuth Helper Functions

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

async def fetch_playlist_with_oauth(playlist_url: str, user_id: str, max_songs: int = 50) -> List[Dict[str, Any]]:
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
    api_key = os.getenv('YOUTUBE_API_KEY')
    if api_key:
        try:
            import httpx
            url = "https://www.googleapis.com/youtube/v3/videos"
            params = {
                'part': 'snippet,contentDetails',
                'id': video_id,
                'key': api_key,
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
        from youtube_transcript_api import YouTubeTranscriptApi
        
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

async def analyze_song_with_ai(title: str, lyrics: str, description: str) -> Dict[str, Any]:
    """Use Gemini AI to analyze song and suggest metadata with detailed description"""
    
    # Retry logic for rate limiting
    max_retries = 3
    retry_delay = 2  # seconds
    
    for attempt in range(max_retries):
        try:
            # Add delay between attempts to avoid rate limiting
            if attempt > 0:
                wait_time = retry_delay * (2 ** attempt)  # Exponential backoff
                logger.info(f"⏳ Waiting {wait_time}s before retry {attempt + 1}/{max_retries}...")
                await asyncio.sleep(wait_time)
            
            llm = LlmChat(
                api_key=os.getenv('EMERGENT_LLM_KEY'),
                session_id=f"song_analysis_{datetime.now().timestamp()}",
                system_message="Eres un experto en música de adoración cristiana y teología. Analiza canciones proporcionando información detallada y precisa."
            )
            llm.with_model("gemini", "gemini-1.5-flash")
            
            # Combine available text
            text_content = f"Título: {title}\n\nLetra:\n{lyrics}\n\nDescripción del video:\n{description}"
            
            # Analysis attempt {attempt + 1}/{max_retries}
            
            # Extended tags for better categorization
            base_tags = [
                "Adoración", "Alabanza", "Espíritu Santo", "Santidad", "Fidelidad",
                "Cena del Señor", "Gratitud", "Fortaleza", "Arrepentimiento",
                "Salvación", "Gracia", "Amor de Dios", "Fe", "Esperanza",
                "Restauración", "Misericordia", "Gloria", "Poder de Dios",
                "Intimidad con Dios", "Guerra Espiritual", "Avivamiento",
                "Consagración", "Rendición", "Testimonio", "Pascua"
            ]
            
            prompt = f"""Analiza esta canción de adoración cristiana en detalle:

{text_content}

Proporciona tu análisis como un objeto JSON con estos campos:

- song_description: Una descripción detallada en español (2-3 oraciones) explicando de qué trata la canción, su mensaje principal, qué dice sobre Dios, y el propósito de adoración que cumple
- bpm: pulsaciones por minuto estimadas (número entero entre 60-180). Sé MUY preciso:
  * Canciones LENTAS/ÍNTIMAS (adoración suave, contemplativa, momentos de intimidad): 60-90 BPM
  * Canciones MEDIAS (alabanza moderada): 91-110 BPM  
  * Canciones RÁPIDAS/ENERGÉTICAS (alabanza festiva, celebración): 111-180 BPM
  * IMPORTANTE: Si la canción es claramente lenta, íntima o suave, NO asignes BPM mayor a 90
- key: tonalidad musical en la que se toca ORIGINALMENTE la canción en el video. Formato: usar notación anglosajona con bemoles y sostenidos: "C", "C#", "Db", "D", "D#", "Eb", "E", "F", "F#", "Gb", "G", "G#", "Ab", "A", "A#", "Bb", "B". También puede incluir menor: "Am", "Em", "Dm", etc. Sé preciso al identificar el tono original.
- mood: OBLIGATORIO usar uno de estos: "Fast/High-Energy" (canción rápida/enérgica, BPM > 110) o "Slow/Intimate" (canción lenta/íntima, BPM < 91). IMPORTANTE: Esto es INDEPENDIENTE del contenido teológico, se refiere solo al ritmo/energía de la canción.
- theme: tema teológico principal en español, máximo 5 palabras (ej: "Santidad y gloria de Dios", "Gracia redentora", "Intimidad en adoración")
- theme_keywords: lista de 4-6 palabras clave teológicas en español que describen el contenido
- tags: lista de MÍNIMO 3 y MÁXIMO 6 etiquetas que categoricen el CONTENIDO TEOLÓGICO/TEMÁTICO de la canción (no el ritmo). Escoge EXACTAMENTE de esta lista las que mejor describan el mensaje y propósito de la canción: {', '.join(base_tags)}

REGLAS IMPORTANTES:
1. "song_description" DEBE ser detallada, específica y en español (2-3 oraciones)
2. "mood" se refiere SOLO al ritmo/energía: "Fast/High-Energy" o "Slow/Intimate"
3. "bpm" DEBE ser realista: canciones lentas/íntimas = 60-90, medias = 91-110, rápidas = 111-180
4. "tags" (MÍNIMO 3) se refieren al CONTENIDO TEOLÓGICO, no al ritmo. Ejemplos:
   - Canción rápida sobre gracia = mood: "Fast/High-Energy", bpm: 130, tags: ["Gracia", "Salvación", "Gratitud"]
   - Canción lenta sobre guerra espiritual = mood: "Slow/Intimate", bpm: 75, tags: ["Guerra Espiritual", "Poder de Dios", "Fe"]
5. "tags" DEBEN ser EXACTAMENTE de la lista proporcionada (sin modificaciones)
6. SIEMPRE incluye al menos 3 tags relevantes

Responde ÚNICAMENTE con JSON válido, sin texto adicional."""
            
            message = UserMessage(text=prompt)
            response = await llm.send_message(message)
            
            # Extract JSON from response (more flexible regex)
            json_match = re.search(r'\{[\s\S]*\}', response)
            if not json_match:
                logger.error(f"❌ No JSON found in AI response!")
                logger.error(f"Full response: {response[:500]}")
                if attempt < max_retries - 1:
                    continue  # Retry
                # Last attempt, return defaults
                return {
                    'song_description': f'Canción de adoración titulada "{title}". Análisis detallado no disponible.',
                    'bpm': 90,
                    'key': 'C',
                    'mood': 'Slow/Intimate',
                    'theme': 'Adoración y alabanza',
                    'theme_keywords': ['adoración', 'alabanza', 'Dios'],
                    'tags': ['Adoración', 'Alabanza', 'Fe'],
                    'ai_analysis_failed': True
                }
            
            try:
                json_str = json_match.group(0)
                analysis = json.loads(json_str)
                
                # Ensure mood is one of the two valid values
                if analysis.get('mood') not in ['Fast/High-Energy', 'Slow/Intimate']:
                    # Auto-correct based on BPM if available
                    if analysis.get('bpm'):
                        analysis['mood'] = 'Fast/High-Energy' if analysis['bpm'] >= 115 else 'Slow/Intimate'
                    else:
                        analysis['mood'] = 'Slow/Intimate'  # Default to slow
                
                # Trust the AI's BPM analysis - no forced corrections
                # The AI prompt is now very specific about tempo detection
                
                # Ensure at least 3 tags are provided
                tags = analysis.get('tags', [])
                if not isinstance(tags, list):
                    tags = []
                
                # Filter to only valid tags from base_tags list
                valid_tags = [tag for tag in tags if tag in base_tags]
                
                # If less than 3 valid tags, add defaults
                if len(valid_tags) < 3:
                    default_tags = ['Adoración', 'Alabanza', 'Fe']
                    for tag in default_tags:
                        if tag not in valid_tags:
                            valid_tags.append(tag)
                        if len(valid_tags) >= 3:
                            break
                
                analysis['tags'] = valid_tags[:6]  # Max 6 tags
                analysis['ai_analysis_failed'] = False  # Flag: análisis exitoso
                
                return analysis
            
            except json.JSONDecodeError as json_err:
                logger.error(f"❌ Could not parse AI JSON response: {json_err}")
                logger.error(f"Raw response: {response[:500]}")
                if attempt < max_retries - 1:
                    continue  # Retry
                # Last attempt, return defaults
                return {
                    'song_description': f'Canción de adoración titulada "{title}". Análisis detallado no disponible.',
                    'bpm': 90,
                    'key': 'C',
                    'mood': 'Slow/Intimate',
                    'theme': 'Adoración y alabanza',
                    'theme_keywords': ['adoración', 'alabanza', 'Dios'],
                    'tags': ['Adoración', 'Alabanza', 'Fe'],
                    'ai_analysis_failed': True
                }
        
        except Exception as e:
            error_message = str(e).lower()
            
            # Check if it's a rate limit error
            if '429' in error_message or 'too many requests' in error_message or 'rate limit' in error_message or 'quota' in error_message:
                if attempt < max_retries - 1:
                    continue  # Retry with backoff
                else:
                    logger.error(f"❌ Rate limit exceeded after {max_retries} attempts")
            else:
                logger.error(f"❌ AI analysis failed: {e}")
            
            # Return defaults only on last attempt
            if attempt == max_retries - 1:
                return {
                    'song_description': f'Canción de adoración titulada "{title}". Error en el análisis automático.',
                    'bpm': 90,
                    'key': 'C',
                    'mood': 'Slow/Intimate',
                    'theme': 'Adoración',
                    'theme_keywords': ['adoración'],
                    'tags': ['Adoración', 'Alabanza', 'Fe'],
                    'ai_analysis_failed': True
                }
    
    # If we get here, all retries failed
    return {
        'song_description': f'Canción de adoración titulada "{title}". Error en el análisis automático.',
        'bpm': 90,
        'key': 'C',
        'mood': 'Slow/Intimate',
        'theme': 'Adoración',
        'theme_keywords': ['adoración'],
        'tags': ['Adoración', 'Alabanza', 'Fe'],
        'ai_analysis_failed': True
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
# SHARED ANALYSIS CACHE SYSTEM
# ============================================================================

def normalize_youtube_url(video_id: str) -> str:
    return f"https://www.youtube.com/watch?v={video_id}"

async def get_shared_analysis(video_id: str, youtube_url: str) -> Optional[Dict[str, Any]]:
    """
    Check if an analysis already exists for this YouTube URL in the shared cache
    
    Args:
        youtube_url: The YouTube URL to look up
    
    Returns:
        The cached analysis dict if found, None otherwise
    """
    try:
        # Query shared_analyses collection by video_id first (most reliable)
        docs = db.collection('shared_analyses').where('video_id', '==', video_id).limit(1).stream()
        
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
        fallback_docs = db.collection('shared_analyses').where('youtube_url', '==', youtube_url).limit(1).stream()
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

async def save_shared_analysis(youtube_url: str, video_id: str, title: str, artist: str,
                               description: str, duration: int, lyrics: str,
                               analysis: Dict[str, Any], embedding: List[float]) -> bool:
    """
    Save a new analysis to the shared cache
    
    Args:
        youtube_url: The YouTube URL
        video_id: The YouTube video ID
        title: Song title
        artist: Song artist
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
            db.collection('songs').where('metadata.youtube_url', '==', youtube_url).limit(1),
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

async def process_single_song(
    url: str,
    user_id: str,
    existing_urls: set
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
            tags=None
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
            'ai_failed': result['analysis'].get('ai_analysis_failed', False)  # Track AI failures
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
    existing_urls: set,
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
    ai_failures = 0  # Track songs where AI analysis failed
    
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
        'ai_failures': ai_failures  # Include in response
    }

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
            cached_title = cached_analysis.get('title', 'Unknown')
            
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
        
        # Check ffmpeg availability
        ffmpeg_ok = False
        ffmpeg_version = None
        try:
            import subprocess
            result = subprocess.run(['ffmpeg', '-version'], 
                                  capture_output=True, 
                                  text=True, 
                                  timeout=5)
            if result.returncode == 0:
                ffmpeg_ok = True
                ffmpeg_version = result.stdout.split('\n')[0] if result.stdout else 'installed'
        except Exception as e:
            ffmpeg_version = f"Error: {str(e)}"
        
        # Check yt-dlp functionality
        ytdlp_ok = False
        ytdlp_error = None
        try:
            # Quick test with a known short video
            test_result = await fetch_youtube_metadata('dQw4w9WgXcQ')
            ytdlp_ok = test_result.get('title') != 'Unknown'
            if not ytdlp_ok:
                ytdlp_error = "yt-dlp returned Unknown (likely ffmpeg missing)"
        except Exception as e:
            ytdlp_error = str(e)
        
        status = "healthy" if (firebase_ok and firestore_ok and gemini_ok and ffmpeg_ok and ytdlp_ok) else "degraded"
        
        return {
            "status": status,
            "firebase": firebase_ok,
            "firestore": firestore_ok,
            "gemini": gemini_ok,
            "ffmpeg": ffmpeg_ok,
            "ffmpeg_version": ffmpeg_version,
            "ytdlp": ytdlp_ok,
            "ytdlp_error": ytdlp_error,
            "message": "All services operational" if status == "healthy" else "Some services degraded"
        }
    except Exception as e:
        return {
            "status": "unhealthy",
            "error": str(e)
        }

# ============================================================================
# YOUTUBE OAUTH ENDPOINTS
# ============================================================================

@api_router.get("/auth/youtube/authorize")
async def youtube_authorize(user: Dict[str, Any] = Depends(verify_firebase_token)):
    """Initiate YouTube OAuth flow"""
    try:
        flow = Flow.from_client_config(
            YOUTUBE_CLIENT_CONFIG,
            scopes=YOUTUBE_SCOPES,
            redirect_uri=YOUTUBE_CLIENT_CONFIG['web']['redirect_uris'][0]
        )
        
        # Generate authorization URL with state parameter (user ID)
        authorization_url, state = flow.authorization_url(
            access_type='offline',
            include_granted_scopes='true',
            state=user['uid']  # Store user ID in state for callback
        )
        
        return {
            "authorization_url": authorization_url,
            "message": "Redirige al usuario a esta URL para autorizar"
        }
    except Exception as e:
        logger.error(f"OAuth authorization failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/auth/youtube/callback")
async def youtube_callback(code: str, state: str):
    """Handle YouTube OAuth callback"""
    try:
        flow = Flow.from_client_config(
            YOUTUBE_CLIENT_CONFIG,
            scopes=YOUTUBE_SCOPES,
            redirect_uri=YOUTUBE_CLIENT_CONFIG['web']['redirect_uris'][0]
        )
        
        # Exchange authorization code for credentials
        flow.fetch_token(code=code)
        credentials = flow.credentials
        
        # Save tokens to Firestore (state contains user_id)
        user_id = state
        await save_youtube_oauth_token(user_id, {
            'token': credentials.token,
            'refresh_token': credentials.refresh_token,
            'token_expiry': credentials.expiry.isoformat() if credentials.expiry else None,
            'scopes': credentials.scopes
        })
        
        # Redirect to frontend success page
        return RedirectResponse(
            url=f"exp://localhost:8081?youtube_auth=success",
            status_code=302
        )
    except Exception as e:
        logger.error(f"OAuth callback failed: {e}")
        return RedirectResponse(
            url=f"exp://localhost:8081?youtube_auth=error&message={str(e)}",
            status_code=302
        )

@api_router.get("/auth/youtube/status")
async def youtube_auth_status(user: Dict[str, Any] = Depends(verify_firebase_token)):
    """Check if user has valid YouTube OAuth token"""
    try:
        token_data = await get_youtube_oauth_token(user['uid'])
        if not token_data:
            return {
                "authenticated": False,
                "message": "No has autorizado el acceso a YouTube"
            }
        
        # Try to refresh/verify token
        creds = await refresh_youtube_token(user['uid'])
        if not creds:
            return {
                "authenticated": False,
                "message": "Token expirado o inválido. Autoriza de nuevo."
            }
        
        return {
            "authenticated": True,
            "message": "Autenticado con YouTube",
            "expires_at": token_data.get('token_expiry')
        }
    except Exception as e:
        logger.error(f"Failed to check YouTube auth status: {e}")
        return {
            "authenticated": False,
            "message": "Error al verificar autenticación"
        }

@api_router.delete("/auth/youtube/revoke")
async def youtube_revoke(user: Dict[str, Any] = Depends(verify_firebase_token)):
    """Revoke YouTube OAuth token"""
    try:
        token_ref = db.collection('youtube_tokens').document(user['uid'])
        token_ref.delete()
        return {
            "success": True,
            "message": "Autorización de YouTube revocada exitosamente"
        }
    except Exception as e:
        logger.error(f"Failed to revoke YouTube auth: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.post("/auth/youtube/exchange")
async def youtube_exchange_code(
    request: YouTubeCodeExchangeRequest,
    user: Dict[str, Any] = Depends(verify_firebase_token)
):
    """Exchange authorization code for tokens (called by mobile app after deep link)"""
    try:
        flow = Flow.from_client_config(
            YOUTUBE_CLIENT_CONFIG,
            scopes=YOUTUBE_SCOPES,
            redirect_uri=YOUTUBE_CLIENT_CONFIG['web']['redirect_uris'][0]
        )
        
        # Exchange authorization code for credentials
        flow.fetch_token(code=request.code)
        credentials = flow.credentials
        
        # Save tokens to Firestore
        await save_youtube_oauth_token(user['uid'], {
            'token': credentials.token,
            'refresh_token': credentials.refresh_token,
            'token_expiry': credentials.expiry.isoformat() if credentials.expiry else None,
            'scopes': credentials.scopes
        })
        
        return {
            "success": True,
            "message": "YouTube autorizado exitosamente"
        }
    except Exception as e:
        logger.error(f"Token exchange failed: {e}")
        raise HTTPException(status_code=500, detail=f"Error al intercambiar código: {str(e)}")

# ============================================================================
# SONGS ENDPOINTS
# ============================================================================

@api_router.post("/songs/import")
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

@api_router.post("/songs/import-batch")
async def import_songs_batch(
    urls: List[str],
    user: Dict[str, Any] = Depends(verify_firebase_token)
):
    """
    Import multiple songs from YouTube URLs in batch with parallel processing.
    
    Args:
        urls: List of YouTube URLs to import
        user: Authenticated user
    
    Returns:
        Results with imported songs and any failures
    
    Note:
        Songs are processed in parallel batches of {BATCH_SIZE} with {DELAY_BETWEEN_BATCHES}s
        delay between batches to respect API rate limits.
    """
    try:
        # Pre-fetch existing URLs to avoid duplicates
        existing_urls_query = db.collection('songs').where('user_id', '==', user['uid']).stream()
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
        
        logger.info(f"📊 Batch import stats: {cache_hits} from cache, {new_analyses} new analyses ({new_analyses} prompts used)")
        
        # Build message with AI failure warning if needed
        message = f"Se importaron {len(imported_songs)} canciones exitosamente. {cache_hits} reutilizadas del cache, {new_analyses} analizadas nuevas."
        if ai_failures > 0:
            message += f" ⚠️ {ai_failures} canciones importadas con análisis por defecto (revisar logs)."
        
        return {
            "success": True,
            "imported": len(imported_songs),
            "failed": len(failed_songs),
            "cache_hits": cache_hits,
            "new_analyses": new_analyses,
            "ai_failures": ai_failures,  # New field
            "songs": imported_songs,
            "failures": failed_songs,
            "message": message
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
        
        imported_songs = []
        failed_songs = []
        playlist_videos = []
        used_oauth = False
        
        # Try OAuth first if user is authenticated with YouTube
        try:
            logger.info(f"Attempting to fetch playlist {playlist_id} with OAuth...")
            playlist_videos = await fetch_playlist_with_oauth(request.playlist_url, user['uid'], request.max_songs)
            used_oauth = True
            logger.info(f"Successfully fetched {len(playlist_videos)} videos with OAuth")
        except HTTPException as e:
            # User not authenticated with YouTube, try public access
            logger.info(f"OAuth not available ({e.detail}), trying public access...")
            pass
        except Exception as e:
            logger.warning(f"OAuth fetch failed ({str(e)}), falling back to public access...")
        
        # If OAuth failed or user not authenticated, try yt-dlp (public/unlisted playlists)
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
                    
                    if not playlist_info or 'entries' not in playlist_info:
                        raise HTTPException(
                            status_code=400, 
                            detail="No se pudieron obtener los videos de la playlist. Si es privada, autoriza tu cuenta de YouTube primero."
                        )
                    
                    # Check if playlist is empty
                    if not playlist_info['entries'] or len(playlist_info['entries']) == 0:
                        raise HTTPException(
                            status_code=400,
                            detail="La playlist está vacía o no se pudo acceder. Si es privada, autoriza tu cuenta de YouTube."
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
                        detail="La playlist es privada. Por favor, autoriza tu cuenta de YouTube en la app para acceder a playlists privadas."
                    )
                else:
                    raise HTTPException(
                        status_code=400,
                        detail=f"Error al acceder a la playlist: {str(e)}. Verifica que el enlace sea correcto."
                    )
            except HTTPException:
                raise
            except Exception as e:
                logger.error(f"Error extracting playlist: {e}")
                raise HTTPException(
                    status_code=500,
                    detail="Error al procesar la playlist. Si es privada, autoriza tu cuenta de YouTube."
                )
        
        # Pre-fetch existing URLs to avoid repeated database queries
        existing_urls_query = db.collection('songs').where('user_id', '==', user['uid']).stream()
        existing_urls = set()
        for doc in existing_urls_query:
            doc_dict = doc.to_dict()
            if 'metadata' in doc_dict and 'youtube_url' in doc_dict['metadata']:
                existing_urls.add(doc_dict['metadata']['youtube_url'])
        
        # Extract just the URLs from playlist videos
        video_urls = [video['url'] for video in playlist_videos]
        
        logger.info(f"🚀 Starting playlist import of {len(video_urls)} songs (batches of {BATCH_SIZE})...")
        
        # Process songs in parallel batches
        results = await process_songs_in_batches(video_urls, user['uid'], existing_urls)
        
        imported_songs = results['imported_songs']
        failed_songs_from_batch = results['failed_songs']
        cache_hits = results['cache_hits']
        new_analyses = results['new_analyses']
        ai_failures = results.get('ai_failures', 0)
        
        # Format failed songs for playlist response (match expected format)
        failed_songs = []
        for failed in failed_songs_from_batch:
            # Try to find the original video title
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
        
        logger.info(f"📊 Playlist import stats: {cache_hits} from cache, {new_analyses} new analyses ({new_analyses} prompts used)")
        
        # Build message with AI failure warning if needed
        message = f"Se importaron {len(imported_songs)} canciones exitosamente. {cache_hits} reutilizadas del cache, {new_analyses} analizadas nuevas."
        if ai_failures > 0:
            message += f" ⚠️ {ai_failures} canciones con análisis por defecto."
        
        return {
            "success": True,
            "imported": len(imported_songs),
            "failed": len(failed_songs),
            "cache_hits": cache_hits,
            "new_analyses": new_analyses,
            "ai_failures": ai_failures,  # New field
            "failed_songs": failed_songs,  # Lista de videos que fallaron
            "songs": imported_songs,
            "message": message
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Playlist import failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/songs/import-progress")
async def get_import_progress(
    user: Dict[str, Any] = Depends(verify_firebase_token)
):
    """
    Get the current import progress for the authenticated user
    
    Returns:
        Dict with current, total, current_song, processed_songs, status
    """
    try:
        user_id = user['uid']
        
        # Check if user has an active import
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
            "processed_songs": progress.get('processed_songs', [])[-10:],  # Last 10 songs
            "status": progress.get('status', 'processing')  # 'processing' or 'completed'
        }
        
    except Exception as e:
        logger.error(f"Error getting import progress: {e}")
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
        
        # Auto-adjust BPM when mood changes (if BPM not manually changed)
        current_mood = song_data.get('metadata', {}).get('mood')
        current_bpm = song_data.get('metadata', {}).get('bpm', 90)
        
        # Check if BPM was actually changed by user (not just sent with same value)
        bpm_manually_changed = updates.bpm is not None and updates.bpm != current_bpm
        
        if updates.mood is not None and updates.mood != current_mood and not bpm_manually_changed:
            # Mood changed but BPM not manually changed - auto-adjust
            if current_mood == 'Fast/High-Energy' and updates.mood == 'Slow/Intimate':
                # Fast → Slow: divide by 2, round up if odd
                new_bpm = current_bpm // 2
                if current_bpm % 2 != 0:  # If odd, round up
                    new_bpm += 1
                update_data['metadata.bpm'] = new_bpm
                logger.info(f"Auto-adjusted BPM {current_bpm} → {new_bpm} (Fast→Slow)")
            elif current_mood == 'Slow/Intimate' and updates.mood == 'Fast/High-Energy':
                # Slow → Fast: multiply by 2
                new_bpm = current_bpm * 2
                update_data['metadata.bpm'] = new_bpm
                logger.info(f"Auto-adjusted BPM {current_bpm} → {new_bpm} (Slow→Fast)")
            update_data['metadata.mood'] = updates.mood
        else:
            # Normal updates - manual changes respected
            if updates.bpm is not None and updates.bpm != current_bpm:
                update_data['metadata.bpm'] = updates.bpm
            if updates.mood is not None:
                update_data['metadata.mood'] = updates.mood
        
        if updates.key is not None:
            update_data['metadata.key'] = updates.key
        if updates.theme is not None:
            update_data['metadata.theme'] = updates.theme
        if updates.tags is not None:
            # Manual tag editing - user's additional tags
            update_data['metadata.tags'] = updates.tags
        if updates.suggested_tags is not None:
            # Allow user to remove AI tags that are incorrect
            update_data['metadata.suggested_tags'] = updates.suggested_tags
        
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
        query_lower = q.lower().strip()
        filtered_songs = []
        
        # Check if it's a single word query (potential exact tag match)
        is_single_word = ' ' not in query_lower
        
        for song in songs:
            metadata = song.get('metadata', {})
            title = metadata.get('title', '').lower()
            artist = metadata.get('artist', '').lower()
            
            # Get tags - prefer manual tags over AI suggestions
            tags = metadata.get('tags') or metadata.get('suggested_tags', [])
            tags_lower = [tag.lower() for tag in tags] if tags else []
            
            # If single word query, prioritize exact tag match
            if is_single_word and query_lower in tags_lower:
                filtered_songs.append(song)
            # Otherwise search in all fields
            elif query_lower in title or query_lower in artist or any(query_lower in tag for tag in tags_lower):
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
# YOUTUBE SEARCH
# ============================================================================
@api_router.get("/youtube/search")
async def search_youtube(
    query: str, 
    max_results: int = 20,
    user: Dict[str, Any] = Depends(verify_firebase_token)
):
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
        logger.info(f"Link playlist request - URL: {request.playlist_url}, Link: {request.link_playlist}")
        # Extract playlist ID from URL
        playlist_match = re.search(r'[?&]list=([^&]+)', request.playlist_url)
        if not playlist_match:
            raise HTTPException(status_code=400, detail="URL de playlist inválida")
        
        playlist_id = playlist_match.group(1)
        
        # Get playlist info - try OAuth first, then yt-dlp
        playlist_title = None
        used_oauth = False
        
        # Try OAuth first
        try:
            logger.info(f"Attempting to access playlist {playlist_id} with OAuth...")
            playlist_videos = await fetch_playlist_with_oauth(request.playlist_url, user['uid'], max_songs=1)
            if playlist_videos:
                # Get playlist title from YouTube API
                youtube = await get_youtube_service(user['uid'])
                playlist_response = youtube.playlists().list(
                    part='snippet',
                    id=playlist_id
                ).execute()
                
                if 'items' in playlist_response and len(playlist_response['items']) > 0:
                    playlist_title = playlist_response['items'][0]['snippet']['title']
                    used_oauth = True
                    logger.info(f"Successfully accessed playlist '{playlist_title}' with OAuth")
        except HTTPException as e:
            logger.info(f"OAuth not available ({e.detail}), trying public access...")
            pass
        except Exception as e:
            logger.warning(f"OAuth fetch failed ({str(e)}), falling back to public access...")
        
        # If OAuth failed, try yt-dlp (public/unlisted)
        if not playlist_title:
            ydl_opts = {
                'quiet': True,
                'no_warnings': True,
                'extract_flat': True,
                'playlistend': 1  # Just get playlist metadata
            }
            
            try:
                with yt_dlp.YoutubeDL(ydl_opts) as ydl:
                    playlist_info = ydl.extract_info(request.playlist_url, download=False)
                    if playlist_info:
                        playlist_title = playlist_info.get('title', 'Unknown Playlist')
                    else:
                        raise HTTPException(
                            status_code=400,
                            detail="No se pudo acceder a la playlist. Si es privada, autoriza tu cuenta de YouTube primero."
                        )
            except yt_dlp.utils.DownloadError as e:
                error_msg = str(e).lower()
                if 'private' in error_msg or 'unavailable' in error_msg or 'forbidden' in error_msg:
                    raise HTTPException(
                        status_code=403,
                        detail="La playlist es privada. Por favor, autoriza tu cuenta de YouTube en la app para acceder a playlists privadas."
                    )
                else:
                    raise HTTPException(
                        status_code=400,
                        detail=f"Error al acceder a la playlist: {str(e)}. Verifica que el enlace sea correcto."
                    )
        
        # Import songs from the playlist (regardless of linking or not)
        imported_songs = []
        failed_songs = []
        playlist_videos = []
        
        # Fetch playlist videos
        if used_oauth:
            # Use OAuth to fetch all videos
            playlist_videos = await fetch_playlist_with_oauth(request.playlist_url, user['uid'], max_songs=50)
        else:
            # Use yt-dlp for public/unlisted playlists
            ydl_opts = {
                'quiet': True,
                'no_warnings': True,
                'extract_flat': True,
                'playlistend': 50
            }
            
            with yt_dlp.YoutubeDL(ydl_opts) as ydl:
                playlist_info = ydl.extract_info(request.playlist_url, download=False)
                if playlist_info and 'entries' in playlist_info:
                    for entry in playlist_info['entries']:
                        if entry and entry.get('id'):
                            playlist_videos.append({
                                'id': entry.get('id'),
                                'title': entry.get('title', 'Unknown'),
                                'url': f"https://www.youtube.com/watch?v={entry.get('id')}"
                            })
        
        # Pre-fetch existing URLs to avoid duplicates
        existing_urls_query = db.collection('songs').where('user_id', '==', user['uid']).stream()
        existing_urls = set()
        for doc in existing_urls_query:
            doc_dict = doc.to_dict()
            if 'metadata' in doc_dict and 'youtube_url' in doc_dict['metadata']:
                existing_urls.add(doc_dict['metadata']['youtube_url'])
        
        # Import each song from playlist
        for video in playlist_videos:
            try:
                video_id = video['id']
                video_url = video['url']
                
                # Skip if already exists
                if video_url in existing_urls:
                    continue
                
                # Fetch metadata
                metadata = await fetch_youtube_metadata(video_id)
                
                # Fetch captions/lyrics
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
                    description=analysis.get('song_description', 'Canción de adoración'),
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
                
                # Add to existing URLs set
                existing_urls.add(video_url)
                
            except Exception as e:
                error_msg = str(e)
                logger.warning(f"⚠️ Skipping video '{video.get('title', 'Unknown')}' ({video_id}): {error_msg}")
                failed_songs.append({
                    'title': video.get('title', 'Unknown'),
                    'url': video_url,
                    'error': 'Video no disponible' if 'unavailable' in error_msg.lower() else 'Error al procesar'
                })
        
        # If linking, save playlist reference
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
                "imported": len(imported_songs),
                "failed": len(failed_songs),
                "failed_songs": failed_songs,  # Lista de videos que fallaron
                "playlist_id": link_id,
                "playlist_title": playlist_title,
                "message": f"Playlist vinculada. Se importaron {len(imported_songs)} canciones exitosamente."
            }
        else:
            # Just import songs without linking
            return {
                "success": True,
                "linked": False,
                "imported": len(imported_songs),
                "failed": len(failed_songs),
                "failed_songs": failed_songs,  # Lista de videos que fallaron
                "message": f"Se importaron {len(imported_songs)} canciones exitosamente."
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
        for i, song in enumerate(filtered_songs[:20]):  # Limit to 20 songs for prompt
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

Basándote en el tema del sermón y el tipo de bloque, sugiere MÍNIMO 5 canciones de la lista (si hay suficientes disponibles).
Responde ÚNICAMENTE en este formato JSON:
{{
  "suggestions": [1, 2, 3, 4, 5],
  "reasoning": "Breve explicación en español de por qué estas canciones son apropiadas"
}}

Donde los números son los índices de las canciones sugeridas (mínimo 5, máximo 8)."""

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
        
        # Fallback: return first 5 filtered songs (or all if less than 5)
        fallback_count = min(5, len(filtered_songs))
        return {
            "suggestions": filtered_songs[:fallback_count],
            "ai_message": f"Sugerencias basadas en el tipo de bloque ({request.block_type})",
            "source": "fallback"
        }
        
    except Exception as e:
        logger.error(f"AI suggestions failed: {e}")
        # Return fallback suggestions from library (minimum 5 if available)
        try:
            songs_ref = db.collection('songs').where('user_id', '==', user['uid'])
            all_songs = [doc.to_dict() for doc in songs_ref.stream()]
            fallback_count = min(5, len(all_songs))
            return {
                "suggestions": all_songs[:fallback_count],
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
async def get_youtube_ai_suggestions(
    request: YouTubeAISuggestionRequest,
    user: Dict[str, Any] = Depends(verify_firebase_token)
):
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

# ============================================================================
# SERVER STARTUP
# ============================================================================

if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv('PORT', 8000))
    host = os.getenv('HOST', '0.0.0.0')
    
    logger.info(f"🚀 Starting server on {host}:{port}")
    
    uvicorn.run(
        app,
        host=host,
        port=port,
        log_level="info"
    )
