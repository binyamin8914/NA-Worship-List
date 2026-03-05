import { initializeApp } from 'firebase/app';
import { 
  getAuth,
  Auth,
  onAuthStateChanged
} from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

// Debug: Log Firebase config (without sensitive data)
console.log('🔥 Firebase Config:', {
  projectId: firebaseConfig.projectId,
  authDomain: firebaseConfig.authDomain,
  hasApiKey: !!firebaseConfig.apiKey,
  hasAppId: !!firebaseConfig.appId,
  platform: Platform.OS,
});

// Validate configuration
if (!firebaseConfig.apiKey || !firebaseConfig.projectId) {
  console.error('❌ Firebase configuration is missing required fields!');
  console.error('Check your .env file for EXPO_PUBLIC_FIREBASE_* variables');
}

// Initialize Firebase
const app = initializeApp(firebaseConfig);
console.log('✅ Firebase app initialized');

// Initialize Auth
const auth = getAuth(app);

// Setup AsyncStorage persistence manually for React Native
if (Platform.OS !== 'web') {
  // Save token when auth state changes
  onAuthStateChanged(auth, async (user) => {
    if (user) {
      try {
        const token = await user.getIdToken();
        await AsyncStorage.setItem('userToken', token);
        await AsyncStorage.setItem('userId', user.uid);
        console.log('✅ User credentials saved to AsyncStorage');
      } catch (error) {
        console.error('Error saving credentials:', error);
      }
    } else {
      await AsyncStorage.removeItem('userToken');
      await AsyncStorage.removeItem('userId');
      console.log('🔓 User credentials cleared from AsyncStorage');
    }
  });
}

console.log('✅ Firebase Auth initialized with AsyncStorage persistence');

const db = getFirestore(app);
console.log('✅ Firestore initialized');

const storage = getStorage(app);
console.log('✅ Firebase Storage initialized');

export { app, auth, db, storage };
