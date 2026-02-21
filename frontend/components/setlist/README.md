# Componentes Setlist

Esta carpeta contiene los componentes refactorizados del flujo de creación de listas de adoración.

## Estructura

### `types.ts`
Define los tipos TypeScript compartidos:
- `SetlistSong`: Canción con clave personalizada opcional
- `SetlistBlock`: Bloque de canciones (rápidas, lentas, ofrenda, etc.)
- `YouTubeVideo`: Video de YouTube
- `SpotifyTrack`: Canción de Spotify
- Constantes de tonalidades musicales (`MUSICAL_KEYS`, `KEY_DISPLAY`)
- Función helper `getDisplayKey()`

### `SetlistBlock.tsx`
Componente que renderiza un bloque de la lista (rápidas, ofrenda, lentas, etc.):
- Muestra el título del bloque con su color
- Lista las canciones agregadas con sus metadatos
- Permite agregar/eliminar canciones
- Selector de tonalidad para el bloque y cada canción
- ~200 líneas

### `SaveModal.tsx`
Modal para guardar la lista de adoración:
- Input para el nombre de la lista
- Botones de cancelar/guardar
- Indica estado de guardado (loading)
- ~150 líneas

### `KeySelectorModal.tsx`
Modal para seleccionar tonalidad musical:
- Grid de 12 tonalidades (Do, Do#, Re, etc.)
- Soporta selección para bloques o canciones individuales
- Opción "Usar del Bloque" para canciones
- ~150 líneas

### `LibraryTab.tsx`
Pestaña de biblioteca dentro del modal de sugerencias:
- Búsqueda de canciones por nombre/artista/etiquetas
- Búsqueda semántica por tema/emoción
- Botón de sugerencias de IA (opcional)
- Lista de canciones con filtrado
- ~350 líneas

### `SuggestionsModal.tsx`
Modal principal para agregar canciones:
- Envuelve el componente LibraryTab
- Header con botón de cerrar
- ~100 líneas

### `index.ts`
Archivo barril que exporta todos los componentes para facilitar las importaciones.

## Refactorización

**Archivo original**: `frontend/app/setlist/new.tsx` - **2,734 líneas**
**Archivo refactorizado**: `frontend/app/setlist/new.tsx` - **541 líneas** (~80% de reducción)

### Beneficios
- ✅ Código más legible y mantenible
- ✅ Componentes reutilizables
- ✅ Separación de responsabilidades
- ✅ Más fácil de testear
- ✅ Más fácil de extender (agregar nuevas pestañas, etc.)

### Backup
Se creó un backup del archivo original en:
`frontend/app/setlist/new.tsx.backup`
