# 🎵 YouTube Music OAuth - Configuración

## ✅ Estado: Credenciales Recibidas

Las credenciales de YouTube Music OAuth han sido recibidas y documentadas de forma segura.

---

## 📋 Configuración Necesaria

Para activar YouTube Music en la aplicación, necesitas:

1. **Client ID de Google OAuth**
2. **Client Secret de Google OAuth**
3. **URL del Backend** (donde está desplegado FastAPI)

---

## 🚀 Pasos para Configurar

### Paso 1: Agregar Variables de Entorno

Agrega estas variables al archivo `.env` en la carpeta `backend/`:

```env
# YouTube Music OAuth Configuration
YOUTUBE_CLIENT_ID=tu-client-id.apps.googleusercontent.com
YOUTUBE_CLIENT_SECRET=GOCSPX-tu-secret
YOUTUBE_REDIRECT_URI=https://tu-backend-url.com/api/auth/youtube/callback
```

**Nota:** Reemplaza los valores con las credenciales reales proporcionadas por el administrador del proyecto.

### Paso 2: Configurar URIs en Google Cloud Console

En Google Cloud Console (https://console.cloud.google.com/apis/credentials):

1. Selecciona tu proyecto
2. Ve a las credenciales OAuth 2.0
3. Agrega estos URIs:

**Orígenes JavaScript Autorizados:**
```
https://tu-backend-url.com
```

**URIs de Redireccionamiento Autorizados:**
```
https://tu-backend-url.com/api/auth/youtube/callback
```

### Paso 3: Habilitar YouTube Data API v3

1. Ve a: https://console.cloud.google.com/apis/library/youtube.googleapis.com
2. Asegúrate de que la API esté habilitada para tu proyecto

### Paso 4: Reiniciar Backend

Después de agregar las variables de entorno, reinicia el servidor backend para cargar la configuración.

---

## 📁 Ubicación del Archivo .env

El archivo `.env` debe estar en:
```
backend/.env
```

**Importante:**
- Este archivo NO debe subirse a git (ya está en .gitignore)
- Contiene credenciales sensibles
- Solo debe existir en el servidor de producción

---

## 🔍 Verificación

Para verificar que la configuración funciona:

1. **Prueba el endpoint de login:**
   ```bash
   curl https://tu-backend-url.com/api/auth/youtube/login
   ```
   Debería devolver una URL de autorización de Google.

2. **Verifica el estado de conexión:**
   ```bash
   curl https://tu-backend-url.com/api/youtube/status
   ```
   Debería devolver el estado de conexión del usuario.

---

## ✨ Funcionalidades Disponibles

Una vez configurado:

- ✅ Usuarios pueden conectar sus cuentas de YouTube/Google
- ✅ Tab de YouTube Music aparece en el modal (cuando está conectado)
- ✅ Acceso a playlists personales de YouTube
- ✅ Búsqueda autenticada en YouTube
- ✅ Importación directa de canciones desde YouTube
- ✅ Sugerencias IA de canciones cristianas

---

## 🔒 Seguridad

**Buenas Prácticas:**

- ✅ Usa variables de entorno para credenciales
- ✅ NO subas el archivo .env a git
- ✅ Usa HTTPS en producción
- ✅ Limita los scopes OAuth a lo necesario
- ✅ NO expongas el Client Secret en el frontend

---

## 📚 Documentación Adicional

Para más información sobre la implementación:

- `YOUTUBE_MUSIC_OAUTH_SETUP.md` - Guía detallada de OAuth
- `URIS_YOUTUBE_MUSIC.md` - Ejemplos de URIs para diferentes plataformas
- `RESUMEN_YOUTUBE_MUSIC.md` - Resumen técnico
- `backend/.env.example` - Plantilla de variables de entorno

---

## 🚨 Solución de Problemas

### Error: "redirect_uri_mismatch"
- Verifica que las URIs en Google Cloud Console coincidan exactamente
- Asegúrate de incluir `https://` en la URL

### Error: "invalid_client"
- Verifica que el Client ID y Secret sean correctos
- Reinicia el backend después de actualizar las variables

### Tab de YouTube Music no aparece
- Verifica que las variables estén en el .env del backend
- Verifica que el backend se haya reiniciado
- El usuario debe conectar su cuenta primero

---

## ✅ Checklist de Configuración

- [ ] Obtener Client ID y Client Secret
- [ ] Agregar variables al archivo `backend/.env`
- [ ] Configurar URIs en Google Cloud Console
- [ ] Habilitar YouTube Data API v3
- [ ] Reiniciar backend
- [ ] Probar flujo OAuth desde la app
- [ ] Verificar que el tab aparezca después de conectar

---

## 📞 Configuración Específica del Proyecto

Las credenciales específicas para este proyecto han sido documentadas de forma segura fuera del repositorio git. Contacta al administrador del proyecto para obtener:

- Client ID específico
- Client Secret específico
- URL exacta del backend en producción

---

**Nota:** Este documento proporciona instrucciones generales. Las credenciales reales deben manejarse de forma segura y no deben incluirse en el repositorio git.
