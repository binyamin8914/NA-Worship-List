# 📦 Guía de Componentes - Backend y Frontend

Esta guía te dice **exactamente qué hace cada archivo** y **cuándo modificarlo**.

---

# 🐍 BACKEND (FastAPI + Python)

## 📁 Estructura del Backend

```
backend/
├── server.py              # ← Punto de entrada (NO modificar generalmente)
├── config.py              # ← Configuración global
├── models.py              # ← Modelos de datos (Pydantic)
├── dependencies.py        # ← Autenticación
├── services/              # ← Lógica de negocio
│   ├── firebase_service.py
│   ├── youtube_service.py
│   ├── ai_service.py
│   ├── cache_service.py
│   └── batch_service.py
└── routes/                # ← Endpoints de la API
    ├── auth_routes.py
    ├── songs_routes.py
    ├── playlists_routes.py
    ├── setlists_routes.py
    ├── youtube_routes.py
    └── suggestions_routes.py
```

---

## 📄 server.py (87 líneas)

**Qué hace:**
- Inicializa la aplicación FastAPI
- Registra todas las rutas
- Configura CORS para permitir peticiones desde el frontend

**Cuándo modificar:**
- ❌ **CASI NUNCA** - Este archivo solo orquesta, no tiene lógica

**Funciones principales:**
- `app = FastAPI()` - Crea la aplicación
- `app.include_router()` - Registra las rutas
- `@app.get("/")` - Health check básico

---

## 🛠️ config.py (71 líneas)

**Qué hace:**
- Define todas las constantes de configuración
- Lee variables de entorno (.env)

**Cuándo modificar:**
- ✅ Cambiar **límites de rate limiting** (BATCH_SIZE, DELAY_BETWEEN_BATCHES)
- ✅ Agregar **nuevas categorías/tags** base para análisis de canciones
- ✅ Modificar **configuración de YouTube/Spotify**

**Constantes importantes:**
- `BATCH_SIZE = 3` - Cuántas canciones analizar en paralelo
- `DELAY_BETWEEN_BATCHES = 5` - Segundos entre lotes (respetar límite de Gemini)
- `BASE_TAGS` - Tags predefinidas para análisis de IA
- `YOUTUBE_CLIENT_CONFIG` - Configuración del cliente de YouTube

---

## 📐 models.py (113 líneas)

**Qué hace:**
- Define todos los modelos de datos (request/response) con Pydantic
- Valida tipos de datos automáticamente

**Cuándo modificar:**
- ✅ Agregar **nuevos campos** a canciones, setlists, etc.
- ✅ Cambiar **validación de datos** (ej: BPM debe ser entre 40-200)
- ✅ Crear **nuevos modelos** para nuevas features

**Modelos principales:**
- `Song` - Modelo de canción completa
- `SongMetadata` - Metadatos de YouTube
- `YouTubeImportRequest` - Request para importar desde YouTube
- `SaveSetlistRequest` - Request para guardar setlist
- `AISuggestionRequest` - Request para sugerencias de IA

**Ejemplo de cuándo modificar:**
Si quieres agregar un campo "idioma" a las canciones:
```python
class Song(BaseModel):
    # ... campos existentes ...
    language: Optional[str] = None  # ← Agregar aquí
```

---

## 🔐 dependencies.py (21 líneas)

**Qué hace:**
- Middleware de autenticación con Firebase
- Verifica tokens JWT en cada petición protegida

**Cuándo modificar:**
- ✅ Cambiar **lógica de autenticación**
- ✅ Agregar **permisos/roles** de usuario
- ⚠️ **RARO** - Solo si cambias sistema de auth

**Función principal:**
- `verify_firebase_token(authorization: str)` - Verifica token y retorna user_id

**Uso en routes:**
```python
@router.get("/songs")
def get_songs(user_id: str = Depends(verify_firebase_token)):
    # user_id ya está verificado aquí
```

---

## 🔥 services/firebase_service.py (17 líneas)

**Qué hace:**
- Inicializa Firebase Admin SDK
- Provee acceso a Firestore (base de datos)

**Cuándo modificar:**
- ❌ **NUNCA** - Es solo inicialización

**Exports:**
- `firebase_app` - App de Firebase
- `db` - Cliente de Firestore

**Uso:**
```python
from services.firebase_service import db
users_ref = db.collection('users')
```

---

## 🎥 services/youtube_service.py (240 líneas)

