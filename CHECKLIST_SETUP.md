# ✅ Lista de Verificación - Configuración de NA Worship List

Usa esta lista para asegurarte de que tienes todo configurado correctamente.

---

## 📥 Paso 1: Instalación de Software Base

- [ ] **Node.js instalado**
  - Ejecuta: `node --version`
  - Debe mostrar: v18 o superior
  - Si no está instalado, descarga de: https://nodejs.org/

- [ ] **npm instalado** (viene con Node.js)
  - Ejecuta: `npm --version`
  - Debe mostrar: 8 o superior

- [ ] **Python 3.10+ instalado**
  - Ejecuta: `python --version` o `python3 --version`
  - Debe mostrar: Python 3.10 o superior
  - Si no está instalado, descarga de: https://python.org/downloads/

- [ ] **pip instalado** (viene con Python)
  - Ejecuta: `pip --version` o `pip3 --version`

- [ ] **Git instalado**
  - Ejecuta: `git --version`
  - Si no está instalado, descarga de: https://git-scm.com/

- [ ] **Expo Go instalado en tu teléfono**
  - Busca "Expo Go" en Play Store (Android) o App Store (iOS)
  - Instala la app

---

## 📂 Paso 2: Clonar el Repositorio

- [ ] Repositorio clonado
  ```bash
  git clone https://github.com/binyamin8914/NA-Worship-List.git
  ```

- [ ] Verificar que estás en el directorio correcto
  ```bash
  cd NA-Worship-List
  ls  # Debes ver: backend/, frontend/, README.md, etc.
  ```

---

## 🐍 Paso 3: Configurar Backend (Python)

- [ ] Crear entorno virtual
  ```bash
  cd backend
  python -m venv venv
  ```

- [ ] Activar entorno virtual
  - **Windows**: `venv\Scripts\activate`
  - **Mac/Linux**: `source venv/bin/activate`
  - Debes ver `(venv)` al inicio de tu línea de comandos

- [ ] Instalar dependencias
  ```bash
  pip install -r requirements.txt
  ```
  - Espera 2-5 minutos mientras se instalan los paquetes

- [ ] Verificar que `firebase-service-account.json` existe
  - Debe estar en la carpeta `backend/`
  - Si no existe, necesitas obtenerlo de Firebase Console

- [ ] Crear archivo `.env` en la carpeta `backend/`
  - Copia el contenido de la plantilla (ver GUIA_DE_PRUEBAS.md)
  ```env
  EMERGENT_LLM_KEY=sk-emergent-20c45B1127c07E82e7
  FIREBASE_SERVICE_ACCOUNT_PATH=firebase-service-account.json
  ```

- [ ] Probar que el backend inicia
  ```bash
  uvicorn server:app --reload --host 0.0.0.0 --port 8001
  ```
  - Debe mostrar: "Uvicorn running on http://0.0.0.0:8001"
  - Deja esta terminal abierta

- [ ] Verificar health check del backend
  - Abre en navegador: http://localhost:8001/api/health
  - Debe mostrar JSON con `"status": "healthy"`

---

## ⚛️ Paso 4: Configurar Frontend (React Native)

- [ ] Abrir NUEVA terminal (deja la del backend abierta)

- [ ] Ir a la carpeta frontend
  ```bash
  cd frontend
  ```
  (Si vienes del backend: `cd ../frontend`)

- [ ] Instalar dependencias
  ```bash
  npm install
  ```
  - Espera 3-10 minutos mientras se instalan los paquetes

- [ ] Crear archivo `.env` en la carpeta `frontend/`
  ```env
  EXPO_PUBLIC_FIREBASE_API_KEY=AIzaSyDKT5EhTLmn3xEo8jzQGz3JYTBSf3nS-9Y
  EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=na-worshiplist.firebaseapp.com
  EXPO_PUBLIC_FIREBASE_PROJECT_ID=na-worshiplist
  EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=na-worshiplist.firebasestorage.app
  EXPO_PUBLIC_FIREBASE_APP_ID=1:649746050994:web:fc0d80c1e3f4f0a0f22c11
  EXPO_PUBLIC_API_URL=http://localhost:8001
  ```

