# NA Worship List - Lista Inteligente de Alabanza

> 📋 **Nuevo usuario?** Consulta el **[ÍNDICE DE DOCUMENTACIÓN](INDICE.md)** para saber por dónde empezar.

## ⚠️ IMPORTANTE: Corrección sobre IA (Actualizado 2026-02-17)

**🎯 La app usa Gemini (GRATIS), NO OpenAI**

Si leíste documentación anterior que mencionaba OpenAI, fue un error. Lee:
👉 **[CORRECCION_GEMINI.md](./CORRECCION_GEMINI.md)** ⚠️

**Resumen rápido:**
- ✅ Tu código usa **Gemini** (Google AI) - GRATIS
- ✅ Variable correcta: `EMERGENT_LLM_KEY`
- ✅ Costo: $0/mes (no $0.50-$5/mes)
- ✅ 13 credenciales totales (no 14)
- ✅ **No necesitas cambiar nada en tu código**

---

## 🆕 ¿Quieres tomar control total de tu app?

**¡Empieza aquí!** 👉 [**CORRECCION_GEMINI.md**](./CORRECCION_GEMINI.md) ⚠️ **LEE ESTO PRIMERO**

Luego continúa con: [**GUIA_INDEPENDENCIA.md**](./GUIA_INDEPENDENCIA.md) ⭐

Esta guía maestra te enseña:
- ✅ Qué credenciales necesitas y cómo obtenerlas
- ✅ Cómo desligarte del setup de Emergent AI
- ✅ Cómo correr todo localmente con Expo Go
- ✅ Cómo desplegar a tu propia infraestructura

## 📱 ¿Qué es este proyecto?

Una aplicación móvil para líderes de alabanza que ayuda a crear listas de canciones usando:
- **Inteligencia Artificial**: Analiza canciones para detectar BPM, tono, y temas teológicos
- **Integración con YouTube y Spotify**: Importa canciones fácilmente
- **Búsqueda Semántica**: Encuentra canciones por temas teológicos

---

## 🚀 Tecnología Usada

- **Frontend**: React Native con Expo (No es Flutter)
- **Backend**: FastAPI con Python (No es Django)  
- **Base de Datos**: Firebase Firestore
- **IA**: Google Gemini AI (GRATIS) ✅

---

## 🎓 Guías de Independencia (NUEVO)

### 1. [GUIA_INDEPENDENCIA.md](./GUIA_INDEPENDENCIA.md) ⭐
**START HERE** - Guía maestra para tomar control total de tu app.
- Entender la arquitectura actual
- Qué hizo Emergent AI vs qué controlas tú
- 3 caminos para independencia (rápido, medio, completo)
- Plan de aprendizaje semanal

### 2. [CREDENCIALES_COMPLETAS.md](./CREDENCIALES_COMPLETAS.md) 🔑
Cada credencial explicada en detalle con pasos específicos:
- 🔥 Firebase (5 frontend + 3 backend)
- 🤖 OpenAI API (1 + costos)
- 🎵 Spotify OAuth (3 + dashboard setup)
- ▶️ YouTube Music OAuth (3 + Google Cloud Console)
- 🌐 Backend URL configuration

### 3. [MIGRACION_BACKEND.md](./MIGRACION_BACKEND.md) 🚀
Cómo migrar tu backend:
- 💻 Opción Local: Desarrollo en tu computadora
- ☁️ Opción Cloud: Railway, Render, Google Cloud Run
- 📊 Comparación de servicios
- 🔧 Troubleshooting completo

### 4. [PRUEBAS_LOCALES.md](./PRUEBAS_LOCALES.md) 🧪
Probar todo localmente con Expo Go:
- ⚙️ Setup paso a paso
- 📱 Usar Expo Go en tu teléfono
- ✅ 6 escenarios de prueba completos
- 🐛 Debugging y herramientas

---

## 📖 Documentación

