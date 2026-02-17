# 🚀 Guía de Migración del Backend

## 📋 Índice

1. [Introducción](#introducción)
2. [Opción 1: Desarrollo Local](#opción-1-desarrollo-local)
3. [Opción 2: Producción en la Nube](#opción-2-producción-en-la-nube)
4. [Comparación de Servicios](#comparación-de-servicios)
5. [Actualizar el Frontend](#actualizar-el-frontend)
6. [Troubleshooting](#troubleshooting)

---

## Introducción

Tu backend actualmente corre en `https://liturgy-flow.preview.emergentagent.com`, que es un servidor de Emergent AI. Para tener control total, necesitas mover el backend a tu propia infraestructura.

### ¿Qué hace el backend?
- Procesa canciones con OpenAI
- Conecta con Spotify API
- Conecta con YouTube API
- Se comunica con Firebase Admin

### Opciones de Migración

| Opción | Dificultad | Costo | Producción | Uso |
|--------|-----------|-------|------------|-----|
| Local | ⭐ Fácil | Gratis | ❌ No | Desarrollo |
| Railway | ⭐⭐ Media | $5/mes | ✅ Sí | Recomendado |
| Render | ⭐⭐ Media | Gratis/$ | ✅ Sí | Alternativa |
| Google Cloud | ⭐⭐⭐ Difícil | Variable | ✅ Sí | Avanzado |

---

## Opción 1: Desarrollo Local

### Ventajas
- ✅ Control total
- ✅ Gratis
- ✅ Rápido para desarrollo
- ✅ Fácil de debuggear

### Desventajas
- ❌ Solo funciona en tu red local
- ❌ No es producción
- ❌ Debes dejar tu computadora prendida

### Requisitos Previos
- Python 3.9 o superior
- pip (gestor de paquetes de Python)
- Terminal/Command Prompt

### Paso 1: Instalar Python

#### En macOS:
```bash
# Verificar si ya tienes Python
python3 --version

# Si no lo tienes, instalar con Homebrew:
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
brew install python3
```

#### En Windows:
1. Descarga Python desde https://www.python.org/downloads/
2. Durante instalación, marca "Add Python to PATH"
3. Instala

#### En Linux:
```bash
sudo apt update
sudo apt install python3 python3-pip
```

### Paso 2: Preparar el Backend

```bash
# Navegar a la carpeta del proyecto
cd /ruta/a/NA-Worship-List/backend

# Crear entorno virtual (recomendado)
python3 -m venv venv

# Activar entorno virtual
# En macOS/Linux:
source venv/bin/activate
# En Windows:
venv\Scripts\activate

# Instalar dependencias
pip install -r requirements.txt
```

### Paso 3: Configurar Variables de Entorno

Crea un archivo `.env` en la carpeta `backend`:

```bash
cd backend
nano .env
# o usa tu editor favorito
```

Copia todo el contenido de [CREDENCIALES_COMPLETAS.md](./CREDENCIALES_COMPLETAS.md#backend-env-en-backend) y pega tus credenciales reales.

**Importante**: Para desarrollo local, usa:
```env
SPOTIFY_REDIRECT_URI=http://localhost:8000/api/auth/spotify/callback
YOUTUBE_REDIRECT_URI=http://localhost:8000/api/auth/youtube/callback
```

### Paso 4: Verificar Credenciales

```bash
# Test rápido de credenciales
python3 -c "from dotenv import load_dotenv; import os; load_dotenv(); print('✅ Firebase Project:', os.getenv('FIREBASE_PROJECT_ID')); print('✅ OpenAI Key:', 'Presente' if os.getenv('OPENAI_API_KEY') else '❌ Falta'); print('✅ Spotify ID:', 'Presente' if os.getenv('SPOTIFY_CLIENT_ID') else '❌ Falta')"
```

### Paso 5: Correr el Backend

```bash
# Asegúrate de estar en /backend con el venv activado
python3 server.py
```

Deberías ver:
```
INFO:     Uvicorn running on http://0.0.0.0:8000 (Press CTRL+C to quit)
INFO:     Started reloader process
```

### Paso 6: Verificar que Funciona

Abre tu navegador y ve a:
- http://localhost:8000 - Debería decir "Worship List API is running"
- http://localhost:8000/docs - Documentación automática de la API

### Paso 7: Obtener tu IP Local

Para que Expo Go en tu teléfono se conecte, necesitas tu IP local:

#### En macOS/Linux:
```bash
ifconfig | grep "inet " | grep -v 127.0.0.1
```

#### En Windows:
```bash
ipconfig
```

Busca algo como `192.168.1.X` o `192.168.0.X`

### Paso 8: Actualizar URIs de OAuth

Si vas a probar OAuth local, actualiza en:

**Spotify Dashboard**:
- Agrega `http://192.168.1.X:8000/api/auth/spotify/callback`
- (Reemplaza X con tu IP)

**Google Cloud Console**:
- Agrega `http://192.168.1.X:8000/api/auth/youtube/callback`

### Paso 9: Actualizar Frontend

En `frontend/.env`:
```env
EXPO_PUBLIC_BACKEND_URL=http://192.168.1.X:8000
```
(Reemplaza X con tu IP)

### Paso 10: Probar con Expo Go

```bash
cd frontend
npm start
```

Escanea el QR con Expo Go y prueba la app.

---

## Opción 2: Producción en la Nube

### Railway (Recomendado) ⭐

#### Ventajas
- ✅ Muy fácil de usar
- ✅ Deploy automático desde GitHub
- ✅ Dominio HTTPS incluido
- ✅ Logs en tiempo real
- ✅ Variables de entorno fáciles

#### Costo
- $5 USD/mes (plan Hobby)
- $500 horas de uso incluidas

#### Guía Paso a Paso

**Paso 1: Crear Cuenta**
1. Ve a https://railway.app/
2. Clic en "Start a New Project"
3. Conecta con tu GitHub

**Paso 2: Crear Nuevo Proyecto**
1. Clic en "New Project"
2. Selecciona "Deploy from GitHub repo"
3. Selecciona tu repositorio `NA-Worship-List`
4. Railway detectará automáticamente que es Python

**Paso 3: Configurar Variables de Entorno**
1. En el dashboard del proyecto, ve a tu servicio
2. Ve a "Variables"
3. Agrega TODAS las variables del backend (ver [CREDENCIALES_COMPLETAS.md](./CREDENCIALES_COMPLETAS.md))

**Importante**: Para `FIREBASE_PRIVATE_KEY`, mantenlo en una línea con `\n`:
```
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nMIIE...\n-----END PRIVATE KEY-----\n"
```

**Paso 4: Configurar Build**
Railway debería detectar automáticamente, pero si no:

Crea `railway.json` en la raíz:
```json
{
  "$schema": "https://railway.app/railway.schema.json",
  "build": {
    "builder": "NIXPACKS",
    "buildCommand": "cd backend && pip install -r requirements.txt"
  },
  "deploy": {
    "startCommand": "cd backend && python server.py",
    "restartPolicyType": "ON_FAILURE",
    "restartPolicyMaxRetries": 10
  }
}
```

**Paso 5: Obtener URL**
1. Después del deploy, ve a "Settings"
2. En "Domains", copia tu URL (algo como `your-app.railway.app`)
3. Usa esta URL para actualizar:
   - `SPOTIFY_REDIRECT_URI=https://your-app.railway.app/api/auth/spotify/callback`
   - `YOUTUBE_REDIRECT_URI=https://your-app.railway.app/api/auth/youtube/callback`

**Paso 6: Actualizar OAuth Redirects**
- En Spotify Dashboard, agrega `https://your-app.railway.app/api/auth/spotify/callback`
- En Google Cloud Console, agrega `https://your-app.railway.app/api/auth/youtube/callback`

**Paso 7: Actualizar Frontend**
```env
EXPO_PUBLIC_BACKEND_URL=https://your-app.railway.app
```

**Paso 8: Re-deploy**
Haz un push a GitHub y Railway re-deployará automáticamente.

---

### Render (Alternativa Gratuita)

#### Ventajas
- ✅ Plan gratuito disponible
- ✅ Fácil de usar
- ✅ Deploy desde GitHub

#### Desventajas
- ❌ Plan gratuito "duerme" después de inactividad
- ❌ Arranque lento después de dormir

#### Guía Paso a Paso

**Paso 1: Crear Cuenta**
1. Ve a https://render.com/
2. Clic en "Get Started"
3. Conecta con GitHub

**Paso 2: Crear Web Service**
1. Dashboard → "New" → "Web Service"
2. Conecta tu repositorio `NA-Worship-List`
3. Configuración:
   - **Name**: worship-list-backend
   - **Region**: Elige el más cercano
   - **Branch**: main
   - **Root Directory**: `backend`
   - **Runtime**: Python 3
   - **Build Command**: `pip install -r requirements.txt`
   - **Start Command**: `python server.py`
   - **Plan**: Free (o Starter si quieres $7/mes sin dormir)

**Paso 3: Variables de Entorno**
En "Environment", agrega todas las variables del backend.

**Paso 4: Deploy**
Render hará el primer deploy automáticamente.

**Paso 5: Obtener URL**
Tu URL será `https://worship-list-backend.onrender.com`

**Paso 6: Actualizar OAuth y Frontend**
Similar a Railway, actualiza las URLs en todos lados.

---

### Google Cloud Run (Avanzado)

#### Ventajas
- ✅ Escala automáticamente
- ✅ Pago por uso (muy económico)
- ✅ Integración con Google Cloud

#### Desventajas
- ❌ Configuración más compleja
- ❌ Requiere conocimientos de Docker

#### Guía Básica

1. **Crear Dockerfile** en `/backend`:
```dockerfile
FROM python:3.9-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
CMD ["python", "server.py"]
```

2. **Instalar gcloud CLI**
```bash
# Sigue: https://cloud.google.com/sdk/docs/install
```

3. **Deploy**
```bash
gcloud run deploy worship-list-backend \
  --source=./backend \
  --region=us-central1 \
  --allow-unauthenticated
```

---

## Comparación de Servicios

| Característica | Railway | Render Free | Render Paid | Cloud Run |
|---------------|---------|-------------|-------------|-----------|
| **Costo/mes** | $5 | $0 | $7 | ~$1-3 |
| **Dormir** | No | Sí (15 min) | No | No |
| **RAM** | 512MB | 512MB | 2GB+ | 256MB-8GB |
| **Deploy** | Auto | Auto | Auto | Manual/Auto |
| **Dominio** | Incluido | Incluido | Incluido | Incluido |
| **HTTPS** | ✅ | ✅ | ✅ | ✅ |
| **Dificultad** | ⭐ | ⭐ | ⭐ | ⭐⭐⭐ |

### Recomendación

Para tu caso:
1. **Desarrollo**: Local
2. **Producción personal**: Railway (mejor experiencia)
3. **Producción sin costo**: Render Free (pero considera las limitaciones)
4. **Producción empresarial**: Google Cloud Run o Railway Pro

---

## Actualizar el Frontend

Una vez que tu backend esté corriendo (local o nube), actualiza el frontend:

### Paso 1: Actualizar .env

```bash
cd frontend
nano .env  # o tu editor favorito
```

Cambia:
```env
EXPO_PUBLIC_BACKEND_URL=https://tu-nuevo-backend.com
```

### Paso 2: Reiniciar Expo

```bash
# Detener Expo (Ctrl+C)
# Limpiar caché
npm start -- --clear

# O simplemente:
npm start
```

### Paso 3: Verificar en la App

Abre la app en Expo Go y verifica:
1. ¿Puedes hacer login?
2. ¿Puedes ver tus canciones?
3. ¿Puedes crear un setlist?
4. ¿Funciona Spotify?

Si todo funciona, ¡migración exitosa! 🎉

---

## Troubleshooting

### Error: "Connection refused" o "Network error"

**Causa**: El frontend no puede conectarse al backend.

**Solución**:
1. Verifica que el backend esté corriendo
2. Verifica la URL en `EXPO_PUBLIC_BACKEND_URL`
3. Si es local, verifica tu IP y que estés en la misma red WiFi

### Error: "Authentication failed"

**Causa**: Problemas con Firebase o credenciales.

**Solución**:
1. Verifica `FIREBASE_PROJECT_ID`, `FIREBASE_PRIVATE_KEY`, `FIREBASE_CLIENT_EMAIL`
2. Verifica que el service account tenga permisos en Firebase

### Error: "OpenAI API error"

**Causa**: Problema con OpenAI API key.

**Solución**:
1. Verifica `OPENAI_API_KEY`
2. Verifica que tengas créditos en tu cuenta OpenAI
3. Ve a https://platform.openai.com/usage

### Error: "Spotify OAuth callback failed"

**Causa**: Redirect URI no coincide.

**Solución**:
1. Verifica que `SPOTIFY_REDIRECT_URI` en `.env` coincida EXACTAMENTE con lo configurado en Spotify Dashboard
2. No olvides el protocolo (`http://` o `https://`)
3. No olvides el puerto si es local (`:8000`)

### Backend no arranca

**Causa**: Dependencias faltantes o error en código.

**Solución**:
```bash
# Ver logs completos
python3 server.py

# Reinstalar dependencias
pip install --upgrade -r requirements.txt

# Verificar sintaxis
python3 -m py_compile server.py
```

### "ModuleNotFoundError"

**Causa**: Falta una librería de Python.

**Solución**:
```bash
pip install [nombre-del-módulo]
# O reinstalar todo:
pip install -r requirements.txt
```

---

## Próximos Pasos

1. ✅ Elige una opción (Local o Cloud)
2. ✅ Sigue los pasos correspondientes
3. ✅ Actualiza el frontend
4. ✅ Lee [PRUEBAS_LOCALES.md](./PRUEBAS_LOCALES.md) para probar todo

---

**¡Ya sabes cómo migrar tu backend!** 🚀

Recuerda:
- Empieza con local para aprender
- Migra a cloud cuando estés listo para producción
- Railway es la opción más fácil para cloud
