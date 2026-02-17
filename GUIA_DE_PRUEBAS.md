# 🚀 Guía Completa para Probar NA Worship List

## 📱 ¿Qué tecnología usa este proyecto?

Este proyecto **NO** usa Flutter ni Django. La tecnología que usa es:

### Frontend (App Móvil)
- **React Native con Expo**: Framework para crear apps móviles usando JavaScript/TypeScript
- **Expo Go**: App que te permite probar tu app en el teléfono sin compilar código nativo
- **Firebase**: Para autenticación de usuarios y base de datos en la nube

### Backend (Servidor)
- **FastAPI (Python)**: Framework web moderno para crear APIs
- **Firebase Admin**: Para gestionar usuarios y base de datos desde el servidor
- **Google Gemini AI**: Inteligencia artificial para analizar canciones

---

## 🎯 Resumen de Cambios Recientes

Los últimos cambios implementados por el agente de Copilot incluyen:

1. **✅ Nueva interfaz de "Agregar a Biblioteca"** con 3 pestañas:
   - Pestaña 1: Pegar enlace de YouTube
   - Pestaña 2: Importar desde Spotify (playlists y búsqueda)
   - Pestaña 3: Buscar en YouTube Music

2. **✅ Persistencia de tonos personalizados**: Los cambios de tono que hagas se guardan correctamente

3. **✅ Integración completa con Spotify**: Ver playlists, buscar canciones e importarlas

4. **✅ Todo en español**: Toda la interfaz está localizada al español

Para ver los detalles técnicos completos, consulta el archivo `LEEME_PRIMERO.md`.

---

## 📋 Requisitos Previos

### 1. Instalar Node.js y npm
Node.js es necesario para ejecutar el frontend de React Native.

**Windows/Mac/Linux:**
1. Ve a https://nodejs.org/
2. Descarga la versión LTS (recomendada)
3. Instala siguiendo el asistente
4. Verifica la instalación:
   ```bash
   node --version
   npm --version
   ```

### 2. Instalar Python
Python es necesario para ejecutar el backend con FastAPI.

**Windows/Mac/Linux:**
1. Ve a https://www.python.org/downloads/
2. Descarga Python 3.10 o superior
3. **IMPORTANTE en Windows**: Marca la casilla "Add Python to PATH" durante la instalación
4. Verifica la instalación:
   ```bash
   python --version
   pip --version
   ```

### 3. Instalar Git (si aún no lo tienes)
```bash
git --version
```
Si no está instalado, descárgalo de https://git-scm.com/downloads

---

## 🔧 Configuración Inicial

### Paso 1: Clonar el Repositorio

```bash
# Clona el repositorio
git clone https://github.com/binyamin8914/NA-Worship-List.git

# Entra al directorio
cd NA-Worship-List

# Revisa en qué rama estás
git branch

# Si no estás en la rama principal, puedes ver todas las ramas con:
git branch -a
```

### Paso 2: Configurar el Backend

```bash
# Entra al directorio del backend
cd backend

# Crea un entorno virtual de Python (recomendado)
# En Windows:
python -m venv venv
venv\Scripts\activate

# En Mac/Linux:
python3 -m venv venv
source venv/bin/activate

# Instala las dependencias
pip install -r requirements.txt
```

#### Configurar Variables de Entorno del Backend

Crea un archivo `.env` en la carpeta `backend` con el siguiente contenido:

```env
# Clave de emergentLLM (ya configurada)
EMERGENT_LLM_KEY=sk-emergent-20c45B1127c07E82e7

# Ruta al archivo de credenciales de Firebase
FIREBASE_SERVICE_ACCOUNT_PATH=firebase-service-account.json
```

**NOTA**: El archivo `firebase-service-account.json` debería estar en la carpeta `backend`. Si no está, necesitarás obtenerlo de Firebase Console.

### Paso 3: Configurar el Frontend

```bash
# Vuelve al directorio raíz
cd ..

# Entra al directorio del frontend
cd frontend

# Instala las dependencias
npm install
```

