# Implementación de YouTube OAuth 2.0

## Resumen
Se implementó un flujo completo de OAuth 2.0 para permitir a los usuarios autenticarse con YouTube y acceder a sus playlists privadas. Esta implementación permite importar playlists privadas que antes estaban bloqueadas.

## Arquitectura

### Backend (Python/FastAPI)

#### 1. Configuración OAuth
**Archivo**: `backend/.env`
```
YOUTUBE_CLIENT_ID=481287880811-mrrh5hgkfu9dmhq7qpaf5e26jp34gdiu.apps.googleusercontent.com
YOUTUBE_CLIENT_SECRET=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
YOUTUBE_REDIRECT_URI=http://localhost:8000/api/auth/youtube/callback
```

**Archivo**: `backend/server.py`
```python
YOUTUBE_SCOPES = ['https://www.googleapis.com/auth/youtube.readonly']
YOUTUBE_CLIENT_CONFIG = {
    "web": {
        "client_id": os.getenv("YOUTUBE_CLIENT_ID"),
        "client_secret": os.getenv("YOUTUBE_CLIENT_SECRET"),
        "redirect_uris": [os.getenv("YOUTUBE_REDIRECT_URI")],
        "auth_uri": "https://accounts.google.com/o/oauth2/auth",
        "token_uri": "https://oauth2.googleapis.com/token"
    }
}
```

#### 2. Funciones Helper

##### Obtener Token OAuth del Usuario
```python
async def get_youtube_oauth_token(user_id: str) -> Optional[Dict[str, Any]]
```
- Busca el token en Firestore (`youtube_tokens` collection)
- Verifica si el token está expirado
- Si está expirado, lo refresca automáticamente
- Retorna el token válido o None si no existe

##### Guardar Token OAuth
```python
async def save_youtube_oauth_token(user_id: str, token: Dict[str, Any])
```
- Guarda el token en Firestore keyed por `user_id`
- Almacena: access_token, refresh_token, expiry, scopes

##### Refrescar Token Expirado
```python
async def refresh_youtube_token(user_id: str, refresh_token: str)
```
- Usa el refresh_token para obtener un nuevo access_token
- Actualiza el token en Firestore
- Usa la librería `google.auth.transport.requests`

##### Obtener Servicio de YouTube
```python
async def get_youtube_service(user_id: str)
```
- Obtiene el token OAuth del usuario
- Crea un objeto `Credentials` con el token
- Construye el servicio de YouTube API v3 usando `googleapiclient.discovery.build()`

##### Fetch Playlist con OAuth
```python
async def fetch_playlist_with_oauth(playlist_url: str, user_id: str, max_songs: int = 50)
```
- Extrae el playlist_id de la URL
- Obtiene el servicio de YouTube autenticado
- Usa `youtube.playlistItems().list()` para obtener videos
- Retorna lista de videos con formato estándar: `[{id, title, url}]`

#### 3. Endpoints OAuth

##### Iniciar Autorización
```
GET /api/auth/youtube/authorize
```
**Respuesta**:
```json
{
  "authorization_url": "https://accounts.google.com/o/oauth2/auth?..."
}
```
- Genera URL de autorización de Google
- Include scopes: `youtube.readonly`
- Usa `google_auth_oauthlib.flow.Flow`

##### Callback de OAuth
```
GET /api/auth/youtube/callback?code=...&state=...
```
**Respuesta**:
```json
{
  "success": true,
  "message": "Autenticación exitosa"
}
```
- Recibe el código de autorización de Google
- Intercambia el código por tokens (access + refresh)
- Guarda los tokens en Firestore
- Redirige a la app con estado de éxito

##### Verificar Estado de Autenticación
```
GET /api/auth/youtube/status
```
**Respuesta**:
```json
{
  "connected": true,
  "email": "user@gmail.com"
}
```
- Verifica si el usuario tiene token OAuth válido
- Retorna información de la cuenta conectada

##### Revocar Autenticación
```
POST /api/auth/youtube/revoke
```
**Respuesta**:
```json
{
  "success": true,
  "message": "Autenticación revocada"
}
```
- Elimina el token de Firestore
- Revoca el acceso en Google (opcional)

#### 4. Integración en Import Endpoints

##### Import Playlist (`POST /songs/import-playlist`)
**Estrategia OAuth-First**:
1. Intenta obtener playlist con OAuth si el usuario está autenticado
2. Si OAuth falla o no está disponible, fallback a yt-dlp (playlists públicas)
3. Proporciona mensajes claros guiando al usuario a autorizar si es necesario

**Código**:
```python
# Try OAuth first
try:
    playlist_videos = await fetch_playlist_with_oauth(request.playlist_url, user['uid'], request.max_songs)
    used_oauth = True
except HTTPException:
    pass  # User not authenticated, try yt-dlp

# Fallback to yt-dlp for public playlists
if not playlist_videos:
    # ... yt-dlp logic ...
```

