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
import { getSongTags, filterSongsByQuery, parseTagsString } from '../../lib/utils';
import { QuadrangularTheme, Texts, BlockColors } from '../../constants/theme';

type ImportTab = 'individual' | 'bulk';
type BulkImportMode = 'add_only' | 'link';

export default function LibraryScreen() {
  const [songs, setSongs] = useState<Song[]>([]);
  const [filteredSongs, setFilteredSongs] = useState<Song[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  
  // Import modal state
  const [showImportModal, setShowImportModal] = useState(false);
  const [activeTab, setActiveTab] = useState<ImportTab>('individual');
  
  // Queue-based import state (Tab A)
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [urlQueue, setUrlQueue] = useState<string[]>([]);
  const [importing, setImporting] = useState(false);
  
  // Bulk/Playlist import state (Tab B)
  const [playlistUrl, setPlaylistUrl] = useState('');
  const [bulkMode, setBulkMode] = useState<BulkImportMode>('add_only');
  
  // Playlist sync state
  const [hasLinkedPlaylist, setHasLinkedPlaylist] = useState(false);
  const [syncUpdates, setSyncUpdates] = useState<number>(0);
  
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
    checkPlaylistStatus();
  }, []);

  const checkPlaylistStatus = async () => {
    try {
      const token = await getIdToken();
      if (token) {
        apiClient.setToken(token);
        // API returns { linked_playlist: { url, name, ... } } or { linked_playlist: null }
        const linkedResponse = await apiClient.getLinkedPlaylist();
        if (linkedResponse.linked_playlist) {
          setHasLinkedPlaylist(true);
          // API returns { count, new_songs: [...] }
          const syncResponse = await apiClient.checkPlaylistSync();
          if (syncResponse.count > 0) {
            setSyncUpdates(syncResponse.count);
          }
        }
      }
    } catch (error) {
      // No linked playlist or error checking - that's ok
    }
  };

  const handleSyncPlaylist = async () => {
    try {
      const token = await getIdToken();
      if (token) {
        apiClient.setToken(token);
        // Fetch current linked playlist to re-sync
        const linkedResponse = await apiClient.getLinkedPlaylist();
        if (linkedResponse.linked_playlist) {
          setImporting(true);
          await apiClient.linkPlaylist(linkedResponse.linked_playlist.url, true);
          Alert.alert('Éxito', `Se importaron ${syncUpdates} nuevas canciones`);
          setSyncUpdates(0);
          loadSongs();
        }
      }
    } catch (error: any) {
      Alert.alert('Error', error.message);
    } finally {
      setImporting(false);
    }
  };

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
      const filtered = filterSongsByQuery(songs, query);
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

  const handleAddToQueue = () => {
    if (!youtubeUrl) {
      Alert.alert('Error', 'Por favor ingresa una URL de YouTube');
      return;
    }
    if (urlQueue.includes(youtubeUrl)) {
      Alert.alert('Error', 'Esta URL ya está en la cola');
      return;
    }
    setUrlQueue([...urlQueue, youtubeUrl]);
    setYoutubeUrl('');
  };

  const handleRemoveFromQueue = (index: number) => {
    setUrlQueue(urlQueue.filter((_, i) => i !== index));
  };

  const handleConfirmImport = async () => {
    if (urlQueue.length === 0) {
      Alert.alert('Error', 'No hay URLs en la cola');
      return;
    }

    setImporting(true);

    try {
      const token = await getIdToken();
      if (token) {
        apiClient.setToken(token);
        
        const response = await apiClient.importBatch(urlQueue);
        const successCount = response.imported || 0;
        const failCount = response.failed || 0;
        
        let message = `Se importaron ${successCount} canciones exitosamente`;
        if (failCount > 0) {
          message += `\n${failCount} canciones no pudieron ser importadas`;
        }
        
        Alert.alert('Importación Completada', message);
        setUrlQueue([]);
        setShowImportModal(false);
        loadSongs();
      }
    } catch (error: any) {
      Alert.alert('Error al Importar', error.message || 'Error importando canciones');
    } finally {
      setImporting(false);
    }
  };

  const handleImportPlaylist = async () => {
    if (!playlistUrl) {
      Alert.alert('Error', 'Por favor ingresa una URL de playlist de YouTube');
      return;
    }

    if (bulkMode === 'link' && hasLinkedPlaylist) {
      // Fetch current linked playlist to show in warning
      try {
        const token = await getIdToken();
        if (token) {
          apiClient.setToken(token);
          const linkedResponse = await apiClient.getLinkedPlaylist();
          const currentPlaylist = linkedResponse.linked_playlist;
          
          Alert.alert(
            'Advertencia',
            `Ya tienes una playlist vinculada:\n"${currentPlaylist?.name || 'Playlist actual'}"\n\nSi vinculas esta nueva playlist, perderás la sincronización automática con la anterior. ¿Deseas continuar?`,
            [
              { text: 'Cancelar', style: 'cancel' },
              {
                text: 'Continuar',
                style: 'destructive',
                onPress: () => executeBulkImport(),
              },
            ]
          );
        }
      } catch (error) {
        // If we can't fetch, show generic warning
        Alert.alert(
          'Advertencia',
          'Ya tienes una playlist vinculada. Si vinculas esta nueva, perderás la sincronización automática con la anterior. ¿Deseas continuar?',
          [
            { text: 'Cancelar', style: 'cancel' },
            {
              text: 'Continuar',
              style: 'destructive',
              onPress: () => executeBulkImport(),
            },
          ]
        );
      }
    } else {
      executeBulkImport();
    }
  };

  const executeBulkImport = async () => {
    setImporting(true);
    try {
      const token = await getIdToken();
      if (token) {
        apiClient.setToken(token);
        const shouldLink = bulkMode === 'link';
        const response = await apiClient.linkPlaylist(playlistUrl, shouldLink);
        
        if (shouldLink) {
          setHasLinkedPlaylist(true);
        }
        
        Alert.alert('Éxito', response.message || 'Playlist importada exitosamente');
        setPlaylistUrl('');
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
        const tagsArray = parseTagsString(editedTags);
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

  // Render function for individual/queue import tab
  const renderIndividualTab = () => (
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
          editable={!importing}
        />
      </View>
      <TouchableOpacity
        style={[styles.addToQueueButton, (!youtubeUrl || importing) && styles.buttonDisabled]}
        onPress={handleAddToQueue}
        disabled={!youtubeUrl || importing}
      >
        <Ionicons name="add-circle-outline" size={24} color={QuadrangularTheme.purple} />
        <Text style={styles.addToQueueButtonText}>Agregar a Cola</Text>
      </TouchableOpacity>

      {/* Queue Display */}
      {urlQueue.length > 0 && (
        <View style={styles.queueContainer}>
          <Text style={styles.queueTitle}>Cola de Importación ({urlQueue.length})</Text>
          {urlQueue.map((url, index) => (
            <View key={index} style={styles.queueItem}>
              <Text style={styles.queueItemText} numberOfLines={1}>
                {index + 1}. {url}
              </Text>
              <TouchableOpacity
                onPress={() => handleRemoveFromQueue(index)}
                disabled={importing}
              >
                <Ionicons name="close-circle" size={24} color={QuadrangularTheme.error} />
              </TouchableOpacity>
            </View>
          ))}
        </View>
      )}

      {/* Confirm Import Button */}
      {urlQueue.length > 0 && (
        <TouchableOpacity
          style={[styles.importButton, importing && styles.buttonDisabled]}
          onPress={handleConfirmImport}
          disabled={importing}
        >
          {importing ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <>
              <Ionicons name="checkmark-circle" size={24} color="#fff" />
              <Text style={styles.importButtonText}>Confirmar Importación</Text>
            </>
          )}
        </TouchableOpacity>
      )}

      <Text style={styles.helpText}>
        💡 Agrega múltiples URLs a la cola antes de importar
      </Text>
    </View>
  );

  // Render function for bulk/playlist import tab
  const renderBulkTab = () => (
    <View style={styles.tabPane}>
      <Text style={styles.tabDescription}>
        Importa todas las canciones de una playlist de YouTube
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
          editable={!importing}
        />
      </View>

      {/* Mode Selection */}
      <View style={styles.modeSelectionContainer}>
        <Text style={styles.modeLabel}>Modo de Importación:</Text>
        
        <TouchableOpacity
          style={styles.radioOption}
          onPress={() => setBulkMode('add_only')}
          disabled={importing}
        >
          <View style={styles.radioCircle}>
            {bulkMode === 'add_only' && <View style={styles.radioSelected} />}
          </View>
          <View style={styles.radioTextContainer}>
            <Text style={styles.radioText}>Solo agregar canciones</Text>
            <Text style={styles.radioSubtext}>Importa las canciones sin vincular la playlist</Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.radioOption}
          onPress={() => setBulkMode('link')}
          disabled={importing}
        >
          <View style={styles.radioCircle}>
            {bulkMode === 'link' && <View style={styles.radioSelected} />}
          </View>
          <View style={styles.radioTextContainer}>
            <Text style={styles.radioText}>Vincular Playlist</Text>
            <Text style={styles.radioSubtext}>Sincroniza automáticamente nuevas canciones</Text>
          </View>
        </TouchableOpacity>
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
        💡 {bulkMode === 'link' ? 'Recibirás notificaciones de nuevas canciones' : 'Las canciones se agregarán a tu biblioteca'}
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
      {/* Header with Title */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Mi Biblioteca</Text>
      </View>

      {/* Sync Banner */}
      {syncUpdates > 0 && (
        <View style={styles.syncBanner}>
          <View style={styles.syncBannerContent}>
            <Ionicons name="sync" size={20} color={QuadrangularTheme.purple} />
            <Text style={styles.syncBannerText}>
              Hay {syncUpdates} canciones nuevas en tu playlist vinculada
            </Text>
          </View>
          <TouchableOpacity
            style={styles.syncButton}
            onPress={handleSyncPlaylist}
            disabled={importing}
          >
            {importing ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Text style={styles.syncButtonText}>Sincronizar Ahora</Text>
            )}
          </TouchableOpacity>
        </View>
      )}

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

      {/* Add Songs Button */}
      <View style={styles.addSongsButtonContainer}>
        <TouchableOpacity
          style={styles.addSongsButton}
          onPress={() => setShowImportModal(true)}
        >
          <Ionicons name="add-circle" size={24} color="#fff" />
          <Text style={styles.addSongsButtonText}>Agregar nuevas canciones</Text>
        </TouchableOpacity>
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
              style={[styles.tab, activeTab === 'individual' && styles.tabActive]}
              onPress={() => setActiveTab('individual')}
            >
              <Ionicons
                name="musical-note"
                size={20}
                color={activeTab === 'individual' ? QuadrangularTheme.purple : QuadrangularTheme.text.secondary}
              />
              <Text style={[styles.tabText, activeTab === 'individual' && styles.tabTextActive]}>
                Cola de URLs
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.tab, activeTab === 'bulk' && styles.tabActive]}
              onPress={() => setActiveTab('bulk')}
            >
              <Ionicons
                name="list"
                size={20}
                color={activeTab === 'bulk' ? QuadrangularTheme.purple : QuadrangularTheme.text.secondary}
              />
              <Text style={[styles.tabText, activeTab === 'bulk' && styles.tabTextActive]}>
                Carga Masiva
              </Text>
            </TouchableOpacity>
          </View>

          {/* Tab Content */}
          <ScrollView style={styles.tabContent}>
            {activeTab === 'individual' && renderIndividualTab()}
            {activeTab === 'bulk' && renderBulkTab()}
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
                              const currentTags = parseTagsString(editedTags);
                              if (!currentTags.includes(tag)) {
                                setEditedTags(editedTags ? `${editedTags}, ${tag}` : tag);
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
    justifyContent: 'center',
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
  syncBanner: {
    backgroundColor: QuadrangularTheme.purple + '20',
    borderBottomWidth: 1,
    borderBottomColor: QuadrangularTheme.purple + '40',
    padding: 12,
  },
  syncBannerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  syncBannerText: {
    flex: 1,
    fontSize: 14,
    color: QuadrangularTheme.text.primary,
    fontWeight: '500',
  },
  syncButton: {
    backgroundColor: QuadrangularTheme.purple,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
  },
  syncButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
  },
  addSongsButtonContainer: {
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  addSongsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: QuadrangularTheme.purple,
    paddingVertical: 14,
    borderRadius: 12,
    gap: 8,
  },
  addSongsButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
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
  addToQueueButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: QuadrangularTheme.background.secondary,
    borderWidth: 2,
    borderColor: QuadrangularTheme.purple,
    paddingVertical: 14,
    borderRadius: 12,
    gap: 8,
    marginBottom: 16,
  },
  addToQueueButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: QuadrangularTheme.purple,
  },
  queueContainer: {
    backgroundColor: QuadrangularTheme.background.secondary,
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  queueTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: QuadrangularTheme.text.primary,
    marginBottom: 12,
  },
  queueItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: QuadrangularTheme.background.card,
    borderRadius: 8,
    padding: 10,
    marginBottom: 8,
    gap: 8,
  },
  queueItemText: {
    flex: 1,
    fontSize: 13,
    color: QuadrangularTheme.text.primary,
  },
  modeSelectionContainer: {
    marginBottom: 20,
  },
  modeLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: QuadrangularTheme.text.primary,
    marginBottom: 12,
  },
  radioOption: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: QuadrangularTheme.background.secondary,
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    gap: 12,
  },
  radioCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: QuadrangularTheme.purple,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  radioSelected: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: QuadrangularTheme.purple,
  },
  radioTextContainer: {
    flex: 1,
  },
  radioText: {
    fontSize: 15,
    fontWeight: '600',
    color: QuadrangularTheme.text.primary,
    marginBottom: 4,
  },
  radioSubtext: {
    fontSize: 13,
    color: QuadrangularTheme.text.secondary,
  },
});
