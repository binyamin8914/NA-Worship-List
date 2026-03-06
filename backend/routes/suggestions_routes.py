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
        logger.info(f"Getting AI suggestions for user {user['uid']}")
        
        # Fetch user's songs
        songs_ref = db.collection('songs').where('user_id', '==', user['uid']).stream()
        
        songs_data = []
        for doc in songs_ref:
            song = doc.to_dict()
            songs_data.append({
                'id': doc.id,
                'title': song.get('title'),
                'artist': song.get('artist'),
                'bpm': song.get('bpm'),
                'key': song.get('key'),
                'mood': song.get('mood'),
                'theme': song.get('theme'),
                'tags': song.get('tags', [])
            })
        
        if not songs_data:
            raise HTTPException(status_code=400, detail="No hay canciones en tu biblioteca")
        
        # Build prompt for AI
        context = request.context if request.context else "Setlist general de adoración"
        desired_count = request.desired_count if request.desired_count else 5
        
        prompt = f"""Eres un asistente para planificar setlists de adoración cristiana evangélica.

Contexto del servicio: {context}

Biblioteca de canciones disponibles:
{chr(10).join([f"- {s['title']} por {s['artist']} | BPM: {s['bpm']} | Key: {s['key']} | Mood: {s['mood']} | Theme: {s['theme']} | Tags: {', '.join(s['tags'])}" for s in songs_data])}

Por favor, sugiere {desired_count} canciones de esta biblioteca que fluyan bien juntas para este contexto.

Considera:
1. Progresión de mood (generalmente de energético a íntimo)
2. Compatibilidad de keys (preferir keys cercanas)
3. Transiciones de BPM suaves
4. Coherencia temática

Responde SOLO con un JSON array de IDs de canciones en el orden sugerido, sin explicación adicional.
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
        
        # Filter valid IDs and get full song data
        suggested_songs = []
        for song_id in suggested_ids:
            matching_song = next((s for s in songs_data if s['id'] == song_id), None)
            if matching_song:
                suggested_songs.append(matching_song)
        
        return {
            "suggestions": suggested_songs,
            "count": len(suggested_songs)
        }
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"AI suggestions failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/youtube-ai")
async def get_youtube_ai_suggestions(
    request: AISuggestionRequest,
    user: Dict[str, Any] = Depends(verify_firebase_token)
):
    """Get AI suggestions for new songs to import from YouTube"""
    try:
        logger.info(f"Getting YouTube AI suggestions for user {user['uid']}")
        
        # Fetch user's existing songs
        songs_ref = db.collection('songs').where('user_id', '==', user['uid']).stream()
        
        existing_songs = []
        for doc in songs_ref:
            song = doc.to_dict()
            existing_songs.append({
                'title': song.get('title'),
                'artist': song.get('artist'),
                'tags': song.get('tags', [])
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
