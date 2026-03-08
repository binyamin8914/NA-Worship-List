import { initializeApp } from 'firebase/app';
import { 
  initializeAuth, 
  getAuth,
  browserLocalPersistence,
  browserSessionPersistence 
} from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';

// Try multiple sources for Firebase config (process.env or Constants.expoConfig.extra)
const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY || Constants.expoConfig?.extra?.firebaseApiKey,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN || Constants.expoConfig?.extra?.firebaseAuthDomain,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID || Constants.expoConfig?.extra?.firebaseProjectId,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET || Constants.expoConfig?.extra?.firebaseStorageBucket,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID || Constants.expoConfig?.extra?.firebaseAppId,
};

// Debug: Log Firebase config (without sensitive data)
console.log('🔥 Firebase Config:', {
  projectId: firebaseConfig.projectId,
  authDomain: firebaseConfig.authDomain,
  hasApiKey: !!firebaseConfig.apiKey,
  hasAppId: !!firebaseConfig.appId,
  source: process.env.EXPO_PUBLIC_FIREBASE_API_KEY ? 'process.env' : 'Constants.expoConfig.extra'
});

// Validate configuration
if (!firebaseConfig.apiKey || !firebaseConfig.projectId) {
  console.error('❌ Firebase configuration is missing required fields!');
  console.error('Check your .env file for EXPO_PUBLIC_FIREBASE_* variables');
}

// Initialize Firebase
const app = initializeApp(firebaseConfig);
console.log('✅ Firebase app initialized');

// Initialize Auth with platform-specific persistence
let auth;
if (Platform.OS === 'web') {
  // For web platform, use browser persistence
  auth = getAuth(app);
  auth.setPersistence(browserLocalPersistence).catch((error) => {
    console.warn('⚠️ Could not set browser persistence:', error);
  });
  console.log('✅ Firebase Auth initialized with browser persistence');
} else {
  // For React Native (iOS/Android), use AsyncStorage persistence
  // Dynamically import getReactNativePersistence only on native platforms
  const { getReactNativePersistence } = require('firebase/auth');
  auth = initializeAuth(app, {
    persistence: getReactNativePersistence(AsyncStorage)
  });
  console.log('✅ Firebase Auth initialized with AsyncStorage persistence');
}

const db = getFirestore(app);
console.log('✅ Firestore initialized');

const storage = getStorage(app);
console.log('✅ Firebase Storage initialized');

export { app, auth, db, storage };
