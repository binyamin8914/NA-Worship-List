import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  RefreshControl,
  Modal,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { apiClient, Song } from '../../lib/api';
import { QuadrangularTheme, Texts, BlockColors } from '../../constants/theme';

export default function LibraryScreen() {
  const [songs, setSongs] = useState<Song[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [importing, setImporting] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedSong, setSelectedSong] = useState<Song | null>(null);
  const { getIdToken } = useAuth();
  const router = useRouter();

  const loadSongs = async () => {
    try {
      const token = await getIdToken();
      if (token) {
        apiClient.setToken(token);
        const response = await apiClient.getSongs();
        setSongs(response.songs);
      }
    } catch (error: any) {
      Alert.alert('Error', error.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadSongs();
  }, []);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadSongs();
  }, []);

  const handleImportSong = async () => {
    if (!youtubeUrl) {
      Alert.alert('Error', 'Por favor ingresa una URL de YouTube');
      return;
    }

    setImporting(true);
    try {
      const token = await getIdToken();
      if (token) {
        apiClient.setToken(token);
        const response = await apiClient.importSong(youtubeUrl);
        Alert.alert('Éxito', response.message);
        setYoutubeUrl('');
        loadSongs();
      }
    } catch (error: any) {
      Alert.alert('Error al Importar', error.message);
    } finally {
      setImporting(false);
    }
  };

  const handleDeleteSong = async (songId: string, songTitle: string) => {
    Alert.alert(
      'Eliminar Canción',
      `¿Estás seguro que deseas eliminar "${songTitle}"?`,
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
                await apiClient.deleteSong(songId);
                Alert.alert('Éxito', 'Canción eliminada');
                loadSongs();
              }
            } catch (error: any) {
              Alert.alert('Error', error.message);
            }
          },
        },
      ]
    );
  };

  const handleCreateFromSong = (song: Song) => {
    setSelectedSong(song);
    setShowCreateModal(true);
  };

  const handleConfirmCreate = () => {
    if (!selectedSong) return;

    // Determinar el tipo de bloque basado en el mood
    let blockType = 'rapidas';
    if (selectedSong.metadata.mood === 'Slow/Intimate') {
      blockType = 'lentas';
    }

    // Navegar al setup con pre-selección
    router.push({
      pathname: '/setup',
      params: {
        preselectedSong: selectedSong.id,
        preselectedBlock: blockType,
        theme: selectedSong.metadata.theme || '',
      },
    });

    setShowCreateModal(false);
    setSelectedSong(null);
  };

  const renderSongItem = ({ item }: { item: Song }) => (
    <View style={styles.songCard}>
      <TouchableOpacity
        style={styles.songCardContent}
        onPress={() => handleCreateFromSong(item)}
      >
        <View style={styles.songHeader}>
          <Ionicons
            name="musical-note"
            size={24}
            color={
              item.metadata.mood === 'Fast/High-Energy'
                ? BlockColors.rapidas
                : BlockColors.lentas
            }
          />
          <View style={styles.songInfo}>
            <Text style={styles.songTitle} numberOfLines={1}>
              {item.metadata.title}
            </Text>
            {item.metadata.artist && (
              <Text style={styles.songArtist} numberOfLines={1}>
                {item.metadata.artist}
              </Text>
            )}
          </View>
          <TouchableOpacity
            style={styles.deleteButton}
            onPress={() => handleDeleteSong(item.id, item.metadata.title)}
          >
            <Ionicons name="trash" size={20} color={QuadrangularTheme.error} />
          </TouchableOpacity>
        </View>

        <View style={styles.songMetadata}>
          {item.metadata.key && (
            <View
              style={[
                styles.metadataTag,
                {
                  backgroundColor:
                    item.metadata.mood === 'Fast/High-Energy'
                      ? BlockColors.rapidas
                      : BlockColors.lentas,
                },
              ]}
            >
              <Ionicons name="musical-note" size={12} color="#fff" />
              <Text style={styles.metadataText}>{item.metadata.key}</Text>
            </View>
          )}
          {item.metadata.bpm && (
            <View style={styles.metadataTag}>
              <Ionicons name="pulse" size={12} color={QuadrangularTheme.text.secondary} />
              <Text style={styles.metadataText}>{item.metadata.bpm} BPM</Text>
            </View>
          )}
          {item.metadata.mood && (
            <View
              style={[
                styles.metadataTag,
                {
                  backgroundColor:
                    item.metadata.mood === 'Fast/High-Energy'
                      ? BlockColors.rapidas + '40'
                      : BlockColors.lentas + '40',
                },
              ]}
            >
              <Text style={styles.metadataText}>
                {item.metadata.mood === 'Fast/High-Energy' ? 'Rápida' : 'Lenta'}
              </Text>
            </View>
          )}
        </View>

        {item.metadata.theme && (
          <Text style={styles.songTheme} numberOfLines={2}>
            {item.metadata.theme}
          </Text>
        )}
      </TouchableOpacity>

      <View style={styles.songActions}>
        <TouchableOpacity
          style={styles.createListButton}
          onPress={() => handleCreateFromSong(item)}
        >
          <Ionicons name="list" size={20} color={QuadrangularTheme.purple} />
          <Text style={styles.createListButtonText}>Crear Lista</Text>
        </TouchableOpacity>
      </View>
    </View>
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
      <View style={styles.importSection}>
        <View style={styles.inputContainer}>
          <Ionicons name="logo-youtube" size={20} color="#ff0000" style={styles.inputIcon} />
          <TextInput
            style={styles.input}
            placeholder={Texts.library.urlPlaceholder}
            placeholderTextColor={QuadrangularTheme.text.disabled}
            value={youtubeUrl}
            onChangeText={setYoutubeUrl}
            autoCapitalize="none"
          />
        </View>
        <TouchableOpacity
          style={[styles.importButton, importing && styles.buttonDisabled]}
          onPress={handleImportSong}
          disabled={importing}
        >
          {importing ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <Ionicons name="add" size={24} color="#fff" />
          )}
        </TouchableOpacity>
      </View>

      {songs.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="musical-notes" size={64} color={QuadrangularTheme.text.disabled} />
          <Text style={styles.emptyText}>{Texts.library.empty}</Text>
          <Text style={styles.emptySubtext}>{Texts.library.emptySubtitle}</Text>
        </View>
      ) : (
        <FlatList
          data={songs}
          renderItem={renderSongItem}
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

      {/* Modal de confirmación */}
      <Modal
        visible={showCreateModal}
        animationType="fade"
        transparent
        onRequestClose={() => setShowCreateModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Ionicons name="list" size={48} color={QuadrangularTheme.purple} />
            <Text style={styles.modalTitle}>Crear Lista desde Canción</Text>
            <Text style={styles.modalSubtitle}>
              Se creará una nueva lista de adoración comenzando con:
            </Text>
            <Text style={styles.modalSongTitle}>{selectedSong?.metadata.title}</Text>
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonCancel]}
                onPress={() => setShowCreateModal(false)}
              >
                <Text style={styles.modalButtonTextCancel}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonConfirm]}
                onPress={handleConfirmCreate}
              >
                <Text style={styles.modalButtonText}>Crear Lista</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
  importSection: {
    flexDirection: 'row',
    padding: 16,
    gap: 12,
    backgroundColor: QuadrangularTheme.background.secondary,
    borderBottomWidth: 1,
    borderBottomColor: QuadrangularTheme.background.card,
  },
  inputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: QuadrangularTheme.background.primary,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: QuadrangularTheme.background.card,
    paddingHorizontal: 12,
  },
  inputIcon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    height: 48,
    color: QuadrangularTheme.text.primary,
    fontSize: 14,
  },
  importButton: {
    width: 48,
    height: 48,
    backgroundColor: QuadrangularTheme.purple,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  listContent: {
    padding: 16,
    gap: 12,
  },
  songCard: {
    backgroundColor: QuadrangularTheme.background.secondary,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: QuadrangularTheme.background.card,
    overflow: 'hidden',
  },
  songCardContent: {
    padding: 16,
  },
  songHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  songInfo: {
    flex: 1,
    marginLeft: 12,
  },
  songTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: QuadrangularTheme.text.primary,
    marginBottom: 4,
  },
  songArtist: {
    fontSize: 14,
    color: QuadrangularTheme.text.secondary,
  },
  deleteButton: {
    padding: 8,
    marginLeft: 8,
  },
  songMetadata: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
  },
  metadataTag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: QuadrangularTheme.background.card,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    gap: 4,
  },
  metadataText: {
    fontSize: 12,
    color: '#fff',
    fontWeight: '600',
  },
  songTheme: {
    fontSize: 14,
    color: QuadrangularTheme.text.secondary,
    fontStyle: 'italic',
  },
  songActions: {
    borderTopWidth: 1,
    borderTopColor: QuadrangularTheme.background.card,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  createListButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 8,
  },
  createListButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: QuadrangularTheme.purple,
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
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalContent: {
    backgroundColor: QuadrangularTheme.background.secondary,
    borderRadius: 16,
    padding: 24,
    width: '100%',
    maxWidth: 400,
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: QuadrangularTheme.text.primary,
    marginTop: 16,
    textAlign: 'center',
  },
  modalSubtitle: {
    fontSize: 14,
    color: QuadrangularTheme.text.secondary,
    marginTop: 8,
    textAlign: 'center',
  },
  modalSongTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: QuadrangularTheme.purple,
    marginTop: 12,
    textAlign: 'center',
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 24,
    width: '100%',
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  modalButtonCancel: {
    backgroundColor: QuadrangularTheme.background.card,
  },
  modalButtonConfirm: {
    backgroundColor: QuadrangularTheme.purple,
  },
  modalButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  modalButtonTextCancel: {
    fontSize: 16,
    fontWeight: '600',
    color: QuadrangularTheme.text.secondary,
  },
});