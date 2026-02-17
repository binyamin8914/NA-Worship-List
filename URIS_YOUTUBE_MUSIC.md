# 🎯 URIs para YouTube Music OAuth - Guía Rápida

## 📋 Información Necesaria

Para configurar YouTube Music OAuth, necesito saber:

### ¿Dónde está desplegado tu backend?

El backend es la aplicación FastAPI (Python) que está en la carpeta `backend/`.

**Opciones comunes:**
- 🌐 Vercel, Netlify, Railway, Render
- ☁️ Google Cloud Run, AWS Lambda, Azure
- 🖥️ VPS (Digital Ocean, Linode, etc.)
- 💻 Localhost para desarrollo

---

## 🔍 Cómo Encontrar tu URL del Backend

### Método 1: Variables de Entorno
Revisa el archivo `.env` en la carpeta `frontend/`:
```
EXPO_PUBLIC_BACKEND_URL=https://tu-backend-url.com
```

### Método 2: Configuración de Despliegue
- **Railway**: El dashboard muestra la URL del servicio
- **Render**: En la configuración del servicio web
- **Vercel**: En la página del proyecto
- **Google Cloud Run**: En la consola de Cloud Run

---

## 📝 Plantilla de URIs

Una vez que sepas tu URL del backend, las URIs serán:

### Para Desarrollo Local:
```
Orígenes JavaScript Autorizados:
http://localhost:8000

URIs de Redireccionamiento:
http://localhost:8000/api/auth/youtube/callback
```

### Para Producción:
```
Orígenes JavaScript Autorizados:
https://TU-DOMINIO-BACKEND.com

URIs de Redireccionamiento:
https://TU-DOMINIO-BACKEND.com/api/auth/youtube/callback
```

---

## 🎯 Ejemplos Reales

### Ejemplo 1: Railway
```
URL del Backend: https://na-worship-backend.up.railway.app

Orígenes JavaScript:
https://na-worship-backend.up.railway.app

URIs de Redirección:
https://na-worship-backend.up.railway.app/api/auth/youtube/callback
```

### Ejemplo 2: Render
```
URL del Backend: https://na-worship-api.onrender.com

Orígenes JavaScript:
https://na-worship-api.onrender.com

URIs de Redirección:
https://na-worship-api.onrender.com/api/auth/youtube/callback
```

### Ejemplo 3: Google Cloud Run
```
URL del Backend: https://backend-abc123-uc.a.run.app

Orígenes JavaScript:
https://backend-abc123-uc.a.run.app

URIs de Redirección:
https://backend-abc123-uc.a.run.app/api/auth/youtube/callback
```

### Ejemplo 4: VPS con Dominio Propio
```
URL del Backend: https://api.naworshiplist.com

Orígenes JavaScript:
https://api.naworshiplist.com

URIs de Redirección:
https://api.naworshiplist.com/api/auth/youtube/callback
```

---

## ✅ Checklist de Configuración

### Paso 1: Identificar tu Backend URL
- [ ] Sé dónde está desplegado mi backend
- [ ] Tengo la URL completa del backend
- [ ] La URL funciona (puedo acceder a ella)

### Paso 2: Configurar Google Cloud Console
- [ ] Ir a: https://console.cloud.google.com/
- [ ] Seleccionar proyecto correcto
- [ ] Habilitar YouTube Data API v3
- [ ] Crear credenciales OAuth 2.0 (Aplicación web)
- [ ] Agregar orígenes JavaScript autorizados
- [ ] Agregar URIs de redireccionamiento
- [ ] Copiar Client ID y Client Secret

### Paso 3: Configurar Backend
- [ ] Agregar variables al archivo `.env`:
  ```env
  YOUTUBE_CLIENT_ID=tu-client-id.apps.googleusercontent.com
  YOUTUBE_CLIENT_SECRET=GOCSPX-tu-secret
  YOUTUBE_REDIRECT_URI=https://tu-backend-url.com/api/auth/youtube/callback
  ```

### Paso 4: Reiniciar Backend
- [ ] Reiniciar el servicio del backend para cargar las nuevas variables

### Paso 5: Probar
- [ ] Abrir la app
- [ ] Intentar conectar YouTube Music
- [ ] Verificar que redirecciona correctamente
- [ ] Confirmar que la cuenta se conecta

---

## 🚨 Errores Comunes

### Error: "redirect_uri_mismatch"
**Causa**: La URI de redirección no coincide exactamente con la configurada en Google Cloud.

**Solución**:
1. Verifica que no haya espacios extras
2. Verifica que la URL sea exactamente igual (incluyendo https://)
3. Verifica que termine en `/api/auth/youtube/callback`

### Error: "invalid_client"
**Causa**: El Client ID o Client Secret son incorrectos.

**Solución**:
1. Copia nuevamente las credenciales desde Google Cloud Console
2. Verifica que no haya espacios al principio o final
3. Reinicia el backend después de actualizar

### Error: "access_denied"
**Causa**: El usuario rechazó los permisos o hay un problema con los scopes.

**Solución**:
1. Intenta nuevamente y acepta los permisos
2. Verifica que los scopes en el código sean correctos

---

## 📧 Información que Necesito de Ti

Por favor, proporcióneme:

1. **URL de tu backend**: `https://_______________`
2. **Client ID de YouTube**: `_________________.apps.googleusercontent.com`
3. **Client Secret de YouTube**: `GOCSPX-________________`

Con esta información, actualizaré la configuración y el sistema estará listo.

---

## 🔒 Nota de Seguridad

**NO** compartas el Client Secret públicamente. Envíamelo de forma segura y lo configuraré en las variables de entorno.

---

## 📞 ¿Necesitas Ayuda?

Si no sabes dónde está desplegado tu backend o no encuentras la URL:
1. Revisa el archivo `frontend/.env`
2. Revisa tus dashboards de hosting (Railway, Render, etc.)
3. Contacta a quien desplegó la aplicación
4. Prueba con `http://localhost:8000` si estás en desarrollo local

---

**Una vez que me proporciones la URL del backend y las credenciales, configuraré todo el sistema de YouTube Music OAuth.**