**Qué hace:**
- Maneja OAuth con YouTube
- Descarga metadata de videos (título, autor, duración)
- Descarga subtítulos para análisis de letras

**Cuándo modificar:**
- ✅ Cambiar **qué datos extraer** de YouTube
- ✅ Modificar **lógica de OAuth** (scopes, refresh tokens)
- ✅ Agregar soporte para **otras plataformas** (Spotify, etc.)

**Funciones principales:**
- `get_youtube_oauth_token(user_id)` - Obtiene token de usuario
- `refresh_youtube_token(user_id, refresh_token)` - Refresca token expirado
- `fetch_playlist_with_oauth(playlist_id, user_id)` - Descarga playlist completa
- `fetch_youtube_metadata(url)` - Extrae metadata de un video
- `fetch_youtube_captions(url)` - Descarga subtítulos/letras

**Ejemplo:** Si quieres extraer la descripción del video también:
```python
def fetch_youtube_metadata(url: str) -> dict:
    # ... código existente ...
    return {
        # ... campos existentes ...
        'description': info.get('description', '')  # ← Agregar
    }
```

---

## 🤖 services/ai_service.py (185 líneas)

**Qué hace:**
- Analiza canciones con Gemini AI
- Genera embeddings para búsqueda semántica
- Detecta BPM, tonalidad, mood, tema

**Cuándo modificar:**
- ✅ Cambiar **prompt de análisis** de IA (para mejorar resultados)
- ✅ Agregar **nuevos campos** de análisis
- ✅ Modificar **lógica de retry** si la IA falla

**Funciones principales:**
- `analyze_song_with_ai(title, artist, lyrics)` - Analiza canción con Gemini
- `generate_embedding(text)` - Genera vector para búsqueda semántica
- `_parse_ai_response(text)` - Parsea respuesta de Gemini a JSON

**El prompt de análisis está aquí:**
```python
prompt = f"""Analiza esta canción de alabanza...
# Instrucciones:
- Detecta BPM, tonalidad, mood...
"""
```

**Ejemplo:** Si quieres que detecte también el "género musical":
1. Agrega "genre" al prompt
2. Agrega el campo a `models.Song` en `models.py`
3. Actualiza el schema JSON en el prompt

---

## 💾 services/cache_service.py (305 líneas)

**Qué hace:**
- Caché compartido de análisis de IA (ahorra dinero)
- Almacena análisis previos y los reutiliza
- Rastrea cuántas veces se usa cada análisis

**Cuándo modificar:**
- ✅ Cambiar **lógica de matching** (qué se considera "misma canción")
- ✅ Modificar **estructura de caché**
- ⚠️ **RARO** - Solo si optimizas costos

**Funciones principales:**
- `get_shared_analysis(title, artist)` - Busca análisis previo
- `save_shared_analysis(title, artist, analysis)` - Guarda análisis nuevo
- `get_or_create_analysis(title, artist, lyrics)` - Obtiene o crea análisis

**Cómo funciona:**
1. Usuario importa "Reckless Love" de Cory Asbury
2. Sistema busca en caché: ¿ya se analizó?
3. Si existe: reutiliza análisis (gratis)
4. Si no: llama a Gemini AI (cuesta $0.001-0.002)

---

## 📦 services/batch_service.py (219 líneas)

**Qué hace:**
- Procesa importaciones masivas (playlists completas)
- Maneja límites de rate limiting de Gemini (15 RPM)
- Almacena progreso en memoria

**Cuándo modificar:**
- ✅ Cambiar **velocidad de procesamiento** (BATCH_SIZE)
- ✅ Modificar **manejo de errores** en importaciones
- ✅ Agregar **notificaciones** de progreso

**Funciones principales:**
- `process_single_song(song_data, user_id)` - Procesa una canción
- `process_songs_in_batches(songs, user_id)` - Procesa lote completo
- Caché en memoria: `batch_import_progress = {}`

**Ejemplo de progreso:**
```python
{
    "user_123_import_456": {
        "total": 20,
        "processed": 15,
        "successful": 14,
        "failed": 1
    }
}
```

---

## 🛣️ routes/auth_routes.py (152 líneas)

**Qué hace:**
- Endpoints de autenticación con YouTube OAuth
- Maneja flujo completo de OAuth

