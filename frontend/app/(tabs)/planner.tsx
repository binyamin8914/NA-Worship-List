import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  useColorScheme,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { QuadrangularTheme, Texts, BlockColors, getTheme } from '../../constants/theme';
import { useAuth } from '../../contexts/AuthContext';
import { apiClient } from '../../lib/api';
import { CustomAlert, useCustomAlert } from '../../components/CustomAlert';
import { OfflineStatusBanner } from '../../components/OfflineStatusBanner';

interface SetlistBlock {
  type: string;
  songs: string[];
}

interface Setlist {
  id: string;
  name: string;
  theme: string;
  blocks: SetlistBlock[];
  created_at: any;
}

export default function PlannerScreen() {
  const [setlists, setSetlists] = useState<Setlist[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const { getIdToken } = useAuth();
  const router = useRouter();
  const colorScheme = useColorScheme();
  const theme = getTheme(colorScheme === 'dark');
  const { alertState, showAlert, hideAlert } = useCustomAlert();

  // Reload setlists when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      loadSetlists();
    }, [])
  );

  const loadSetlists = async () => {
    try {
      console.log('📋 Loading setlists from API...');
      const token = await getIdToken();
      console.log('🔑 Token received:', token ? 'YES' : 'NO');
      
      if (!token) {
        console.error('❌ No auth token available');
        showAlert(
          'Error de Autenticación',
          'No se pudo obtener el token de autenticación. Por favor, cierra sesión e ingresa nuevamente.',
          [{ text: 'OK' }],
          'alert-circle'
        );
        return;
      }
      
      apiClient.setToken(token);
      console.log('📡 Fetching setlists from backend...');
      const response = await apiClient.getSetlists();
      setSetlists(response.setlists || []);
      console.log('✅ Setlists loaded:', response.setlists?.length || 0);
    } catch (error: any) {
      console.error('❌ Error loading setlists:', error);
      if (error.message === 'Network request failed') {
        showAlert(
          'Error de Conexión',
          'No se puede conectar al servidor. Verifica que:\n\n1. El backend esté corriendo\n2. Estés en la misma red WiFi\n3. El firewall permita el puerto 8000',
          [{ text: 'OK' }],
          'alert-circle'
        );
      } else {
        showAlert(
          'Error',
          error.message || 'No se pudieron cargar las listas',
          [{ text: 'OK' }],
          'alert-circle'
        );
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadSetlists();
  }, []);

  const handleCreateNew = () => {
    router.push('/setup');
  };

  const handleDeleteSetlist = (setlistId: string, name: string) => {
    showAlert(
      'Eliminar Lista',
      `¿Estás seguro que deseas eliminar "${name}"?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            try {
              const token = await getIdToken();
              if (token) {
                apiClient.setToken(token);
                await apiClient.deleteSetlist(setlistId);
                showAlert('Éxito', 'Lista eliminada', [{ text: 'OK' }], 'checkmark-circle');
                loadSetlists();
              }
            } catch (error: any) {
              showAlert('Error', 'No se pudo eliminar la lista', [{ text: 'OK' }], 'alert-circle');
            }
          },
        },
      ],
      'trash'
    );
  };

  const handleViewSetlist = (setlistId: string) => {
    router.push(`/setlist/${setlistId}`);
  };

  const getBlockCounts = (blocks: SetlistBlock[]) => {
    const counts: { [key: string]: number } = {};
    blocks.forEach((block) => {
      counts[block.type] = block.songs?.length || 0;
    });
    return counts;
  };

  const formatDate = (dateValue: any) => {
    try {
      if (!dateValue) return '';
      // Handle Firestore timestamp
      const date = dateValue.toDate ? dateValue.toDate() : new Date(dateValue);
      return date.toLocaleDateString('es-ES', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return '';
    }
  };

  const renderSetlistCard = ({ item }: { item: Setlist }) => {
    const counts = getBlockCounts(item.blocks || []);

    return (
      <TouchableOpacity
        style={[styles.setlistCard, { backgroundColor: theme.background.secondary, borderColor: theme.background.card }]}
        onPress={() => handleViewSetlist(item.id)}
        onLongPress={() => handleDeleteSetlist(item.id, item.name)}
      >
        <View style={styles.cardContent}>
          <Text style={[styles.cardTitle, { color: theme.text.primary }]} numberOfLines={1}>{item.name}</Text>
          <Text style={[styles.cardTheme, { color: theme.text.secondary }]} numberOfLines={1}>
            {item.theme || 'Sin tema'}
          </Text>
          
          <View style={styles.badgesContainer}>
            {counts['rapidas'] > 0 && (
              <View style={[styles.badge, { backgroundColor: BlockColors.rapidas }]}>
                <Text style={styles.badgeText}>{counts['rapidas']}</Text>
              </View>
            )}
            {counts['lentas'] > 0 && (
              <View style={[styles.badge, { backgroundColor: BlockColors.lentas }]}>
                <Text style={styles.badgeText}>{counts['lentas']}</Text>
              </View>
            )}
            {counts['ofrenda'] > 0 && (
              <View style={[styles.badge, { backgroundColor: BlockColors.ofrenda }]}>
                <Text style={styles.badgeText}>{counts['ofrenda']}</Text>
              </View>
            )}
            {counts['final'] > 0 && (
              <View style={[styles.badge, { backgroundColor: BlockColors.final }]}>
                <Text style={styles.badgeText}>{counts['final']}</Text>
              </View>
            )}
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <View style={[styles.centerContainer, { backgroundColor: theme.background.primary }]}>
        <ActivityIndicator size="large" color={QuadrangularTheme.purple} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.background.primary }]}>
      <OfflineStatusBanner />

      <TouchableOpacity
        style={styles.createButton}
        onPress={handleCreateNew}
      >
        <Ionicons name="add-circle" size={24} color="#fff" />
        <Text style={styles.createButtonText}>{Texts.planner.createNew}</Text>
      </TouchableOpacity>

      {setlists.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="list" size={64} color={theme.text.disabled} />
          <Text style={[styles.emptyText, { color: theme.text.primary }]}>No hay listas aún</Text>
          <Text style={[styles.emptySubtext, { color: theme.text.secondary }]}>
            Crea tu primera lista de adoración
          </Text>
        </View>
      ) : (
        <FlatList
          data={setlists}
          renderItem={renderSetlistCard}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={QuadrangularTheme.purple}
            />
          }
        />
      )}

      <CustomAlert
        visible={alertState.visible}
        title={alertState.title}
        message={alertState.message}
        buttons={alertState.buttons}
        icon={alertState.icon}
        onDismiss={hideAlert}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: QuadrangularTheme.background.primary,
  },
  centerContainer: {
    flex: 1,
    backgroundColor: QuadrangularTheme.background.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    padding: 16,
    backgroundColor: QuadrangularTheme.background.secondary,
    borderBottomWidth: 1,
    borderBottomColor: QuadrangularTheme.background.card,
    alignItems: 'center',
  },
  headerContent: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: 'bold',
    color: QuadrangularTheme.text.primary,
  },
  headerSubtitle: {
    fontSize: 14,
    color: QuadrangularTheme.text.secondary,
  },
  headerStats: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: QuadrangularTheme.purple + '15',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  headerStatsText: {
    fontSize: 13,
    fontWeight: '600',
    color: QuadrangularTheme.purple,
  },
  createButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: QuadrangularTheme.purple,
    margin: 16,
    padding: 16,
    borderRadius: 12,
    gap: 8,
  },
  createButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  listContent: {
    padding: 16,
    paddingTop: 0,
    gap: 12,
  },
  setlistCard: {
    backgroundColor: QuadrangularTheme.background.secondary,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: QuadrangularTheme.background.card,
  },
  cardContent: {
    gap: 8,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: QuadrangularTheme.text.primary,
  },
  cardTheme: {
    fontSize: 13,
    color: QuadrangularTheme.text.secondary,
  },
  badgesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 4,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    minWidth: 28,
    alignItems: 'center',
  },
  badgeText: {
    fontSize: 11,
    color: '#fff',
    fontWeight: '600',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  emptyText: {
    fontSize: 20,
    fontWeight: '600',
    color: QuadrangularTheme.text.primary,
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: QuadrangularTheme.text.secondary,
    textAlign: 'center',
    marginTop: 8,
  },
});
