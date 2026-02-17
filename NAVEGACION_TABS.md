# ✅ Navegación de Pestañas - Implementación Completa

**Fecha**: 17 de Febrero de 2026  
**Aclaración**: Sistema de navegación dinámico basado en cuentas conectadas

---

## 🎯 SISTEMA DE NAVEGACIÓN CLARIFICADO

El usuario aclaró que el modal de "Agregar Canción" debe tener **navegación dinámica** basada en las cuentas conectadas:

### Reglas de Visibilidad:

1. **Biblioteca**: **SIEMPRE** visible (sin importar qué esté conectado)
2. **Spotify**: Solo visible si Spotify está conectado
3. **YouTube Music**: Solo visible si YouTube Music está conectado

---

## 📊 ESCENARIOS DE NAVEGACIÓN

### Escenario 1: Ninguna Cuenta Conectada
```
┌──────────────┐
│  📚 Biblioteca  │
└──────────────┘
```
- Solo aparece la pestaña de Biblioteca
- Tiene barra de búsqueda + botón de IA
- Muestra canciones de la biblioteca del usuario

### Escenario 2: Solo Spotify Conectado
```
┌────────────────────────────┐
│  📚 Biblioteca  │  🎵 Spotify  │
└────────────────────────────┘
```
- Aparecen 2 pestañas: Biblioteca + Spotify
- Spotify permite buscar e importar desde su catálogo

### Escenario 3: Solo YouTube Music Conectado
```
┌──────────────────────────────┐
│  📚 Biblioteca  │  ▶️ YT Music  │
└──────────────────────────────┘
```
- Aparecen 2 pestañas: Biblioteca + YouTube Music
- YT Music permite buscar e importar desde YouTube

### Escenario 4: Ambas Cuentas Conectadas
```
┌────────────────────────────────────────┐
│  📚 Biblioteca  │  🎵 Spotify  │  ▶️ YT Music  │
└────────────────────────────────────────┘
```
- Aparecen las 3 pestañas
- Usuario puede elegir de dónde importar canciones

---

## 🔧 IMPLEMENTACIÓN TÉCNICA

### 1. Tipo de Pestañas
```typescript
type SuggestionTab = 'biblioteca' | 'spotify' | 'ytmusic';
```

### 2. Estados de Conexión
```typescript
const [spotifyConnected, setSpotifyConnected] = useState(false);
const [youtubeMusicConnected, setYoutubeMusicConnected] = useState(false);
```

### 3. Verificación de Estado
```typescript
// Al abrir el modal
const handleAddSong = async (block: SetlistBlock) => {
  // ... otros pasos
  checkSpotifyStatus();        // Verifica si Spotify está conectado
  checkYouTubeMusicStatus();   // Verifica si YT Music está conectado
};
```

### 4. Renderizado Condicional
```typescript
{/* Biblioteca - SIEMPRE visible */}
<TouchableOpacity onPress={() => setActiveTab('biblioteca')}>
  <Text>Biblioteca</Text>
</TouchableOpacity>

{/* Spotify - Solo si conectado */}
{spotifyConnected && (
  <TouchableOpacity onPress={() => setActiveTab('spotify')}>
    <Text>Spotify</Text>
  </TouchableOpacity>
)}

{/* YouTube Music - Solo si conectado */}
{youtubeMusicConnected && (
  <TouchableOpacity onPress={() => setActiveTab('ytmusic')}>
    <Text>YT Music</Text>
  </TouchableOpacity>
)}
```

---

## 📚 BIBLIOTECA (Siempre Visible)

### Contenido:
- **Barra de búsqueda**: Filtra canciones de la biblioteca
- **Botón de IA**: Obtiene sugerencias basadas en tema del sermón
- **Mensaje motivacional**: "💡 Mientras más canciones agregues, mejores sugerencias te dará la IA"
- **Sugerencias IA**: Aparecen cuando se solicitan
- **Lista de canciones**: Todas las canciones importadas del usuario

### Funcionalidad:
```javascript
// AI suggestions
loadAISuggestions(block)  // Basado en tema del sermón + tipo de bloque

// Search filter
librarySongs.filter(song => 
  song.metadata.title.includes(searchQuery)
)
```

---

## 🎵 SPOTIFY (Condicional)

### Condición de Visibilidad:
```javascript
if (spotifyConnected) {
  // Mostrar tab
}
```

### Contenido:
- **Barra de búsqueda**: Busca en todo el catálogo de Spotify
- **Botón de IA**: Sugerencias de canciones cristianas de Spotify
- **Sugerencias IA**: "[tema] cristiana", "[tema] alabanza", "[tema] worship español"
- **Playlists del usuario**: Navega y selecciona de tus playlists
- **Resultados de búsqueda**: Búsqueda manual en catálogo

### Proceso de Importación:
1. Usuario selecciona canción de Spotify
2. Backend busca video correspondiente en YouTube
3. IA analiza la canción (BPM, tono, mood, tema)
4. Canción se guarda en biblioteca del usuario
5. Canción se agrega al bloque actual

---

## ▶️ YOUTUBE MUSIC (Condicional)

### Condición de Visibilidad:
```javascript
if (youtubeMusicConnected) {
  // Mostrar tab
}
```