**Endpoints:**
- `GET /api/youtube/authorize` - Inicia OAuth (retorna URL)
- `GET /api/youtube/callback` - Callback de Google (guarda tokens)
- `GET /api/youtube/status` - Verifica si usuario tiene OAuth
- `POST /api/youtube/revoke` - Revoca acceso
- `POST /api/youtube/exchange` - Intercambia código por token

**Cuándo modificar:**
- ✅ Agregar **OAuth de otras plataformas** (Spotify, etc.)
- ✅ Cambiar **scopes de YouTube** (permisos)
- ⚠️ **RARO** - Solo si cambias flujo de auth

---

## 🎵 routes/songs_routes.py (516 líneas)

**Qué hace:**
- CRUD completo de canciones
- Importación desde YouTube
- Búsqueda y sugerencias

**Endpoints:**
- `POST /api/import` - Importar canción individual
- `POST /api/import-batch` - Importar múltiples canciones
- `POST /api/import-playlist` - Importar playlist de YouTube
- `GET /api/import/progress/{import_id}` - Ver progreso de importación
- `GET /api/songs` - Listar canciones del usuario
- `GET /api/songs/{song_id}` - Obtener canción específica
- `PUT /api/songs/{song_id}` - Actualizar canción
- `DELETE /api/songs/{song_id}` - Eliminar canción
- `GET /api/search` - Buscar por tema/mood
- `GET /api/suggest` - Sugerir canciones similares

**Cuándo modificar:**
- ✅ Agregar **filtros de búsqueda** (por BPM, tonalidad, etc.)
- ✅ Modificar **lógica de importación**
- ✅ Cambiar **formato de respuesta**

**Lógica importante:**
- Auto-ajuste de BPM según mood (praise = BPM * 1.5, slow = BPM * 0.75)
- Validación de rangos (BPM 40-200, duration > 0)

---

## 📋 routes/playlists_routes.py (237 líneas)

**Qué hace:**
- Vincula playlists de YouTube con la cuenta del usuario
- Sincroniza cambios de playlist

**Endpoints:**
- `POST /api/playlists/link` - Vincular playlist de YouTube
- `GET /api/playlists/linked` - Ver playlist vinculada
- `DELETE /api/playlists/unlink` - Desvincular playlist
- `GET /api/playlists/check-sync` - Verificar si hay nuevas canciones

**Cuándo modificar:**
- ✅ Agregar **sincronización automática**
- ✅ Soportar **múltiples playlists**
- ✅ Agregar **notificaciones** de nuevas canciones

---

## 📝 routes/setlists_routes.py (174 líneas)

**Qué hace:**
- CRUD de setlists (listas de culto)
- Organización de canciones por bloques

**Endpoints:**
- `POST /api/setlists` - Crear setlist
- `GET /api/setlists` - Listar setlists del usuario
- `GET /api/setlists/{setlist_id}` - Obtener setlist específico
- `PUT /api/setlists/{setlist_id}` - Actualizar setlist
- `DELETE /api/setlists/{setlist_id}` - Eliminar setlist

**Cuándo modificar:**
- ✅ Agregar **compartir setlists** con otros usuarios
- ✅ Modificar **estructura de bloques**
- ✅ Agregar **exportar a PDF**

**Estructura de setlist:**
```python
{
    "title": "Culto Domingo 10/03",
    "date": "2026-03-10T19:00:00Z",
    "blocks": [
        {
            "section": "Apertura",
            "songs": ["song_id_1", "song_id_2"]
        }
    ]
}
```

---

## 🔍 routes/youtube_routes.py (46 líneas)

**Qué hace:**
- Búsqueda de videos en YouTube

**Endpoints:**
- `GET /api/youtube/search?query=reckless+love` - Buscar videos

**Cuándo modificar:**
- ✅ Cambiar **cantidad de resultados**
- ✅ Agregar **filtros** (duración, fecha, etc.)
- ⚠️ **SIMPLE** - Solo 1 endpoint

---

## 💡 routes/suggestions_routes.py (177 líneas)

**Qué hace:**
- Sugerencias de canciones con IA
- Búsqueda semántica con embeddings

**Endpoints:**
- `POST /api/suggestions/ai` - Sugerencias basadas en análisis de IA
- `POST /api/suggestions/youtube-ai` - Sugerencias desde YouTube + análisis

**Cuándo modificar:**
- ✅ Mejorar **algoritmo de sugerencias**
- ✅ Agregar **pesos personalizados** (priorizar BPM vs mood)
- ✅ Implementar **aprendizaje** de preferencias del usuario