#### Configurar Variables de Entorno del Frontend

Crea un archivo `.env` en la carpeta `frontend` con el siguiente contenido:

```env
EXPO_PUBLIC_FIREBASE_API_KEY=AIzaSyDKT5EhTLmn3xEo8jzQGz3JYTBSf3nS-9Y
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=na-worshiplist.firebaseapp.com
EXPO_PUBLIC_FIREBASE_PROJECT_ID=na-worshiplist
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=na-worshiplist.firebasestorage.app
EXPO_PUBLIC_FIREBASE_APP_ID=1:649746050994:web:fc0d80c1e3f4f0a0f22c11
EXPO_PUBLIC_API_URL=http://localhost:8001
```

**IMPORTANTE**: Ajusta `EXPO_PUBLIC_API_URL` según dónde esté corriendo tu backend:
- Si pruebas en el navegador: `http://localhost:8001`
- Si pruebas en Expo Go desde tu teléfono en la misma red WiFi: `http://TU_IP_LOCAL:8001` (por ejemplo: `http://192.168.1.100:8001`)

Para encontrar tu IP local:
- **Windows**: Abre CMD y ejecuta `ipconfig` (busca "Dirección IPv4")
- **Mac/Linux**: Ejecuta `ifconfig` o `ip addr`

---

## 🚀 Ejecutar el Proyecto

### Paso 1: Iniciar el Backend

Abre una terminal/consola:

```bash
# Navega al directorio del backend
cd backend

# Activa el entorno virtual (si lo creaste)
# Windows:
venv\Scripts\activate
# Mac/Linux:
source venv/bin/activate

# Inicia el servidor (puerto 8001 por defecto)
uvicorn server:app --reload --host 0.0.0.0 --port 8001
```

Deberías ver algo como:
```
INFO:     Started server process
INFO:     Waiting for application startup.
INFO:     Application startup complete.
INFO:     Uvicorn running on http://0.0.0.0:8001
```

**Verifica que el backend funciona**:
Abre tu navegador y ve a: http://localhost:8001/api/health

Deberías ver:
```json
{
  "status": "healthy",
  "firebase": true,
  "firestore": true,
  "gemini": true,
  "message": "All services operational"
}
```

### Paso 2: Iniciar el Frontend

Abre **OTRA** terminal/consola (deja la del backend abierta):

```bash
# Navega al directorio del frontend
cd frontend

# Inicia Expo
npm start
```

Esto iniciará el servidor de desarrollo de Expo y verás:
- Un código QR en la terminal
- Una página web que se abre automáticamente en tu navegador (Metro Bundler)

---

## 📱 Probar la App en tu Teléfono con Expo Go

### Paso 1: Instalar Expo Go

**En tu teléfono móvil**:
- **Android**: Busca "Expo Go" en Google Play Store e instálala
- **iOS**: Busca "Expo Go" en App Store e instálala

### Paso 2: Conectar tu Teléfono

**IMPORTANTE**: Tu teléfono y tu computadora deben estar en la **misma red WiFi**.

#### Opción A: Escanear el Código QR (Recomendado)
1. Abre la app Expo Go en tu teléfono
2. En Android: Toca "Scan QR code"
3. En iOS: Usa la cámara del iPhone para escanear el código
4. Escanea el código QR que aparece en tu terminal o en la página web de Metro

#### Opción B: Ingresar la URL Manualmente
1. Abre Expo Go
2. Toca "Enter URL manually"
3. Ingresa la URL que aparece en tu terminal (por ejemplo: `exp://192.168.1.100:8081`)

### Paso 3: Esperar a que Cargue
- La primera vez puede tardar 1-2 minutos
- Verás un indicador de carga
- Una vez cargada, la app debería abrirse

---

## 🌐 Probar la App en el Navegador

Si no tienes un teléfono disponible o prefieres probar en el navegador:

