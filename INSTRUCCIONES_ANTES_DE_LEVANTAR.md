# 🚀 INSTRUCCIONES - Antes de Levantar la App

**Fecha de revisión:** 18 de febrero de 2026

---

## ✅ CORRECCIONES APLICADAS

### 1. ✅ Backend `.env` configurado
- Archivo estaba vacío, ahora tiene la API key de Gemini
- Configuración del servidor agregada (PORT=8000, HOST=0.0.0.0)

### 2. ✅ Backend `server.py` corregido  
- Agregado bloque de inicio para ejecutar el servidor
- Ahora se puede ejecutar con: `python server.py`

### 3. ✅ Firebase configurado correctamente
- Frontend `.env` tiene todas las credenciales de Firebase
- Backend tiene `firebase-service-account.json` correcto

---

## ⚠️ IMPORTANTE: Configurar IP para Dispositivo Físico

**El frontend `.env` actualmente tiene:**
```
EXPO_PUBLIC_API_URL=http://10.0.2.2:8000/api
```

**Este URL solo funciona en emuladores de Android.**

### Si vas a usar un dispositivo físico (recomendado con Expo Go):

1. Necesitas obtener la IP de tu computadora
2. Reemplazar `10.0.2.2` con tu IP local

**Cómo obtener tu IP:**

**En Windows (PowerShell):**
```powershell
ipconfig
```
Busca "IPv4 Address" en la sección de tu adaptador de red (WiFi o Ethernet)
Ejemplo: `192.168.1.10`

**En macOS/Linux:**
```bash
ifconfig | grep "inet "
```

**Luego edita `frontend/.env`:**
```env
# Cambia de:
EXPO_PUBLIC_API_URL=http://10.0.2.2:8000/api

# A (ejemplo con tu IP):
EXPO_PUBLIC_API_URL=http://192.168.1.10:8000/api
```

**⚠️ IMPORTANTE:** Tu teléfono y tu computadora deben estar en la misma red WiFi.

---

## 📝 CHECKLIST PRE-LANZAMIENTO

Antes de levantar la app, verifica:

- [x] `backend/.env` tiene EMERGENT_LLM_KEY configurada
- [x] `backend/firebase-service-account.json` existe y es válido
- [x] `frontend/.env` tiene todas las credenciales de Firebase (7 variables)
- [ ] **IMPORTANTE:** Configuraste la IP correcta en `EXPO_PUBLIC_API_URL` si usas dispositivo físico
- [ ] Node.js instalado (verifica con `node --version`)
- [ ] Python instalado (verifica con `python --version`)
- [ ] Expo Go instalado en tu teléfono

---

## 🚀 PASOS PARA LEVANTAR LA APP

### PASO 1: Iniciar Backend

```powershell
# Terminal 1 - Backend
cd backend

# Si no tienes el entorno virtual creado:
python -m venv venv

# Activar entorno virtual
.\venv\Scripts\activate

# Instalar dependencias (solo primera vez)
pip install -r requirements.txt

# Iniciar servidor
python server.py
```

**Verificar que funciona:**
- Deberías ver: `🚀 Starting server on 0.0.0.0:8000`
- Abre http://localhost:8000/api/health en tu navegador
- Deberías ver: `{"status":"healthy","firebase":true,"firestore":true,"gemini":true}`

✅ Si ves `"gemini":true`, la API key de Gemini está funcionando.

---

### PASO 2: Iniciar Frontend

```powershell
# Terminal 2 - Frontend (NUEVA TERMINAL)
cd frontend

# Instalar dependencias (solo primera vez)
npm install

# Iniciar Expo
npx expo start
```

**Opciones al iniciar:**
- Presiona `w` para abrir en navegador (web)
- Presiona `a` para abrir en emulador Android
- Escanea el QR con Expo Go en tu teléfono

---

## 📱 USAR CON EXPO GO (RECOMENDADO)

1. **Backend corriendo** en Terminal 1 ✅
2. **Frontend corriendo** en Terminal 2 ✅
3. **Expo Go abierto** en tu teléfono ✅
4. **Ambos en la misma WiFi** ✅
5. **Escanea el QR** que aparece en la terminal

---

## 🔧 SOLUCIÓN DE PROBLEMAS

### Problema: "Network Error" en la biblioteca

**Posibles causas:**

1. **Backend no está corriendo**
   - Verifica que Terminal 1 siga ejecutando el backend
   - Deberías ver logs de actividad

2. **IP incorrecta en frontend/.env**
   - Si usas dispositivo físico, verifica la IP
   - Debe ser la IP local de tu computadora, no `10.0.2.2`

3. **Firewall bloqueando el puerto 8000**
   - Windows puede pedirte permiso la primera vez
   - Permite acceso a redes privadas

4. **No están en la misma WiFi**
   - Tu teléfono y computadora deben estar en la misma red

**Cómo verificar la conexión:**

```powershell
# En tu computadora, verifica que el backend responda:
curl http://localhost:8000/api/health

# Deberías ver:
# {"status":"healthy","firebase":true,"firestore":true,"gemini":true}
```

---

### Problema: No cargan los listados anteriores

**Posible causa:** Los datos están en Firestore bajo un usuario diferente.

**Solución:**
1. Verifica que estás iniciando sesión con la misma cuenta
2. Los datos están asociados al `user_id` de Firebase Auth
3. Si creaste un nuevo usuario, los datos antiguos no aparecerán

**Para verificar en Firebase Console:**
1. Ve a https://console.firebase.google.com/
2. Selecciona tu proyecto `na-worshiplist`
3. Ve a Firestore Database
4. Busca la colección `songs`
5. Verifica el campo `user_id` de tus canciones

---

### Problema: Error al importar canciones de YouTube

**Verifica:**
1. La API key de Gemini está configurada ✅ (ya está)
2. El video de YouTube tiene subtítulos/letras disponibles
3. El backend está recibiendo requests (checa los logs)

---

## 📊 VERIFICACIÓN FINAL

Antes de reportar cualquier error, ejecuta estos comandos:

```powershell
# 1. Verificar backend health
curl http://localhost:8000/api/health

# 2. Verificar que puedes llegar desde tu IP local (si usas dispositivo)
# Reemplaza 192.168.1.10 con tu IP real:
curl http://192.168.1.10:8000/api/health

# 3. Ver logs del backend en tiempo real
# (Ya están visibles en Terminal 1)
```

---

## ✅ TODO LISTO

Si seguiste todos los pasos:
- ✅ Backend configurado con API key de Gemini
- ✅ Frontend configurado con credenciales de Firebase
- ✅ IP correcta para tu dispositivo
- ✅ Ambos servicios corriendo

**¡Ya puedes usar la app!** 🎉

---

## 📞 SI ALGO NO FUNCIONA

Comparte:
1. El mensaje de error exacto que ves
2. Los logs del backend (lo que aparece en Terminal 1)
3. Si estás usando emulador o dispositivo físico
4. El resultado de `curl http://localhost:8000/api/health`