**Cómo funciona:**
1. Usuario pide sugerencias para "momento de adoración lento"
2. Genera embedding del texto con Gemini
3. Compara con embeddings de todas las canciones (cosine similarity)
4. Retorna las más similares

---

# 📱 FRONTEND (React Native + Expo)

## 📁 Estructura del Frontend

```
frontend/
├── app/                    # ← Pantallas (Expo Router)
│   ├── (tabs)/
│   │   ├── library.tsx     # Biblioteca de canciones
│   │   ├── planner.tsx     # Planificador de setlists
│   │   └── profile.tsx     # Perfil de usuario
│   ├── auth/
│   │   ├── login.tsx       # Login
│   │   └── signup.tsx      # Registro
│   └── setlist/
│       ├── [id].tsx        # Ver setlist
│       └── new.tsx         # Crear setlist
├── lib/
│   ├── services/           # ← Capa de API (llamadas HTTP)
│   ├── hooks/              # ← Custom hooks (lógica reutilizable)
│   ├── firebase.ts         # Inicialización de Firebase
│   ├── offlineSync.ts      # Sincronización offline
│   └── utils.ts            # Utilidades
└── components/             # ← Componentes reutilizables
    ├── library/
    ├── setlist/
    └── ...
```

---

## 🌐 lib/services/ (Capa de API)

### 📄 apiConfig.ts (103 líneas)

**Qué hace:**
- Configuración base del cliente HTTP
- Manejo de timeouts y errores

**Cuándo modificar:**
- ✅ Cambiar **timeout de peticiones** (actualmente 60s)
- ✅ Modificar **headers globales**
- ✅ Agregar **interceptores** (ej: refresh token automático)

**Exports:**
- `API_BASE_URL` - URL del backend
- `httpRequest<T>()` - Función genérica para hacer peticiones

---

### 🎵 songsService.ts (117 líneas)

**Qué hace:**
- Operaciones CRUD de canciones
- Búsqueda y sugerencias

**Funciones:**
- `getSongs()` - Listar todas las canciones
- `getSong(id)` - Obtener canción específica
- `updateSong(id, data)` - Actualizar canción
- `deleteSong(id)` - Eliminar canción
- `searchByTheme(theme)` - Buscar por tema
- `searchByText(query)` - Buscar por texto libre
- `getSuggestionsFor(songId)` - Sugerencias similares

**Cuándo modificar:**
- ✅ Agregar **nuevos filtros** de búsqueda
- ✅ Modificar **estructura de canciones**

---

### 📥 importService.ts (48 líneas)

**Qué hace:**
- Importación de canciones desde YouTube

**Funciones:**
- `importSong(url)` - Importar canción individual
- `importPlaylist(url)` - Importar playlist completa
- `importBatch(urls)` - Importar múltiples URLs
- `getImportProgress(importId)` - Ver progreso de importación

**Cuándo modificar:**
- ✅ Agregar soporte para **otras plataformas**
- ✅ Modificar **manejo de progreso**

---

### 📋 playlistsService.ts (45 líneas)

**Qué hace:**
- Vincular playlists de YouTube

**Funciones:**
- `linkPlaylist(url)` - Vincular playlist
- `getLinkedPlaylist()` - Ver playlist vinculada
- `unlinkPlaylist()` - Desvincular playlist
- `checkPlaylistSync()` - Verificar sincronización

**Cuándo modificar:**
- ✅ Soportar **múltiples playlists**

---

### 🎥 youtubeService.ts (60 líneas)

**Qué hace:**
- OAuth con YouTube
- Búsqueda de videos

**Funciones:**
- `getYouTubeAuthUrl()` - Obtener URL de OAuth
- `exchangeYouTubeCode(code)` - Intercambiar código por token
- `getYouTubeAuthStatus()` - Verificar estado de OAuth
- `revokeYouTubeAuth()` - Revocar acceso
- `searchYouTube(query)` - Buscar videos

**Cuándo modificar:**
- ✅ Agregar **filtros de búsqueda**

---

### 📝 setlistsService.ts (95 líneas)

**Qué hace:**
- CRUD de setlists con soporte offline

**Funciones:**
- `saveSetlist(data)` - Crear/actualizar setlist
- `getSetlists()` - Listar setlists
- `getSetlistDetail(id)` - Obtener setlist específico
- `deleteSetlist(id)` - Eliminar setlist

