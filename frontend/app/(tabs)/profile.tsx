import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
  Linking,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { QuadrangularTheme, Texts, BlockColors } from '../../constants/theme';
import { apiClient } from '../../lib/api';
import * as WebBrowser from 'expo-web-browser';

export default function ProfileScreen() {
  const { user, signOut, getIdToken } = useAuth();
  const router = useRouter();
  const [spotifyConnected, setSpotifyConnected] = useState(false);
  const [checkingStatus, setCheckingStatus] = useState(true);
  const [connecting, setConnecting] = useState(false);

  useEffect(() => {
    checkConnectionStatus();
  }, []);

  const checkConnectionStatus = async () => {
    setCheckingStatus(true);
    try {
      const token = await getIdToken();
      if (token) {
        apiClient.setToken(token);
        const response = await apiClient.getSpotifyStatus();
        setSpotifyConnected(response.connected);
      }
    } catch (error) {
      console.error('Error checking status:', error);
    } finally {
      setCheckingStatus(false);
    }
  };

  const handleConnectSpotify = async () => {
    setConnecting(true);
    try {
      const token = await getIdToken();
      if (token) {
        apiClient.setToken(token);
        const response = await apiClient.getSpotifyAuthUrl();
        
        console.log('Spotify Auth URL:', response.auth_url);
        
        // Open Spotify auth in browser - use same redirect as backend
        const result = await WebBrowser.openAuthSessionAsync(
          response.auth_url,
          'https://liturgy-flow.preview.emergentagent.com/api/auth/spotify/callback'
        );
        
        console.log('WebBrowser result:', result);
        
        if (result.type === 'success') {
          Alert.alert('Éxito', 'Spotify conectado correctamente');
          checkConnectionStatus();
        }
      }
    } catch (error: any) {
      console.error('Spotify connection error:', error);
      Alert.alert('Error', 'No se pudo conectar con Spotify. Intenta nuevamente.');
    } finally {
      setConnecting(false);
    }
  };

  const handleSignOut = async () => {
    Alert.alert(
      'Cerrar Sesión',
      '¿Estás seguro que deseas cerrar sesión?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Cerrar Sesión',
          style: 'destructive',
          onPress: async () => {
            await signOut();
            router.replace('/auth/login');
          },
        },
      ]
    );
  };

  return (
    <ScrollView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.avatarContainer}>
          <Ionicons name="person" size={48} color="#fff" />
        </View>
        <Text style={styles.email}>{user?.email}</Text>
      </View>

      {/* Conexiones */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Conexiones de Música</Text>
        
        {/* Spotify Connection */}
        <TouchableOpacity
          style={[
            styles.connectionCard,
            spotifyConnected && styles.connectionCardConnected,
          ]}
          onPress={!spotifyConnected ? handleConnectSpotify : undefined}
          disabled={connecting || spotifyConnected}
        >
          <View style={[styles.connectionIcon, { backgroundColor: '#1DB954' }]}>
            <Ionicons name="logo-spotify" size={28} color="#fff" />
          </View>
          <View style={styles.connectionInfo}>
            <Text style={styles.connectionTitle}>Spotify</Text>
            <Text style={styles.connectionSubtitle}>
              {checkingStatus
                ? 'Verificando...'
                : spotifyConnected
                ? '✓ Conectado'
                : 'Toca para conectar'}
            </Text>
          </View>
          {connecting ? (
            <ActivityIndicator color="#1DB954" />
          ) : spotifyConnected ? (
            <Ionicons name="checkmark-circle" size={28} color="#1DB954" />
          ) : (
            <Ionicons name="add-circle-outline" size={28} color={QuadrangularTheme.text.secondary} />
          )}
        </TouchableOpacity>

        {/* YouTube Music Info */}
        <View style={styles.connectionCard}>
          <View style={[styles.connectionIcon, { backgroundColor: '#FF0000' }]}>
            <Ionicons name="logo-youtube" size={28} color="#fff" />
          </View>
          <View style={styles.connectionInfo}>
            <Text style={styles.connectionTitle}>YouTube Music</Text>
            <Text style={styles.connectionSubtitle}>
              ✓ Disponible (sin cuenta)
            </Text>
          </View>
          <Ionicons name="checkmark-circle" size={28} color="#FF0000" />
        </View>
      </View>

      {/* Acerca de */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Acerca de</Text>
        <View style={styles.infoCard}>
          <Text style={styles.infoText}>
            Worship List te ayuda a crear listas de adoración dinámicas usando
            búsqueda semántica con IA y análisis de teoría musical. Importa canciones
            desde YouTube o conecta tu Spotify para obtener sugerencias inteligentes.
          </Text>
        </View>
      </View>

      {/* Características */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Características</Text>
        
        <View style={styles.featureCard}>
          <View style={[styles.featureIcon, { backgroundColor: BlockColors.rapidas }]}>
            <Ionicons name="flash" size={24} color="#fff" />
          </View>
          <View style={styles.featureInfo}>
            <Text style={styles.featureTitle}>Bloques Dinámicos</Text>
            <Text style={styles.featureText}>
              Organiza tu culto con bloques Rápidas, Lentas, Ofrenda y Final
            </Text>
          </View>
        </View>

        <View style={styles.featureCard}>
          <View style={[styles.featureIcon, { backgroundColor: BlockColors.ofrenda }]}>
            <Ionicons name="bulb" size={24} color="#fff" />
          </View>
          <View style={styles.featureInfo}>
            <Text style={styles.featureTitle}>Sugerencias Inteligentes</Text>
            <Text style={styles.featureText}>
              IA sugiere canciones basadas en BPM, tema y fuente
            </Text>
          </View>
        </View>

        <View style={styles.featureCard}>
          <View style={[styles.featureIcon, { backgroundColor: BlockColors.lentas }]}>
            <Ionicons name="search" size={24} color="#fff" />
          </View>
          <View style={styles.featureInfo}>
            <Text style={styles.featureTitle}>YouTube + Spotify</Text>
            <Text style={styles.featureText}>
              Busca e importa desde YouTube o usa tus playlists de Spotify
            </Text>
          </View>
        </View>

        <View style={styles.featureCard}>
          <View style={[styles.featureIcon, { backgroundColor: BlockColors.final }]}>
            <Ionicons name="musical-notes" size={24} color="#fff" />
          </View>
          <View style={styles.featureInfo}>
            <Text style={styles.featureTitle}>Análisis con IA</Text>
            <Text style={styles.featureText}>
              Gemini analiza las canciones para extraer BPM, tonalidad y tema
            </Text>
          </View>
        </View>
      </View>

      {/* Simbología Cuadrangular */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Simbología Cuadrangular</Text>
        <View style={styles.symbolCard}>
          <View style={[styles.symbolIcon, { backgroundColor: BlockColors.rapidas }]} />
          <Text style={styles.symbolText}>Rojo - Jesucristo Salvador (Rápidas)</Text>
        </View>
        <View style={styles.symbolCard}>
          <View style={[styles.symbolIcon, { backgroundColor: BlockColors.ofrenda }]} />
          <Text style={styles.symbolText}>Amarillo - Jesucristo Sanador (Ofrenda)</Text>
        </View>
        <View style={styles.symbolCard}>
          <View style={[styles.symbolIcon, { backgroundColor: BlockColors.lentas }]} />
          <Text style={styles.symbolText}>Azul - Jesucristo Bautizador (Lentas)</Text>
        </View>
        <View style={styles.symbolCard}>
          <View style={[styles.symbolIcon, { backgroundColor: BlockColors.final }]} />
          <Text style={styles.symbolText}>Morado - Jesucristo Rey (Final)</Text>
        </View>
      </View>

      {/* Sign Out Button */}
      <TouchableOpacity style={styles.signOutButton} onPress={handleSignOut}>
        <Ionicons name="log-out-outline" size={20} color={QuadrangularTheme.error} />
        <Text style={styles.signOutText}>Cerrar Sesión</Text>
      </TouchableOpacity>

      {/* Footer */}
      <View style={styles.footer}>
        <Text style={styles.footerText}>Worship List v2.0.0</Text>
        <Text style={styles.footerText}>Tema Cuadrangular</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: QuadrangularTheme.background.primary,
  },
  header: {
    alignItems: 'center',
    padding: 32,
    backgroundColor: QuadrangularTheme.background.secondary,
    borderBottomWidth: 1,
    borderBottomColor: QuadrangularTheme.background.card,
  },
  avatarContainer: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: QuadrangularTheme.purple,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  email: {
    fontSize: 16,
    color: QuadrangularTheme.text.primary,
    fontWeight: '500',
  },
  section: {
    padding: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: QuadrangularTheme.text.primary,
    marginBottom: 12,
  },
  // Connection cards
  connectionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: QuadrangularTheme.background.secondary,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: QuadrangularTheme.background.card,
    marginBottom: 12,
  },
  connectionCardConnected: {
    borderColor: '#1DB954',
  },
  connectionIcon: {
    width: 56,
    height: 56,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  connectionInfo: {
    flex: 1,
  },
  connectionTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: QuadrangularTheme.text.primary,
    marginBottom: 4,
  },
  connectionSubtitle: {
    fontSize: 14,
    color: QuadrangularTheme.text.secondary,
  },
  // Info card
  infoCard: {
    backgroundColor: QuadrangularTheme.background.secondary,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: QuadrangularTheme.background.card,
  },
  infoText: {
    fontSize: 14,
    color: QuadrangularTheme.text.secondary,
    lineHeight: 22,
  },
  // Feature cards
  featureCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: QuadrangularTheme.background.secondary,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: QuadrangularTheme.background.card,
    marginBottom: 10,
  },
  featureIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  featureInfo: {
    flex: 1,
    marginLeft: 14,
  },
  featureTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: QuadrangularTheme.text.primary,
    marginBottom: 2,
  },
  featureText: {
    fontSize: 13,
    color: QuadrangularTheme.text.secondary,
  },
  // Symbol cards
  symbolCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: QuadrangularTheme.background.secondary,
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
  },
  symbolIcon: {
    width: 24,
    height: 24,
    borderRadius: 12,
    marginRight: 12,
  },
  symbolText: {
    fontSize: 14,
    color: QuadrangularTheme.text.primary,
  },
  // Sign out
  signOutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: QuadrangularTheme.background.secondary,
    marginHorizontal: 16,
    marginVertical: 24,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: QuadrangularTheme.error,
    gap: 8,
  },
  signOutText: {
    fontSize: 16,
    fontWeight: '600',
    color: QuadrangularTheme.error,
  },
  // Footer
  footer: {
    alignItems: 'center',
    paddingBottom: 32,
    gap: 4,
  },
  footerText: {
    fontSize: 12,
    color: QuadrangularTheme.text.disabled,
  },
});
