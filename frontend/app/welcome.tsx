import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../contexts/AuthContext';
import { Ionicons } from '@expo/vector-icons';
import { QuadrangularTheme, Texts } from '../constants/theme';

export default function WelcomeScreen() {
  const { user } = useAuth();
  const router = useRouter();

  // Extract user email or name
  const userEmail = user?.email || '';
  const userName = userEmail.split('@')[0]; // Simple name from email

  const handleEnter = () => {
    router.replace('/(tabs)/planner');
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        {/* Logo/Icon */}
        <View style={styles.logoContainer}>
          <View style={styles.iconCircle}>
            <Ionicons name="musical-notes" size={80} color={QuadrangularTheme.purple} />
          </View>
        </View>

        {/* Welcome Message */}
        <View style={styles.messageContainer}>
          <Text style={styles.welcomeText}>¡Bienvenido!</Text>
          <Text style={styles.userText}>{userName}</Text>
          <Text style={styles.subtitleText}>Tu sesión está activa</Text>
        </View>

        {/* Enter Button */}
        <TouchableOpacity
          style={styles.enterButton}
          onPress={handleEnter}
          activeOpacity={0.8}
        >
          <Text style={styles.enterButtonText}>Entrar</Text>
          <Ionicons name="arrow-forward" size={24} color="#fff" />
        </TouchableOpacity>

        {/* Info Text */}
        <Text style={styles.infoText}>
          La aplicación reconoce tus credenciales de acceso
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: QuadrangularTheme.background,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
  },
  logoContainer: {
    marginBottom: 60,
  },
  iconCircle: {
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: `${QuadrangularTheme.purple}20`,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: QuadrangularTheme.purple,
  },
  messageContainer: {
    alignItems: 'center',
    marginBottom: 60,
  },
  welcomeText: {
    fontSize: 32,
    fontWeight: 'bold',
    color: QuadrangularTheme.text.primary,
    marginBottom: 8,
  },
  userText: {
    fontSize: 24,
    fontWeight: '600',
    color: QuadrangularTheme.purple,
    marginBottom: 12,
  },
  subtitleText: {
    fontSize: 16,
    color: QuadrangularTheme.text.secondary,
    marginTop: 8,
  },
  enterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: QuadrangularTheme.purple,
    paddingVertical: 18,
    paddingHorizontal: 60,
    borderRadius: 30,
    shadowColor: QuadrangularTheme.purple,
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
    marginBottom: 30,
  },
  enterButtonText: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
    marginRight: 12,
  },
  infoText: {
    fontSize: 14,
    color: QuadrangularTheme.text.disabled,
    textAlign: 'center',
    maxWidth: 280,
  },
});