**Cuándo modificar:**
- ✅ Agregar **compartir setlists**
- ✅ Modificar **estructura de bloques**

---

### 💡 suggestionsService.ts (44 líneas)

**Qué hace:**
- Sugerencias de IA

**Funciones:**
- `getAISuggestions(request)` - Sugerencias basadas en parámetros
- `getYouTubeAISuggestions(query)` - Sugerencias desde YouTube

**Cuándo modificar:**
- ✅ Modificar **parámetros de sugerencias**

---

### 🔄 syncService.ts (73 líneas)

**Qué hace:**
- Sincronización offline
- Monitoreo de conexión

**Funciones:**
- `getIsOnline()` - Verificar si hay conexión
- `subscribeToOnlineStatus(callback)` - Escuchar cambios de conexión
- `syncPendingOperations()` - Sincronizar operaciones pendientes
- `forceSyncNow()` - Forzar sincronización inmediata
- `getPendingSyncCount()` - Cantidad de operaciones pendientes

**Cuándo modificar:**
- ✅ Cambiar **estrategia de sincronización**
- ✅ Agregar **resolución de conflictos**

---

## 🪝 lib/hooks/ (Custom Hooks)

### 🎵 useSongs.ts (107 líneas)

**Qué hace:**
- Estado y operaciones de canciones
- Confirmación de eliminación

**Retorna:**
- `songs` - Lista de canciones
- `loading` - Estado de carga
- `loadSongs()` - Recargar canciones
- `deleteSong(id)` - Eliminar con confirmación

**Cuándo usar:**
- ✅ En cualquier pantalla que muestre lista de canciones

**Ejemplo de uso:**
```tsx
const { songs, loading, loadSongs, deleteSong } = useSongs();

useEffect(() => {
  loadSongs();
}, []);
```

---

### 📥 useSongImport.ts (72 líneas)

**Qué hace:**
- Lógica de importación de canciones
- Manejo de progreso

**Retorna:**
- `importing` - Estado de importación
- `handleImport(url)` - Importar canción

**Cuándo usar:**
- ✅ En pantallas de importación

---

### 📋 usePlaylist.ts (142 líneas)

**Qué hace:**
- Gestión de playlist vinculada
- Sincronización

**Retorna:**
- `hasLinkedPlaylist` - Si tiene playlist vinculada
- `linkedPlaylistName` - Nombre de la playlist
- `handleLinkPlaylist()` - Vincular playlist
- `handleSyncPlaylist()` - Sincronizar cambios
- `handleUnlinkPlaylist()` - Desvincular

**Cuándo usar:**
- ✅ En pantalla de biblioteca (library.tsx)

---

### 📝 useSongDetails.ts (126 líneas)

**Qué hace:**
- Edición de detalles de canciones
- Validación de campos

**Retorna:**
- `song` - Datos de la canción
- `loading` - Estado de carga
- `updateField(field, value)` - Actualizar campo
- `saveSong()` - Guardar cambios

**Cuándo usar:**
- ✅ En modales de edición de canciones

---

### 📊 useImportProgress.ts (106 líneas)

**Qué hace:**
- Polling de progreso de importación
- Actualización automática

**Retorna:**
- `progress` - Estado del progreso
- `isComplete` - Si la importación finalizó

**Cuándo usar:**
- ✅ Durante importaciones de playlists completas

---

### 🎨 useCustomAlert.ts (40 líneas)

**Qué hace:**
- Gestiona alertas/diálogos personalizados

**Retorna:**
- `showAlert(config)` - Mostrar alerta
- `hideAlert()` - Ocultar alerta
- `alertConfig` - Configuración actual

**Cuándo usar:**
- ✅ Para confirmaciones, mensajes de error, etc.

---

### 📚 useLibrarySongs.ts (105 líneas)

**Qué hace:**
- Estado completo de biblioteca
- Búsqueda y filtrado

**Retorna:**
- `songs`, `filteredSongs`
- `loading`, `refreshing`
- `searchQuery`, `searching`
- `loadSongs()`, `onRefresh()`, `handleSearch()`
- `deleteSong(id)`

**Cuándo usar:**
- ✅ En library.tsx (pantalla principal de biblioteca)

**Ejemplo:**
```tsx
const {
  filteredSongs,
  loading,
  searchQuery,
  handleSearch,
  deleteSong
} = useLibrarySongs();
```

---

### 🔄 usePlaylistSync.ts (124 líneas)