### 🎯 Para empezar a probar la app (LÉELO PRIMERO)
1. **[CHECKLIST_SETUP.md](CHECKLIST_SETUP.md)** ✅ - Lista de verificación paso a paso para configurar todo
2. **[GUIA_DE_PRUEBAS.md](GUIA_DE_PRUEBAS.md)** 📚 - Guía completa en español:
   - Qué tecnología se usa (React Native + Expo, NO Flutter/Django)
   - Qué instalar y cómo configurar
   - Cómo probar con Expo Go en tu teléfono
   - Solución de problemas comunes
3. **[REFERENCIA_RAPIDA.md](REFERENCIA_RAPIDA.md)** ⚡ - Comandos esenciales para el día a día

### 🏗️ Arquitectura y diagramas
- **[ARQUITECTURA.md](ARQUITECTURA.md)** - Diagramas visuales del sistema y flujos de trabajo
- **[ESTRUCTURA_TABS.md](ESTRUCTURA_TABS.md)** - Explicación completa de la navegación y pestañas de la app
- **[NAVEGACION_TABS.md](NAVEGACION_TABS.md)** - Sistema de pestañas dinámicas basado en cuentas conectadas

### 🔐 Configuración de OAuth
- **[YOUTUBE_MUSIC_SETUP_GUIDE.md](YOUTUBE_MUSIC_SETUP_GUIDE.md)** - Guía de configuración de YouTube Music OAuth
- **[YOUTUBE_MUSIC_OAUTH_SETUP.md](YOUTUBE_MUSIC_OAUTH_SETUP.md)** - Configuración detallada de OAuth paso a paso
- **[URIS_YOUTUBE_MUSIC.md](URIS_YOUTUBE_MUSIC.md)** - URIs necesarias para diferentes plataformas de hosting
- **[RESUMEN_YOUTUBE_MUSIC.md](RESUMEN_YOUTUBE_MUSIC.md)** - Resumen técnico de la implementación

### 📋 Documentación de cambios recientes
- **[LEEME_PRIMERO.md](LEEME_PRIMERO.md)** - Resumen de cambios recientes
- **[CAMBIOS_REALIZADOS.md](CAMBIOS_REALIZADOS.md)** - Detalles técnicos
- **[CAMBIOS_VISUALES.md](CAMBIOS_VISUALES.md)** - Diagramas de la interfaz
- **[SETUP_INSTRUCTIONS.md](SETUP_INSTRUCTIONS.md)** - Instrucciones de configuración (inglés)

---

## ⚡ Inicio Rápido

### 1. Instalar Dependencias

```bash
# Backend
cd backend
pip install -r requirements.txt

# Frontend
cd frontend
npm install
```

### 2. Configurar Variables de Entorno

Crea archivos `.env` en `backend` y `frontend` (ver [GUIA_DE_PRUEBAS.md](GUIA_DE_PRUEBAS.md) para detalles).

### 3. Ejecutar

```bash
# Terminal 1 - Backend
cd backend
uvicorn server:app --reload --host 0.0.0.0 --port 8001

# Terminal 2 - Frontend  
cd frontend
npm start
```

### 4. Probar en tu Teléfono

1. Instala **Expo Go** desde Play Store o App Store
2. Escanea el código QR que aparece en la terminal
3. ¡Listo! La app se cargará en tu teléfono

Para más detalles, consulta **[GUIA_DE_PRUEBAS.md](GUIA_DE_PRUEBAS.md)**.

---

## ✨ Características Principales

- ✅ Importar canciones desde YouTube
- ✅ Importar desde playlists de Spotify
- ✅ Búsqueda en YouTube Music
- ✅ Análisis automático de BPM y tono con IA
- ✅ Búsqueda por temas teológicos
- ✅ Interfaz completamente en español
- ✅ Sincronización en la nube con Firebase

---

## 🤝 Contribuir

1. Clona el repositorio
2. Crea una rama para tu cambio
3. Haz commit de tus cambios
4. Abre un Pull Request

---

## 📞 Soporte

¿Problemas o preguntas? Consulta:
1. **[GUIA_DE_PRUEBAS.md](GUIA_DE_PRUEBAS.md)** - Solución de problemas comunes
2. Issues en GitHub
3. Documentación de [Expo](https://docs.expo.dev/) y [FastAPI](https://fastapi.tiangolo.com/)

---

**Desarrollado con ❤️ para líderes de alabanza**