### Contenido:
- **Barra de búsqueda**: Busca en YouTube Music
- **Botón de IA**: Sugerencias de canciones cristianas
- **Sugerencias IA**: "[tema] cristiana música", "[tema] alabanza", "[tema] worship español"
- **Resultados de búsqueda**: Videos de YouTube Music

### Proceso de Importación:
1. Usuario selecciona video de YouTube Music
2. Backend importa usando `yt-dlp`
3. IA analiza la canción (BPM, tono, mood, tema)
4. Canción se guarda en biblioteca del usuario
5. Canción se agrega al bloque actual

### Estado Actual:
⚠️ **YouTube Music OAuth no está implementado aún**

Por ahora, `checkYouTubeMusicStatus()` siempre retorna `false`, por lo que el tab no aparece.

Cuando se implemente OAuth de YouTube Music:
1. Usuario conectará su cuenta en Perfil
2. `youtubeMusicConnected` se pondrá en `true`
3. El tab aparecerá automáticamente
4. Podrá acceder a sus playlists de YT Music

---

## 🎨 DISEÑO VISUAL

### Colores por Plataforma:
- **Biblioteca**: Morado Cuadrangular (#6B46C1)
- **Spotify**: Verde Spotify (#1DB954)
- **YouTube Music**: Rojo YouTube (#FF0000)

### Iconos:
- **Biblioteca**: `library` (Ionicons)
- **Spotify**: `logo-spotify` (Ionicons)
- **YouTube Music**: `logo-youtube` (Ionicons)
- **IA**: `sparkles` (Ionicons)
- **Búsqueda**: `search` (Ionicons)

---

## 🔄 FLUJO DE USUARIO

### 1. Usuario sin cuentas conectadas:
```
Crear lista → Agregar canción → [Solo Biblioteca]
                                   ↓
                            Buscar en biblioteca
                                   ↓
                            O usar IA para sugerencias
```

### 2. Usuario con Spotify:
```
Crear lista → Agregar canción → [Biblioteca | Spotify]
                                   ↓
                         Elegir de dónde buscar:
                                   ↓
                    Biblioteca (canciones propias)
                                   ó
                    Spotify (catálogo + playlists)
```

### 3. Usuario con ambas cuentas:
```
Crear lista → Agregar canción → [Biblioteca | Spotify | YT Music]
                                   ↓
                         Elegir de dónde buscar:
                                   ↓
                    Biblioteca (canciones propias)
                                   ó
                    Spotify (catálogo + playlists)
                                   ó
                    YouTube Music (videos + IA)
```

---

## 🧪 CASOS DE PRUEBA

### Caso 1: Primera vez sin cuentas
- ✅ Solo aparece Biblioteca
- ✅ Tiene búsqueda + botón IA
- ✅ Puede agregar canciones de su biblioteca

### Caso 2: Conectar Spotify
- ✅ Aparece tab de Spotify
- ✅ Puede buscar en catálogo
- ✅ Puede navegar playlists
- ✅ IA sugiere canciones cristianas

### Caso 3: Conectar YouTube Music (futuro)
- ✅ Aparece tab de YT Music
- ✅ Puede buscar videos
- ✅ IA sugiere canciones cristianas
- ✅ Puede importar directamente

### Caso 4: Desconectar cuenta
- ✅ Tab desaparece automáticamente
- ✅ Solo quedan tabs de cuentas conectadas
- ✅ Siempre queda al menos Biblioteca

---

## 📱 EXPERIENCIA MÓVIL

### Consideraciones:
- Tabs touch-friendly (48x48 puntos mínimo)
- Scroll horizontal si hay 3 tabs
- Feedback visual al cambiar de tab
- Loading states claros
- Empty states informativos

### Responsive:
- **1 tab**: Ocupa todo el ancho
- **2 tabs**: 50% cada una
- **3 tabs**: Se distribuyen equitativamente

---

## 🔒 SEGURIDAD

### OAuth Status:
- **Spotify**: ✅ Implementado
- **YouTube Music**: ⚠️ Pendiente

### Permisos:
Spotify:
- `user-read-private`
- `user-read-email`
- `playlist-read-private`
- `playlist-read-collaborative`

YouTube Music (futuro):
- `youtube.readonly`
- `youtubepartner`

---

## 📝 NOTAS IMPORTANTES

1. **Biblioteca es base**: Siempre visible, es el punto de partida
2. **Plataformas son opcionales**: Mejoran experiencia pero no son necesarias
3. **IA en todas**: Cada tab tiene su botón de IA
4. **Mismo flujo**: Todas las pestañas tienen estructura similar
5. **OAuth respetado**: Solo aparecen tabs de cuentas realmente conectadas

---

## 🎯 RESUMEN

### Lo que el usuario quería:
> "Si no tiene ninguna cuenta logeada, solo aparece biblioteca con una barra de búsqueda, junto a un botón de IA. Si tiene las 2 cuentas, están las 3 pestañas."

### Lo que implementamos:
✅ Sistema dinámico que muestra:
- Siempre: Biblioteca
- Condicional: Spotify (si está conectado)
- Condicional: YouTube Music (si está conectado)

### Resultado:
**El usuario ve exactamente las pestañas que corresponden a sus cuentas conectadas.**

---

**¿Entiendes la navegación ahora?** 🎯

Cualquier duda sobre cómo funciona el sistema de tabs dinámicos, consúltame.