**Qué hace:**
- Lógica de sincronización de playlist
- Verificación automática al navegar

**Retorna:**
- `hasLinkedPlaylist`
- `linkedPlaylistName`
- `syncUpdates`
- `checkPlaylistStatus()`
- `handleSyncPlaylist()`
- `handleUnlinkPlaylist()`

**Cuándo usar:**
- ✅ En library.tsx para mostrar estado de sync

---

## 🧩 components/ (Componentes Reutilizables)

### 🎨 library/CustomAlertModal.tsx (135 líneas)

**Qué hace:**
- Modal de alerta personalizado
- Botones configurables

**Props:**
- `visible` - Mostrar/ocultar
- `title` - Título del modal
- `message` - Mensaje
- `onConfirm` - Callback al confirmar
- `onCancel` - Callback al cancelar

**Cuándo usar:**
- ✅ Para diálogos de confirmación
- ✅ Reemplaza Alert nativo para mejor UX

---

### 🎵 library/SongItem.tsx (200 líneas)

**Qué hace:**
- Renderiza una canción en la lista
- Acciones: editar, eliminar, ver detalles

**Props:**
- `song` - Datos de la canción
- `onDelete` - Callback al eliminar
- `onEdit` - Callback al editar

**Cuándo usar:**
- ✅ En listas de canciones (library.tsx)

**Ejemplo:**
```tsx
<FlatList
  data={songs}
  renderItem={({ item }) => (
    <SongItem
      song={item}
      onDelete={handleDelete}
      onEdit={handleEdit}
    />
  )}
/>
```

---

### 📦 setlist/ (Componentes de Setlist)

**Componentes disponibles:**
- `SetlistBlock.tsx` - Bloque de sección
- `KeySelectorModal.tsx` - Selector de tonalidad
- `SaveModal.tsx` - Modal para guardar setlist
- `SuggestionsModal.tsx` - Modal de sugerencias de IA

**Cuándo usar:**
- ✅ En app/setlist/new.tsx y app/setlist/[id].tsx

---

## 📱 app/ (Pantallas)

### 📚 (tabs)/library.tsx (2,328 líneas) ⚠️ PENDIENTE REFACTORIZAR

**Qué hace:**
- Pantalla principal de biblioteca de canciones
- Búsqueda, filtrado, importación, playlist sync

**Debería usar:**
- ✅ `useLibrarySongs()` para estado
- ✅ `usePlaylistSync()` para sync
- ✅ `useSongImport()` para importación
- ✅ `SongItem` para items de lista

**Estado actual:**
- ⚠️ Demasiado monolítico (2,328 líneas)
- ⚠️ Todos los hooks ya existen pero no se usan
- ⚠️ Próximo a refactorizar

---

### 📝 setlist/new.tsx (524 líneas) ⚠️ PENDIENTE REFACTORIZAR

**Qué hace:**
- Crear nuevo setlist
- Arrastrar y soltar canciones
- Sugerencias de IA

**Debería usar:**
- ✅ Componentes de `components/setlist/`
- ✅ Custom hook `useSetlistBuilder()` (por crear)

**Estado actual:**
- ⚠️ Muy largo (524 líneas)
- ⚠️ Componentes ya existen pero la pantalla no los usa bien

---

### 📋 setlist/[id].tsx

**Qué hace:**
- Ver y editar setlist existente
- Misma lógica que new.tsx pero en modo edición

---

### 🔐 auth/ (Login y Signup)

**login.tsx y signup.tsx:**
- Autenticación con Firebase
- Formularios de entrada
- Manejo de errores

**Cuándo modificar:**
- ✅ Agregar **autenticación social** (Google, Apple)
- ✅ Cambiar **diseño de formularios**

---

## 🛠️ lib/utils.ts

**Qué hace:**
- Funciones utilitarias varias

**Funciones útiles:**
- `formatDuration(seconds)` - Formato de duración (3:45)
- `formatDate(date)` - Formato de fechas
- `debounce(fn, delay)` - Debounce para búsquedas
- `validateBPM(bpm)` - Validar BPM

**Cuándo usar:**
- ✅ Para formateo y validaciones comunes

---

## 📴 lib/offlineSync.ts

**Qué hace:**
- Caché local con AsyncStorage
- Cola de operaciones pendientes
- Sincronización automática

**Funciones principales:**
- `getCachedSongs()` - Obtener canciones cacheadas
- `addPendingOperation(operation)` - Agregar operación a cola
- `updateCachedSong(song)` - Actualizar caché local
- `syncPendingOperations()` - Sincronizar con backend

