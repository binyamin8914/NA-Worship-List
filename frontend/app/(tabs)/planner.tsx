import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  Alert,
  RefreshControl,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { QuadrangularTheme, Texts, BlockColors } from '../../constants/theme';
import { useAuth } from '../../contexts/AuthContext';
import { apiClient } from '../../lib/api';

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

  // Reload setlists when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      loadSetlists();
    }, [])
  );

  const loadSetlists = async () => {
    try {
      const token = await getIdToken();
      if (token) {
        apiClient.setToken(token);
        const response = await apiClient.getSetlists();
        setSetlists(response.setlists || []);
      }
    } catch (error: any) {
      console.error('Error loading setlists:', error);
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
    Alert.alert(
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
                Alert.alert('Éxito', 'Lista eliminada');
                loadSetlists();
              }
            } catch (error: any) {
              Alert.alert('Error', 'No se pudo eliminar la lista');
            }
          },
        },
      ]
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
    const totalSongs = Object.values(counts).reduce((a, b) => a + b, 0);

    return (
      <TouchableOpacity
        style={styles.setlistCard}
        onPress={() => handleViewSetlist(item.id)}
        onLongPress={() => handleDeleteSetlist(item.id, item.name)}
      >
        <View style={styles.cardHeader}>
          <View style={styles.cardIconContainer}>
            <Ionicons name="musical-notes" size={28} color="#fff" />
          </View>
          <View style={styles.cardInfo}>
            <Text style={styles.cardTitle} numberOfLines={1}>{item.name}</Text>
            <Text style={styles.cardSubtitle} numberOfLines={1}>
              {item.theme || 'Sin tema'}
            </Text>
            <Text style={styles.cardDate}>
              {formatDate(item.created_at)} • {totalSongs} canciones
            </Text>
          </View>
          <View style={styles.cardActions}>
            <TouchableOpacity
              style={styles.viewButton}
              onPress={() => handleViewSetlist(item.id)}
            >
              <Ionicons name="eye-outline" size={20} color={QuadrangularTheme.purple} />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.deleteButton}
              onPress={() => handleDeleteSetlist(item.id, item.name)}
            >
              <Ionicons name="trash-outline" size={20} color={QuadrangularTheme.error} />
            </TouchableOpacity>
          </View>
        </View>
        
        <View style={styles.cardMetadata}>
          {counts['rapidas'] > 0 && (
            <View style={[styles.metadataBadge, { backgroundColor: BlockColors.rapidas }]}>
              <Text style={styles.badgeText}>{counts['rapidas']} Rápidas</Text>
            </View>
          )}
          {counts['lentas'] > 0 && (
            <View style={[styles.metadataBadge, { backgroundColor: BlockColors.lentas }]}>
              <Text style={styles.badgeText}>{counts['lentas']} Lentas</Text>
            </View>
          )}
          {counts['ofrenda'] > 0 && (
            <View style={[styles.metadataBadge, { backgroundColor: BlockColors.ofrenda }]}>
              <Text style={styles.badgeText}>{counts['ofrenda']} Ofrenda</Text>
            </View>
          )}
          {counts['final'] > 0 && (
            <View style={[styles.metadataBadge, { backgroundColor: BlockColors.final }]}>
              <Text style={styles.badgeText}>Final</Text>
            </View>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={QuadrangularTheme.purple} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>{Texts.planner.title}</Text>
          <Text style={styles.headerSubtitle}>{Texts.planner.subtitle}</Text>
        </View>
      </View>

      <TouchableOpacity
        style={styles.createButton}
        onPress={handleCreateNew}
      >
        <Ionicons name="add-circle" size={24} color="#fff" />
        <Text style={styles.createButtonText}>{Texts.planner.createNew}</Text>
      </TouchableOpacity>

      {setlists.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="list" size={64} color={QuadrangularTheme.text.disabled} />
          <Text style={styles.emptyText}>No hay listas aún</Text>
          <Text style={styles.emptySubtext}>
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
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: 'bold',
    color: QuadrangularTheme.text.primary,
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: QuadrangularTheme.text.secondary,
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
    padding: 16,
    borderWidth: 1,
    borderColor: QuadrangularTheme.background.card,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  cardIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: QuadrangularTheme.purple,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardInfo: {
    flex: 1,
    marginLeft: 12,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: QuadrangularTheme.text.primary,
    marginBottom: 2,
  },
  cardSubtitle: {
    fontSize: 14,
    color: QuadrangularTheme.text.secondary,
    marginBottom: 2,
  },
  cardDate: {
    fontSize: 12,
    color: QuadrangularTheme.text.disabled,
  },
  deleteButton: {
    padding: 8,
  },
  viewButton: {
    padding: 8,
  },
  cardActions: {
    flexDirection: 'row',
    gap: 4,
  },
  cardMetadata: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  metadataBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  badgeText: {
    fontSize: 12,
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