1. Con el frontend corriendo (`npm start` en la carpeta frontend)
2. Presiona `w` en la terminal donde corre Expo
3. Se abrirá la app en tu navegador web

**NOTA**: Algunas funcionalidades móviles no funcionarán perfectamente en el navegador, pero es útil para desarrollo rápido.

---

## ✅ Flujo de Prueba Completo

### 1. Crear una Cuenta
1. Abre la app en Expo Go o el navegador
2. Verás una pantalla de inicio de sesión
3. Toca "Registrarse" o "Sign Up"
4. Ingresa un email y contraseña
5. Toca "Crear cuenta"

### 2. Agregar una Canción desde YouTube
1. Ve a la pestaña "Biblioteca" (Library)
2. Toca el botón "+" para agregar una canción
3. Ve a la pestaña "Pegar Enlace"
4. Copia un enlace de YouTube de una canción de alabanza, por ejemplo:
   ```
   https://www.youtube.com/watch?v=dQw4w9WgXcQ
   ```
5. Pega el enlace en el campo de texto
6. Toca "Importar"
7. Espera a que la IA analice la canción (puede tardar 10-30 segundos)
8. La canción aparecerá en tu biblioteca con BPM, tono y tema detectados automáticamente

### 3. Importar desde Spotify (si tienes cuenta de Spotify)
1. Toca el botón "+"
2. Ve a la pestaña "Spotify"
3. Toca "Conectar con Spotify"
4. Inicia sesión con tu cuenta de Spotify
5. Verás tus playlists
6. Toca una playlist para ver las canciones
7. Toca cualquier canción para importarla
8. La app buscará la canción en YouTube e importará automáticamente

### 4. Buscar en YouTube Music
1. Toca el botón "+"
2. Ve a la pestaña "YouTube Music"
3. Escribe el nombre de una canción
4. Toca "Buscar"
5. Verás resultados de YouTube
6. Toca cualquier resultado para importarlo

### 5. Ver Detalles de una Canción
1. En la biblioteca, toca cualquier canción
2. Verás:
   - Título y artista
   - BPM (tempo)
   - Tono/clave musical
   - Tema teológico
   - Letra (si está disponible)
3. Puedes cambiar el tono personalizado si lo deseas

### 6. Buscar por Tema
1. Ve a la pestaña "Buscar" (Search)
2. Escribe un tema teológico, por ejemplo: "La gracia de Dios"
3. La IA buscará canciones en tu biblioteca que coincidan con ese tema

---

## 🔧 Solución de Problemas Comunes

### Backend no inicia
**Error**: "ModuleNotFoundError: No module named 'fastapi'"
- **Solución**: Asegúrate de haber activado el entorno virtual y ejecutado `pip install -r requirements.txt`

**Error**: "FileNotFoundError: firebase-service-account.json"
- **Solución**: Necesitas obtener el archivo de credenciales de Firebase. Ve a Firebase Console → Configuración del proyecto → Cuentas de servicio → Generar nueva clave privada

### Frontend no inicia
**Error**: "Cannot find module..."
- **Solución**: Elimina `node_modules` y vuelve a instalar:
  ```bash
  rm -rf node_modules
  npm install
  ```

**Error**: "Port 8081 is already in use"
- **Solución**: Otro proceso está usando ese puerto. Cierra otros procesos de Expo o usa otro puerto:
  ```bash
  npm start -- --port 8082
  ```

### Expo Go no carga la app
**Error**: "Unable to connect to development server"
- **Solución 1**: Verifica que tu teléfono y computadora están en la misma WiFi
- **Solución 2**: Desactiva cualquier firewall o VPN
- **Solución 3**: Usa conexión por túnel:
  ```bash
  npm start -- --tunnel
  ```
  (Esto es más lento pero funciona sin importar la red)

### Error de autenticación en Firebase
**Error**: "Invalid authentication token"
- **Solución**: Verifica que la API de Identity Platform está habilitada:
  1. Ve a https://console.cloud.google.com/
  2. Selecciona el proyecto "na-worshiplist"
  3. Busca "Identity Platform" en APIs
  4. Habilita la API si no está habilitada

