# 🚀 Guía Completa - Ejecutar Worship List

Esta guía te llevará desde cero hasta tener la app funcionando en tu teléfono con Expo Go.

**Prerequisito:** Ya tienes todas las credenciales configuradas en los archivos `.env` (ver [CREDENCIALES.md](./CREDENCIALES.md))

---

## 📋 Prerequisitos

### Software Necesario:

1. **Node.js** (v18 o superior)
   - Descarga: https://nodejs.org/
   - Verifica: `node --version`

2. **Python** (v3.8 o superior)
   - Descarga: https://www.python.org/downloads/
   - Verifica: `python --version` o `python3 --version`

3. **Expo Go** en tu teléfono
   - iOS: [App Store](https://apps.apple.com/app/expo-go/id982107779)
   - Android: [Google Play](https://play.google.com/store/apps/details?id=host.exp.exponent)

4. **Git** (para clonar el repositorio)
   - Descarga: https://git-scm.com/downloads

### Credenciales Configuradas:

- ✅ `frontend/.env` con 8 variables
- ✅ `backend/.env` con 11 variables

Si no tienes las credenciales, ve a [CREDENCIALES.md](./CREDENCIALES.md) primero.

---

## 1️⃣ Clonar el Repositorio

```bash
git clone https://github.com/binyamin8914/NA-Worship-List.git
cd NA-Worship-List
```

---

## 2️⃣ Configurar el Backend

### Paso 2.1: Ir al directorio del backend

```bash
cd backend
```

### Paso 2.2: Crear entorno virtual de Python

**En Windows:**
```bash
python -m venv venv
venv\Scripts\activate
```

**En macOS/Linux:**
```bash
python3 -m venv venv
source venv/bin/activate
```

**Verificación:** Deberías ver `(venv)` al inicio de tu línea de comando.

### Paso 2.3: Instalar dependencias

```bash
pip install -r requirements.txt
```

Esto instalará:
- FastAPI (servidor web)
- Firebase Admin (base de datos)
- Google Generative AI (Gemini - análisis IA)
- Spotify/YouTube clients
- Y todas las demás dependencias

**Tiempo estimado:** 2-3 minutos

### Paso 2.4: Verificar archivo .env

Asegúrate que existe `backend/.env` con todas las credenciales:

```bash
# Verifica que el archivo existe
ls .env

# Ver las variables (sin mostrar valores)
cat .env | grep -o '^[^=]*'
```

Deberías ver:
- FIREBASE_PROJECT_ID
- FIREBASE_PRIVATE_KEY
- FIREBASE_CLIENT_EMAIL
- EMERGENT_LLM_KEY
- SPOTIFY_CLIENT_ID
- SPOTIFY_CLIENT_SECRET
- SPOTIFY_REDIRECT_URI
- YOUTUBE_CLIENT_ID
- YOUTUBE_CLIENT_SECRET
- YOUTUBE_REDIRECT_URI
- PORT
- HOST

### Paso 2.5: Iniciar el servidor backend

```bash
python server.py
```

**Salida esperada:**
```
INFO:     Started server process [12345]
INFO:     Waiting for application startup.
INFO:     Application startup complete.
INFO:     Uvicorn running on http://0.0.0.0:8000 (Press CTRL+C to quit)
```

✅ **El backend está corriendo en http://localhost:8000**

**Mantén esta terminal abierta** - el servidor debe seguir corriendo.

### Verificar que el backend funciona

Abre otra terminal y ejecuta:

```bash
curl http://localhost:8000/health
```

Deberías ver:
```json
{"status":"healthy"}
```

---

## 3️⃣ Configurar el Frontend

### Paso 3.1: Abrir una NUEVA terminal

El backend debe seguir corriendo en la otra terminal.

### Paso 3.2: Ir al directorio frontend

```bash
cd frontend
# (O desde la raíz: cd ../frontend)
```

### Paso 3.3: Instalar dependencias

```bash
npm install
```

Esto instalará:
- Expo y React Native
- Firebase SDK
- Componentes UI
- Y todas las dependencias del proyecto

**Tiempo estimado:** 3-5 minutos (dependiendo de tu conexión)

### Paso 3.4: Verificar archivo .env

Asegúrate que existe `frontend/.env`:

```bash
# Windows
type .env

# macOS/Linux
cat .env
```

Debe tener las 8 variables de Firebase + la URL del backend:
- EXPO_PUBLIC_FIREBASE_API_KEY
- EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN
- EXPO_PUBLIC_FIREBASE_PROJECT_ID
- EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET
- EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID
- EXPO_PUBLIC_FIREBASE_APP_ID
- EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID
- EXPO_PUBLIC_BACKEND_URL

### Paso 3.5: Iniciar Expo

```bash
npx expo start
```

**Salida esperada:**
```
Starting Metro Bundler
› Metro waiting on exp://192.168.x.x:8081

› Scan the QR code above with Expo Go (Android) or the Camera app (iOS)

› Press a │ open Android
› Press i │ open iOS simulator
› Press w │ open web

› Press r │ reload app
› Press m │ toggle menu
› Press o │ open Expo Go
```

✅ **Expo está corriendo y mostrando un código QR**

---

## 4️⃣ Probar en tu Teléfono con Expo Go

### Paso 4.1: Conectar a la misma red

**IMPORTANTE:** Tu teléfono y tu computadora deben estar en la misma red WiFi.

### Paso 4.2: Abrir Expo Go en tu teléfono

### Paso 4.3: Escanear el QR

**En Android:**
- Abre Expo Go
- Toca "Scan QR code"
- Apunta la cámara al QR en tu terminal

**En iOS:**
- Abre la app Cámara (la nativa de iOS)
- Apunta al QR en tu terminal
- Toca la notificación que aparece

### Paso 4.4: Esperar que cargue

Primera vez puede tomar 1-2 minutos. Verás:
1. "Building JavaScript bundle..."
2. "Downloading..."
3. La app se abre

### Paso 4.5: ¡Probar la app!

Ahora deberías ver la pantalla de bienvenida de Worship List.

**Pruebas básicas:**

1. **Registro/Login**
   - Crea una cuenta nueva
   - O inicia sesión si ya tienes una

2. **Tab de Listados (Planner)**
   - Toca "Nuevo Listado"
   - Completa el cuestionario
   - Crea un listado

3. **Tab de Biblioteca (Library)**
   - Toca "Agregar desde YouTube"
   - Pega un link de una canción
   - Espera que la IA la analice

4. **Tab de Perfil (Profile)**
   - Ve tu información
   - Conecta Spotify (opcional)
   - Conecta YouTube Music (opcional)

---

## 🔄 Desarrollo Continuo

### Hacer cambios en el código

1. Edita archivos en `frontend/` o `backend/`
2. Los cambios se recargan automáticamente:
   - **Frontend:** Hot reload (automático en Expo)
   - **Backend:** Reinicia el servidor (Ctrl+C y `python server.py` de nuevo)

### Ver logs

**Frontend (en la terminal de Expo):**
- Errores aparecen automáticamente
- Usa `console.log()` en el código

**Backend (en la terminal del servidor):**
- Todos los requests aparecen en tiempo real
- Errores se muestran con stack traces

### Reiniciar todo

Si algo no funciona:

1. **Backend:**
   ```bash
   # Ctrl+C para detener
   python server.py  # Iniciar de nuevo
   ```

2. **Frontend:**
   ```bash
   # Ctrl+C para detener
   npx expo start --clear  # Iniciar limpiando caché
   ```

3. **En Expo Go (teléfono):**
   - Agita el teléfono
   - Toca "Reload"

---

## 🐛 Solución de Problemas

### Problema: "Cannot connect to backend"

**Síntoma:** La app no puede conectarse al backend.

**Solución:**

1. Verifica que el backend está corriendo:
   ```bash
   curl http://localhost:8000/health
   ```

2. En `frontend/.env`, verifica que `EXPO_PUBLIC_BACKEND_URL` es correcto:
   - Para desarrollo local: `http://localhost:8000`
   - Para servidor remoto: Tu URL completa

3. Si estás en desarrollo local, asegúrate de usar la IP local en lugar de localhost:
   - Encuentra tu IP: `ipconfig` (Windows) o `ifconfig` (Mac/Linux)
   - Actualiza `.env`: `EXPO_PUBLIC_BACKEND_URL=http://192.168.x.x:8000`

### Problema: "Firebase error" o "Auth error"

**Síntoma:** No puedes iniciar sesión o registrarte.

**Solución:**

1. Verifica las credenciales de Firebase en `frontend/.env`
2. En Firebase Console, asegúrate que:
   - Authentication está habilitado
   - Email/Password está habilitado como método de inicio de sesión
3. Verifica que el backend tiene el Service Account correcto

### Problema: "Module not found" o errores de import

**Síntoma:** Errores al iniciar la app.

**Solución:**

1. **Frontend:**
   ```bash
   cd frontend
   rm -rf node_modules package-lock.json
   npm install
   ```

2. **Backend:**
   ```bash
   cd backend
   # Desactiva y reactiva el entorno virtual
   deactivate
   source venv/bin/activate  # o venv\Scripts\activate en Windows
   pip install -r requirements.txt
   ```

### Problema: "Expo Go won't connect"

**Síntoma:** El QR se escanea pero no carga.

**Solución:**

1. Verifica que estás en la misma red WiFi
2. Desactiva VPN si tienes una
3. Desactiva firewall temporalmente
4. Intenta el modo túnel:
   ```bash
   npx expo start --tunnel
   ```

### Problema: "IA no funciona" o "No suggestions"

**Síntoma:** La IA no analiza canciones o no da sugerencias.

**Solución:**

1. Verifica que `EMERGENT_LLM_KEY` está en `backend/.env`
2. Verifica que la clave de Gemini es válida:
   - Ve a https://makersuite.google.com/app/apikey
   - Verifica que la clave existe y está activa
3. Revisa los logs del backend para ver errores

### Problema: "Spotify/YouTube no conecta"

**Síntoma:** No puedes conectar tu cuenta de Spotify/YouTube.

**Solución:**

1. Verifica las credenciales OAuth en `backend/.env`
2. En Spotify/Google Cloud Console:
   - Verifica que las Redirect URIs coinciden EXACTAMENTE
   - No debe haber espacios ni caracteres extra
3. Verifica que las APIs están habilitadas (YouTube Data API v3)

---

## 📱 Compilar para Producción

### Cuando estés listo para publicar:

**Android (APK):**
```bash
cd frontend
npx eas build --platform android --profile preview
```

**iOS (IPA):**
```bash
cd frontend
npx eas build --platform ios --profile preview
```

Nota: Necesitarás una cuenta de Expo EAS. Ver [documentación de Expo](https://docs.expo.dev/build/introduction/).

---

## 🎯 Comandos Rápidos

### Iniciar todo (en 2 terminales):

**Terminal 1 (Backend):**
```bash
cd backend
source venv/bin/activate  # o venv\Scripts\activate en Windows
python server.py
```

**Terminal 2 (Frontend):**
```bash
cd frontend
npx expo start
```

### Detener todo:

- Ctrl+C en ambas terminales
- O cierra las terminales

---

## ✅ Checklist de Verificación

Antes de reportar un problema, verifica:

- [ ] Node.js instalado (v18+)
- [ ] Python instalado (v3.8+)
- [ ] Expo Go instalado en teléfono
- [ ] Backend corriendo (http://localhost:8000/health responde)
- [ ] Frontend corriendo (Expo muestra QR)
- [ ] `frontend/.env` existe con 8 variables
- [ ] `backend/.env` existe con 11 variables
- [ ] Mismo WiFi en computadora y teléfono
- [ ] Sin VPN activa
- [ ] Firewall permite conexiones locales

---

## 🎉 ¡Listo para Desarrollar!

Si seguiste todos los pasos, ahora tienes:

✅ Backend corriendo con todas las APIs conectadas
✅ Frontend corriendo en Expo
✅ App funcionando en tu teléfono
✅ Ambiente de desarrollo listo

Puedes empezar a:
- Crear listados de culto
- Agregar canciones
- Usar las sugerencias de IA
- Conectar Spotify y YouTube Music
- Exportar a PDF

**¿Problemas?** Revisa la sección "Solución de Problemas" arriba o abre un issue en GitHub.

**¿Preguntas sobre credenciales?** Ve a [CREDENCIALES.md](./CREDENCIALES.md)

¡Feliz desarrollo! 🚀
