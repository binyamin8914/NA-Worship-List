# Configuración de Firebase Storage

## ⚠️ Error actual: storage/unknown

Este error ocurre cuando Firebase Storage no tiene las reglas de seguridad configuradas correctamente.

## 📋 Pasos para configurar Firebase Storage

### 1. Ir a Firebase Console
1. Abre [Firebase Console](https://console.firebase.google.com/)
2. Selecciona tu proyecto: **na-worshiplist**
3. En el menú lateral, ve a **Storage**
4. Si es la primera vez, haz clic en **"Comenzar"** o **"Get Started"**

### 2. Configurar las Reglas de Seguridad

1. Una vez en Storage, haz clic en la pestaña **"Rules"** (Reglas)
2. Reemplaza las reglas existentes con las siguientes:

```
rules_version = '2';

service firebase.storage {
  match /b/{bucket}/o {
    // Permitir lectura pública de fotos de perfil
    match /profile_photos/{userId}_{timestamp}.jpg {
      allow read: if true;
      allow write: if request.auth != null && request.auth.uid == userId;
    }
    
    // Bloquear todo lo demás por defecto
    match /{allPaths=**} {
      allow read, write: if false;
    }
  }
}
```

### 3. Publicar las Reglas

1. Haz clic en **"Publish"** o **"Publicar"**
2. Espera unos segundos a que se apliquen los cambios

## 🎯 Qué hacen estas reglas

- ✅ **Lectura pública**: Cualquiera puede ver las fotos de perfil (necesario para mostrarlas en la app)
- ✅ **Escritura autenticada**: Solo usuarios autenticados pueden subir fotos
- ✅ **Seguridad por usuario**: Cada usuario solo puede editar su propia foto (verificación por UID)
- ❌ **Bloqueo general**: Todo lo demás está bloqueado por defecto

## 🔄 Después de configurar

1. Cierra y vuelve a abrir la app
2. Intenta subir una foto de perfil nuevamente
3. Debería funcionar correctamente

## ⚙️ Si sigue sin funcionar

Verifica que:
- [ ] El Storage Bucket en `.env` sea: `na-worshiplist.appspot.com`
- [ ] Las reglas estén publicadas correctamente
- [ ] El usuario esté autenticado (debe tener sesión activa)
- [ ] La app tenga permisos para acceder a la galería de fotos

## 📝 Storage Bucket correcto

En tu archivo `.env`:
```
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=na-worshiplist.appspot.com
```

**NO** uses:
- ❌ `na-worshiplist.firebasestorage.app`
- ❌ `gs://na-worshiplist.appspot.com`

## 🐛 Debugging

Si ves errores en la consola, verifica:
1. El código del error (storage/unauthorized, storage/unknown, etc.)
2. Que el usuario tenga `auth.currentUser` válido
3. Que el blob de la imagen se haya creado correctamente

---

**Última actualización**: Febrero 19, 2026