**Cuándo modificar:**
- ✅ Cambiar **estrategia de caché**
- ✅ Agregar **resolución de conflictos**
- ⚠️ **COMPLEJO** - Tocar con cuidado

---

## 🔥 lib/firebase.ts

**Qué hace:**
- Inicializa Firebase en el frontend
- Configuración de auth

**Cuándo modificar:**
- ❌ **RARA VEZ** - Solo si cambias config de Firebase

---

# 🎯 Guía Rápida de Modificaciones

## "Quiero agregar un nuevo campo a las canciones"

1. **Backend:** Agrega el campo en `models.py` → clase `Song`
2. **Frontend:** Agrega el tipo en `lib/services/apiConfig.ts` → interface `Song`
3. **IA (opcional):** Modifica el prompt en `services/ai_service.py`

---

## "Quiero cambiar cómo se analizan las canciones con IA"

1. **Modifica el prompt** en `backend/services/ai_service.py` → función `analyze_song_with_ai()`
2. **Ajusta el parsing** en la misma función (regex o JSON parsing)
3. **Opcional:** Actualiza `models.Song` si agregas campos nuevos

---

## "Quiero agregar soporte para Spotify"

1. **Backend:**
   - Crea `services/spotify_service.py` (similar a youtube_service.py)
   - Crea `routes/spotify_routes.py` (similar a auth_routes.py)
   - Registra las rutas en `server.py`
   
2. **Frontend:**
   - Crea `lib/services/spotifyService.ts`
   - Exporta en `lib/services/index.ts`
   - Usa en componentes que necesiten Spotify

---

## "Quiero mejorar el algoritmo de sugerencias"

1. **Modifica** `backend/routes/suggestions_routes.py`
2. **Cambia pesos** de similitud (BPM, mood, key, etc.)
3. **Opcional:** Implementa machine learning para aprender preferencias

---

## "Quiero agregar filtros de búsqueda (por BPM, key, etc.)"

1. **Backend:** Agrega parámetros a `routes/songs_routes.py` → endpoint `/search`
2. **Frontend:** 
   - Modifica `lib/services/songsService.ts` → función `searchByTheme()`
   - Agrega UI de filtros en `app/(tabs)/library.tsx`
   - Usa `useLibrarySongs()` hook que ya existe

---

## "Quiero cambiar el timeout de peticiones HTTP"

1. **Modifica** `frontend/lib/services/apiConfig.ts`
2. **Cambia** parámetro `timeout` en función `httpRequest()`

---

## "Quiero agregar notificaciones cuando hay nuevas canciones en la playlist"

1. **Backend:** Modifica `routes/playlists_routes.py` → `/check-sync`
2. **Frontend:**
   - Agrega lógica en `lib/hooks/usePlaylistSync.ts`
   - Muestra notificación cuando `syncUpdates.length > 0`

---

## "Quiero que la app funcione completamente offline"

- **Ya está implementado** en `lib/offlineSync.ts`
- Canciones se cachean automáticamente
- Operaciones se guardan en cola
- Sincroniza cuando vuelve la conexión

**Para mejorar:**
1. Agrega más operaciones a la cola en `offlineSync.ts`
2. Modifica `lib/services/` para usar caché primero
3. Implementa estrategias de resolución de conflictos

---

# 📞 Resumen Final

| **Modificación** | **Archivos a Revisar** |
|------------------|------------------------|
| Campos de canciones | `backend/models.py`, `frontend/lib/services/apiConfig.ts` |
| Análisis de IA | `backend/services/ai_service.py` |
| OAuth/Autenticación | `backend/routes/auth_routes.py`, `backend/dependencies.py` |
| Importación de canciones | `backend/routes/songs_routes.py`, `backend/services/batch_service.py` |
| Sugerencias de IA | `backend/routes/suggestions_routes.py` |
| UI de biblioteca | `frontend/app/(tabs)/library.tsx`, hooks en `frontend/lib/hooks/` |
| UI de setlists | `frontend/app/setlist/`, componentes en `frontend/components/setlist/` |
| Caché/Offline | `frontend/lib/offlineSync.ts` |
| Configuración | `backend/config.py`, archivos `.env` |

---

**¿Necesitas modificar algo? Busca en esta guía y sabrás exactamente qué archivo editar. 🎯**
