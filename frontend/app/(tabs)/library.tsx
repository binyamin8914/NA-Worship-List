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
  ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { apiClient, Song } from '../../lib/api';
import { QuadrangularTheme, Texts, BlockColors } from '../../constants/theme';

type ImportTab = 'song' | 'playlist';

export default function LibraryScreen() {
  const [songs, setSongs] = useState<Song[]>([]);
  const [filteredSongs, setFilteredSongs] = useState<Song[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  
  // Import modal state
  const [showImportModal, setShowImportModal] = useState(false);
  const [activeTab, setActiveTab] = useState<ImportTab>('song');
  
  // Single song import state
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [importing, setImporting] = useState(false);
  
  // Playlist import state
  const [playlistUrl, setPlaylistUrl] = useState('');
  const [maxSongs, setMaxSongs] = useState('50');
  
  // Song detail modal state
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedSong, setSelectedSong] = useState<Song | null>(null);
  const [editedTags, setEditedTags] = useState<string>('');
  const [editedBpm, setEditedBpm] = useState<string>('');
  const [editedKey, setEditedKey] = useState<string>('');
  const [editedMood, setEditedMood] = useState<string>('');
  const [editedTheme, setEditedTheme] = useState<string>('');
  const [savingDetails, setSavingDetails] = useState(false);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [songForSetlist, setSongForSetlist] = useState<Song | null>(null);
  const { getIdToken } = useAuth();
  const router = useRouter();

  const loadSongs = async () => {
    try {
      const token = await getIdToken();
      if (token) {
        apiClient.setToken(token);
        const response = await apiClient.getSongs();
        setSongs(response.songs);
        setFilteredSongs(response.songs);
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

  // Search functionality
  const handleSearch = async (query: string) => {
    setSearchQuery(query);
    
    if (!query.trim()) {
      setFilteredSongs(songs);
      return;
    }

    setSearching(true);
    try {
      const token = await getIdToken();
      if (token) {
        apiClient.setToken(token);
        const response = await apiClient.searchByText(query);
        setFilteredSongs(response.songs);
      }
    } catch (error: any) {
      console.error('Search error:', error);
      // Fallback to local filtering if API fails
      const lowerQuery = query.toLowerCase();
      const filtered = songs.filter(song => 
        song.metadata.title.toLowerCase().includes(lowerQuery) ||
        song.metadata.artist?.toLowerCase().includes(lowerQuery) ||
        song.metadata.tags?.some(tag => tag.toLowerCase().includes(lowerQuery)) ||
        song.metadata.suggested_tags?.some(tag => tag.toLowerCase().includes(lowerQuery))
      );
      setFilteredSongs(filtered);
    } finally {
      setSearching(false);
    }
  };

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
        setShowImportModal(false);
        loadSongs();
      }
    } catch (error: any) {
      Alert.alert('Error al Importar', error.message);
    } finally {
      setImporting(false);
    }
  };

  const handleImportPlaylist = async () => {
    if (!playlistUrl) {
      Alert.alert('Error', 'Por favor ingresa una URL de playlist de YouTube');
      return;
    }

    const maxSongsNum = parseInt(maxSongs) || 50;
    if (maxSongsNum < 1 || maxSongsNum > 100) {
      Alert.alert('Error', 'El número máximo de canciones debe estar entre 1 y 100');
      return;
    }

    setImporting(true);
    try {
      const token = await getIdToken();
      if (token) {
        apiClient.setToken(token);
        const response = await apiClient.importPlaylist(playlistUrl, maxSongsNum);
        Alert.alert('Éxito', response.message || 'Playlist importada exitosamente');
        setPlaylistUrl('');
        setMaxSongs('50');
        setShowImportModal(false);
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

  const handleOpenSongDetails = (song: Song) => {
    setSelectedSong(song);
    setEditedTags((song.metadata.tags || []).join(', '));
    setEditedBpm(song.metadata.bpm?.toString() || '');
    setEditedKey(song.metadata.key || '');
    setEditedMood(song.metadata.mood || '');
    setEditedTheme(song.metadata.theme || '');
    setShowDetailModal(true);
  };

  const parseTags = (tagsString: string): string[] => {
    return tagsString
      .split(',')
      .map(tag => tag.trim())
      .filter(tag => tag.length > 0);
  };

  const handleSaveDetails = async () => {
    if (!selectedSong) return;

    setSavingDetails(true);
    try {
      const token = await getIdToken();
      if (token) {
        apiClient.setToken(token);
        
        const updates: {
          tags?: string[];
          bpm?: number;
          key?: string;
          mood?: string;
          theme?: string;
        } = {};
        
        // Parse tags from comma-separated string
        const tagsArray = parseTags(editedTags);
        if (tagsArray.length > 0) {
          updates.tags = tagsArray;
        }
        
        if (editedBpm) {
          updates.bpm = parseInt(editedBpm);
        }
        if (editedKey) {
          updates.key = editedKey;
        }
        if (editedMood) {
          updates.mood = editedMood;
        }
        if (editedTheme) {
          updates.theme = editedTheme;
        }

        await apiClient.updateSong(selectedSong.id, updates);
        Alert.alert('Éxito', 'Canción actualizada');
        setShowDetailModal(false);
        loadSongs();
      }
    } catch (error: any) {
      Alert.alert('Error', error.message);
    } finally {
      setSavingDetails(false);
    }
  };

  const handleCreateFromSong = (song: Song) => {
    setSongForSetlist(song);
    setShowCreateModal(true);
  };

  const handleConfirmCreate = () => {
    if (!songForSetlist) return;

    // Determinar el tipo de bloque basado en el mood
    let blockType = 'rapidas';
    if (songForSetlist.metadata.mood === 'Slow/Intimate') {
      blockType = 'lentas';
    }

    // Navegar al setup con pre-selección
    router.push({
      pathname: '/setup',
      params: {
        preselectedSong: songForSetlist.id,
        preselectedBlock: blockType,
        theme: songForSetlist.metadata.theme || '',
      },
    });

    setShowCreateModal(false);
    setSongForSetlist(null);
  };

  // Render function for song import tab
  const renderSongTab = () => (
    <View style={styles.tabPane}>
      <Text style={styles.tabDescription}>
        Pega el enlace de YouTube de la canción que deseas agregar a tu biblioteca
      </Text>
      <View style={styles.inputContainer}>
        <Ionicons name="logo-youtube" size={20} color="#ff0000" style={styles.inputIcon} />
        <TextInput
          style={styles.input}
          placeholder="https://youtube.com/watch?v=..."
          placeholderTextColor={QuadrangularTheme.text.disabled}
          value={youtubeUrl}
          onChangeText={setYoutubeUrl}
          autoCapitalize="none"
          autoCorrect={false}
        />
      </View>
      <TouchableOpacity
        style={[styles.importButton, (importing || !youtubeUrl) && styles.buttonDisabled]}
        onPress={handleImportSong}
        disabled={importing || !youtubeUrl}
      >
        {importing ? (
          <ActivityIndicator color="#fff" size="small" />
        ) : (
          <>
            <Ionicons name="add" size={24} color="#fff" />
            <Text style={styles.importButtonText}>Importar Canción</Text>
          </>
        )}
      </TouchableOpacity>
      <Text style={styles.helpText}>
        💡 La IA extraerá automáticamente el BPM y tono de la canción
      </Text>
    </View>
  );

  // Render function for playlist import tab
  const renderPlaylistTab = () => (
    <View style={styles.tabPane}>
      <Text style={styles.tabDescription}>
        Pega el enlace de una playlist de YouTube para importar múltiples canciones
      </Text>
      <View style={styles.inputContainer}>
        <Ionicons name="list" size={20} color="#ff0000" style={styles.inputIcon} />
        <TextInput
          style={styles.input}
          placeholder="https://youtube.com/playlist?list=..."
          placeholderTextColor={QuadrangularTheme.text.disabled}
          value={playlistUrl}
          onChangeText={setPlaylistUrl}
          autoCapitalize="none"
          autoCorrect={false}
        />
      </View>
      <View style={styles.inputContainer}>
        <Ionicons name="musical-notes" size={20} color={QuadrangularTheme.purple} style={styles.inputIcon} />
        <TextInput
          style={styles.input}
          placeholder="Número máximo de canciones (1-100)"
          placeholderTextColor={QuadrangularTheme.text.disabled}
          value={maxSongs}
          onChangeText={setMaxSongs}
          keyboardType="number-pad"
        />
      </View>
      <TouchableOpacity
        style={[styles.importButton, (importing || !playlistUrl) && styles.buttonDisabled]}
        onPress={handleImportPlaylist}
        disabled={importing || !playlistUrl}
      >
        {importing ? (
          <ActivityIndicator color="#fff" size="small" />
        ) : (
          <>
            <Ionicons name="cloud-download" size={24} color="#fff" />
            <Text style={styles.importButtonText}>Importar Playlist</Text>
          </>
        )}
      </TouchableOpacity>
      <Text style={styles.helpText}>
        💡 Se procesarán hasta {maxSongs || '50'} canciones de la playlist
      </Text>
    </View>
  );

  const renderSongItem = ({ item }: { item: Song }) => {
    // Prefer user tags over suggested tags
    const displayTags = item.metadata.tags && item.metadata.tags.length > 0 
      ? item.metadata.tags 
      : item.metadata.suggested_tags || [];

    return (
      <View style={styles.songCard}>
        <TouchableOpacity
          style={styles.songCardContent}
          onPress={() => handleOpenSongDetails(item)}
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

          {/* Display tags as badges */}
          {displayTags.length > 0 && (
            <View style={styles.tagsContainer}>
              {displayTags.slice(0, 4).map((tag, index) => (
                <View key={index} style={styles.tagBadge}>
                  <Text style={styles.tagText}>{tag}</Text>
                </View>
              ))}
              {displayTags.length > 4 && (
                <View style={styles.tagBadge}>
                  <Text style={styles.tagText}>+{displayTags.length - 4}</Text>
                </View>
              )}
            </View>
          )}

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
      {/* Header with Add Button */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Mi Biblioteca</Text>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => setShowImportModal(true)}
        >
          <Ionicons name="add" size={24} color="#fff" />
          <Text style={styles.addButtonText}>Agregar</Text>
        </TouchableOpacity>
      </View>

      {/* Search Bar */}
      <View style={styles.searchBarContainer}>
        <Ionicons name="search" size={20} color={QuadrangularTheme.text.secondary} style={styles.searchIcon} />
        <TextInput
          style={styles.searchBar}
          placeholder="Buscar por nombre, artista o etiquetas..."
          placeholderTextColor={QuadrangularTheme.text.disabled}
          value={searchQuery}
          onChangeText={handleSearch}
        />
        {searching && <ActivityIndicator size="small" color={QuadrangularTheme.purple} />}
        {searchQuery.length > 0 && !searching && (
          <TouchableOpacity onPress={() => handleSearch('')}>
            <Ionicons name="close-circle" size={20} color={QuadrangularTheme.text.secondary} />
          </TouchableOpacity>
        )}
      </View>

      {filteredSongs.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="musical-notes" size={64} color={QuadrangularTheme.text.disabled} />
          <Text style={styles.emptyText}>
            {searchQuery ? 'No se encontraron canciones' : Texts.library.empty}
          </Text>
          <Text style={styles.emptySubtext}>
            {searchQuery ? 'Intenta con otros términos de búsqueda' : Texts.library.emptySubtitle}
          </Text>
        </View>
      ) : (
        <FlatList
          data={filteredSongs}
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

      {/* Import Modal with 2 Tabs */}
      <Modal
        visible={showImportModal}
        animationType="slide"
        transparent={false}
        onRequestClose={() => setShowImportModal(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Agregar a Biblioteca</Text>
            <TouchableOpacity onPress={() => setShowImportModal(false)}>
              <Ionicons name="close" size={28} color={QuadrangularTheme.text.primary} />
            </TouchableOpacity>
          </View>

          {/* Tabs */}
          <View style={styles.tabsContainer}>
            <TouchableOpacity
              style={[styles.tab, activeTab === 'song' && styles.tabActive]}
              onPress={() => setActiveTab('song')}
            >
              <Ionicons
                name="musical-note"
                size={20}
                color={activeTab === 'song' ? QuadrangularTheme.purple : QuadrangularTheme.text.secondary}
              />
              <Text style={[styles.tabText, activeTab === 'song' && styles.tabTextActive]}>
                Canción
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.tab, activeTab === 'playlist' && styles.tabActive]}
              onPress={() => setActiveTab('playlist')}
            >
              <Ionicons
                name="list"
                size={20}
                color={activeTab === 'playlist' ? QuadrangularTheme.purple : QuadrangularTheme.text.secondary}
              />
              <Text style={[styles.tabText, activeTab === 'playlist' && styles.tabTextActive]}>
                Playlist
              </Text>
            </TouchableOpacity>
          </View>

          {/* Tab Content */}
          <ScrollView style={styles.tabContent}>
            {activeTab === 'song' && renderSongTab()}
            {activeTab === 'playlist' && renderPlaylistTab()}
          </ScrollView>
        </View>
      </Modal>

      {/* Song Detail Modal */}
      <Modal
        visible={showDetailModal}
        animationType="slide"
        transparent={false}
        onRequestClose={() => setShowDetailModal(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Detalles de la Canción</Text>
            <TouchableOpacity onPress={() => setShowDetailModal(false)}>
              <Ionicons name="close" size={28} color={QuadrangularTheme.text.primary} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.detailContent}>
            {selectedSong && (
              <>
                <View style={styles.detailSection}>
                  <Text style={styles.detailTitle}>{selectedSong.metadata.title}</Text>
                  {selectedSong.metadata.artist && (
                    <Text style={styles.detailArtist}>{selectedSong.metadata.artist}</Text>
                  )}
                </View>

                <View style={styles.detailSection}>
                  <Text style={styles.detailLabel}>Etiquetas (separadas por comas)</Text>
                  <TextInput
                    style={styles.detailInput}
                    placeholder="Ej: Adoración, Alabanza, Contemporánea"
                    placeholderTextColor={QuadrangularTheme.text.disabled}
                    value={editedTags}
                    onChangeText={setEditedTags}
                    multiline
                  />
                  {selectedSong.metadata.suggested_tags && selectedSong.metadata.suggested_tags.length > 0 && (
                    <View style={styles.suggestedTagsContainer}>
                      <Text style={styles.suggestedTagsLabel}>Etiquetas sugeridas:</Text>
                      <View style={styles.suggestedTagsWrapper}>
                        {selectedSong.metadata.suggested_tags.map((tag, index) => (
                          <TouchableOpacity
                            key={index}
                            style={styles.suggestedTagBadge}
                            onPress={() => {
                              const currentTags = parseTags(editedTags);
                              if (!currentTags.includes(tag)) {
                                setEditedTags(currentTags.concat(tag).join(', '));
                              }
                            }}
                          >
                            <Text style={styles.suggestedTagText}>{tag}</Text>
                            <Ionicons name="add-circle-outline" size={14} color={QuadrangularTheme.purple} />
                          </TouchableOpacity>
                        ))}
                      </View>
                    </View>
                  )}
                </View>

                <View style={styles.detailSection}>
                  <Text style={styles.detailLabel}>BPM</Text>
                  <TextInput
                    style={styles.detailInput}
                    placeholder="Ej: 120"
                    placeholderTextColor={QuadrangularTheme.text.disabled}
                    value={editedBpm}
                    onChangeText={setEditedBpm}
                    keyboardType="number-pad"
                  />
                </View>

                <View style={styles.detailSection}>
                  <Text style={styles.detailLabel}>Tono</Text>
                  <TextInput
                    style={styles.detailInput}
                    placeholder="Ej: C, G, Am"
                    placeholderTextColor={QuadrangularTheme.text.disabled}
                    value={editedKey}
                    onChangeText={setEditedKey}
                  />
                </View>

                <View style={styles.detailSection}>
                  <Text style={styles.detailLabel}>Mood</Text>
                  <View style={styles.moodButtons}>
                    <TouchableOpacity
                      style={[
                        styles.moodButton,
                        editedMood === 'Fast/High-Energy' && styles.moodButtonActive,
                      ]}
                      onPress={() => setEditedMood('Fast/High-Energy')}
                    >
                      <Text style={[
                        styles.moodButtonText,
                        editedMood === 'Fast/High-Energy' && styles.moodButtonTextActive,
                      ]}>
                        Rápida
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[
                        styles.moodButton,
                        editedMood === 'Slow/Intimate' && styles.moodButtonActive,
                      ]}
                      onPress={() => setEditedMood('Slow/Intimate')}
                    >
                      <Text style={[
                        styles.moodButtonText,
                        editedMood === 'Slow/Intimate' && styles.moodButtonTextActive,
                      ]}>
                        Lenta
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.detailSection}>
                  <Text style={styles.detailLabel}>Tema</Text>
                  <TextInput
                    style={[styles.detailInput, { height: 80 }]}
                    placeholder="Ej: Adoración, Gratitud"
                    placeholderTextColor={QuadrangularTheme.text.disabled}
                    value={editedTheme}
                    onChangeText={setEditedTheme}
                    multiline
                  />
                </View>

                <TouchableOpacity
                  style={[styles.saveButton, savingDetails && styles.buttonDisabled]}
                  onPress={handleSaveDetails}
                  disabled={savingDetails}
                >
                  {savingDetails ? (
                    <ActivityIndicator color="#fff" size="small" />
                  ) : (
                    <>
                      <Ionicons name="save" size={24} color="#fff" />
                      <Text style={styles.saveButtonText}>Guardar Cambios</Text>
                    </>
                  )}
                </TouchableOpacity>
              </>
            )}
          </ScrollView>
        </View>
      </Modal>

      {/* Modal de confirmación para crear setlist */}
      <Modal
        visible={showCreateModal}
        animationType="fade"
        transparent
        onRequestClose={() => setShowCreateModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Ionicons name="list" size={48} color={QuadrangularTheme.purple} />
            <Text style={styles.confirmModalTitle}>Crear Lista desde Canción</Text>
            <Text style={styles.modalSubtitle}>
              Se creará una nueva lista de adoración comenzando con:
            </Text>
            <Text style={styles.modalSongTitle}>{songForSetlist?.metadata.title}</Text>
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: QuadrangularTheme.background.secondary,
    borderBottomWidth: 1,
    borderBottomColor: QuadrangularTheme.background.card,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: QuadrangularTheme.text.primary,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: QuadrangularTheme.purple,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    gap: 6,
  },
  addButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  searchBarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: QuadrangularTheme.background.secondary,
    margin: 16,
    marginBottom: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: QuadrangularTheme.background.card,
  },
  searchBar: {
    flex: 1,
    fontSize: 16,
    color: QuadrangularTheme.text.primary,
    marginLeft: 8,
    marginRight: 8,
  },
  searchIcon: {
    marginRight: 4,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: QuadrangularTheme.text.primary,
    marginTop: 16,
    textAlign: 'center',
  },
  emptySubtext: {
    fontSize: 14,
    color: QuadrangularTheme.text.secondary,
    marginTop: 8,
    textAlign: 'center',
  },
  listContent: {
    padding: 16,
  },
  songCard: {
    backgroundColor: QuadrangularTheme.background.secondary,
    borderRadius: 12,
    marginBottom: 12,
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
  },
  songArtist: {
    fontSize: 14,
    color: QuadrangularTheme.text.secondary,
    marginTop: 2,
  },
  deleteButton: {
    padding: 8,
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
    borderRadius: 8,
    gap: 4,
  },
  metadataText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#fff',
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 8,
  },
  tagBadge: {
    backgroundColor: QuadrangularTheme.purple + '20',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: QuadrangularTheme.purple + '40',
  },
  tagText: {
    fontSize: 11,
    color: QuadrangularTheme.purple,
    fontWeight: '600',
  },
  songTheme: {
    fontSize: 13,
    color: QuadrangularTheme.text.secondary,
    fontStyle: 'italic',
  },
  songActions: {
    borderTopWidth: 1,
    borderTopColor: QuadrangularTheme.background.card,
    padding: 12,
  },
  createListButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  createListButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: QuadrangularTheme.purple,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: QuadrangularTheme.background.primary,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: QuadrangularTheme.background.secondary,
    borderBottomWidth: 1,
    borderBottomColor: QuadrangularTheme.background.card,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: QuadrangularTheme.text.primary,
  },
  tabsContainer: {
    flexDirection: 'row',
    backgroundColor: QuadrangularTheme.background.secondary,
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    gap: 6,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabActive: {
    borderBottomColor: QuadrangularTheme.purple,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '500',
    color: QuadrangularTheme.text.secondary,
  },
  tabTextActive: {
    color: QuadrangularTheme.purple,
    fontWeight: '600',
  },
  tabContent: {
    flex: 1,
  },
  tabPane: {
    padding: 16,
  },
  tabDescription: {
    fontSize: 14,
    color: QuadrangularTheme.text.secondary,
    marginBottom: 16,
    textAlign: 'center',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: QuadrangularTheme.background.secondary,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: QuadrangularTheme.background.card,
    paddingHorizontal: 12,
    marginBottom: 16,
  },
  inputIcon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: QuadrangularTheme.text.primary,
    paddingVertical: 12,
  },
  importButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: QuadrangularTheme.purple,
    paddingVertical: 14,
    borderRadius: 12,
    gap: 8,
  },
  importButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  helpText: {
    fontSize: 13,
    color: QuadrangularTheme.text.secondary,
    marginTop: 16,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  detailContent: {
    flex: 1,
    padding: 16,
  },
  detailSection: {
    marginBottom: 24,
  },
  detailTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: QuadrangularTheme.text.primary,
    marginBottom: 4,
  },
  detailArtist: {
    fontSize: 18,
    color: QuadrangularTheme.text.secondary,
  },
  detailLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: QuadrangularTheme.text.secondary,
    marginBottom: 8,
  },
  detailInput: {
    backgroundColor: QuadrangularTheme.background.secondary,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: QuadrangularTheme.background.card,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 16,
    color: QuadrangularTheme.text.primary,
  },
  suggestedTagsContainer: {
    marginTop: 12,
  },
  suggestedTagsLabel: {
    fontSize: 12,
    color: QuadrangularTheme.text.secondary,
    marginBottom: 8,
  },
  suggestedTagsWrapper: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  suggestedTagBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: QuadrangularTheme.background.secondary,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: QuadrangularTheme.purple + '40',
    gap: 4,
  },
  suggestedTagText: {
    fontSize: 12,
    color: QuadrangularTheme.text.primary,
  },
  moodButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  moodButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: QuadrangularTheme.background.card,
    backgroundColor: QuadrangularTheme.background.secondary,
    alignItems: 'center',
  },
  moodButtonActive: {
    backgroundColor: QuadrangularTheme.purple,
    borderColor: QuadrangularTheme.purple,
  },
  moodButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: QuadrangularTheme.text.secondary,
  },
  moodButtonTextActive: {
    color: '#fff',
  },
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: QuadrangularTheme.purple,
    paddingVertical: 14,
    borderRadius: 12,
    gap: 8,
    marginTop: 8,
    marginBottom: 32,
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalContent: {
    backgroundColor: QuadrangularTheme.background.secondary,
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    width: '100%',
    maxWidth: 400,
  },
  confirmModalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: QuadrangularTheme.text.primary,
    marginTop: 16,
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
    borderRadius: 12,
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
    color: QuadrangularTheme.text.primary,
  },
});
