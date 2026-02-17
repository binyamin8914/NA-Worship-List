# 📋 Referencia Rápida - NA Worship List

## 🎯 Respuestas Cortas a tus Preguntas

### ¿Con qué está hecho el proyecto?
- **Frontend (App móvil)**: React Native + Expo (JavaScript/TypeScript)
- **Backend (Servidor)**: FastAPI (Python)
- **NO** es Flutter, **NO** es Django

### ¿Qué debo instalar?
1. **Node.js** (para el frontend) → https://nodejs.org/
2. **Python 3.10+** (para el backend) → https://python.org/downloads/
3. **Expo Go** en tu teléfono (para probar la app) → Play Store / App Store

### ¿Cómo pruebo la app en mi teléfono?
1. Abre 2 terminales
2. Terminal 1: `cd backend && uvicorn server:app --reload --host 0.0.0.0 --port 8001`
3. Terminal 2: `cd frontend && npm start`
4. Escanea el código QR con Expo Go
5. ¡Listo!

---

## ⚡ Comandos Esenciales

### Primera vez (configuración)
```bash
# Backend
cd backend
python -m venv venv
source venv/bin/activate  # Mac/Linux
venv\Scripts\activate     # Windows
pip install -r requirements.txt

# Frontend
cd frontend
npm install
```

### Cada vez que vayas a trabajar
```bash
# Terminal 1 - Backend
cd backend
source venv/bin/activate  # Mac/Linux (o venv\Scripts\activate en Windows)
uvicorn server:app --reload --host 0.0.0.0 --port 8001

# Terminal 2 - Frontend
cd frontend
npm start
```

---

## 🔍 Verificar que Todo Funciona

### Backend funcionando:
Abre en el navegador: http://localhost:8001/api/health

Debe mostrar:
```json
{
  "status": "healthy",
  "firebase": true,
  "firestore": true,
  "gemini": true
}
```

### Frontend funcionando:
- Debe aparecer un código QR en la terminal
- Se abre una página web automáticamente

---

## 📱 Expo Go - Atajos Útiles

En la terminal donde corre `npm start`, presiona:
- **`w`** → Abrir en navegador web
- **`r`** → Recargar la app
- **`Shift + R`** → Limpiar caché y recargar
- **`c`** → Ver logs de consola

---

## 🆘 Soluciones Rápidas

### "ModuleNotFoundError" en Python
```bash
cd backend
pip install -r requirements.txt
```

### "Cannot find module" en Node.js
```bash
cd frontend
rm -rf node_modules
npm install
```

### Expo Go no conecta
1. Verifica que teléfono y PC están en la misma WiFi
2. O usa túnel (más lento): `npm start -- --tunnel`

### Backend no encuentra Firebase
Verifica que existe: `backend/firebase-service-account.json`

---

## 📂 Estructura del Proyecto

```
NA-Worship-List/
├── backend/              # Servidor FastAPI (Python)
│   ├── server.py         # Código principal del servidor
│   ├── requirements.txt  # Dependencias Python
│   └── .env              # Variables de entorno (créalo tú)
│
├── frontend/             # App móvil (React Native + Expo)
│   ├── app/              # Pantallas de la app
│   ├── package.json      # Dependencias Node.js
│   └── .env              # Variables de entorno (créalo tú)
│
└── GUIA_DE_PRUEBAS.md   # Guía completa (léela si tienes dudas)
```

---

## 🎨 ¿Qué cambió recientemente?

Ver archivo: `LEEME_PRIMERO.md`

Resumen ultra-corto:
- ✅ Nueva interfaz con 3 pestañas para agregar canciones
- ✅ Importación desde Spotify (playlists y búsqueda)
- ✅ Búsqueda en YouTube Music
- ✅ Todo en español

---

## 📖 Más Información

- **Guía completa de instalación y pruebas**: [GUIA_DE_PRUEBAS.md](GUIA_DE_PRUEBAS.md)
- **Detalles de los cambios recientes**: [LEEME_PRIMERO.md](LEEME_PRIMERO.md)
- **Documentación de Expo**: https://docs.expo.dev/
- **Documentación de FastAPI**: https://fastapi.tiangolo.com/

---

## 💡 Tip Pro

Para **NO** tener que activar el entorno virtual cada vez:

### Opción 1: Alias en tu terminal
```bash
# Añade a tu .bashrc o .zshrc:
alias backend="cd ~/path/to/NA-Worship-List/backend && source venv/bin/activate && uvicorn server:app --reload --host 0.0.0.0 --port 8001"
alias frontend="cd ~/path/to/NA-Worship-List/frontend && npm start"
```

### Opción 2: Script de inicio
Crea `start.sh`:
```bash
#!/bin/bash
cd backend && source venv/bin/activate && uvicorn server:app --reload --host 0.0.0.0 --port 8001 &
cd frontend && npm start
```

Ejecuta: `chmod +x start.sh && ./start.sh`

---

**¿Aún tienes dudas?** Lee [GUIA_DE_PRUEBAS.md](GUIA_DE_PRUEBAS.md) - Es más detallada 📚
