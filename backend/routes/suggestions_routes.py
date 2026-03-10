"""
AI-powered suggestion routes
"""
import logging
import os
from typing import Dict, Any, List
from fastapi import APIRouter, HTTPException, Depends

from dependencies import verify_firebase_token
from models import AISuggestionRequest
from services.firebase_service import db
from google.cloud.firestore_v1 import FieldFilter
from llm_wrapper import LlmChat, UserMessage

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/suggestions", tags=["Suggestions"])


@router.post("/ai")
async def get_ai_suggestions(
    request: AISuggestionRequest,
    user: Dict[str, Any] = Depends(verify_firebase_token)
):
    """Get AI-powered song suggestions for a setlist"""
    try:
        logger.info(f"Getting AI suggestions for user {user['uid']}, theme={request.theme}, block={request.block_type}")
        
        # Fetch user's songs with complete data
        songs_ref = db.collection('songs').where(filter=FieldFilter('user_id', '==', user['uid'])).stream()
        
        songs_data = []
        songs_for_ai = []  # Simplified format for AI prompt
        
        for doc in songs_ref:
            song = doc.to_dict()
            # Songs are stored with nested metadata object
            metadata = song.get('metadata', {})
            # Full song data in correct format for frontend
            songs_data.append({
                'id': doc.id,
                'user_id': song.get('user_id'),
                'metadata': {
                    'title': metadata.get('title'),
                    'artist': metadata.get('artist'),
                    'youtube_url': metadata.get('youtube_url', ''),
                    'bpm': metadata.get('bpm'),
                    'key': metadata.get('key'),
                    'mood': metadata.get('mood'),
                    'theme': metadata.get('theme'),
                    'lyrics': metadata.get('lyrics'),
                    'description': metadata.get('description'),
                    'tags': metadata.get('tags', []),
                    'suggested_tags': metadata.get('suggested_tags', [])
                },
                'created_at': song.get('created_at'),
                'updated_at': song.get('updated_at')
            })
            # Simplified format for AI analysis
            songs_for_ai.append({
                'id': doc.id,
                'title': metadata.get('title'),
                'artist': metadata.get('artist'),
                'bpm': metadata.get('bpm'),
                'key': metadata.get('key'),
                'mood': metadata.get('mood'),
                'theme': metadata.get('theme'),
                'tags': (metadata.get('tags') or []) + (metadata.get('suggested_tags') or [])
            })
        
        if not songs_data:
            raise HTTPException(status_code=400, detail="No hay canciones en tu biblioteca")
        
        # Exclude songs already in setlist (use simple format for filtering)
        available_songs_simple = [s for s in songs_for_ai if s['id'] not in request.existing_songs]
        
        if not available_songs_simple:
            raise HTTPException(status_code=400, detail="No hay más canciones disponibles para sugerir")
        
        # Filter by block type mood preference
        mood_preferences = {
            'rapidas': ['Fast/High-Energy', 'Moderate', 'Upbeat'],
            'lentas': ['Slow/Intimate', 'Moderate', 'Reflective'],
            'ofrenda': ['Slow/Intimate', 'Moderate', 'Reflective'],
            'final': ['Slow/Intimate', 'Moderate', 'Upbeat']
        }
        
        preferred_moods = mood_preferences.get(request.block_type, [])
        if preferred_moods:
            mood_filtered = [s for s in available_songs_simple if s.get('mood') in preferred_moods]
            # Use mood-filtered if we have enough, otherwise use all available
            if len(mood_filtered) >= 3:
                available_songs_simple = mood_filtered
        
        # Build context from theme (may include tags from frontend)
        context = request.theme
        desired_count = 5
        
        prompt = f"""Eres un asistente para planificar setlists de adoración cristiana evangélica.

Tema del servicio: {context}
Tipo de bloque: {request.block_type}

Biblioteca de canciones disponibles:
{chr(10).join([f"- ID: {s['id']} | {s['title']} por {s['artist']} | BPM: {s['bpm']} | Tono: {s['key']} | Mood: {s['mood']} | Tema: {s['theme']} | Tags: {', '.join(s['tags'])}" for s in available_songs_simple[:100]])}

Por favor, sugiere {desired_count} canciones de esta biblioteca que sean apropiadas para:
- El tema: "{context}"  
- Tipo de bloque: "{request.block_type}"

Considera:
1. Relevancia temática (busca canciones que hablen del tema indicado)
2. Adecuación al tipo de bloque (rápidas/lentas/ofrenda/final)
3. Diversidad de artistas
4. Tags y themes de las canciones

Responde SOLO con un JSON array de IDs de canciones en orden de relevancia, sin explicación adicional.
Ejemplo: ["song_id_1", "song_id_2", "song_id_3"]
"""
        
        # Call Gemini
        llm = LlmChat(
            api_key=os.getenv('EMERGENT_LLM_KEY'),
            system_message="Eres un experto en planificación de setlists de adoración cristiana."
        )
        llm.with_model("gemini", "gemini-1.5-flash")
        
        message = UserMessage(text=prompt)
        response = await llm.send_message(message)
        
        logger.info(f"AI response: {response}")
        
        # Parse response
        import json
        try:
            # Extract JSON from response
            start_idx = response.find('[')
            end_idx = response.rfind(']') + 1
            if start_idx != -1 and end_idx > start_idx:
                json_str = response[start_idx:end_idx]
                suggested_ids = json.loads(json_str)
            else:
                raise ValueError("No JSON array found in response")
        except Exception as e:
            logger.error(f"Failed to parse AI response: {e}")
            raise HTTPException(status_code=500, detail="Error al procesar respuesta de IA")
        
        # Filter valid IDs and get full song data in correct format
        suggested_songs = []
        for song_id in suggested_ids:
            matching_song = next((s for s in songs_data if s['id'] == song_id), None)
            if matching_song:
                suggested_songs.append(matching_song)
        
        logger.info(f"Returning {len(suggested_songs)} AI suggestions")
        
        return {
            "songs": suggested_songs,
            "ai_message": f"Sugerencias basadas en: {context}",
            "source": "ai"
        }
    
    except HTTPException:
        raise
    except Exception as e:
        error_msg = str(e)
        logger.error(f"AI suggestions failed: {error_msg}")
        
        # Detectar errores de cuota específicamente
        if 'QUOTA_EXCEEDED' in error_msg:
            raise HTTPException(
                status_code=429,
                detail="Has alcanzado el límite diario de sugerencias de IA. La cuota se renueva cada 24 horas. Puedes seguir usando el buscador manual mientras tanto."
            )
        elif '429' in error_msg or 'rate limit' in error_msg.lower() or 'quota' in error_msg.lower():
            raise HTTPException(
                status_code=429,
                detail="Límite de solicitudes de IA alcanzado. Intenta de nuevo en unos minutos o mañana."
            )
        else:
            raise HTTPException(status_code=500, detail=f"Error al generar sugerencias: {error_msg}")


