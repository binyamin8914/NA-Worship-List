# 🔐 ARCHIVOS PRIVADOS - NO SUBIR A GIT

## ⚠️ ARCHIVOS QUE **TÚ DEBES GUARDAR** LOCALMENTE

Estos archivos contienen información sensible y **NUNCA deben subirse a Git**:

### 📁 Backend (`backend/`)

1. **`firebase-service-account.json`** ⚠️ **MUY IMPORTANTE**
   - Contiene las credenciales privadas de Firebase Admin
   - Descargar desde: Firebase Console → Project Settings → Service Accounts
   - Ya está en el `.gitignore`
   - **GUARDA UNA COPIA DE SEGURIDAD EN UN LUGAR SEGURO**

2. **`.env`**
   - Contiene API keys (Gemini, YouTube, Spotify)
   - Usa `.env.example` como plantilla
   - Ya está en el `.gitignore`

### 📱 Frontend (`frontend/`)

3. **`.env`**
   - Contiene configuración de Firebase y URL del backend
   - Usa `.env.example` como plantilla
   - Ya está en el `.gitignore`

---

## ✅ ARCHIVOS QUE SÍ SE SUBEN A GIT

- `.env.example` (plantillas sin credenciales reales)
- `firebase-service-account.json.example` (plantilla sin credenciales)
- Todo el código fuente
- Dependencias (`package.json`, `requirements.txt`)
- Documentación

---

## 📝 CÓMO RECUPERAR LOS ARCHIVOS PRIVADOS

Si clonas el repositorio en otro equipo:

1. **Backend:**
   ```bash
   cd backend
   cp .env.example .env
   # Edita .env con tus API keys
   
   # Descarga firebase-service-account.json desde Firebase Console
   ```

2. **Frontend:**
   ```bash
   cd frontend
   cp .env.example .env
   # Edita .env con tu configuración
   ```

---

## 🔒 SEGURIDAD

Si **accidentalmente subiste** archivos privados a Git:

1. Eliminar del tracking (ya hecho):
   ```bash
   git rm --cached backend/firebase-service-account.json
   git rm --cached backend/.env
   git rm --cached frontend/.env
   ```

2. Hacer commit:
   ```bash
   git commit -m "🔒 Remove sensitive files from tracking"
   ```

3. **IMPORTANTE**: Si el repo es público, las credenciales quedan en el historial.
   - **REGENERA** todas las API keys comprometidas
   - Considera hacer un nuevo repositorio si contiene credenciales críticas

---

## 📦 BACKUP RECOMENDADO

Guarda copias de seguridad de estos archivos en:
- 💾 USB externa
- ☁️ Servicio de notas encriptadas (1Password, Bitwarden)
- 📧 Email a ti mismo (solo si es privado)

**NUNCA** en:
- ❌ GitHub/GitLab público
- ❌ Carpetas compartidas (Dropbox, Google Drive)
- ❌ Discord/Slack sin encriptar
