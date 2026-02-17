# 🔑 Guía Completa de Credenciales

## 📋 Índice

1. [Firebase](#1-firebase)
2. [OpenAI](#2-openai)
3. [Spotify](#3-spotify)
4. [YouTube Music (Google OAuth)](#4-youtube-music-google-oauth)
5. [Backend URL](#5-backend-url)
6. [Resumen de Credenciales](#resumen-de-credenciales)
7. [Dónde Poner Cada Credencial](#dónde-poner-cada-credencial)

---

## 1. Firebase

### ¿Para qué sirve?
Firebase es tu base de datos y sistema de autenticación. Guarda:
- Usuarios y sus contraseñas
- Canciones de la biblioteca
- Setlists creados
- Configuraciones de usuario

### Credenciales Necesarias

#### Para el Frontend (5 credenciales públicas):
```env
EXPO_PUBLIC_FIREBASE_API_KEY=
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=
EXPO_PUBLIC_FIREBASE_PROJECT_ID=
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=
EXPO_PUBLIC_FIREBASE_APP_ID=
```

#### Para el Backend (3 credenciales privadas):
```env
FIREBASE_PROJECT_ID=
FIREBASE_PRIVATE_KEY=
FIREBASE_CLIENT_EMAIL=
```

### Cómo Obtenerlas Paso a Paso

#### Paso 1: Acceder a Firebase Console
1. Ve a https://console.firebase.google.com/
2. Inicia sesión con tu cuenta Google
3. Verás tu proyecto (probablemente algo como "worship-list" o "na-worship-list")

#### Paso 2: Credenciales del Frontend
1. En Firebase Console, haz clic en tu proyecto
2. Haz clic en el ícono de engranaje ⚙️ → "Project settings"
3. Baja hasta "Your apps"
4. Si ya tienes una app web, verás el config. Si no:
   - Haz clic en el ícono `</>` (Web)
   - Dale un nombre (ejemplo: "Worship List Web")
   - NO marques "Also set up Firebase Hosting"
   - Clic en "Register app"
5. Verás un código JavaScript como este:

```javascript
const firebaseConfig = {
  apiKey: "AIza...",
  authDomain: "tu-proyecto.firebaseapp.com",
  projectId: "tu-proyecto-id",
  storageBucket: "tu-proyecto.appspot.com",
  appId: "1:123456789:web:abcdef"
};
```

**Copia estos valores** para el frontend.

#### Paso 3: Credenciales del Backend (Service Account)
1. En Firebase Console, ve a ⚙️ → "Project settings"
2. Ve a la pestaña "Service accounts"
3. Haz clic en "Generate new private key"
4. Se descargará un archivo JSON
5. Abre el archivo JSON, verás algo como:

```json
{
  "type": "service_account",
  "project_id": "tu-proyecto-id",
  "private_key_id": "abc123...",
  "private_key": "-----BEGIN PRIVATE KEY-----\nMIIE...\n-----END PRIVATE KEY-----\n",
  "client_email": "firebase-adminsdk-xxx@tu-proyecto.iam.gserviceaccount.com",
  "client_id": "123456789",
  ...
}
```

**Necesitas**:
- `project_id` → `FIREBASE_PROJECT_ID`
- `private_key` → `FIREBASE_PRIVATE_KEY` (incluye `-----BEGIN` y `-----END`)
- `client_email` → `FIREBASE_CLIENT_EMAIL`

⚠️ **IMPORTANTE**: 
- Guarda este archivo JSON en lugar seguro
- NUNCA lo subas a GitHub
- Es como la llave maestra de tu proyecto

---

## 2. OpenAI

### ¿Para qué sirve?
OpenAI analiza las canciones para:
- Detectar el tema/mensaje de la canción
- Clasificar el mood (alegre, contemplativa, adoración, etc.)
- Sugerir canciones relacionadas
- Analizar letras

### Credencial Necesaria

```env
OPENAI_API_KEY=sk-proj-...
```

### Cómo Obtenerla Paso a Paso

#### Paso 1: Crear Cuenta en OpenAI
1. Ve a https://platform.openai.com/signup
2. Crea una cuenta o inicia sesión
3. Verifica tu email

#### Paso 2: Agregar Método de Pago
1. Ve a https://platform.openai.com/settings/organization/billing/overview
2. Agrega una tarjeta de crédito/débito
3. Puedes empezar con $5-10 USD (dura mucho en desarrollo)

#### Paso 3: Crear API Key
1. Ve a https://platform.openai.com/api-keys
2. Haz clic en "+ Create new secret key"
3. Dale un nombre (ejemplo: "Worship List Backend")
4. Copia la key que empieza con `sk-proj-...`

⚠️ **IMPORTANTE**:
- Solo se muestra UNA VEZ, guárdala inmediatamente
- Si la pierdes, debes crear una nueva
- Cuesta aproximadamente $0.01-0.02 USD por cada 10 canciones analizadas

### Cuánto Cuesta
- **Modelo usado**: GPT-4 Turbo o GPT-3.5 Turbo
- **Costo aproximado**: $0.50-$5 USD al mes en desarrollo
- **En producción**: Depende del uso, pero es económico

---

## 3. Spotify

### ¿Para qué sirve?
Permite a los usuarios:
- Conectar su cuenta de Spotify
- Buscar canciones en el catálogo de Spotify
- Importar canciones desde sus playlists
- Ver sus playlists en la app

### Credenciales Necesarias

```env
SPOTIFY_CLIENT_ID=abc123...
SPOTIFY_CLIENT_SECRET=xyz789...
SPOTIFY_REDIRECT_URI=https://tu-backend.com/api/auth/spotify/callback
```

### Cómo Obtenerlas Paso a Paso

#### Paso 1: Crear App en Spotify Developer
1. Ve a https://developer.spotify.com/dashboard
2. Inicia sesión con tu cuenta Spotify (cualquier cuenta, incluso gratuita)
3. Haz clic en "Create app"
4. Llena el formulario:
   - **App name**: "Worship List"
   - **App description**: "App para crear setlists de alabanza"
   - **Website**: Pon tu GitHub o cualquier URL
   - **Redirect URI**: (importante, lo configuraremos después)
   - **Which API/SDKs are you planning to use?**: Marca "Web API"
5. Acepta los términos y crea la app

#### Paso 2: Obtener Client ID y Secret
1. Después de crear, verás tu app en el dashboard
2. Haz clic en tu app
3. Ve a "Settings"
4. Verás:
   - **Client ID**: Un string alfanumérico (ejemplo: `abc123def456`)
   - **Client Secret**: Haz clic en "View client secret"

#### Paso 3: Configurar Redirect URI

**Para desarrollo local**:
```
http://localhost:8000/api/auth/spotify/callback
```

**Para producción** (cuando tengas tu backend desplegado):
```
https://TU-DOMINIO.com/api/auth/spotify/callback
```

1. En "Settings" de tu app en Spotify
2. En "Redirect URIs", haz clic en "Edit"
3. Agrega la(s) URI(s) necesaria(s)
4. Guarda cambios

⚠️ **IMPORTANTE**:
- La URI debe coincidir EXACTAMENTE con lo que pongas en `.env`
- No olvides guardar después de agregar URIs
- Puedes tener múltiples URIs (local y producción)

---

## 4. YouTube Music (Google OAuth)

### ¿Para qué sirve?
Permite a los usuarios:
- Conectar su cuenta de YouTube/Google
- Acceder a sus playlists de YouTube Music
- Buscar canciones en YouTube
- Importar videos musicales

### Credenciales Necesarias

```env
YOUTUBE_CLIENT_ID=123456-abcdef.apps.googleusercontent.com
YOUTUBE_CLIENT_SECRET=GOCSPX-...
YOUTUBE_REDIRECT_URI=https://tu-backend.com/api/auth/youtube/callback
```

### Cómo Obtenerlas Paso a Paso

#### Paso 1: Crear Proyecto en Google Cloud
1. Ve a https://console.cloud.google.com/
2. Inicia sesión con tu cuenta Google
3. En la parte superior, haz clic en "Select a project" → "New Project"
4. Nombre del proyecto: "Worship List" o similar
5. Crea el proyecto

#### Paso 2: Habilitar YouTube Data API
1. En el menú lateral, ve a "APIs & Services" → "Library"
2. Busca "YouTube Data API v3"
3. Haz clic en "YouTube Data API v3"
4. Haz clic en "Enable"

#### Paso 3: Crear OAuth 2.0 Credentials
1. Ve a "APIs & Services" → "Credentials"
2. Haz clic en "+ CREATE CREDENTIALS" → "OAuth client ID"
3. Si te pide configurar "OAuth consent screen":
   - Tipo: "External"
   - App name: "Worship List"
   - User support email: Tu email
   - Developer contact: Tu email
   - Guarda
   - En "Scopes", NO agregues nada (usaremos scopes por default)
   - En "Test users", agrega tu email
   - Guarda

4. Ahora crea el OAuth client ID:
   - Application type: "Web application"
   - Name: "Worship List Backend"
   - **Authorized JavaScript origins**:
     - Para local: `http://localhost:8000`
     - Para producción: `https://TU-DOMINIO.com`
   - **Authorized redirect URIs**:
     - Para local: `http://localhost:8000/api/auth/youtube/callback`
     - Para producción: `https://TU-DOMINIO.com/api/auth/youtube/callback`
   - Crea

5. Verás tu **Client ID** y **Client Secret**

⚠️ **IMPORTANTE**:
- Guarda el Client Secret inmediatamente
- Las URIs deben coincidir EXACTAMENTE con tu backend
- Durante desarrollo, la app estará en modo "Testing" (solo tú puedes usarla)
- Para producción, necesitarás verificación de Google (proceso aparte)

---

## 5. Backend URL

### ¿Para qué sirve?
El frontend necesita saber dónde está el backend para enviarle peticiones.

### Credencial Necesaria

```env
EXPO_PUBLIC_BACKEND_URL=https://tu-backend.com
```

### Opciones

#### Opción 1: Backend de Emergent (Actual)
```env
EXPO_PUBLIC_BACKEND_URL=https://liturgy-flow.preview.emergentagent.com
```
- ✅ Ya funciona
- ❌ No lo controlas
- ⚠️ Puede dejar de funcionar

#### Opción 2: Local (Desarrollo)
```env
EXPO_PUBLIC_BACKEND_URL=http://192.168.1.X:8000
```
- ✅ Control total
- ✅ Gratis
- ❌ Solo funciona en tu red local
- **Nota**: Reemplaza `192.168.1.X` con tu IP local

#### Opción 3: Cloud Hosting (Producción)
```env
EXPO_PUBLIC_BACKEND_URL=https://tu-app.railway.app
```
o
```env
EXPO_PUBLIC_BACKEND_URL=https://tu-app.onrender.com
```
- ✅ Control total
- ✅ Funciona desde cualquier lugar
- ⚠️ Costo ($0-10/mes dependiendo del servicio)

---

## Resumen de Credenciales

### Frontend (.env en /frontend)
```env
# Firebase
EXPO_PUBLIC_FIREBASE_API_KEY=AIza...
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=tu-proyecto.firebaseapp.com
EXPO_PUBLIC_FIREBASE_PROJECT_ID=tu-proyecto
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=tu-proyecto.appspot.com
EXPO_PUBLIC_FIREBASE_APP_ID=1:123:web:abc

# Backend URL
EXPO_PUBLIC_BACKEND_URL=http://localhost:8000
```

### Backend (.env en /backend)
```env
# Firebase Admin
FIREBASE_PROJECT_ID=tu-proyecto
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxx@tu-proyecto.iam.gserviceaccount.com

# OpenAI
OPENAI_API_KEY=sk-proj-...

# Spotify
SPOTIFY_CLIENT_ID=abc123...
SPOTIFY_CLIENT_SECRET=xyz789...
SPOTIFY_REDIRECT_URI=http://localhost:8000/api/auth/spotify/callback

# YouTube
YOUTUBE_CLIENT_ID=123456-abc.apps.googleusercontent.com
YOUTUBE_CLIENT_SECRET=GOCSPX-...
YOUTUBE_REDIRECT_URI=http://localhost:8000/api/auth/youtube/callback

# Server
PORT=8000
HOST=0.0.0.0
```

---

## Dónde Poner Cada Credencial

### 1. Crear archivo .env en Frontend

```bash
cd frontend
nano .env
# o usa VS Code, TextEdit, Notepad, etc.
```

Pega tus credenciales del frontend.

### 2. Crear archivo .env en Backend

```bash
cd backend
nano .env
# o usa VS Code, TextEdit, Notepad, etc.
```

Pega tus credenciales del backend.

### 3. NUNCA Subir .env a GitHub

Los archivos `.env` ya están en `.gitignore`, pero verifica:

```bash
# Ver qué archivos Git va a incluir
git status

# Si ves .env, agrégalo a .gitignore:
echo ".env" >> .gitignore
```

---

## Verificar que Todo Está Correcto

### Verificar Frontend
```bash
cd frontend
cat .env
# Debes ver todas las variables EXPO_PUBLIC_*
```

### Verificar Backend
```bash
cd backend
cat .env
# Debes ver TODAS las variables necesarias
```

### Test Rápido
```bash
# En backend
cd backend
python3 -c "from dotenv import load_dotenv; import os; load_dotenv(); print('Firebase:', os.getenv('FIREBASE_PROJECT_ID')); print('OpenAI:', os.getenv('OPENAI_API_KEY')[:10] if os.getenv('OPENAI_API_KEY') else 'Missing')"
```

---

## Preguntas Frecuentes

### ¿Son seguras las credenciales públicas de Firebase?
Sí, están diseñadas para ser públicas. La seguridad está en las reglas de Firebase.

### ¿Puedo compartir mi API Key de OpenAI?
❌ NO. Es como una contraseña. Quien la tenga puede gastar tu dinero.

### ¿Qué pasa si pierdo una credencial?
- **Firebase**: Puedes regenerar
- **OpenAI**: Crea una nueva API key
- **Spotify/YouTube**: Puedes regenerar el secret

### ¿Cuánto gastaré en total?
- **Firebase**: Gratis (plan Spark es generoso)
- **OpenAI**: $0.50-$5/mes en desarrollo, $5-20/mes en producción
- **Spotify/YouTube**: Gratis
- **Hosting**: $0-10/mes

### ¿Necesito tarjeta de crédito?
- **Firebase**: No (plan gratis)
- **OpenAI**: Sí
- **Spotify/YouTube**: No
- **Hosting**: Depende del servicio

---

## Próximos Pasos

Una vez que tengas todas las credenciales:

1. ✅ Lee [MIGRACION_BACKEND.md](./MIGRACION_BACKEND.md) para configurar tu backend
2. ✅ Lee [PRUEBAS_LOCALES.md](./PRUEBAS_LOCALES.md) para probar con Expo Go
3. ✅ Vuelve a [GUIA_INDEPENDENCIA.md](./GUIA_INDEPENDENCIA.md) para el plan completo

---

**¡Ya tienes todo el conocimiento necesario sobre credenciales!** 🎉
