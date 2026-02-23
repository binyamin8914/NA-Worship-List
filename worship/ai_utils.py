import json
import re
from django.conf import settings
from .models import Cancion

# usa la librería openai si la instalas
try:
    import openai
except Exception:
    openai = None

def _prompt_generar_metadata(titulo, artista, lyrics, descripcion_actual):
    prompt = f"""
Eres un asistente que extrae metadatos y genera una descripción breve para una canción cristiana.
Entrada:
- Título: {titulo}
- Artista: {artista}
- Letra: {lyrics[:3000] if lyrics else 'N/A'}
- Descripción existente: {descripcion_actual or 'N/A'}

Devuelve SOLO un JSON con las claves:
- descripcion: string (1-2 oraciones)
- tags: lista de strings (máx 10)
- mood: string (p.ej. 'llanto', 'celebración', 'reflexión', 'adoración')
- ritmo_sugerido: una de ('rapida','lenta','media','corito','balada','adoracion_intensa','adoracion_suave','variable')
- youtube_search: string sugerida para buscar en YouTube

Ejemplo de salida:
{{"descripcion": "...", "tags": ["..."], "mood": "...", "ritmo_sugerido": "lenta", "youtube_search": "..."}}
"""
    return prompt

def enriquecer_cancion_con_ia(cancion_id):
    """
    Llama a la API y actualiza Cancion.ai_metadata y otros campos si aplica.
    """
    cancion = Cancion.objects.get(id=cancion_id)
    titulo = cancion.titulo
    artista = cancion.artista
    lyrics = cancion.lyrics or ""
    descripcion_actual = cancion.descripcion or ""

    prompt = _prompt_generar_metadata(titulo, artista, lyrics, descripcion_actual)

    # Validación básica
    api_key = getattr(settings, 'OPENAI_API_KEY', None)
    if openai is None or not api_key:
        raise RuntimeError("OpenAI no configurado o librería no instalada")

    openai.api_key = api_key

    response = openai.ChatCompletion.create(
        model=getattr(settings, 'OPENAI_MODEL', 'gpt-3.5-turbo'),
        messages=[{"role": "system", "content": "Eres un extractor de metadatos."},
                  {"role": "user", "content": prompt}],
        max_tokens=400,
        temperature=0.0,
    )

    contenido = response['choices'][0]['message']['content'].strip()

    # Intentar parsear JSON
    try:
        data = json.loads(contenido)
    except Exception:
        m = re.search(r'(\{.*\})', contenido, re.S)
        if m:
            data = json.loads(m.group(1))
        else:
            data = {}

    # Actualizar modelo
    if data.get('descripcion'):
        cancion.descripcion = data['descripcion']
    if data.get('tags'):
        if isinstance(data['tags'], list):
            cancion.tags = ", ".join([t.strip() for t in data['tags']][:10])
        else:
            cancion.tags = str(data['tags'])
    # Validar ritmo sugerido
    if data.get('ritmo_sugerido') and data['ritmo_sugerido'] in dict(Cancion.OPCIONES_RITMO):
        cancion.ritmo = data['ritmo_sugerido']
    # Guardar metadata completa
    cancion.ai_metadata = {'raw': contenido, **{k:v for k,v in data.items() if k in data}}
    cancion.ai_enriquecida = True
    cancion.save()
    return data