##### Link Playlist (`POST /playlists/link`)
**Misma estrategia OAuth-First**:
- Intenta obtener info de playlist con OAuth primero
- Fallback a yt-dlp si no hay OAuth
- Actualiza mensajes de error para mencionar autorización

### Frontend (React Native/TypeScript)

#### 1. API Client
**Archivo**: `frontend/lib/api.ts`

Nuevos métodos agregados:
```typescript
async getYouTubeAuthUrl()
async getYouTubeAuthStatus()
async revokeYouTubeAuth()
```

#### 2. Estado de OAuth
**Archivo**: `frontend/app/(tabs)/library.tsx`

```typescript
const [youtubeConnected, setYoutubeConnected] = useState(false);
const [checkingAuth, setCheckingAuth] = useState(false);
```

#### 3. Funciones de Gestión

##### Verificar Estado
```typescript
const checkYouTubeAuthStatus = async () => {
  const response = await apiClient.getYouTubeAuthStatus();
  setYoutubeConnected(response.connected || false);
}
```

##### Conectar YouTube
```typescript
const handleConnectYouTube = async () => {
  const response = await apiClient.getYouTubeAuthUrl();
  const authUrl = response.authorization_url;
  
  Alert.alert(
    'Autorizar YouTube',
    'Se abrirá tu navegador...',
    [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Continuar',
        onPress: () => Linking.openURL(authUrl)
      }
    ]
  );
}
```

##### Desconectar YouTube
```typescript
const handleDisconnectYouTube = async () => {
  Alert.alert(
    'Desconectar YouTube',
    '¿Estás seguro?',
    [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Desconectar',
        style: 'destructive',
        onPress: async () => {
          await apiClient.revokeYouTubeAuth();
          setYoutubeConnected(false);
        }
      }
    ]
  );
}
```

#### 4. UI Components

##### Botón de Conexión (Cuando no está conectado)
```tsx
<TouchableOpacity 
  style={styles.authConnectButton}
  onPress={handleConnectYouTube}
>
  <Ionicons name="logo-youtube" size={24} color="#fff" />
  <View style={styles.authButtonTextContainer}>
    <Text style={styles.authConnectText}>Conectar YouTube</Text>
    <Text style={styles.authConnectSubtext}>Para acceder a playlists privadas</Text>
  </View>
</TouchableOpacity>
```

##### Estado Conectado (Cuando está conectado)
```tsx
<View style={styles.authConnectedBox}>
  <View style={styles.authConnectedInfo}>
    <Ionicons name="checkmark-circle" size={24} color="#4CAF50" />
    <View style={styles.authTextContainer}>
      <Text style={styles.authConnectedText}>YouTube Conectado</Text>
      <Text style={styles.authSubtext}>Puedes importar playlists privadas</Text>
    </View>
  </View>
  <TouchableOpacity 
    style={styles.authDisconnectButton}
    onPress={handleDisconnectYouTube}
  >
    <Text style={styles.authDisconnectText}>Desconectar</Text>
  </TouchableOpacity>
</View>
```

#### 5. Estilos
```typescript
// Contenedor OAuth
youtubeAuthContainer: {
  marginBottom: 16,
},

// Box de éxito (verde)
authConnectedBox: {
  backgroundColor: '#E8F5E9',
  borderRadius: 12,
  padding: 12,
  borderWidth: 1,
  borderColor: '#4CAF50',
},

// Botón de conexión (rojo YouTube)
authConnectButton: {
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'center',
  backgroundColor: '#FF0000',
  paddingVertical: 12,
  borderRadius: 12,
  gap: 10,
},
```

## Flujo de Usuario

### Primera Vez (No Autenticado)
1. Usuario intenta importar una playlist privada
2. Backend intenta con yt-dlp y falla
3. Error message: "La playlist es privada. Por favor, autoriza tu cuenta de YouTube..."
4. Usuario va a "Carga Masiva" en el modal de importación
5. Ve botón "Conectar YouTube"
6. Presiona el botón
7. Se abre navegador con página de autorización de Google
8. Usuario autoriza el acceso
9. Redirige a `/api/auth/youtube/callback`
10. Backend guarda los tokens
11. Frontend actualiza estado a "YouTube Conectado"

### Importación con OAuth (Ya Autenticado)
1. Usuario ingresa URL de playlist privada
2. Backend intenta con OAuth primero
3. Usa `fetch_playlist_with_oauth()` 
4. Obtiene videos exitosamente
5. Procesa e importa las canciones
6. Todo funciona sin errores

### Token Refresh Automático
- Cuando un token está expirado:
  1. `get_youtube_oauth_token()` detecta expiración
  2. Llama a `refresh_youtube_token()` automáticamente
  3. Usa el `refresh_token` para obtener nuevo `access_token`
  4. Actualiza Firestore con el nuevo token
  5. Retorna el token refrescado
