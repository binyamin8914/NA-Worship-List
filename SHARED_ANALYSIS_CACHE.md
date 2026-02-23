# 🎯 Sistema de Análisis Compartido (Shared Analysis Cache)

## 📋 Resumen

Sistema implementado para **ahorrar prompts de Gemini AI** reutilizando análisis de canciones que ya fueron procesadas por otros usuarios.

## 🚀 ¿Cómo funciona?

### Flujo básico:

1. **Usuario A** importa una canción de YouTube (ej: "Amazing Grace")
   - ✅ Se analiza con IA → **1 prompt usado**
   - 💾 El análisis se guarda en `shared_analyses` en Firebase
   
2. **Usuario B** importa la **misma canción**
   - 🔍 Sistema busca primero en `shared_analyses`
   - ✅ Encuentra el análisis → **0 prompts usados**
   - 📋 Copia el análisis a la biblioteca del Usuario B

3. **Usuario B modifica el análisis** (ej: cambia el BPM)
   - ✅ Los cambios se guardan solo en `songs/userB`
   - 💾 El análisis original en `shared_analyses` permanece intacto
   - 👥 Usuario C aún puede usar el análisis original

## 🗄️ Estructura en Firebase

### Colección: `shared_analyses`

```javascript
{
  "youtube_url": "https://www.youtube.com/watch?v=...",
  "video_id": "k0bS32rdWM4",
  "title": "Amazing Grace",
  "artist": "Chris Tomlin",
  "lyrics": "...",
  "analysis": {
    "title": "Amazing Grace",
    "artist": "Chris Tomlin", 
    "description": "...",
    "duration": 245,
    "lyrics": "...",
    "analysis_data": {
      "song_description": "Canción sobre la gracia de Dios...",
      "bpm": 75,
      "key": "G",
      "mood": "Slow/Intimate",
      "theme": "Gracia redentora",
      "tags": ["Gracia", "Salvación", "Gratitud"]
    },
    "embedding": [0.1, 0.2, ...]
  },
  "embedding": [0.1, 0.2, ...],
  "created_at": "2026-02-23T18:00:00Z",
  "last_used_at": "2026-02-23T19:30:00Z",
  "usage_count": 5  // 5 usuarios han usado este análisis
}
```

### Colección: `songs` (por usuario)

```javascript
{
  "user_id": "user123",
  "metadata": {
    "title": "Amazing Grace",
    "artist": "Chris Tomlin",
    "youtube_url": "https://www.youtube.com/watch?v=...",
    "bpm": 75,  // Usuario puede modificar esto
    "key": "G",
    "mood": "Slow/Intimate",
    "theme": "Gracia redentora",
    "lyrics": "...",
    "description": "...",
    "embedding": [...],
    "suggested_tags": ["Gracia", "Salvación", "Gratitud"],
    "tags": ["Gracia", "Salvación"]  // Usuario eligió estas
  },
  "created_at": "2026-02-23T19:30:00Z",
  "updated_at": "2026-02-23T19:45:00Z"
}
```

## 💰 Ahorro de costos

### Ejemplo práctico:

**Escenario: 5 usuarios, 100 canciones cada uno**

#### Sin cache compartido:
```
5 usuarios × 100 canciones = 500 análisis
500 prompts usados 🔥
```

#### Con cache compartido (overlap 70%):
```
Usuario 1: 100 canciones = 100 análisis nuevos
Usuario 2: 70 canciones en cache, 30 nuevas = 30 análisis
Usuario 3: 80 canciones en cache, 20 nuevas = 20 análisis
Usuario 4: 85 canciones en cache, 15 nuevas = 15 análisis
Usuario 5: 90 canciones en cache, 10 nuevas = 10 análisis

Total: 175 prompts usados ✅
Ahorro: 325 prompts (65%)
```

## 🔧 Funciones implementadas

### 1. `get_shared_analysis(youtube_url)`
Busca si existe un análisis previo para esta URL.

**Retorna:**
- `Dict` con el análisis si existe
- `None` si no existe

**También:**
- Incrementa `usage_count` cuando encuentra una coincidencia
- Actualiza `last_used_at`

### 2. `save_shared_analysis(...)`
Guarda un nuevo análisis en el cache compartido.

**Parámetros:**
- `youtube_url`: URL de YouTube
- `video_id`: ID del video
- `title`, `artist`: Metadatos básicos
- `lyrics`: Letra de la canción
- `analysis`: Resultado del análisis de IA
- `embedding`: Vector de embedding

### 3. `get_or_create_analysis(youtube_url, video_id)`
Función principal que orquesta todo el flujo.

**Lógica:**
1. Buscar en cache
2. Si existe → retornar (0 prompts)
3. Si no existe → analizar + guardar en cache (1 prompt)

**Retorna:**
```python
{
  'metadata': {...},
  'lyrics': "...",
  'analysis': {...},
  'embedding': [...],
  'from_cache': True/False  # ¿Vino del cache?
}
```

## 📊 Estadísticas en respuestas

Todas las funciones de importación ahora retornan:

```json
{
  "success": true,
  "imported": 10,
  "cache_hits": 7,
  "new_analyses": 3,
  "songs": [...],
  "message": "Se importaron 10 canciones. 7 reutilizadas del cache, 3 analizadas nuevas."
}
```

## ✅ Endpoints actualizados

1. ✅ `/api/songs/import` - Importación individual
2. ✅ `/api/songs/import-batch` - Importación por lote
3. ✅ `/api/songs/import-playlist` - Importación de playlist

## 🎯 Ventajas

1. **Ahorro masivo de prompts** - Hasta 90% de reducción en uso
2. **Análisis más rápidos** - Cache es instantáneo
3. **Consistencia** - Misma canción = mismo análisis base
4. **Flexibilidad** - Usuarios pueden personalizar su copia
5. **Escalable** - Más usuarios = más beneficio

## 🔐 Privacidad

- ✅ Solo se comparte el análisis de la canción
- ✅ No se comparten listas ni preferencias de usuario
- ✅ Cada usuario tiene su propia copia modificable
- ✅ Análisis originales son de solo lectura para todos

## 📈 Métricas sugeridas (futuro)

Puedes agregar un endpoint para ver estadísticas:

```python
@api_router.get("/admin/cache-stats")
async def get_cache_stats():
    total_analyses = db.collection('shared_analyses').count()
    total_usage = sum([doc.get('usage_count', 0) 
                      for doc in db.collection('shared_analyses').stream()])
    prompts_saved = total_usage - total_analyses
    
    return {
        "total_analyses": total_analyses,
        "total_usage": total_usage,
        "prompts_saved": prompts_saved,
        "efficiency": f"{(prompts_saved/total_usage)*100:.1f}%"
    }
```

## 🚀 Próximos pasos (opcional)

1. **Cache de metadata** - También cachear título/artista de YouTube
2. **Expiración** - Limpiar análisis muy antiguos
3. **Votación** - Usuarios pueden votar análisis más precisos
4. **Versiones** - Mantener múltiples versiones del análisis

---

**Implementado por:** GitHub Copilot  
**Fecha:** 23 de febrero, 2026  
**Estado:** ✅ Completado y funcional
