# 🏗️ Arquitectura del Proyecto - Diagrama Visual

## 📊 Esquema General del Sistema

```
┌─────────────────────────────────────────────────────────────────┐
│                        TU TELÉFONO 📱                           │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │                     EXPO GO APP                           │  │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐      │  │
│  │  │  Biblioteca │  │   Buscar    │  │   Perfil    │      │  │
│  │  │    (Tab)    │  │    (Tab)    │  │    (Tab)    │      │  │
│  │  └─────────────┘  └─────────────┘  └─────────────┘      │  │
│  │         │                 │                  │            │  │
│  │         └─────────────────┴──────────────────┘            │  │
│  │                           │                                │  │
│  │              React Native + Expo (Frontend)               │  │
│  └───────────────────────────┬───────────────────────────────┘  │
└────────────────────────────────┼────────────────────────────────┘
                                 │
                          WiFi / Internet
                                 │
         ┌───────────────────────┴───────────────────────┐
         │                                               │
         ▼                                               ▼
┌──────────────────┐                          ┌──────────────────┐
│   TU COMPUTADORA │                          │  SERVICIOS NUBE  │
│                  │                          │                  │
│  ┌────────────┐  │                          │  ┌────────────┐  │
│  │  Backend   │  │◄─────────────────────────┤  │  Firebase  │  │
│  │  FastAPI   │  │  Autenticación          │  │ (Auth + DB)│  │
│  │  (Python)  │  │  & Datos                │  └────────────┘  │
│  │            │  │                          │                  │
│  │ Puerto 8001│  │                          │  ┌────────────┐  │
│  └────────────┘  │◄─────────────────────────┤  │ Gemini AI  │  │
│                  │  Análisis de Canciones   │  │ (Google)   │  │
└──────────────────┘                          │  └────────────┘  │
                                              │                  │
                                              │  ┌────────────┐  │
                                              │  │  YouTube   │  │
                                              │  │    API     │  │
                                              │  └────────────┘  │
                                              │                  │
                                              │  ┌────────────┐  │
                                              │  │  Spotify   │  │
                                              │  │    API     │  │
                                              │  └────────────┘  │
                                              └──────────────────┘
```

---

## 🔄 Flujo de Trabajo: Importar Canción desde YouTube

```
┌──────────────┐
│  1. Usuario  │
│  pega URL de │
│  YouTube     │
└──────┬───────┘
       │
       ▼
┌──────────────────────────────────────────────┐
│  2. Frontend (React Native + Expo)          │
│  - Valida la URL                            │
│  - Muestra "Cargando..."                    │
└──────┬───────────────────────────────────────┘
       │
       │ HTTP POST /api/songs/import
       │ { "url": "https://youtube.com/..." }
       ▼
┌──────────────────────────────────────────────┐
│  3. Backend (FastAPI - Python)              │
│  - Recibe la solicitud                      │
│  - Extrae metadatos del video               │
│  - Obtiene transcripción/letra              │
└──────┬───────────────────────────────────────┘
       │
       │ "Analiza esta canción..."
       ▼
┌──────────────────────────────────────────────┐
│  4. Gemini AI (Google)                      │
│  - Analiza la letra                         │
│  - Detecta BPM (tempo)                      │
│  - Detecta tono/clave musical               │
│  - Identifica tema teológico                │
└──────┬───────────────────────────────────────┘
       │
       │ Retorna: { bpm: 120, key: "G", theme: "..." }
       ▼
┌──────────────────────────────────────────────┐
│  5. Backend guarda en Firebase Firestore    │
│  {                                          │
│    "title": "Amazing Grace",                │
│    "artist": "...",                         │
│    "bpm": 120,                              │
│    "originalKey": "G",                      │
│    "theme": "La gracia de Dios",            │
│    "youtubeUrl": "...",                     │
│    "userId": "..."                          │
│  }                                          │
└──────┬───────────────────────────────────────┘
       │
       │ Respuesta: { success: true, song: {...} }
       ▼
┌──────────────────────────────────────────────┐
│  6. Frontend recibe la canción              │
│  - Actualiza la lista de la biblioteca      │
│  - Muestra "¡Canción agregada!"             │
│  - Usuario ve la canción con todos los      │
│    datos analizados por la IA               │
└──────────────────────────────────────────────┘
```

---

## 🎵 Flujo: Buscar Canciones por Tema

```
┌──────────────┐
│  Usuario     │
│  escribe:    │
│  "La gracia  │
│  de Dios"    │
└──────┬───────┘
       │
       ▼
┌──────────────────────────────────────────────┐
│  Frontend envía query al backend            │
└──────┬───────────────────────────────────────┘
       │
       ▼
┌──────────────────────────────────────────────┐
│  Backend:                                    │
│  1. Convierte "La gracia de Dios" en un     │
│     vector matemático (embeddings)          │
│  2. Compara con los vectores de todas las   │
│     canciones en la biblioteca del usuario  │
│  3. Ordena por similitud semántica          │
└──────┬───────────────────────────────────────┘
       │
       ▼
┌──────────────────────────────────────────────┐
│  Frontend muestra resultados:               │
│  - "Amazing Grace" (95% match)              │
│  - "Grace Like Rain" (87% match)            │
│  - "Your Grace Is Enough" (82% match)       │
└──────────────────────────────────────────────┘
```

