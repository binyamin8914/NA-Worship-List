"""
AI service: Gemini analysis, embeddings, song analysis
"""
import logging
import json
import re
import asyncio
from typing import Dict, Any, List
from datetime import datetime

from llm_wrapper import LlmChat, UserMessage
from config import EMERGENT_LLM_KEY, BASE_TAGS

logger = logging.getLogger(__name__)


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
                api_key=EMERGENT_LLM_KEY,
                session_id=f"song_analysis_{datetime.now().timestamp()}",
                system_message="Eres un experto en música de adoración cristiana y teología. Analiza canciones proporcionando información detallada y precisa."
            )
            llm.with_model("gemini", "gemini-1.5-flash")
            
            # Combine available text
            text_content = f"Título: {title}\n\nLetra:\n{lyrics}\n\nDescripción del video:\n{description}"
            
            prompt = f"""Analiza esta canción de adoración cristiana en detalle:

{text_content}

Proporciona tu análisis como un objeto JSON con estos campos:

- song_description: Una descripción detallada en español (2-3 oraciones) explicando de qué trata la canción, su mensaje principal, qué dice sobre Dios, y el propósito de adoración que cumple
- bpm: ⚠️ CRÍTICO - MÁXIMA PRECISIÓN REQUERIDA ⚠️
  Pulsaciones por minuto (número entero entre 60-180). Este campo es EXTREMADAMENTE IMPORTANTE para la funcionalidad de la app.
  
  INSTRUCCIONES RIGUROSAS PARA BPM:
  1. Analiza el TEMPO REAL del audio/video basándote en:
     - Velocidad del ritmo de batería (si existe)
     - Patrón de acordes de la guitarra/piano
     - Velocidad de repetición de frases melódicas
     - Tempo general percibido al escuchar
  
  2. Categorías ESTRICTAS:
     * 60-70 BPM: Baladas muy lentas, adoración contemplativa profunda
     * 71-85 BPM: Canciones lentas/íntimas típicas, adoración suave
     * 86-100 BPM: Tempo medio-lento, adoración reflexiva
     * 101-115 BPM: Tempo medio, alabanza moderada
     * 116-135 BPM: Canciones energéticas, alabanza festiva
     * 136-180 BPM: Muy rápidas, celebración intensa
  
  3. EJEMPLOS REFERENCIALES:
     - "Reckless Love" (Cory Asbury): ~67 BPM (lenta)
     - "What A Beautiful Name" (Hillsong): ~68 BPM (lenta)
     - "Oceans" (Hillsong): ~77 BPM (lenta)
     - "Goodness of God" (Bethel): ~72 BPM (lenta)
     - "Build My Life" (Housefires): ~72 BPM (lenta)
     - "Way Maker": ~129 BPM (rápida)
     - "Surrounded": ~80 BPM (lenta)
  
  4. ⚠️ VALIDACIÓN FINAL: Antes de responder, pregúntate:
     - ¿Esta canción se siente lenta y contemplativa? → 60-85 BPM
     - ¿Esta canción es moderada? → 86-115 BPM
     - ¿Esta canción es energética y rápida? → 116-180 BPM
  
  NO ADIVINES. Si tienes duda, sé conservador y ajusta hacia el rango más apropiado basándote en el "feeling" general de la canción.

- key: ⚠️ CRÍTICO - MÁXIMA PRECISIÓN REQUERIDA ⚠️
  Tonalidad musical ORIGINAL en la que se toca la canción en el video/audio. Este campo es EXTREMADAMENTE IMPORTANTE.
  
  INSTRUCCIONES RIGUROSAS PARA KEY:
  1. Identifica el TONO ORIGINAL del video/audio analizando:
     - El acorde de inicio/resolución (tónica)
     - Los acordes principales de la progresión
     - La nota más grave/estable de la melodía
     - Referencias en la descripción o título del video
  
  2. FORMATO EXACTO (notación anglosajona):
     - Mayores: C, C#, Db, D, D#, Eb, E, F, F#, Gb, G, G#, Ab, A, A#, Bb, B
     - Menores: Am, A#m, Bbm, Bm, Cm, C#m, Dm, D#m, Ebm, Em, Fm, F#m, Gm, G#m, Abm
  
  3. VALIDACIÓN:
     - Si la canción suena alegre/brillante → probablemente tonalidad MAYOR
     - Si suena melancólica/contemplativa → podría ser MENOR
     - Prioriza los tonos más comunes en música cristiana: G, C, D, A, E, Am, Em, Dm
  
  4. ⚠️ NO uses notaciones incorrectas como "C Major", "D minor", "Sol", etc.
     Formato correcto: "D" (mayor) o "Dm" (menor)
  
  NO ADIVINES. Si no puedes determinar con certeza, usa los tonos más comunes: C, G, D, A, Am, Em.

- mood: OBLIGATORIO usar uno de estos: "Fast/High-Energy" (canción rápida/enérgica, BPM > 110) o "Slow/Intimate" (canción lenta/íntima, BPM < 91). IMPORTANTE: Esto es INDEPENDIENTE del contenido teológico, se refiere solo al ritmo/energía de la canción.
- theme: tema teológico principal en español, máximo 5 palabras (ej: "Santidad y gloria de Dios", "Gracia redentora", "Intimidad en adoración")
- theme_keywords: lista de 4-6 palabras clave teológicas en español que describen el contenido
- tags: lista de MÍNIMO 3 y MÁXIMO 6 etiquetas que categoricen el CONTENIDO TEOLÓGICO/TEMÁTICO de la canción (no el ritmo). Escoge EXACTAMENTE de esta lista las que mejor describan el mensaje y propósito de la canción: {', '.join(BASE_TAGS)}

REGLAS IMPORTANTES:
1. "song_description" DEBE ser detallada, específica y en español (2-3 oraciones)
2. "mood" se refiere SOLO al ritmo/energía: "Fast/High-Energy" o "Slow/Intimate"
3. ⚠️ "bpm" y "key" son CRÍTICOS - usa MÁXIMA PRECISIÓN posible, son datos fundamentales para la app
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
                
                # Ensure at least 3 tags are provided
                tags = analysis.get('tags', [])
                if not isinstance(tags, list):
                    tags = []
                
                # Filter to only valid tags from BASE_TAGS list
                valid_tags = [tag for tag in tags if tag in BASE_TAGS]
                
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
    """Generate text embedding using simple word frequency approach"""
    try:
        # Simple word frequency vector (first 100 unique words)
        words = text.lower().split()
        unique_words = list(set(words))[:100]
        embedding = [words.count(word) / len(words) for word in unique_words]
        # Pad to fixed size
        while len(embedding) < 100:
            embedding.append(0.0)
        return embedding[:100]
    except Exception as e:
        logger.error(f"Embedding generation failed: {e}")
        return [0.0] * 100
