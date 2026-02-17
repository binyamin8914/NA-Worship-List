# 🎵 Configuración OAuth de YouTube Music

## URIs Necesarias para Google Cloud Console

Para configurar YouTube Music OAuth en Google Cloud Console, necesitas agregar las siguientes URIs:

### 1️⃣ Orígenes de JavaScript Autorizados

Agrega estos orígenes dependiendo de dónde esté desplegado tu backend:

#### Desarrollo Local:
```
http://localhost:8000
```

#### Producción:
```
https://tu-dominio-backend.com
```

**Nota**: Reemplaza `tu-dominio-backend.com` con el dominio real donde está desplegado tu backend FastAPI.

---

### 2️⃣ URIs de Redireccionamiento Autorizados

Agrega estas URIs de callback:

#### Desarrollo Local:
```
http://localhost:8000/api/auth/youtube/callback
```

#### Producción:
```
https://tu-dominio-backend.com/api/auth/youtube/callback
```

**Nota**: El path `/api/auth/youtube/callback` debe mantenerse exactamente así.

---

## 📋 Pasos para Configurar OAuth en Google Cloud

### Paso 1: Ir a Google Cloud Console
🔗 https://console.cloud.google.com/

### Paso 2: Seleccionar tu Proyecto
Selecciona el proyecto que ya tienes configurado para la app.

### Paso 3: Habilitar YouTube Data API v3
1. Ve a: **APIs y Servicios** → **Biblioteca**
2. Busca: **YouTube Data API v3**
3. Haz clic en **Habilitar**

🔗 Directo: https://console.cloud.google.com/apis/library/youtube.googleapis.com

### Paso 4: Crear Credenciales OAuth 2.0
1. Ve a: **APIs y Servicios** → **Credenciales**
2. Haz clic en: **+ CREAR CREDENCIALES** → **ID de cliente de OAuth 2.0**
3. Tipo de aplicación: **Aplicación web**
4. Nombre: `NA Worship List - YouTube Music`

### Paso 5: Configurar Orígenes y Redirecciones

#### En "Orígenes de JavaScript autorizados":
Agrega (según tu entorno):
- `http://localhost:8000` (desarrollo)
- `https://tu-dominio-backend.com` (producción)

#### En "URIs de redireccionamiento autorizados":
Agrega (según tu entorno):
- `http://localhost:8000/api/auth/youtube/callback` (desarrollo)
- `https://tu-dominio-backend.com/api/auth/youtube/callback` (producción)

### Paso 6: Obtener las Credenciales
Después de crear, obtendrás:
- **Client ID**: `algo-como-esto.apps.googleusercontent.com`
- **Client Secret**: `GOCSPX-algunCaracteres`

**IMPORTANTE**: Guarda estas credenciales de forma segura.

---

## 🔧 Configurar en la Aplicación

### Backend (.env)

Agrega estas variables de entorno en tu archivo `.env` del backend:

```env
# YouTube Music OAuth
YOUTUBE_CLIENT_ID=tu-client-id.apps.googleusercontent.com
YOUTUBE_CLIENT_SECRET=GOCSPX-tu-client-secret
YOUTUBE_REDIRECT_URI=https://tu-dominio-backend.com/api/auth/youtube/callback
```

**Para desarrollo local**:
```env
YOUTUBE_REDIRECT_URI=http://localhost:8000/api/auth/youtube/callback
```

---

## 🎯 Scopes de YouTube Data API v3

Los scopes que usaremos:
- `https://www.googleapis.com/auth/youtube.readonly` - Lectura de cuenta, playlists
- `https://www.googleapis.com/auth/youtube.force-ssl` - Operaciones vía SSL

---

## ✅ Checklist de Configuración

Antes de proporcionar las credenciales, verifica:

- [ ] YouTube Data API v3 está habilitada en tu proyecto
- [ ] Credenciales OAuth 2.0 de tipo "Aplicación web" creadas
- [ ] Orígenes de JavaScript agregados correctamente
- [ ] URIs de redirección agregadas correctamente
- [ ] Client ID y Client Secret copiados

---

## 📝 Ejemplo de Configuración Completa

### Desarrollo Local:
```
Orígenes JavaScript:
  - http://localhost:8000

URIs de Redirección:
  - http://localhost:8000/api/auth/youtube/callback
```

### Producción (Ejemplo):
```
Orígenes JavaScript:
  - https://api.naworshiplist.com

URIs de Redirección:
  - https://api.naworshiplist.com/api/auth/youtube/callback
```

---

## 🚀 Después de Configurar

Una vez que proporciones las credenciales:
1. ✅ El backend se configurará automáticamente
2. ✅ La pestaña de YouTube Music aparecerá en la app
3. ✅ Los usuarios podrán conectar sus cuentas de YouTube
4. ✅ Podrán buscar e importar canciones desde YouTube Music

---

## 🔒 Seguridad

**IMPORTANTE**:
- ❌ NO compartas el Client Secret públicamente
- ❌ NO lo subas a GitHub sin encriptar
- ✅ Usa variables de entorno
- ✅ Mantén las credenciales en el servidor (backend)

---

## 📞 ¿Necesitas Ayuda?

Si tienes algún problema configurando OAuth:
1. Verifica que la API esté habilitada
2. Verifica que las URIs coincidan exactamente
3. Asegúrate de no tener espacios extras en las URIs
4. Verifica que el proyecto de GCP sea el correcto

---

**Una vez que tengas las credenciales, proporciónámelas y configuraré el backend.**