---

## 🔐 Autenticación con Firebase

```
┌──────────────┐
│  Usuario     │
│  crea cuenta │
│  con email/  │
│  password    │
└──────┬───────┘
       │
       ▼
┌──────────────────────────────────────────────┐
│  Frontend: firebase.auth().createUser(...)  │
└──────┬───────────────────────────────────────┘
       │
       ▼
┌──────────────────────────────────────────────┐
│  Firebase Authentication                    │
│  - Crea la cuenta                           │
│  - Genera un token de autenticación         │
│  - Retorna el token al frontend             │
└──────┬───────────────────────────────────────┘
       │
       │ Token guardado localmente
       ▼
┌──────────────────────────────────────────────┐
│  Todas las llamadas al backend incluyen:    │
│  Authorization: Bearer <token>              │
└──────┬───────────────────────────────────────┘
       │
       ▼
┌──────────────────────────────────────────────┐
│  Backend verifica el token con Firebase     │
│  Admin SDK antes de procesar la solicitud   │
└──────────────────────────────────────────────┘
```

---

## 📦 Tecnologías y sus Roles

| Tecnología        | Rol                              | ¿Para qué sirve?                                  |
|-------------------|----------------------------------|---------------------------------------------------|
| **React Native**  | Framework de frontend            | Crear la interfaz de la app móvil                 |
| **Expo**          | Herramientas de desarrollo       | Facilitar el desarrollo y testing con Expo Go     |
| **Expo Go**       | App de testing                   | Probar tu app en el teléfono sin compilar         |
| **FastAPI**       | Framework de backend             | Crear el servidor API (endpoints REST)            |
| **Firebase Auth** | Autenticación                    | Gestionar login de usuarios                       |
| **Firestore**     | Base de datos                    | Guardar canciones, usuarios, playlists            |
| **Gemini AI**     | Inteligencia Artificial          | Analizar canciones (BPM, tono, tema)              |
| **YouTube API**   | Integración externa              | Obtener metadatos y transcripciones de videos     |
| **Spotify API**   | Integración externa              | Acceder a playlists y buscar canciones            |

---

## 🌊 Flujo de Desarrollo Típico

```
1. Modificas código en tu editor
   ↓
2. Guardas el archivo (Ctrl + S)
   ↓
3. Expo detecta el cambio automáticamente
   ↓
4. La app se recarga en tu teléfono (Hot Reload)
   ↓
5. Ves los cambios INMEDIATAMENTE
   ↓
6. Si hay errores, aparecen en pantalla
   ↓
7. Corriges y guardas de nuevo
   ↓
8. Repites el ciclo hasta que funcione perfecto
```

**Tiempo desde guardar hasta ver el cambio: ~2 segundos** ⚡

---

## 🔌 Puertos y Conexiones

```
Puerto 8001:  Backend (FastAPI)
              http://localhost:8001
              http://192.168.1.X:8001 (desde el teléfono)

Puerto 8081:  Metro Bundler (Expo)
              Se conecta automáticamente con Expo Go

Puerto 19000: Expo Dev Tools (opcional)
              http://localhost:19000
```

---

## ❓ Comparación con Otras Tecnologías

| Aspecto           | Este Proyecto                    | Flutter        | Django        |
|-------------------|----------------------------------|----------------|---------------|
| Lenguaje Frontend | JavaScript/TypeScript            | Dart           | N/A           |
| Lenguaje Backend  | Python                           | N/A            | Python        |
| Testing en móvil  | Expo Go (sin compilar)           | Requiere build | N/A           |
| Hot Reload        | ✅ Sí, muy rápido                | ✅ Sí          | ⚠️ Limitado   |
| Nativo o Web      | Nativo (iOS + Android)           | Nativo         | Solo web      |

---

## 🎯 Resumen en 3 Puntos

1. **Frontend**: React Native + Expo = App móvil en JavaScript
2. **Backend**: FastAPI = Servidor API en Python
3. **Testing**: Expo Go = Pruebas instantáneas en tu teléfono

**No necesitas Android Studio, Xcode, ni compilar nada para empezar a desarrollar.** 🎉

---

Para más información detallada, consulta:
- **[GUIA_DE_PRUEBAS.md](GUIA_DE_PRUEBAS.md)** - Guía paso a paso completa
- **[REFERENCIA_RAPIDA.md](REFERENCIA_RAPIDA.md)** - Comandos esenciales
