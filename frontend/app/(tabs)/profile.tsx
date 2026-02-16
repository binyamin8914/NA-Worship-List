import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { QuadrangularTheme, Texts, BlockColors } from '../../constants/theme';

export default function ProfileScreen() {
  const { user, signOut } = useAuth();
  const router = useRouter();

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
      <View style={styles.header}>
        <View style={styles.avatarContainer}>
          <Ionicons name="person" size={48} color="#fff" />
        </View>
        <Text style={styles.email}>{user?.email}</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Acerca de</Text>
        <View style={styles.infoCard}>
          <Text style={styles.infoText}>
            Worship Architect te ayuda a crear listas de adoración dinámicas usando
            búsqueda semántica con IA y análisis de teoría musical.
          </Text>
        </View>
      </View>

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
              IA sugiere canciones basadas en BPM y tema teológico
            </Text>
          </View>
        </View>

        <View style={styles.featureCard}>
          <View style={[styles.featureIcon, { backgroundColor: BlockColors.lentas }]}>
            <Ionicons name="search" size={24} color="#fff" />
          </View>
          <View style={styles.featureInfo}>
            <Text style={styles.featureTitle}>Búsqueda Semántica</Text>
            <Text style={styles.featureText}>
              Encuentra canciones por contexto teológico, no solo palabras
            </Text>
          </View>
        </View>

        <View style={styles.featureCard}>
          <View style={[styles.featureIcon, { backgroundColor: BlockColors.final }]}>
            <Ionicons name="musical-notes" size={24} color="#fff" />
          </View>
          <View style={styles.featureInfo}>
            <Text style={styles.featureTitle}>Importación YouTube</Text>
            <Text style={styles.featureText}>
              Agrega canciones directamente desde YouTube con análisis IA
            </Text>
          </View>
        </View>
      </View>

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

      <TouchableOpacity style={styles.signOutButton} onPress={handleSignOut}>
        <Ionicons name="log-out-outline" size={20} color={QuadrangularTheme.error} />
        <Text style={styles.signOutText}>Cerrar Sesión</Text>
      </TouchableOpacity>

      <View style={styles.footer}>
        <Text style={styles.footerText}>Versión 2.0.0</Text>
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
    fontSize: 20,
    fontWeight: 'bold',
    color: QuadrangularTheme.text.primary,
    marginBottom: 12,
  },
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
    lineHeight: 20,
  },
  featureCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: QuadrangularTheme.background.secondary,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: QuadrangularTheme.background.card,
    marginBottom: 12,
  },
  featureIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  featureInfo: {
    flex: 1,
    marginLeft: 16,
  },
  featureTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: QuadrangularTheme.text.primary,
    marginBottom: 4,
  },
  featureText: {
    fontSize: 14,
    color: QuadrangularTheme.text.secondary,
  },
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