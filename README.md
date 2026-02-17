# 🎵 NA Worship List

App móvil para planificación de cultos de adoración con IA.

---

## 📚 Documentación

### 🔐 [CREDENCIALES.md](./CREDENCIALES.md)
**Cómo obtener todas las credenciales necesarias**
- Firebase (Frontend y Backend)
- Gemini AI (GRATIS)
- Spotify OAuth
- YouTube Music OAuth
- 13 credenciales en total, paso a paso

### 🚀 [GUIA_COMPLETA.md](./GUIA_COMPLETA.md)
**Cómo ejecutar la app de principio a fin**
- Prerequisitos
- Instalación de dependencias
- Ejecutar backend y frontend
- Probar con Expo Go en tu teléfono
- Solución de problemas comunes

---

## ⚡ Quick Start

```bash
# 1. Configurar credenciales
# Crea frontend/.env y backend/.env con las credenciales
# Ver CREDENCIALES.md para detalles

# 2. Backend
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
python server.py

# 3. Frontend (nueva terminal)
cd frontend
npm install
npx expo start

# 4. Escanea el QR con Expo Go en tu teléfono
```

---

## 🚀 Tecnología

- **Frontend**: React Native con Expo
- **Backend**: FastAPI con Python
- **Base de Datos**: Firebase Firestore
- **IA**: Google Gemini (GRATIS)

---

## ✨ Características

- ✅ Análisis automático de canciones con IA
- ✅ Importar desde YouTube y Spotify
- ✅ Crear listas de culto organizadas
- ✅ Exportar a PDF
- ✅ Sincronización en la nube

---

**Desarrollado con ❤️ para líderes de alabanza**
