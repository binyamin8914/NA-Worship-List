# 🔐 Guía de Credenciales

Esta guía explica cómo obtener TODAS las credenciales necesarias para que la app funcione correctamente.

---

## 📋 Resumen de Credenciales

La app requiere **13 credenciales** en total:

1. **Firebase Frontend** (7 credenciales) → `frontend/.env`
2. **Firebase Backend** (1 archivo JSON) → `backend/.env`
3. **Gemini AI** (1 clave API - GRATIS) → `backend/.env`
4. **Spotify OAuth** (2 credenciales) → `backend/.env`
5. **YouTube Music OAuth** (2 credenciales) → `backend/.env`

---

## 1️⃣ Firebase Frontend (7 credenciales)

### ¿Qué necesitas?
Configuración del proyecto Firebase para la app móvil.

### ¿Dónde obtenerlas?

1. Ve a [Firebase Console](https://console.firebase.google.com/)
2. Selecciona tu proyecto (o crea uno nuevo)
3. Ve a **Configuración del proyecto** (ícono de engranaje)
4. En la sección **Tus apps**, selecciona tu app web
5. Copia la configuración que aparece en `firebaseConfig`

### ¿Dónde colocarlas?

Archivo: `frontend/.env`

```env
EXPO_PUBLIC_FIREBASE_API_KEY=AIzaSyXXXXXXXXXXXXXXXXXXXXXXXXXXXXX
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=tu-proyecto.firebaseapp.com
EXPO_PUBLIC_FIREBASE_PROJECT_ID=tu-proyecto-id
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=tu-proyecto.appspot.com
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=123456789012
EXPO_PUBLIC_FIREBASE_APP_ID=1:123456789012:web:abcdef123456
EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID=G-XXXXXXXXXX
```

---

## 2️⃣ Firebase Backend (Service Account)

### ¿Qué necesitas?
Un archivo JSON con las credenciales de la cuenta de servicio para que el backend acceda a Firebase.

### ¿Dónde obtenerlo?

1. Ve a [Firebase Console](https://console.firebase.google.com/)
2. Selecciona tu proyecto
3. Ve a **Configuración del proyecto** → pestaña **Cuentas de servicio**
4. Click en **Generar nueva clave privada**
5. Se descargará un archivo JSON

### ¿Dónde colocarlo?

El archivo JSON contiene varios campos. Necesitas estos 3 en `backend/.env`:

```env
FIREBASE_PROJECT_ID=tu-proyecto-id
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nMIIE...tu-clave-privada...==\n-----END PRIVATE KEY-----\n"
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@tu-proyecto.iam.gserviceaccount.com
```

**Importante:** La clave privada debe incluir `\n` donde hay saltos de línea.

---

## 3️⃣ Gemini AI (GRATIS)

### ¿Qué necesitas?
Una clave API de Google Gemini para el análisis de canciones con IA.

### ¿Dónde obtenerla?

1. Ve a [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Inicia sesión con tu cuenta de Google
3. Click en **Create API Key**
4. Selecciona un proyecto de Google Cloud (o crea uno)
5. Copia la clave generada

### ¿Dónde colocarla?

Archivo: `backend/.env`

```env
EMERGENT_LLM_KEY=AIzaSyXXXXXXXXXXXXXXXXXXXXXXXXXXXXX
```

### Costo
**GRATIS** - Google Gemini tiene un tier gratuito muy generoso (60 solicitudes por minuto).

---

## 4️⃣ Spotify OAuth (2 credenciales)

### ¿Qué necesitas?
Credenciales OAuth para conectar con la API de Spotify.

### ¿Dónde obtenerlas?

1. Ve a [Spotify Developer Dashboard](https://developer.spotify.com/dashboard)
2. Inicia sesión con tu cuenta de Spotify
3. Click en **Create app**
4. Completa:
   - **App name:** Worship List (o el que prefieras)
   - **App description:** Planificador de cultos de adoración
   - **Redirect URI:** `https://na-worshiplist.firebaseapp.com/api/auth/spotify/callback`
   - (O tu URL de backend + `/api/auth/spotify/callback`)
5. Acepta los términos
6. Una vez creada la app, verás:
   - **Client ID**
   - **Client Secret** (click en "Show Client Secret")

### ¿Dónde colocarlas?

Archivo: `backend/.env`

```env
SPOTIFY_CLIENT_ID=tu_client_id_aqui
SPOTIFY_CLIENT_SECRET=tu_client_secret_aqui
SPOTIFY_REDIRECT_URI=https://na-worshiplist.firebaseapp.com/api/auth/spotify/callback
```

**Importante:** El `SPOTIFY_REDIRECT_URI` debe coincidir EXACTAMENTE con lo que configuraste en Spotify Dashboard.

---

## 5️⃣ YouTube Music OAuth (2 credenciales)

### ¿Qué necesitas?
Credenciales OAuth de Google Cloud para conectar con YouTube Music.

### ¿Dónde obtenerlas?

1. Ve a [Google Cloud Console](https://console.cloud.google.com/)
2. Selecciona tu proyecto (o crea uno)
3. Ve a **APIs & Services** → **Credentials**
4. Click en **Create Credentials** → **OAuth 2.0 Client ID**
5. Si es tu primera vez:
   - Configura la pantalla de consentimiento OAuth
   - Tipo: Externo
   - Completa información básica
6. Crea las credenciales OAuth:
   - **Application type:** Web application
   - **Name:** Worship List YouTube
   - **Authorized JavaScript origins:**
     ```
     https://na-worshiplist.firebaseapp.com
     ```
   - **Authorized redirect URIs:**
     ```
     https://na-worshiplist.firebaseapp.com/api/auth/youtube/callback
     https://na-worshiplist.firebaseapp.com/api/auth/google/callback
     ```
7. Copia el **Client ID** y **Client Secret**

### Activar YouTube Data API v3

Antes de usar, activa la API:
1. En Google Cloud Console
2. **APIs & Services** → **Library**
3. Busca "YouTube Data API v3"
4. Click en **Enable**

### ¿Dónde colocarlas?

Archivo: `backend/.env`

```env
YOUTUBE_CLIENT_ID=123456789012-xxxxxxxxxxxxxxxxxxxxxxxx.apps.googleusercontent.com
YOUTUBE_CLIENT_SECRET=GOCSPX-xxxxxxxxxxxxxxxxxxxxx
YOUTUBE_REDIRECT_URI=https://na-worshiplist.firebaseapp.com/api/auth/youtube/callback
```

---

## 6️⃣ Backend URL

### ¿Qué necesitas?
La URL donde está desplegado tu backend FastAPI.

### ¿Dónde colocarla?

Archivo: `frontend/.env`

```env
EXPO_PUBLIC_BACKEND_URL=https://na-worshiplist.firebaseapp.com
```

**Nota:** Si estás probando localmente, usa `http://localhost:8000`

---

## 📝 Archivos .env Completos

### `frontend/.env`

```env
# Firebase Frontend
EXPO_PUBLIC_FIREBASE_API_KEY=tu-api-key
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=tu-proyecto.firebaseapp.com
EXPO_PUBLIC_FIREBASE_PROJECT_ID=tu-proyecto-id
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=tu-proyecto.appspot.com
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=123456789012
EXPO_PUBLIC_FIREBASE_APP_ID=1:123456789012:web:abcdef123456
EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID=G-XXXXXXXXXX

# Backend URL
EXPO_PUBLIC_BACKEND_URL=https://na-worshiplist.firebaseapp.com
```

### `backend/.env`

```env
# Firebase Backend
FIREBASE_PROJECT_ID=tu-proyecto-id
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@tu-proyecto.iam.gserviceaccount.com

# Gemini AI (GRATIS)
EMERGENT_LLM_KEY=tu-clave-gemini

# Spotify OAuth
SPOTIFY_CLIENT_ID=tu-spotify-client-id
SPOTIFY_CLIENT_SECRET=tu-spotify-client-secret
SPOTIFY_REDIRECT_URI=https://na-worshiplist.firebaseapp.com/api/auth/spotify/callback

# YouTube Music OAuth
YOUTUBE_CLIENT_ID=tu-youtube-client-id
YOUTUBE_CLIENT_SECRET=tu-youtube-client-secret
YOUTUBE_REDIRECT_URI=https://na-worshiplist.firebaseapp.com/api/auth/youtube/callback

# Server Config
PORT=8000
HOST=0.0.0.0
```

---

## ✅ Verificación

### Checklist de credenciales:

Frontend (`frontend/.env`):
- [ ] Las 7 credenciales de Firebase
- [ ] Backend URL configurada

Backend (`backend/.env`):
- [ ] Firebase Service Account (3 campos)
- [ ] Gemini API Key
- [ ] Spotify Client ID y Secret
- [ ] Spotify Redirect URI
- [ ] YouTube Client ID y Secret
- [ ] YouTube Redirect URI

### Verificar que todo funcione:

1. **Firebase**: 
   - Los usuarios pueden registrarse/iniciar sesión
   - Los datos se guardan correctamente

2. **Gemini AI**:
   - La IA analiza canciones (BPM, tema, mood)
   - Las sugerencias funcionan

3. **Spotify**:
   - Los usuarios pueden conectar su cuenta
   - Pueden importar desde playlists

4. **YouTube Music**:
   - Los usuarios pueden conectar su cuenta
   - Pueden importar desde YouTube

---

## 💰 Costos

| Servicio | Costo |
|----------|-------|
| Firebase | $0 (tier gratuito) |
| Gemini AI | $0 (tier gratuito) |
| Spotify OAuth | $0 |
| YouTube OAuth | $0 |
| **TOTAL** | **$0/mes** |

Nota: El único costo opcional es el hosting del backend ($5-10/mes si usas Railway, Render, etc.).

---

## 🔒 Seguridad

### ⚠️ IMPORTANTE:

1. **NUNCA** subas los archivos `.env` a Git
2. Los archivos `.env` ya están en `.gitignore`
3. Las credenciales son secretas
4. Cada desarrollador debe tener sus propios archivos `.env`
5. Para producción, usa variables de entorno del servicio de hosting

### Backup:

Guarda una copia segura de tus credenciales en un gestor de contraseñas o documento privado.

---

## ❓ Preguntas Frecuentes

### ¿Puedo usar credenciales diferentes para desarrollo y producción?

Sí, es recomendable. Crea proyectos separados en Firebase, Spotify, etc. para desarrollo y producción.

### ¿Qué pasa si pierdo una credencial?

- **Firebase**: Puedes ver las credenciales del frontend en cualquier momento. El backend requiere generar una nueva clave.
- **Gemini**: Genera una nueva clave en Google AI Studio
- **Spotify/YouTube**: Regenera las credenciales en sus respectivos dashboards

### ¿Puedo compartir mi .env con mi equipo?

Usa un método seguro (gestor de contraseñas compartido, variable de entorno en CI/CD, etc.). **Nunca** lo subas a Git o lo envíes por email/chat sin cifrar.

---

## 🎉 ¡Listo!

Una vez que tengas todas las credenciales configuradas en los archivos `.env`, estás listo para seguir la [Guía Completa](./GUIA_COMPLETA.md) y ejecutar la app.