- [ ] **IMPORTANTE**: Si vas a probar en tu teléfono (no en web), cambia `EXPO_PUBLIC_API_URL`:
  - Encuentra tu IP local:
    - Windows: `ipconfig` (busca "Dirección IPv4")
    - Mac/Linux: `ifconfig` o `ip addr`
  - Cambia `http://localhost:8001` por `http://TU_IP:8001`
  - Ejemplo: `http://192.168.1.100:8001`

- [ ] Iniciar Expo
  ```bash
  npm start
  ```
  - Debe mostrar un código QR
  - Debe abrir una página web (Metro Bundler)
  - Deja esta terminal abierta también

---

## 📱 Paso 5: Probar en tu Teléfono

- [ ] Tu teléfono y tu computadora están en la **misma red WiFi**
  - ¡Esto es CRUCIAL!
  - Verifica que ambos estén conectados a la misma red

- [ ] Abrir Expo Go en tu teléfono

- [ ] Escanear el código QR
  - **Android**: En Expo Go, toca "Scan QR code" y escanea
  - **iOS**: Abre la cámara y escanea (o usa Expo Go)

- [ ] Esperar a que cargue (1-2 minutos la primera vez)

- [ ] La app se abre y muestra la pantalla de login
  - Si ves errores, revisa la sección de troubleshooting en GUIA_DE_PRUEBAS.md

---

## 🎨 Paso 6: Probar Funcionalidad Básica

- [ ] Crear una cuenta
  - Email: `test@example.com` (o el que quieras)
  - Password: `password123` (o la que quieras)
  - Toca "Crear cuenta"

- [ ] Login exitoso
  - Debes ver 3 pestañas: Biblioteca, Buscar, Perfil

- [ ] Importar una canción desde YouTube
  - Pestaña "Biblioteca" → Botón "+"
  - Pestaña "Pegar Enlace"
  - Pega: `https://www.youtube.com/watch?v=dQw4w9WgXcQ`
  - Toca "Importar"
  - Espera 10-30 segundos
  - La canción aparece en tu biblioteca

- [ ] Ver detalles de la canción
  - Toca la canción en tu biblioteca
  - Verifica que muestra: título, BPM, tono, tema

- [ ] Cerrar sesión
  - Pestaña "Perfil" → "Cerrar sesión"
  - Vuelve a la pantalla de login

---

## ✅ Configuración Completa

Si marcaste todas las casillas anteriores, ¡felicidades! 🎉

Tu entorno de desarrollo está configurado correctamente.

---

## 🔄 Comandos para el Día a Día

Cada vez que quieras trabajar en el proyecto:

### Terminal 1 - Backend
```bash
cd backend
source venv/bin/activate  # Mac/Linux
# o venv\Scripts\activate  en Windows
uvicorn server:app --reload --host 0.0.0.0 --port 8001
```

### Terminal 2 - Frontend
```bash
cd frontend
npm start
```

### En tu teléfono
- Abre Expo Go
- Escanea el QR
- ¡A desarrollar!

---

## 🆘 Si Algo No Funciona

Consulta la sección de "Solución de Problemas" en:
- **[GUIA_DE_PRUEBAS.md](GUIA_DE_PRUEBAS.md)** - Soluciones detalladas
- **[REFERENCIA_RAPIDA.md](REFERENCIA_RAPIDA.md)** - Comandos rápidos

---

## 📚 Documentación Adicional

Una vez que todo funcione, puedes aprender más sobre:
- **Arquitectura del proyecto**: [ARQUITECTURA.md](ARQUITECTURA.md)
- **Cambios recientes**: [LEEME_PRIMERO.md](LEEME_PRIMERO.md)
- **Detalles técnicos**: [CAMBIOS_REALIZADOS.md](CAMBIOS_REALIZADOS.md)

---

**¡Ahora estás listo para desarrollar! 🚀**
