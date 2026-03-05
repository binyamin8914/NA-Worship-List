import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  useColorScheme,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../contexts/AuthContext';
import { Ionicons } from '@expo/vector-icons';
import { QuadrangularTheme, Texts, getTheme } from '../constants/theme';

export default function WelcomeScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const colorScheme = useColorScheme();
  const theme = getTheme(colorScheme === 'dark');

  // Get user display name or fallback to email
  const userName = user?.displayName || user?.email?.split('@')[0] || 'Usuario';

  const handleEnter = () => {
    router.replace('/(tabs)/planner');
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background.primary }]}>
      <View style={styles.content}>
        {/* Logo/Icon */}
        <View style={styles.logoContainer}>
          <View style={[styles.iconCircle, { backgroundColor: `${QuadrangularTheme.purple}20`, borderColor: QuadrangularTheme.purple }]}>
            <Ionicons name="musical-notes" size={80} color={QuadrangularTheme.purple} />
          </View>
        </View>

        {/* Welcome Message */}
        <View style={styles.messageContainer}>
          <Text style={[styles.welcomeText, { color: theme.text.primary }]}>¡Bienvenido!</Text>
          <Text style={[styles.userText, { color: QuadrangularTheme.purple }]}>{userName}</Text>
          <Text style={[styles.subtitleText, { color: theme.text.secondary }]}>Tu sesión está activa</Text>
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
        <Text style={[styles.infoText, { color: theme.text.disabled }]}>
          La aplicación reconoce tus credenciales de acceso
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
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
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
  },
  messageContainer: {
    alignItems: 'center',
    marginBottom: 60,
  },
  welcomeText: {
    fontSize: 32,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  userText: {
    fontSize: 24,
    fontWeight: '600',
    marginBottom: 12,
  },
  subtitleText: {
    fontSize: 16,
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
    textAlign: 'center',
    maxWidth: 280,
  },
});