### La importación de YouTube falla
**Error**: "Failed to import song"
- **Solución 1**: Verifica que el backend está corriendo (ve a http://localhost:8001/api/health)
- **Solución 2**: Verifica que la variable `EXPO_PUBLIC_API_URL` en el `.env` del frontend apunta a la IP correcta
- **Solución 3**: Algunos videos de YouTube no tienen subtítulos/transcripción disponible, intenta con otro video

### La app se ve en blanco o con errores
- **Solución**: Limpia la caché y reinicia:
  ```bash
  # En la terminal de Expo, presiona:
  # Shift + R (recargar)
  # O cierra Expo y ejecuta:
  npm start -- --clear
  ```

---

## 📚 Recursos Adicionales

### Documentación del Proyecto
- `LEEME_PRIMERO.md`: Resumen de los cambios recientes
- `CAMBIOS_REALIZADOS.md`: Detalles técnicos de las modificaciones
- `CAMBIOS_VISUALES.md`: Diagramas de la nueva interfaz
- `SETUP_INSTRUCTIONS.md`: Instrucciones de configuración (en inglés)

### Documentación Oficial
- **Expo**: https://docs.expo.dev/
- **React Native**: https://reactnative.dev/docs/getting-started
- **FastAPI**: https://fastapi.tiangolo.com/
- **Firebase**: https://firebase.google.com/docs

### Tutoriales Útiles
- **Expo Go Tutorial**: https://docs.expo.dev/get-started/expo-go/
- **React Native para Principiantes**: https://reactnative.dev/docs/tutorial

---

## 🎯 Comandos Útiles de Referencia Rápida

### Backend
```bash
cd backend
source venv/bin/activate  # Mac/Linux
venv\Scripts\activate     # Windows
uvicorn server:app --reload --host 0.0.0.0 --port 8001
```

### Frontend
```bash
cd frontend
npm start                 # Iniciar normalmente
npm start -- --clear      # Limpiar caché y iniciar
npm start -- --tunnel     # Usar túnel (más lento pero funciona en cualquier red)
```

### En la terminal de Expo (mientras corre):
- `w`: Abrir en navegador web
- `a`: Abrir en emulador Android (requiere Android Studio)
- `i`: Abrir en simulador iOS (requiere Xcode, solo Mac)
- `r`: Recargar app
- `Shift + R`: Limpiar caché y recargar
- `c`: Ver logs de la consola

---

## 💡 Notas Importantes

1. **No necesitas compilar nada**: Expo Go ejecuta tu código JavaScript directamente, sin necesidad de compilar código nativo de Android o iOS.

2. **No es Flutter**: Este proyecto usa React Native (JavaScript/TypeScript), no Flutter (Dart).

3. **No es Django**: El backend usa FastAPI (Python), que es más moderno y rápido que Django para APIs.

4. **Cambios en tiempo real**: Cuando hagas cambios en el código, la app se recargará automáticamente en Expo Go (hot reload).

5. **Desarrollo sin Expo Go**: Si quieres crear una APK o IPA (archivo instalable), necesitarás usar `eas build`, pero eso es para más adelante. Para desarrollo, Expo Go es perfecto.

---

## 🎉 ¡Listo para Desarrollar!

Ahora ya sabes:
- ✅ Qué tecnologías usa el proyecto (React Native + Expo, no Flutter ni Django)
- ✅ Qué cambios se hicieron recientemente (nueva UI de 3 pestañas, Spotify, localización)
- ✅ Cómo instalar y configurar todo (Node.js, Python, dependencias)
- ✅ Cómo ejecutar el backend y frontend
- ✅ Cómo probar en tu teléfono con Expo Go
- ✅ Cómo solucionar problemas comunes

**¿Preguntas?** Revisa los archivos de documentación mencionados o busca en la documentación oficial de Expo y React Native.

**¡Feliz desarrollo!** 🚀
