# 🧪 Guía de Pruebas Locales

## 📋 Índice

1. [Requisitos Previos](#requisitos-previos)
2. [Configuración Inicial](#configuración-inicial)
3. [Correr el Backend Localmente](#correr-el-backend-localmente)
4. [Correr el Frontend con Expo Go](#correr-el-frontend-con-expo-go)
5. [Flujo Completo de Pruebas](#flujo-completo-de-pruebas)
6. [Debugging](#debugging)
7. [Problemas Comunes](#problemas-comunes)

---

## Requisitos Previos

### Software Necesario

✅ **Node.js** (v18 o superior)
- Descargar: https://nodejs.org/
- Verificar: `node --version`

✅ **npm** (viene con Node.js)
- Verificar: `npm --version`

✅ **Python 3.9+**
- Descargar: https://www.python.org/
- Verificar: `python3 --version`

✅ **Git**
- Descargar: https://git-scm.com/
- Verificar: `git --version`

✅ **Expo Go app** en tu teléfono
- iOS: https://apps.apple.com/app/expo-go/id982107779
- Android: https://play.google.com/store/apps/details?id=host.exp.exponent

### Credenciales Necesarias

Antes de empezar, asegúrate de tener todas las credenciales de [CREDENCIALES_COMPLETAS.md](./CREDENCIALES_COMPLETAS.md):

- ✅ Firebase (frontend y backend)
- ✅ OpenAI API Key
- ✅ Spotify OAuth (opcional para testing inicial)
- ✅ YouTube OAuth (opcional para testing inicial)

---

## Configuración Inicial

### Paso 1: Clonar el Repositorio

Si aún no lo tienes localmente:

```bash
# Navegar a donde quieres el proyecto
cd ~/Documents  # o la carpeta que prefieras

# Clonar
git clone https://github.com/binyamin8914/NA-Worship-List.git
cd NA-Worship-List
```

### Paso 2: Instalar Dependencias del Frontend

```bash
cd frontend
npm install
```

Esto puede tomar unos minutos. Verás muchos paquetes instalándose.

### Paso 3: Configurar Variables de Entorno del Frontend

Crear archivo `.env` en `/frontend`:

```bash
cd frontend
touch .env  # En Windows: type nul > .env
```

Editar `.env` y agregar (con TUS credenciales):

```env
# Firebase - Config pública
EXPO_PUBLIC_FIREBASE_API_KEY=AIza...
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=tu-proyecto.firebaseapp.com
EXPO_PUBLIC_FIREBASE_PROJECT_ID=tu-proyecto-id
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=tu-proyecto.appspot.com
EXPO_PUBLIC_FIREBASE_APP_ID=1:123:web:abc

# Backend URL - Para local
EXPO_PUBLIC_BACKEND_URL=http://192.168.1.X:8000
```

⚠️ **Importante**: Reemplaza `192.168.1.X` con tu IP local (lo obtendremos después).

### Paso 4: Instalar Dependencias del Backend

```bash
cd ../backend  # Desde /frontend, ir a /backend

# Crear entorno virtual (recomendado)
python3 -m venv venv

# Activar entorno virtual
source venv/bin/activate  # En Mac/Linux
# O en Windows:
venv\Scripts\activate

# Instalar dependencias
pip install -r requirements.txt
```

### Paso 5: Configurar Variables de Entorno del Backend

Crear archivo `.env` en `/backend`:

```bash
cd backend
touch .env  # En Windows: type nul > .env
```

Editar `.env` y agregar (ver [CREDENCIALES_COMPLETAS.md](./CREDENCIALES_COMPLETAS.md) para los valores):

```env
# Firebase Admin
FIREBASE_PROJECT_ID=tu-proyecto-id
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nMIIE...\n-----END PRIVATE KEY-----\n"
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxx@tu-proyecto.iam.gserviceaccount.com

# OpenAI
OPENAI_API_KEY=sk-proj-...

# Spotify (para desarrollo local)
SPOTIFY_CLIENT_ID=abc123...
SPOTIFY_CLIENT_SECRET=xyz789...
SPOTIFY_REDIRECT_URI=http://localhost:8000/api/auth/spotify/callback

# YouTube (para desarrollo local)
YOUTUBE_CLIENT_ID=123456-abc.apps.googleusercontent.com
YOUTUBE_CLIENT_SECRET=GOCSPX-...
YOUTUBE_REDIRECT_URI=http://localhost:8000/api/auth/youtube/callback

# Server
PORT=8000
HOST=0.0.0.0
```

---

## Correr el Backend Localmente

### Paso 1: Obtener tu IP Local

#### En macOS:
```bash
ifconfig | grep "inet " | grep -v 127.0.0.1
```

#### En Linux:
```bash
hostname -I
```

#### En Windows (PowerShell):
```powershell
Get-NetIPAddress | Where-Object {$_.AddressFamily -eq 'IPv4' -and $_.IPAddress -ne '127.0.0.1'}
```

Busca algo como `192.168.1.X` o `192.168.0.X`. **Anota este número**.

### Paso 2: Actualizar Frontend .env

Abre `/frontend/.env` y actualiza:

```env
EXPO_PUBLIC_BACKEND_URL=http://TU-IP-LOCAL:8000
```

Por ejemplo:
```env
EXPO_PUBLIC_BACKEND_URL=http://192.168.1.105:8000
```

### Paso 3: Iniciar el Backend

```bash
cd backend

# Asegúrate de que el venv esté activado
# Debería ver (venv) en tu terminal
source venv/bin/activate  # Si no está activado

# Iniciar servidor
python3 server.py
```

Deberías ver:
```
INFO:     Uvicorn running on http://0.0.0.0:8000
INFO:     Application startup complete.
```

✅ **Mantén esta terminal abierta**. El backend seguirá corriendo aquí.

### Paso 4: Verificar Backend

Abre tu navegador y ve a:
- `http://localhost:8000` → Debería mostrar "Worship List API is running"
- `http://localhost:8000/docs` → Documentación interactiva de la API

---

## Correr el Frontend con Expo Go

### Paso 1: Iniciar Expo

**Abre una NUEVA terminal** (el backend sigue corriendo en la otra):

```bash
cd frontend
npm start
```

Verás:
```
Metro waiting on exp://192.168.1.X:8081
› Scan the QR code above with Expo Go (Android) or Camera (iOS)
```

### Paso 2: Conectar con Expo Go

#### En tu teléfono:

**iOS**:
1. Abre la app "Cámara"
2. Apunta al código QR en la terminal
3. Toca la notificación que aparece
4. Se abrirá en Expo Go

**Android**:
1. Abre Expo Go
2. Toca "Scan QR code"
3. Escanea el código QR en la terminal

⚠️ **Importante**: Tu teléfono y computadora DEBEN estar en la misma red WiFi.

### Paso 3: Esperar a que Compile

La primera vez puede tomar 1-2 minutos. Verás:
```
Building JavaScript bundle
[=====================================] 100%
```

### Paso 4: ¡La App se Abrirá!

Deberías ver la pantalla de login de Worship List.

---

## Flujo Completo de Pruebas

### Test 1: Autenticación

1. **Crear cuenta**:
   - Tap en "Crear cuenta"
   - Ingresa email y contraseña
   - Tap en "Crear cuenta"
   - ✅ Deberías entrar a la app

2. **Cerrar sesión**:
   - Ve al tab "Perfil"
   - Tap en "Cerrar sesión"
   - ✅ Deberías volver al login

3. **Iniciar sesión**:
   - Usa el mismo email/password
   - ✅ Deberías entrar

### Test 2: Agregar Canción

1. Ve al tab "Biblioteca"
2. Tap en el botón morado "+"
3. Pega un link de YouTube (ejemplo: cualquier canción cristiana)
4. Tap en "Agregar"
5. Espera ~10-15 segundos (la IA está analizando)
6. ✅ La canción aparece en tu biblioteca con metadata

### Test 3: Crear Setlist

1. Ve al tab "Planificador"
2. Tap en "Nuevo Listado" (botón morado)
3. Configura:
   - **Tema**: "Adoración al Padre"
   - **Rápidas**: 2
   - **Lentas**: 2
   - **Ofrenda**: Activada
4. Tap "Continuar"
5. En cada bloque, tap "+" para agregar canciones
6. ✅ Deberías ver tus canciones y sugerencias de IA
7. Guarda el setlist
8. ✅ Aparece en la lista de setlists

### Test 4: Ver Detalle

1. Tap en un setlist creado
2. ✅ Deberías ver:
   - Bloques organizados
   - Canciones en cada bloque
   - Tonalidades
   - Botón "Exportar PDF"

### Test 5: Spotify (Opcional)

1. Ve a "Perfil"
2. Tap "Conectar Spotify"
3. ✅ Se abre el navegador para autorizar
4. Autoriza
5. Vuelves a la app
6. ✅ "Spotify conectado" aparece
7. Al crear setlist, ahora ves tab de Spotify

### Test 6: PDF Export

1. Abre un setlist
2. Tap "Exportar PDF"
3. ✅ Se abre vista previa del PDF
4. Puedes compartirlo

---

## Debugging

### Ver Logs del Backend

En la terminal donde corre el backend, verás todos los requests:

```
INFO:     192.168.1.X:51234 - "GET /api/songs HTTP/1.1" 200 OK
INFO:     192.168.1.X:51235 - "POST /api/songs/analyze HTTP/1.1" 200 OK
```

### Ver Logs del Frontend

En Expo:
```bash
# Presiona en la terminal de Expo:
r - reload app
d - open developer menu
j - open debugger
```

También puedes sacudir tu teléfono para abrir el developer menu en Expo Go.

### Debugging Avanzado

#### Console.log en el Frontend

Edita cualquier archivo en `/frontend/app/` y agrega:

```typescript
console.log('🔍 Debug:', algúnValor);
```

Los logs aparecerán en la terminal de Expo.

#### Debugger en Backend

En `/backend/server.py`, agrega:

```python
print("🔍 Debug:", algun_valor)
```

Los logs aparecerán en la terminal del backend.

### Herramientas Útiles

1. **React DevTools**: Para inspeccionar componentes
   ```bash
   npm install -g react-devtools
   react-devtools
   ```

2. **Expo Developer Tools**: Ya incluido, presiona `d` en terminal

3. **API Testing**: Usa `http://localhost:8000/docs` para probar endpoints manualmente

---

## Problemas Comunes

### "Unable to connect to backend"

**Síntomas**: App no carga datos, error de red.

**Soluciones**:
1. ✅ Verifica que el backend esté corriendo (`python3 server.py`)
2. ✅ Verifica que usaste tu IP local correcta en `EXPO_PUBLIC_BACKEND_URL`
3. ✅ Verifica que tu teléfono y computadora estén en la misma WiFi
4. ✅ Prueba acceder a `http://TU-IP:8000` desde el navegador de tu teléfono

### "Metro bundler has timed out"

**Síntomas**: Expo no compila o se queda colgado.

**Soluciones**:
```bash
# Limpiar caché de Expo
cd frontend
rm -rf node_modules
npm install
npm start -- --clear
```

### "Firebase error: Project not found"

**Síntomas**: Error de Firebase al iniciar.

**Soluciones**:
1. ✅ Verifica `EXPO_PUBLIC_FIREBASE_PROJECT_ID` en `/frontend/.env`
2. ✅ Verifica que el proyecto existe en https://console.firebase.google.com/

### "OpenAI API error: Insufficient quota"

**Síntomas**: Error al analizar canciones.

**Soluciones**:
1. ✅ Ve a https://platform.openai.com/usage
2. ✅ Verifica que tienes créditos
3. ✅ Agrega método de pago si no lo has hecho

### App se recarga constantemente

**Síntomas**: La app se reinicia cada pocos segundos.

**Soluciones**:
1. ✅ Verifica que no haya errores de sintaxis en tu código
2. ✅ Revisa los logs en la terminal de Expo
3. ✅ Intenta `npm start -- --clear`

### "Error: listen EADDRINUSE :::8000"

**Síntomas**: No puede iniciar el backend.

**Soluciones**:
```bash
# El puerto 8000 ya está en uso
# En Mac/Linux, matar el proceso:
lsof -ti:8000 | xargs kill -9

# En Windows:
netstat -ano | findstr :8000
taskkill /PID [el-pid-que-encontraste] /F
```

---

## Workflow Recomendado

### Durante Desarrollo

1. **Terminal 1**: Backend corriendo
   ```bash
   cd backend
   source venv/bin/activate
   python3 server.py
   ```

2. **Terminal 2**: Frontend corriendo
   ```bash
   cd frontend
   npm start
   ```

3. **Teléfono**: Expo Go con la app

4. **Navegador**: `http://localhost:8000/docs` para probar API

### Hacer Cambios

1. Edita código en tu editor (VS Code, etc.)
2. Frontend: Se recarga automáticamente en Expo Go
3. Backend: Detén con `Ctrl+C` y reinicia

### Guardar Cambios

```bash
git add .
git commit -m "Descripción del cambio"
git push
```

---

## Tips Productivos

### Hot Reload

- Frontend se recarga automáticamente al guardar
- Backend necesitas reiniciar manualmente
- Presiona `r` en Expo para forzar reload

### Fast Refresh

Si cambias estilos o UI, el cambio aparece instantáneamente sin recargar el estado.

### Shake to Debug

Sacude tu teléfono en Expo Go para abrir el menú de debug.

### Network Inspector

En Expo developer menu, activa "Remote JS Debugging" para ver network requests en Chrome DevTools.

---

## Próximos Pasos

Una vez que todo funcione localmente:

1. ✅ Explora el código en `/frontend/app/`
2. ✅ Lee [MIGRACION_BACKEND.md](./MIGRACION_BACKEND.md) para desplegar a producción
3. ✅ Vuelve a [GUIA_INDEPENDENCIA.md](./GUIA_INDEPENDENCIA.md) para el plan completo

---

**¡Ya sabes cómo probar todo localmente con Expo Go!** 🎉

Recuerda:
- Backend en una terminal
- Frontend en otra terminal
- Teléfono en la misma WiFi
- ¡A desarrollar!
