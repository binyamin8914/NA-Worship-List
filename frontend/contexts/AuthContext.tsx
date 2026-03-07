import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { 
  User, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
  signOut as firebaseSignOut,
  onAuthStateChanged
} from 'firebase/auth';
import { auth } from '../lib/firebase';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  getIdToken: () => Promise<string | null>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Listen to auth state changes
    // Firebase automatically checks AsyncStorage for persisted session and manages token refresh
    console.log('🔐 Setting up auth state listener...');
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        console.log('👤 Auth state changed: Logged in as', user.email, `(${user.uid})`);
        console.log('📱 Session persisted via AsyncStorage');
      } else {
        console.log('👤 Auth state changed: Logged out');
      }
      setUser(user);
      setLoading(false);
    });

    return () => {
      console.log('🔐 Cleaning up auth state listener');
      unsubscribe();
    };
  }, []);

  const signIn = async (email: string, password: string) => {
    try {
      console.log('🔐 Attempting to sign in with email:', email);
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      console.log('✅ Sign in successful:', userCredential.user.uid);
      console.log('💾 Session will be persisted in AsyncStorage automatically');
    } catch (error: any) {
      console.error('❌ Sign in error:', {
        code: error.code,
        message: error.message,
      });
      
      // Provide user-friendly error messages
      let errorMessage = error.message;
      
      if (error.code === 'auth/user-not-found') {
        errorMessage = 'No account found with this email.';
      } else if (error.code === 'auth/wrong-password') {
        errorMessage = 'Incorrect password.';
      } else if (error.code === 'auth/invalid-email') {
        errorMessage = 'Invalid email address format.';
      } else if (error.code === 'auth/user-disabled') {
        errorMessage = 'This account has been disabled.';
      } else if (error.code === 'auth/network-request-failed') {
        errorMessage = 'Network error. Please check your internet connection.';
      }
      
      throw new Error(errorMessage);
    }
  };

  const signUp = async (email: string, password: string) => {
    try {
      console.log('🔐 Attempting to create user with email:', email);
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      console.log('✅ User created successfully:', userCredential.user.uid);
      console.log('💾 Session will be persisted in AsyncStorage automatically');
    } catch (error: any) {
      console.error('❌ Sign up error:', {
        code: error.code,
        message: error.message,
        fullError: error,
      });
      
      // Provide user-friendly error messages
      let errorMessage = error.message;
      
      if (error.code === 'auth/email-already-in-use') {
        errorMessage = 'This email is already registered. Please sign in instead.';
      } else if (error.code === 'auth/invalid-email') {
        errorMessage = 'Invalid email address format.';
      } else if (error.code === 'auth/weak-password') {
        errorMessage = 'Password is too weak. Use at least 6 characters.';
      } else if (error.code === 'auth/network-request-failed') {
        errorMessage = 'Network error. Please check your internet connection.';
      } else if (error.code === 'auth/operation-not-allowed') {
        errorMessage = 'Email/password sign-up is not enabled. Please contact support.';
      }
      
      throw new Error(errorMessage);
    }
  };

  const signOut = async () => {
    try {
      console.log('🚪 Signing out user...');
      await firebaseSignOut(auth);
      console.log('✅ Sign out successful');
    } catch (error: any) {
      console.error('❌ Sign out error:', error);
      throw new Error(error.message);
    }
  };

  const getIdToken = async () => {
    if (user) {
      try {
        // forceRefresh: false - uses cached token if valid, auto-refreshes if expired
        const token = await user.getIdToken(false);
        console.log('🎫 Got ID token (valid for ~1 hour, auto-refreshes)');
        return token;
      } catch (error) {
        console.error('❌ Error getting ID token:', error);
        return null;
      }
    }
    console.warn('⚠️ No user logged in, cannot get ID token');
    return null;
  };

  return (
    <AuthContext.Provider value={{ user, loading, signIn, signUp, signOut, getIdToken }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
