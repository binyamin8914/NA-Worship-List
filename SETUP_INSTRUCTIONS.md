# Worship Architect - Setup Instructions

## 🎵 Overview

Smart Liturgical Setlist Architect is a mobile app that helps worship leaders create dynamic music setlists using:
- **AI-Powered Analysis**: Gemini AI analyzes songs for BPM, key, mood, and theological themes
- **YouTube Integration**: Import songs directly from YouTube URLs
- **Semantic Search**: Find songs by theological themes using vector embeddings
- **Cloud Sync**: Firebase Firestore for real-time data sync across devices

---

## ✅ Current Status

**Backend:** ✅ Fully operational
- Firebase Admin SDK initialized
- Firestore connected
- Gemini AI configured
- All API endpoints implemented

**Frontend:** ✅ Fully implemented
- Firebase Authentication setup
- Beautiful UI with tab navigation
- Library, Search, and Profile screens

---

## 🚨 Required Firebase Setup

To use Firebase Authentication in the mobile app, you need to **enable the Identity Platform API** in your Google Cloud Console:

### Steps:

1. **Go to Google Cloud Console**: https://console.cloud.google.com/
2. **Select your project**: `na-worshiplist`
3. **Navigate to APIs & Services**: 
   - Click on "APIs & Services" → "Library"
4. **Search for "Identity Platform"**: 
   - Search for "Identity Toolkit API" or "Identity Platform"
5. **Click "Enable"**
6. **Verify in Firebase Console**:
   - Go to https://console.firebase.google.com
   - Select "na-worshiplist"
   - Navigate to "Authentication"
   - Ensure "Email/Password" is enabled as a sign-in method

### Alternative: Test Mode (For Development Only)

If you want to test the backend without Firebase Auth, you can create a test endpoint that bypasses authentication. However, for production use, proper Firebase Auth is required.

---

## 🧪 Testing the App

### Backend Health Check
```bash
curl http://localhost:8001/api/health
```

Expected response:
```json
{
  "status": "healthy",
  "firebase": true,
  "firestore": true,
  "gemini": true,
  "message": "All services operational"
}
```

### Testing with a Real User

Once Identity Platform API is enabled:

1. **Sign Up**: Open the app and create a new account with email/password
2. **Import a Song**: 
   - Go to Library tab
   - Paste a YouTube worship song URL (e.g., `https://www.youtube.com/watch?v=XYZ`)
   - Tap the "+" button
   - Wait for AI analysis (BPM, Key, Mood, Theme)
3. **Search by Theme**:
   - Go to Search tab
   - Enter a theological theme (e.g., "The holiness of God")
   - View matching songs from your library
4. **View Profile**: Check your profile and sign out

---

## 📱 Access the App

- **Web Preview**: https://worship-architect.preview.emergentagent.com
- **Expo Go**: Scan the QR code in the terminal to test on your mobile device

---

## 🔑 Environment Variables

### Backend (.env)
```
EMERGENT_LLM_KEY=sk-emergent-20c45B1127c07E82e7
FIREBASE_SERVICE_ACCOUNT_PATH=firebase-service-account.json
```

### Frontend (.env)
```
EXPO_PUBLIC_FIREBASE_API_KEY=AIzaSyDKT5EhTLmn3xEo8jzQGz3JYTBSf3nS-9Y
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=na-worshiplist.firebaseapp.com
EXPO_PUBLIC_FIREBASE_PROJECT_ID=na-worshiplist
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=na-worshiplist.firebasestorage.app
EXPO_PUBLIC_FIREBASE_APP_ID=1:649746050994:web:fc0d80c1e3f4f0a0f22c11
```

---

## 🎯 Next Steps

### Immediate (MVP Complete):
- ✅ Backend with Firebase + Gemini AI
- ✅ Frontend with authentication
- ✅ YouTube import
- ✅ Semantic search
- ⚠️ **Enable Identity Platform API** (required for full functionality)

### Future Enhancements:
- 🎼 **Setlist Builder**: Drag-and-drop interface for creating setlists
- 🎹 **Key Transposition**: Automatic transposition suggestions for smooth transitions
- 📊 **Energy Arc Visualization**: BPM flow analysis
- 🔄 **Song Swap**: Recommend alternative songs with similar attributes
- 🎵 **Block Templates**: Pre-defined templates (Praise, Worship, Offering, etc.)

---

## 🐛 Troubleshooting

### "Invalid authentication token" error
- Ensure Identity Platform API is enabled in Google Cloud Console
- Check that Firebase Authentication is configured in Firebase Console
- Verify that Email/Password sign-in method is enabled

### YouTube import fails
- Check that the YouTube URL is valid
- Ensure the video has captions/subtitles available
- Verify Gemini AI key is configured (check `/api/health`)

### Song search returns no results
- Import more songs first (need at least 2-3 songs for meaningful search)
- Try different theological themes
- Check that songs have lyrics extracted

---

## 📞 Support

For issues or questions:
1. Check the logs: `tail -f /var/log/supervisor/*.log`
2. Test backend health: `curl http://localhost:8001/api/health`
3. Restart services: `sudo supervisorctl restart expo backend`

---

## 🎉 Enjoy building worship setlists with AI!