@router.post("/youtube-ai")
async def get_youtube_ai_suggestions(
    request: AISuggestionRequest,
    user: Dict[str, Any] = Depends(verify_firebase_token)
):
    """Get AI suggestions for new songs to import from YouTube"""
    try:
        logger.info(f"Getting YouTube AI suggestions for user {user['uid']}")
        
        # Fetch user's existing songs
        songs_ref = db.collection('songs').where(filter=FieldFilter('user_id', '==', user['uid'])).stream()
        
        existing_songs = []
        for doc in songs_ref:
            song = doc.to_dict()
            metadata = song.get('metadata', {})
            existing_songs.append({
                'title': metadata.get('title'),
                'artist': metadata.get('artist'),
                'tags': (metadata.get('tags') or [])
            })
        
        context = request.context if request.context else "Adoración contemporánea en español"
        desired_count = request.desired_count if request.desired_count else 5
        
        prompt = f"""Eres un asistente experto en música cristiana evangélica de adoración.

Contexto: {context}

El usuario ya tiene estas canciones en su biblioteca:
{chr(10).join([f"- {s['title']} por {s['artist']}" for s in existing_songs[:20]])}

Sugiere {desired_count} canciones de adoración cristiana (título y artista) que complementen bien esta biblioteca y sean apropiadas para el contexto dado.

Las canciones deben:
1. Ser populares y reconocidas en el contexto evangélico
2. Complementar el estilo y tema de las canciones existentes
3. Ser fáciles de encontrar en YouTube
4. NO repetir canciones que el usuario ya tiene

Responde SOLO con un JSON array de objetos con "title" y "artist", sin explicación adicional.
Ejemplo: [{"title": "Titulo Cancion", "artist": "Artista"}]
"""
        
        llm = LlmChat(
            api_key=os.getenv('EMERGENT_LLM_KEY'),
            system_message="Eres un experto en música cristiana evangélica de adoración."
        )
        llm.with_model("gemini", "gemini-1.5-flash")
        
        message = UserMessage(text=prompt)
        response = await llm.send_message(message)
        
        logger.info(f"YouTube AI response: {response}")
        
        # Parse response
        import json
        try:
            start_idx = response.find('[')
            end_idx = response.rfind(']') + 1
            if start_idx != -1 and end_idx > start_idx:
                json_str = response[start_idx:end_idx]
                suggestions = json.loads(json_str)
            else:
                raise ValueError("No JSON array found in response")
        except Exception as e:
            logger.error(f"Failed to parse YouTube AI response: {e}")
            raise HTTPException(status_code=500, detail="Error al procesar respuesta de IA")
        
        return {
            "suggestions": suggestions,
            "count": len(suggestions)
        }
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"YouTube AI suggestions failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))
