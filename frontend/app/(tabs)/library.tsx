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

type ImportTab = 'youtube' | 'spotify' | 'youtube-music';

interface SpotifyPlaylist {
  id: string;
  name: string;
  tracks?: { total: number };
  images?: { url: string }[];
}

interface SpotifyTrack {
  id: string;
  name: string;
  artists: { name: string }[];
  album: { name: string; images: { url: string }[] };
  external_urls: { spotify: string };
  duration_ms?: number;
}

interface YouTubeVideo {
  id: string;
  title: string;
  channel: string;
  url: string;
}

export default function LibraryScreen() {
  const [songs, setSongs] = useState<Song[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  
  // Import modal state
  const [showImportModal, setShowImportModal] = useState(false);
  const [activeTab, setActiveTab] = useState<ImportTab>('youtube');
  
  // YouTube tab state
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [importing, setImporting] = useState(false);
  
  // Spotify tab state
  const [spotifyConnected, setSpotifyConnected] = useState(false);
  const [spotifyPlaylists, setSpotifyPlaylists] = useState<SpotifyPlaylist[]>([]);
  const [selectedPlaylist, setSelectedPlaylist] = useState<SpotifyPlaylist | null>(null);
  const [playlistTracks, setPlaylistTracks] = useState<SpotifyTrack[]>([]);
  const [spotifySearchQuery, setSpotifySearchQuery] = useState('');
  const [spotifySearchResults, setSpotifySearchResults] = useState<SpotifyTrack[]>([]);
  const [loadingSpotify, setLoadingSpotify] = useState(false);
  
  // YouTube Music tab state
  const [ytMusicSearchQuery, setYtMusicSearchQuery] = useState('');
  const [ytMusicResults, setYtMusicResults] = useState<YouTubeVideo[]>([]);
  const [loadingYTMusic, setLoadingYTMusic] = useState(false);
  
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

  // Check Spotify connection status
  const checkSpotifyConnection = async () => {
    try {
      const token = await getIdToken();
      if (token) {
        apiClient.setToken(token);
        const response = await apiClient.getSpotifyStatus();
        setSpotifyConnected(response.connected);
        if (response.connected && activeTab === 'spotify') {
          loadSpotifyPlaylists();
        }
      }
    } catch (error) {
      setSpotifyConnected(false);
    }
  };

  useEffect(() => {
    if (showImportModal && activeTab === 'spotify') {
      checkSpotifyConnection();
    }
  }, [showImportModal, activeTab]);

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

  // Spotify functions
  const loadSpotifyPlaylists = async () => {
    setLoadingSpotify(true);
    try {
      const token = await getIdToken();
      if (token) {
        apiClient.setToken(token);
        const response = await apiClient.getSpotifyPlaylists();
        setSpotifyPlaylists(response.playlists || []);
      }
    } catch (error: any) {
      console.error('Error loading playlists:', error);
      Alert.alert('Error', 'No se pudieron cargar las playlists de Spotify');
    } finally {
      setLoadingSpotify(false);
    }
  };

  const loadPlaylistTracks = async (playlist: SpotifyPlaylist) => {
    setSelectedPlaylist(playlist);
    setLoadingSpotify(true);
    try {
      const token = await getIdToken();
      if (token) {
        apiClient.setToken(token);
        const response = await apiClient.getSpotifyPlaylistTracks(playlist.id);
        setPlaylistTracks(response.tracks || []);
      }
    } catch (error: any) {
      console.error('Error loading playlist tracks:', error);
      Alert.alert('Error', 'No se pudieron cargar las canciones de la playlist');
    } finally {
      setLoadingSpotify(false);
    }
  };

  const searchSpotify = async () => {
    if (!spotifySearchQuery.trim()) {
      Alert.alert('Error', 'Por favor ingresa un término de búsqueda');
      return;
    }

    setLoadingSpotify(true);
    try {
      const token = await getIdToken();
      if (token) {
        apiClient.setToken(token);
        const response = await apiClient.searchSpotify(spotifySearchQuery);
        setSpotifySearchResults(response.tracks || []);
      }
    } catch (error: any) {
      console.error('Error searching Spotify:', error);
      Alert.alert('Error', 'No se pudo realizar la búsqueda en Spotify');
    } finally {
      setLoadingSpotify(false);
    }
  };

  const importFromSpotify = async (track: SpotifyTrack) => {
    setImporting(true);
    try {
      const token = await getIdToken();
      if (token) {
        apiClient.setToken(token);
        // Limit to first 2 artists to avoid overly long queries
        const artistNames = track.artists.slice(0, 2).map(a => a.name).join(' ');
        const searchQuery = `${track.name} ${artistNames}`;
        const ytResponse = await apiClient.searchYouTube(searchQuery, 1);
        
        if (ytResponse.videos && ytResponse.videos.length > 0) {
          const videoUrl = ytResponse.videos[0].url;
          const importResponse = await apiClient.importSong(videoUrl);
          Alert.alert('Éxito', `"${track.name}" agregada a tu biblioteca`);
          setShowImportModal(false);
          loadSongs();
        } else {
          Alert.alert('Error', 'No se encontró video en YouTube para esta canción');
        }
      }
    } catch (error: any) {
      Alert.alert('Error al Importar', error.message);
    } finally {
      setImporting(false);
    }
  };

  // YouTube Music functions
  const searchYouTubeMusic = async () => {
    if (!ytMusicSearchQuery.trim()) {
      Alert.alert('Error', 'Por favor ingresa un término de búsqueda');
      return;
    }

    setLoadingYTMusic(true);
    try {
      const token = await getIdToken();
      if (token) {
        apiClient.setToken(token);
        const response = await apiClient.searchYouTube(ytMusicSearchQuery, 20);
        setYtMusicResults(response.videos || []);
      }
    } catch (error: any) {
      console.error('Error searching YouTube:', error);
      Alert.alert('Error', 'No se pudo realizar la búsqueda en YouTube Music');
    } finally {
      setLoadingYTMusic(false);
    }
  };

  const importFromYouTubeMusic = async (video: YouTubeVideo) => {
    setImporting(true);
    try {
      const token = await getIdToken();
      if (token) {
        apiClient.setToken(token);
        const response = await apiClient.importSong(video.url);
        Alert.alert('Éxito', `"${video.title}" agregada a tu biblioteca`);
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

  // Render functions for each tab
  const renderYouTubeTab = () => (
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

  const renderSpotifyTab = () => {
    if (!spotifyConnected) {
      return (
        <View style={styles.tabPane}>
          <Ionicons name="logo-spotify" size={64} color="#1DB954" />
          <Text style={styles.notConnectedTitle}>Spotify no conectado</Text>
          <Text style={styles.notConnectedText}>
            Conecta tu cuenta de Spotify para acceder a tus playlists y buscar canciones
          </Text>
          <TouchableOpacity
            style={styles.connectButton}
            onPress={() => router.push('/(tabs)/profile')}
          >
            <Ionicons name="logo-spotify" size={20} color="#fff" />
            <Text style={styles.connectButtonText}>Conectar Spotify</Text>
          </TouchableOpacity>
        </View>
      );
    }

    if (selectedPlaylist) {
      return (
        <View style={styles.tabPane}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => {
              setSelectedPlaylist(null);
              setPlaylistTracks([]);
            }}
          >
            <Ionicons name="arrow-back" size={20} color={QuadrangularTheme.purple} />
            <Text style={styles.backButtonText}>Volver a playlists</Text>
          </TouchableOpacity>

          <Text style={styles.playlistTitle}>{selectedPlaylist.name}</Text>
          <Text style={styles.playlistSubtitle}>
            {playlistTracks.length} canciones
          </Text>

          {loadingSpotify ? (
            <ActivityIndicator size="large" color={QuadrangularTheme.purple} style={styles.loader} />
          ) : (
            <FlatList
              data={playlistTracks}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.trackItem}
                  onPress={() => importFromSpotify(item)}
                  disabled={importing}
                >
                  <View style={styles.trackIcon}>
                    <Ionicons name="musical-note" size={20} color="#1DB954" />
                  </View>
                  <View style={styles.trackInfo}>
                    <Text style={styles.trackTitle} numberOfLines={1}>{item.name}</Text>
                    <Text style={styles.trackArtist} numberOfLines={1}>
                      {item.artists.map(a => a.name).join(', ')}
                    </Text>
                  </View>
                  {importing ? (
                    <ActivityIndicator size="small" color={QuadrangularTheme.purple} />
                  ) : (
                    <Ionicons name="add-circle" size={24} color={QuadrangularTheme.purple} />
                  )}
                </TouchableOpacity>
              )}
            />
          )}
        </View>
      );
    }

    return (
      <View style={styles.tabPane}>
        {/* Search Section */}
        <View style={styles.searchSection}>
          <Text style={styles.sectionTitle}>Búsqueda Global</Text>
          <View style={styles.searchContainer}>
            <Ionicons name="search" size={20} color={QuadrangularTheme.text.secondary} style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              placeholder="Buscar canciones en Spotify..."
              placeholderTextColor={QuadrangularTheme.text.disabled}
              value={spotifySearchQuery}
              onChangeText={setSpotifySearchQuery}
              onSubmitEditing={searchSpotify}
            />
            <TouchableOpacity onPress={searchSpotify} disabled={loadingSpotify}>
              {loadingSpotify ? (
                <ActivityIndicator size="small" color={QuadrangularTheme.purple} />
              ) : (
                <Ionicons name="search" size={24} color={QuadrangularTheme.purple} />
              )}
            </TouchableOpacity>
          </View>

          {spotifySearchResults.length > 0 && (
            <FlatList
              data={spotifySearchResults}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.trackItem}
                  onPress={() => importFromSpotify(item)}
                  disabled={importing}
                >
                  <View style={styles.trackIcon}>
                    <Ionicons name="musical-note" size={20} color="#1DB954" />
                  </View>
                  <View style={styles.trackInfo}>
                    <Text style={styles.trackTitle} numberOfLines={1}>{item.name}</Text>
                    <Text style={styles.trackArtist} numberOfLines={1}>
                      {item.artists.map(a => a.name).join(', ')}
                    </Text>
                  </View>
                  {importing ? (
                    <ActivityIndicator size="small" color={QuadrangularTheme.purple} />
                  ) : (
                    <Ionicons name="add-circle" size={24} color={QuadrangularTheme.purple} />
                  )}
                </TouchableOpacity>
              )}
              style={styles.resultsList}
            />
          )}
        </View>

        {/* Playlists Section */}
        <View style={styles.playlistsSection}>
          <Text style={styles.sectionTitle}>Mis Playlists</Text>
          {loadingSpotify && spotifyPlaylists.length === 0 ? (
            <ActivityIndicator size="large" color={QuadrangularTheme.purple} style={styles.loader} />
          ) : spotifyPlaylists.length === 0 ? (
            <View style={styles.emptySection}>
              <Ionicons name="disc-outline" size={48} color={QuadrangularTheme.text.disabled} />
              <Text style={styles.emptyText}>No hay playlists</Text>
              <Text style={styles.emptySubtext}>Crea playlists en Spotify para verlas aquí</Text>
            </View>
          ) : (
            <FlatList
              data={spotifyPlaylists}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.playlistCard}
                  onPress={() => loadPlaylistTracks(item)}
                >
                  <View style={styles.playlistIcon}>
                    <Ionicons name="musical-notes" size={20} color="#fff" />
                  </View>
                  <View style={styles.playlistInfo}>
                    <Text style={styles.playlistName} numberOfLines={1}>{item.name}</Text>
                    <Text style={styles.playlistCount}>
                      {item.tracks?.total || 0} canciones
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color={QuadrangularTheme.text.secondary} />
                </TouchableOpacity>
              )}
            />
          )}
        </View>
      </View>
    );
  };

  const renderYouTubeMusicTab = () => (
    <View style={styles.tabPane}>
      <Text style={styles.tabDescription}>
        Busca canciones en YouTube Music y agrégalas a tu biblioteca
      </Text>
      <View style={styles.searchContainer}>
        <Ionicons name="search" size={20} color={QuadrangularTheme.text.secondary} style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Buscar canciones..."
          placeholderTextColor={QuadrangularTheme.text.disabled}
          value={ytMusicSearchQuery}
          onChangeText={setYtMusicSearchQuery}
          onSubmitEditing={searchYouTubeMusic}
        />
        <TouchableOpacity onPress={searchYouTubeMusic} disabled={loadingYTMusic}>
          {loadingYTMusic ? (
            <ActivityIndicator size="small" color={QuadrangularTheme.purple} />
          ) : (
            <Ionicons name="search" size={24} color={QuadrangularTheme.purple} />
          )}
        </TouchableOpacity>
      </View>

      {loadingYTMusic ? (
        <ActivityIndicator size="large" color={QuadrangularTheme.purple} style={styles.loader} />
      ) : ytMusicResults.length > 0 ? (
        <FlatList
          data={ytMusicResults}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.trackItem}
              onPress={() => importFromYouTubeMusic(item)}
              disabled={importing}
            >
              <View style={[styles.trackIcon, { backgroundColor: '#ff0000' }]}>
                <Ionicons name="logo-youtube" size={20} color="#fff" />
              </View>
              <View style={styles.trackInfo}>
                <Text style={styles.trackTitle} numberOfLines={1}>{item.title}</Text>
                <Text style={styles.trackArtist} numberOfLines={1}>{item.channel}</Text>
              </View>
              {importing ? (
                <ActivityIndicator size="small" color={QuadrangularTheme.purple} />
              ) : (
                <Ionicons name="add-circle" size={24} color={QuadrangularTheme.purple} />
              )}
            </TouchableOpacity>
          )}
        />
      ) : (
        <View style={styles.emptySection}>
          <Ionicons name="search" size={48} color={QuadrangularTheme.text.disabled} />
          <Text style={styles.emptyText}>Realiza una búsqueda</Text>
          <Text style={styles.emptySubtext}>Encuentra canciones de adoración en YouTube</Text>
        </View>
      )}
      <Text style={styles.helpText}>
        💡 La IA extraerá automáticamente el BPM y tono de la canción
      </Text>
    </View>
  );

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

      {/* Import Modal with 3 Tabs */}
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
              style={[styles.tab, activeTab === 'youtube' && styles.tabActive]}
              onPress={() => setActiveTab('youtube')}
            >
              <Ionicons
                name="logo-youtube"
                size={20}
                color={activeTab === 'youtube' ? QuadrangularTheme.purple : QuadrangularTheme.text.secondary}
              />
              <Text style={[styles.tabText, activeTab === 'youtube' && styles.tabTextActive]}>
                Pegar Enlace
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.tab, activeTab === 'spotify' && styles.tabActive]}
              onPress={() => setActiveTab('spotify')}
            >
              <Ionicons
                name="logo-spotify"
                size={20}
                color={activeTab === 'spotify' ? QuadrangularTheme.purple : QuadrangularTheme.text.secondary}
              />
              <Text style={[styles.tabText, activeTab === 'spotify' && styles.tabTextActive]}>
                Spotify
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.tab, activeTab === 'youtube-music' && styles.tabActive]}
              onPress={() => setActiveTab('youtube-music')}
            >
              <Ionicons
                name="musical-notes"
                size={20}
                color={activeTab === 'youtube-music' ? QuadrangularTheme.purple : QuadrangularTheme.text.secondary}
              />
              <Text style={[styles.tabText, activeTab === 'youtube-music' && styles.tabTextActive]}>
                YouTube Music
              </Text>
            </TouchableOpacity>
          </View>

          {/* Tab Content */}
          <ScrollView style={styles.tabContent}>
            {activeTab === 'youtube' && renderYouTubeTab()}
            {activeTab === 'spotify' && renderSpotifyTab()}
            {activeTab === 'youtube-music' && renderYouTubeMusicTab()}
          </ScrollView>
        </View>
      </Modal>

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
    height: 48,
    color: QuadrangularTheme.text.primary,
    fontSize: 14,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: QuadrangularTheme.background.secondary,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: QuadrangularTheme.background.card,
    paddingHorizontal: 12,
    marginBottom: 16,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    height: 48,
    color: QuadrangularTheme.text.primary,
    fontSize: 14,
  },
  importButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: QuadrangularTheme.purple,
    borderRadius: 12,
    paddingVertical: 14,
    gap: 8,
    marginBottom: 12,
  },
  importButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  helpText: {
    fontSize: 12,
    color: QuadrangularTheme.text.secondary,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  notConnectedTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: QuadrangularTheme.text.primary,
    marginTop: 16,
    textAlign: 'center',
  },
  notConnectedText: {
    fontSize: 14,
    color: QuadrangularTheme.text.secondary,
    marginTop: 8,
    textAlign: 'center',
    marginBottom: 24,
  },
  connectButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1DB954',
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
    gap: 8,
  },
  connectButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  searchSection: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: QuadrangularTheme.text.primary,
    marginBottom: 12,
  },
  resultsList: {
    flexGrow: 0,
    flexShrink: 1,
  },
  playlistsSection: {
    marginTop: 8,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 16,
  },
  backButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: QuadrangularTheme.purple,
  },
  playlistTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: QuadrangularTheme.text.primary,
    marginBottom: 4,
  },
  playlistSubtitle: {
    fontSize: 14,
    color: QuadrangularTheme.text.secondary,
    marginBottom: 16,
  },
  loader: {
    marginTop: 40,
  },
  trackItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: QuadrangularTheme.background.secondary,
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    gap: 12,
  },
  trackIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#1DB954',
    justifyContent: 'center',
    alignItems: 'center',
  },
  trackInfo: {
    flex: 1,
  },
  trackTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: QuadrangularTheme.text.primary,
    marginBottom: 2,
  },
  trackArtist: {
    fontSize: 12,
    color: QuadrangularTheme.text.secondary,
  },
  playlistCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: QuadrangularTheme.background.secondary,
    padding: 14,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: QuadrangularTheme.background.card,
  },
  playlistIcon: {
    width: 48,
    height: 48,
    borderRadius: 8,
    backgroundColor: '#1DB954',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  playlistInfo: {
    flex: 1,
  },
  playlistName: {
    fontSize: 15,
    fontWeight: '600',
    color: QuadrangularTheme.text.primary,
    marginBottom: 4,
  },
  playlistCount: {
    fontSize: 13,
    color: QuadrangularTheme.text.secondary,
  },
  emptySection: {
    alignItems: 'center',
    paddingVertical: 40,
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
  modalSongTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: QuadrangularTheme.purple,
    marginTop: 12,
    textAlign: 'center',
  },
  modalSubtitle: {
    fontSize: 14,
    color: QuadrangularTheme.text.secondary,
    marginTop: 8,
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