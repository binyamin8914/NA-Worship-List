# 🐛 Debugging Guide for Worship Architect

## How to Check Console Logs

### For Web (Chrome/Firefox):
1. Open the app: https://worship-architect.preview.emergentagent.com
2. Right-click → "Inspect" or press F12
3. Go to the "Console" tab
4. Look for logs starting with:
   - `🔥 Firebase Config:` - Shows Firebase configuration
   - `✅` - Success messages
   - `❌` - Error messages
   - `📝 Sign up button pressed` - When you click Create Account

### What You Should See:

**On Page Load:**
```
🔥 Firebase Config: {
  projectId: "na-worshiplist",
  authDomain: "na-worshiplist.firebaseapp.com",
  hasApiKey: true,
  hasAppId: true,
  platform: "web"
}
✅ Firebase app initialized
✅ Firebase Auth initialized for web
✅ Firestore initialized
```

**When You Click "Create Account":**
```
📝 Sign up button pressed
Email: yourtest@example.com
Password length: 8
✅ Validation passed, attempting sign up...
🔐 Attempting to create user with email: yourtest@example.com
```

**If Successful:**
```
✅ User created successfully: [user-id]
✅ Sign up successful, navigating to library
```

**If There's an Error:**
```
❌ Sign up error: {
  code: "auth/email-already-in-use",
  message: "This email is already registered..."
}
```

---

## Common Error Codes & Solutions

### `auth/email-already-in-use`
**Problem:** The email is already registered.
**Solution:** Use a different email or try signing in instead.

### `auth/invalid-email`
**Problem:** Email format is invalid.
**Solution:** Make sure you're using a valid email like `test@example.com`

### `auth/weak-password`
**Problem:** Password is too short.
**Solution:** Use at least 6 characters

### `auth/network-request-failed`
**Problem:** Can't reach Firebase servers.
**Solution:** Check your internet connection

### `auth/operation-not-allowed`
**Problem:** Email/Password authentication is not enabled.
**Solution:** Verify these steps:
1. Go to Firebase Console: https://console.firebase.google.com
2. Select "na-worshiplist" project
3. Go to "Authentication" → "Sign-in method"
4. Ensure "Email/Password" is ENABLED

---

## Firebase Config Verification

Check if your `.env` variables are loaded:

**File:** `/app/frontend/.env`

Should contain:
```
EXPO_PUBLIC_FIREBASE_API_KEY=AIzaSyDKT5EhTLmn3xEo8jzQGz3JYTBSf3nS-9Y
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=na-worshiplist.firebaseapp.com
EXPO_PUBLIC_FIREBASE_PROJECT_ID=na-worshiplist
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=na-worshiplist.firebasestorage.app
EXPO_PUBLIC_FIREBASE_APP_ID=1:649746050994:web:fc0d80c1e3f4f0a0f22c11
```

---

## Testing Steps

### 1. Test Sign Up
1. Go to https://worship-architect.preview.emergentagent.com
2. Click "Sign Up" link
3. Enter:
   - Email: `test001@worshiparchitect.com`
   - Password: `testpassword123`
   - Confirm Password: `testpassword123`
4. Click "Create Account"
5. **Check browser console** for logs

### 2. Test Sign In
1. After creating an account, try signing in
2. Use the same credentials
3. You should be redirected to the Library page

### 3. Test Backend Connection
```bash
curl http://localhost:8001/api/health
```

Should return:
```json
{
  "status": "healthy",
  "firebase": true,
  "firestore": true,
  "gemini": true,
  "message": "All services operational"
}
```

---

## If Button Still Not Responding

### Check 1: Is JavaScript Running?
- Open Console (F12)
- Type: `console.log('test')`
- Press Enter
- If you see "test" printed, JavaScript is working

### Check 2: Is Firebase Loaded?
- In Console, type: `window.firebase`
- Should not be `undefined`

### Check 3: Click Test
- Add this to Console:
```javascript
document.querySelector('button').addEventListener('click', () => {
  console.log('Button clicked!');
});
```
- Then click the button
- Should see "Button clicked!" in console

---

## Getting Help

If you see logs in the console, copy them and share:
1. The full error message
2. Any stack traces
3. The Firebase Config log (without the full API key)

Example to share:
```
🔥 Firebase Config: { projectId: "na-worshiplist", ... }
❌ Sign up error: { code: "auth/...", message: "..." }
```

---

## Manual Test with Firebase REST API

Test if Firebase Auth is working at all:

```bash
curl -X POST \
  'https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=AIzaSyDKT5EhTLmn3xEo8jzQGz3JYTBSf3nS-9Y' \
  -H 'Content-Type: application/json' \
  -d '{
    "email": "test@example.com",
    "password": "testpass123",
    "returnSecureToken": true
  }'
```

**If this works**, Firebase is configured correctly and the issue is in the frontend.
**If this fails**, there's a Firebase project configuration issue.
