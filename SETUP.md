# 🚀 Cómo Levantar el Proyecto

Instrucciones para ejecutar la aplicación en tu entorno local.

---

## 📋 Prerequisitos

1. **Node.js** (v18+): https://nodejs.org/
2. **Python** (v3.8+): https://www.python.org/downloads/
3. **Expo Go** en tu teléfono:
   - iOS: [App Store](https://apps.apple.com/app/expo-go/id982107779)
   - Android: [Google Play](https://play.google.com/store/apps/details?id=host.exp.exponent)

---

## 🔐 Configurar Credenciales

**Ver [CREDENCIALES.md](./CREDENCIALES.md) para obtener todas las keys necesarias.**

### Backend

1. Crear `backend/.env`:
```env
# Firebase
FIREBASE_PROJECT_ID=tu-proyecto-id
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
FIREBASE_CLIENT_EMAIL=firebase-adminsdk@tu-proyecto.iam.gserviceaccount.com

# Gemini AI (GRATIS)
GEMINI_API_KEY=AIzaSyXXXXXXXXXXXXXXXXXXXXXXXXXXXXX

# YouTube OAuth (OPCIONAL)
YOUTUBE_CLIENT_ID=123456789.apps.googleusercontent.com
YOUTUBE_CLIENT_SECRET=GOCSPX-XXXXXXXXXXXXXXXXXXXX

# Spotify OAuth (OPCIONAL)
SPOTIFY_CLIENT_ID=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
SPOTIFY_CLIENT_SECRET=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx

# Servidor
PORT=8000
HOST=0.0.0.0
```

2. Descargar `backend/firebase-service-account.json` desde Firebase Console

### Frontend

1. Crear `frontend/.env`:
```env
# URL del backend (cambiar según tu IP local si usas dispositivo físico)
EXPO_PUBLIC_API_URL=http://10.0.2.2:8000/api

# Firebase Frontend
EXPO_PUBLIC_FIREBASE_API_KEY=AIzaSyXXXXXXXXXXXXXXXXXXXXXXXXXXXXX
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=tu-proyecto.firebaseapp.com
EXPO_PUBLIC_FIREBASE_PROJECT_ID=tu-proyecto-id
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=tu-proyecto.appspot.com
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=123456789012
EXPO_PUBLIC_FIREBASE_APP_ID=1:123456789012:web:abcdef123456
EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID=G-XXXXXXXXXX
```

**⚠️ IMPORTANTE:** Si usas un dispositivo físico, obtén tu IP local:

```powershell
# Windows
ipconfig
# Busca "IPv4 Address" (ej: 192.168.1.10)

# macOS/Linux
ifconfig | grep "inet "
```

Luego cambia `EXPO_PUBLIC_API_URL=http://TU_IP_LOCAL:8000/api`

---

## 🐍 Backend

```bash
# 1. Ir al directorio del backend
cd backend

# 2. Crear entorno virtual
# Windows:
python -m venv venv
venv\Scripts\activate

# macOS/Linux:
python3 -m venv venv
source venv/bin/activate

# 3. Instalar dependencias
pip install -r requirements.txt

# 4. Ejecutar servidor
python server.py
```

**El backend estará corriendo en:** http://localhost:8000

**Verificar:** Abre http://localhost:8000/docs en tu navegador (documentación Swagger)

---

## 📱 Frontend

```bash
# 1. Ir al directorio del frontend (nueva terminal)
cd frontend

# 2. Instalar dependencias
npm install

# 3. Ejecutar Expo
npx expo start
```

**Se abrirá el Metro Bundler con un QR**

### Conectar con Expo Go:

1. **Abre la app Expo Go** en tu teléfono
2. **Escanea el QR** que aparece en la terminal
3. **Asegúrate de estar en la misma red WiFi** que tu computadora

---

## ✅ Verificar que Todo Funciona

1. **Backend:** Visita http://localhost:8000/docs
2. **Frontend:** La app debería cargar en tu teléfono
3. **Registra un usuario** en la app
4. **Importa una canción** desde YouTube para probar la IA

---

## 🐛 Solución de Problemas

### Backend no inicia:
- Verifica que todas las variables en `backend/.env` estén configuradas
- Verifica que existe `backend/firebase-service-account.json`
- Revisa los logs en la terminal

### Frontend no conecta con el backend:
- Verifica `EXPO_PUBLIC_API_URL` en `frontend/.env`
- Si usas dispositivo físico, asegúrate de usar tu IP local (no `10.0.2.2`)
- Ambos (teléfono y computadora) deben estar en la misma red WiFi

### "Network request failed":
- El backend debe estar corriendo antes de abrir la app
- Verifica que el URL del backend sea correcto
- Intenta reiniciar el servidor Expo: `npx expo start -c`

---

## 📚 Más Información

- **[CREDENCIALES.md](./CREDENCIALES.md):** Cómo obtener todas las credenciales
- **[ARCHIVOS_PRIVADOS.md](./ARCHIVOS_PRIVADOS.md):** Archivos que nunca debes subir a Git
- **[COMPONENTES.md](./COMPONENTES.md):** Qué hace cada módulo del código

---

**¿Todo listo? ¡A crear listas de alabanza! 🎵**