- El usuario nunca ve interrupciones

## Base de Datos (Firestore)

### Collection: `youtube_tokens`
**Document ID**: `{user_id}`

**Estructura**:
```javascript
{
  user_id: "firebase_user_id",
  access_token: "ya29.a0...",
  refresh_token: "1//0e...",
  token_uri: "https://oauth2.googleapis.com/token",
  client_id: "481287880811-...",
  client_secret: "GOCSPX-...",
  scopes: ["https://www.googleapis.com/auth/youtube.readonly"],
  expiry: "2025-01-15T10:30:00.000Z"
}
```

## Dependencias Instaladas

### Backend
```
google-auth-oauthlib==1.2.1  # Flujo OAuth
google-api-python-client==2.189.0  # YouTube Data API
google-auth==2.49.0.dev0  # Autenticación base
```

### Frontend
No requiere dependencias adicionales (usa APIs nativas de React Native)

## Configuración en Google Cloud Console

### OAuth 2.0 Client ID
- **Tipo**: Aplicación web
- **Client ID**: `481287880811-mrrh5hgkfu9dmhq7qpaf5e26jp34gdiu.apps.googleusercontent.com`
- **Client Secret**: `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`
- **URIs de redireccionamiento autorizados**: 
  - `http://localhost:8000/api/auth/youtube/callback`
  - (Agregar dominio de producción cuando se despliegue)

### APIs Habilitadas
- YouTube Data API v3

### Scopes Utilizados
- `https://www.googleapis.com/auth/youtube.readonly`: Acceso de solo lectura a cuenta de YouTube, incluyendo playlists privadas

## Seguridad

### Tokens
- Almacenados en Firestore (no en frontend)
- Encriptados en tránsito (HTTPS)
- Solo accesibles por el usuario propietario
- Refresh automático sin intervención del usuario

### Scopes Mínimos
- Solo se pide acceso de lectura a YouTube
- No se pide acceso de escritura
- No se accede a otros servicios de Google

### Revocación
- Usuario puede revocar acceso en cualquier momento
- Token se elimina de Firestore inmediatamente
- Opcional: también se puede revocar en Google (línea comentada en código)

## Testing

### Flujo Manual
1. Iniciar backend: `cd backend && python server.py`
2. Verificar que `.env` tiene las credenciales OAuth
3. Iniciar frontend: `cd frontend && npx expo start`
4. En la app:
   - Ir a "Biblioteca"
   - Presionar "Agregar Canción"
   - Tab "Carga Masiva"
   - Presionar "Conectar YouTube"
   - Autorizar en el navegador
   - Volver a la app
   - Verificar que dice "YouTube Conectado"
   - Ingresar URL de playlist privada
   - Presionar "Importar Playlist"
   - Verificar que las canciones se importan correctamente

### Casos de Prueba
- ✅ Usuario no autenticado intenta importar playlist privada → Error claro
- ✅ Usuario conecta YouTube → Token guardado en Firestore
- ✅ Usuario importa playlist privada con OAuth → Éxito
- ✅ Token expirado → Se refresca automáticamente
- ✅ Usuario desconecta YouTube → Token eliminado
- ✅ Usuario intenta importar playlist pública sin OAuth → Funciona con yt-dlp

## Próximos Pasos (Opcional)

### Producción
1. Registrar dominio de producción en Google Cloud Console
2. Actualizar `YOUTUBE_REDIRECT_URI` al dominio de prod
3. Considerar usar variables de entorno separadas para dev/prod
4. Implementar logging de errores OAuth
5. Agregar métricas de uso de OAuth

### Mejoras UX
1. Mostrar email de cuenta de YouTube conectada
2. Botón de "Reconectar" si hay error de token
3. Indicador visual durante proceso de autorización
4. Tutorial en primera conexión
5. Link a configuración de Google para gestionar permisos

### Optimizaciones
1. Cache de playlists fetched con OAuth
2. Batch requests para playlists grandes
3. Rate limiting para API de YouTube
4. Manejo de cuotas de YouTube API

## Problemas Conocidos y Soluciones

### Problema: "Playlist privada"
**Solución**: Usuario debe conectar su cuenta de YouTube con OAuth

### Problema: Token expirado
**Solución**: Se refresca automáticamente, transparente para el usuario

### Problema: Usuario cierra navegador antes de autorizar
**Solución**: Puede reintentar, no hay efecto secundario

### Problema: Cuota de YouTube API excedida
**Solución**: Mensaje de error claro, reintentar más tarde (cuota se resetea diariamente)

## Contacto y Soporte

Para problemas con OAuth:
1. Verificar que las credenciales en `.env` son correctas
2. Verificar que YouTube Data API v3 está habilitada en Google Cloud
3. Verificar que el redirect URI está autorizado en Google Cloud Console
4. Revisar logs del backend para errores específicos

---

**Implementación completada**: 2025-01-14
**Última actualización**: 2025-01-14
