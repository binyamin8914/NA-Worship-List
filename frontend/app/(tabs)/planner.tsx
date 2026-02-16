import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { QuadrangularTheme, Texts, BlockColors } from '../../constants/theme';
import { useAuth } from '../../contexts/AuthContext';

interface Setlist {
  id: string;
  name: string;
  fastSongs: number;
  slowSongs: number;
  offering: number;
  closingSong: boolean;
  theme: string;
  created_at: string;
}

export default function PlannerScreen() {
  const [setlists, setSetlists] = useState<Setlist[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    loadSetlists();
  }, []);

  const loadSetlists = async () => {
    // TODO: Cargar listas desde Firestore
    setLoading(false);
  };

  const handleCreateNew = () => {
    router.push('/setup');
  };

  const renderSetlistCard = ({ item }: { item: Setlist }) => (
    <TouchableOpacity
      style={styles.setlistCard}
      onPress={() => router.push(`/setlist/${item.id}`)}
    >
      <View style={styles.cardHeader}>
        <Ionicons name="musical-notes" size={32} color={QuadrangularTheme.purple} />
        <View style={styles.cardInfo}>
          <Text style={styles.cardTitle}>{item.name}</Text>
          <Text style={styles.cardSubtitle}>{item.theme}</Text>
        </View>
      </View>
      
      <View style={styles.cardMetadata}>
        <View style={[styles.metadataBadge, { backgroundColor: BlockColors.rapidas }]}>
          <Text style={styles.badgeText}>{item.fastSongs} Rápidas</Text>
        </View>
        <View style={[styles.metadataBadge, { backgroundColor: BlockColors.lentas }]}>
          <Text style={styles.badgeText}>{item.slowSongs} Lentas</Text>
        </View>
        {item.offering > 0 && (
          <View style={[styles.metadataBadge, { backgroundColor: BlockColors.ofrenda }]}>
            <Text style={styles.badgeText}>{item.offering} Ofrenda</Text>
          </View>
        )}
        {item.closingSong && (
          <View style={[styles.metadataBadge, { backgroundColor: BlockColors.final }]}>
            <Text style={styles.badgeText}>Final</Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );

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
    fontSize: 28,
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
  cardInfo: {
    flex: 1,
    marginLeft: 12,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: QuadrangularTheme.text.primary,
    marginBottom: 4,
  },
  cardSubtitle: {
    fontSize: 14,
    color: QuadrangularTheme.text.secondary,
  },
  cardMetadata: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  metadataBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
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