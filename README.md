# 🎵 NA Worship List

App móvil para planificación de cultos de adoración con IA.

---

## � Quick Start

```bash
# 1. Configurar credenciales (ver CREDENCIALES.md)
# Crear backend/.env y frontend/.env

# 2. Backend
cd backend
python -m venv venv
venv\Scripts\activate  # macOS/Linux: source venv/bin/activate
pip install -r requirements.txt
python server.py

# 3. Frontend (nueva terminal)
cd frontend
npm install
npx expo start

# 4. Escanea el QR con Expo Go en tu teléfono
```

---

## 📚 Documentación

| Archivo | Descripción |
|---------|-------------|
| **[SETUP.md](./SETUP.md)** | 🚀 Cómo levantar el proyecto (paso a paso) |
| **[CREDENCIALES.md](./CREDENCIALES.md)** | 🔐 Cómo obtener todas las credenciales necesarias |
| **[COMPONENTES.md](./COMPONENTES.md)** | 📦 Qué hace cada módulo del código (backend y frontend) |
| **[ARCHIVOS_PRIVADOS.md](./ARCHIVOS_PRIVADOS.md)** | ⚠️ Archivos sensibles que nunca debes subir a Git |

---

## 🛠️ Tecnología

- **Frontend:** React Native + Expo + TypeScript
- **Backend:** FastAPI + Python 3.11
- **Base de Datos:** Firebase Firestore
- **IA:** Google Gemini (análisis de canciones)
- **Arquitectura:** Clean Architecture + Service Layer Pattern

---

## ✨ Características

- ✅ Análisis automático de canciones con IA (BPM, tonalidad, mood)
- ✅ Importar desde YouTube (individual o playlist completa)
- ✅ Crear y gestionar setlists de culto
- ✅ Sugerencias de canciones con IA
- ✅ Modo offline con sincronización automática
- ✅ Búsqueda por tema, mood, tonalidad

---

**Desarrollado con ❤️ para líderes de alabanza**
