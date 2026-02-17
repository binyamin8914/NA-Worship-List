import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Modal,
  ActivityIndicator,
  Alert,
  TextInput,
  FlatList,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { QuadrangularTheme, Texts, BlockColors } from '../../constants/theme';
import { useAuth } from '../../contexts/AuthContext';
import { apiClient, Song } from '../../lib/api';

// List of musical keys for selection
const MUSICAL_KEYS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const KEY_DISPLAY = ['Do', 'Do#', 'Re', 'Re#', 'Mi', 'Fa', 'Fa#', 'Sol', 'Sol#', 'La', 'La#', 'Si'];

interface SetlistSong extends Song {
  customKey?: string | null; // Override key for this song in setlist
}

interface SetlistBlock {
  type: 'rapidas' | 'ofrenda' | 'lentas' | 'final';
  title: string;
  color: string;
  songs: SetlistSong[];
  maxSongs: number;
  blockKey?: string | null; // Block-level key
}

interface YouTubeVideo {
  id: string;
  title: string;
  channel: string;
  url: string;
}

interface SpotifyTrack {
  id: string;
  name: string;
  artists: { name: string }[];
  album: { name: string; images: { url: string }[] };
  preview_url: string | null;
  external_urls: { spotify: string };
}

type SuggestionTab = 'biblioteca' | 'spotify' | 'ytmusic';

// Spotify track interface
interface SpotifyTrack {
  id: string;
  name: string;
  artists: { name: string }[];
  album: { name: string; images: { url: string }[] };
  preview_url: string | null;
  external_urls: { spotify: string };
  duration_ms?: number;
}

export default function SetlistScreen() {
  const params = useLocalSearchParams();
  const router = useRouter();
  const { getIdToken } = useAuth();
  
  const [blocks, setBlocks] = useState<SetlistBlock[]>([]);
  const [loading, setLoading] = useState(true);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [currentBlock, setCurrentBlock] = useState<SetlistBlock | null>(null);
  
  // Suggestions state
  const [activeTab, setActiveTab] = useState<SuggestionTab>('ia');
  const [librarySongs, setLibrarySongs] = useState<Song[]>([]);
  const [spotifyConnected, setSpotifyConnected] = useState(false);
  const [spotifyPlaylists, setSpotifyPlaylists] = useState<any[]>([]);
  const [youtubeMusicConnected, setYoutubeMusicConnected] = useState(false);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [importing, setImporting] = useState(false);
  
  // Spotify playlist view state
  const [selectedPlaylist, setSelectedPlaylist] = useState<any | null>(null);
  const [playlistTracks, setPlaylistTracks] = useState<SpotifyTrack[]>([]);
  const [loadingPlaylistTracks, setLoadingPlaylistTracks] = useState(false);
  const [spotifySearchResults, setSpotifySearchResults] = useState<SpotifyTrack[]>([]);
  const [loadingSpotifySearch, setLoadingSpotifySearch] = useState(false);
  
  // AI Suggestions state
  const [aiSuggestions, setAiSuggestions] = useState<Song[]>([]);
  const [aiMessage, setAiMessage] = useState('');
  const [loadingAI, setLoadingAI] = useState(false);
  
  // Spotify AI state
  const [spotifyAISuggestions, setSpotifyAISuggestions] = useState<SpotifyTrack[]>([]);
  const [loadingSpotifyAI, setLoadingSpotifyAI] = useState(false);
  
  // YouTube Music state
  const [youtubeMusicResults, setYoutubeMusicResults] = useState<any[]>([]);
  const [loadingYouTubeMusic, setLoadingYouTubeMusic] = useState(false);
  const [youtubeMusicAISuggestions, setYoutubeMusicAISuggestions] = useState<any[]>([]);
  const [loadingYouTubeMusicAI, setLoadingYouTubeMusicAI] = useState(false);
  
  // Semantic Search state
  const [themeSearchQuery, setThemeSearchQuery] = useState('');
  const [themeSearchResults, setThemeSearchResults] = useState<Song[]>([]);
  const [loadingThemeSearch, setLoadingThemeSearch] = useState(false);
  
  // Save modal state
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [listName, setListName] = useState('');
  const [saving, setSaving] = useState(false);

  // Key selector modal state
  const [showKeySelector, setShowKeySelector] = useState(false);
  const [keySelectionTarget, setKeySelectionTarget] = useState<{
    type: 'block' | 'song';
    blockType: string;
    songIndex?: number;
  } | null>(null);

  useEffect(() => {
    initializeBlocks();
  }, []);

  const initializeBlocks = () => {
    const newBlocks: SetlistBlock[] = [];

    if (params.fastSongs) {
      newBlocks.push({
        type: 'rapidas',
        title: Texts.blocks.rapidas,
        color: BlockColors.rapidas,
        songs: [],
        maxSongs: parseInt(params.fastSongs as string),
        blockKey: null,
      });
    }

    if (params.offering && parseInt(params.offering as string) > 0) {
      newBlocks.push({
        type: 'ofrenda',
        title: Texts.blocks.ofrenda,
        color: BlockColors.ofrenda,
        songs: [],
        maxSongs: 1,
        blockKey: null,
      });
    }

    if (params.slowSongs) {
      newBlocks.push({
        type: 'lentas',
        title: Texts.blocks.lentas,
        color: BlockColors.lentas,
        songs: [],
        maxSongs: parseInt(params.slowSongs as string),
        blockKey: null,
      });
    }

    if (params.postPreaching === 'true' || params.postPreaching === true) {
      newBlocks.push({
        type: 'postPreaching',
        title: 'Post Predicación',
        color: QuadrangularTheme.blue,
        songs: [],
        maxSongs: 2,
        blockKey: null,
      });
    }

    if (params.closingSong === 'true' || params.closingSong === true) {
      newBlocks.push({
        type: 'final',
        title: Texts.blocks.final,
        color: BlockColors.final,
        songs: [],
        maxSongs: 1,
        blockKey: null,
      });
    }

    if (params.others === 'true' || params.others === true) {
      const othersTitle = params.othersReason ? `Otros (${params.othersReason})` : 'Otros';
      newBlocks.push({
        type: 'others',
        title: othersTitle,
        color: QuadrangularTheme.yellow,
        songs: [],
        maxSongs: 3,
        blockKey: null,
      });
    }

    setBlocks(newBlocks);
    setLoading(false);
  };

  const handleAddSong = async (block: SetlistBlock) => {
    setCurrentBlock(block);
    setShowSuggestions(true);
    setActiveTab('biblioteca');
    setSearchQuery('');
    setAiSuggestions([]);
    setAiMessage('');
    loadLibrarySongs(block);
    checkSpotifyStatus();
    checkYouTubeMusicStatus();
    // Don't auto-load AI suggestions - user will click button instead
  };

  const loadAISuggestions = async (block: SetlistBlock) => {
    setLoadingAI(true);
    setAiMessage('');
    setAiSuggestions([]);
    
    try {
      const token = await getIdToken();
      if (token) {
        apiClient.setToken(token);
        
        // Get IDs of songs already in setlist
        const existingSongIds = blocks.flatMap(b => b.songs.map(s => s.id));
        
        const response = await apiClient.getAISuggestions({
          theme: params.theme as string || 'adoración',
          block_type: block.type,
          existing_songs: existingSongIds,
        });
        
        setAiSuggestions(response.suggestions || []);
        setAiMessage(response.ai_message || '');
      }
    } catch (error: any) {
      console.error('AI suggestions error:', error);
      setAiMessage('No se pudieron cargar las sugerencias de IA');
    } finally {
      setLoadingAI(false);
    }
  };

  const loadLibrarySongs = async (block: SetlistBlock) => {
    setLoadingSuggestions(true);
    try {
      const token = await getIdToken();
      if (token) {
        apiClient.setToken(token);
        
        let moodFilter = '';
        if (block.type === 'rapidas') {
          moodFilter = 'Fast/High-Energy';
        } else if (block.type === 'lentas') {
          moodFilter = 'Slow/Intimate';
        }

        const response = await apiClient.getSongs();
        let filteredSongs = response.songs;
        
        if (moodFilter) {
          filteredSongs = filteredSongs.filter(
            (song: Song) => song.metadata?.mood === moodFilter
          );
        }

        setLibrarySongs(filteredSongs);
      }
    } catch (error: any) {
      console.error('Error cargando biblioteca:', error);
      setLibrarySongs([]);
    } finally {
      setLoadingSuggestions(false);
    }
  };

  // Semantic Search function
  const handleThemeSearch = async () => {
    if (!themeSearchQuery.trim()) return;
    
    setLoadingThemeSearch(true);
    setThemeSearchResults([]);
    
    try {
      const token = await getIdToken();
      if (token) {
        apiClient.setToken(token);
        const response = await apiClient.searchByTheme(themeSearchQuery);
        setThemeSearchResults(response.songs || []);
      }
    } catch (error: any) {
      console.error('Theme search error:', error);
      Alert.alert('Error', 'No se pudo realizar la búsqueda temática');
    } finally {
      setLoadingThemeSearch(false);
    }
  };

  // Spotify functions
  const loadPlaylistTracks = async (playlist: any) => {
    setSelectedPlaylist(playlist);
    setLoadingPlaylistTracks(true);
    setPlaylistTracks([]);
    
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
      setLoadingPlaylistTracks(false);
    }
  };

  const searchSpotifyCatalog = async () => {
    if (!searchQuery.trim()) return;
    
    setLoadingSpotifySearch(true);
    setSpotifySearchResults([]);
    
    try {
      const token = await getIdToken();
      if (token) {
        apiClient.setToken(token);
        const response = await apiClient.searchSpotify(searchQuery, 20);
        setSpotifySearchResults(response.tracks || []);
      }
    } catch (error: any) {
      console.error('Spotify search error:', error);
      Alert.alert('Error', 'No se pudo buscar en Spotify');
    } finally {
      setLoadingSpotifySearch(false);
    }
  };

  const getSpotifyAISuggestions = async () => {
    setLoadingSpotifyAI(true);
    setSpotifyAISuggestions([]);
    
    try {
      const token = await getIdToken();
      if (token) {
        apiClient.setToken(token);
        // Search for Christian worship songs based on theme
        const theme = params.theme as string || 'adoración';
        const searchTerms = [
          `${theme} cristiana`,
          `${theme} alabanza`,
          `${theme} worship español`,
        ];
        
        // Try each search term and combine results
        const allTracks: SpotifyTrack[] = [];
        for (const term of searchTerms) {
          try {
            const response = await apiClient.searchSpotify(term, 5);
            if (response.tracks) {
              allTracks.push(...response.tracks);
            }
          } catch (e) {
            // Continue with other search terms
          }
        }
        
        // Remove duplicates and limit to 5
        const uniqueTracks = allTracks
          .filter((track, index, self) => 
            index === self.findIndex(t => t.id === track.id)
          )
          .slice(0, 5);
        
        setSpotifyAISuggestions(uniqueTracks);
      }
    } catch (error: any) {
      console.error('Spotify AI error:', error);
      Alert.alert('Error', 'No se pudieron cargar sugerencias de Spotify');
    } finally {
      setLoadingSpotifyAI(false);
    }
  };

  const handleSpotifyTrackSelect = async (track: SpotifyTrack) => {
    // Create a song object from Spotify track
    const spotifySong: Song = {
      id: `spotify_${track.id}`,
      user_id: '',
      youtube_url: '',
      metadata: {
        title: track.name,
        artist: track.artists.map(a => a.name).join(', '),
        bpm: null,
        key: null,
        mood: null,
        theme: null,
      },
      created_at: new Date().toISOString(),
    };
    
    handleSelectSong(spotifySong);
    Alert.alert('Agregado', `"${track.name}" agregado al bloque`);
  };

  const checkSpotifyStatus = async () => {
    try {
      const token = await getIdToken();
      if (token) {
        apiClient.setToken(token);
        const response = await apiClient.getSpotifyStatus();
        setSpotifyConnected(response.connected);
        
        if (response.connected) {
          loadSpotifyPlaylists();
        }
      }
    } catch (error) {
      setSpotifyConnected(false);
    }
  };

  const checkYouTubeMusicStatus = async () => {
    try {
      const token = await getIdToken();
      if (token) {
        apiClient.setToken(token);
        // For now, we'll assume YouTube Music is not connected
        // This can be updated when YouTube Music OAuth is implemented
        setYoutubeMusicConnected(false);
      }
    } catch (error) {
      setYoutubeMusicConnected(false);
    }
  };

  const searchYouTubeMusic = async () => {
    if (!searchQuery.trim()) return;
    
    setLoadingYouTubeMusic(true);
    setYoutubeMusicResults([]);
    
    try {
      const token = await getIdToken();
      if (token) {
        apiClient.setToken(token);
        // Use YouTube search for now (can be updated for YouTube Music specific search)
        const response = await apiClient.searchYouTube(searchQuery);
        setYoutubeMusicResults(response.videos || []);
      }
    } catch (error: any) {
      console.error('YouTube Music search error:', error);
      Alert.alert('Error', 'No se pudo buscar en YouTube Music');
    } finally {
      setLoadingYouTubeMusic(false);
    }
  };

  const getYouTubeMusicAISuggestions = async () => {
    setLoadingYouTubeMusicAI(true);
    setYoutubeMusicAISuggestions([]);
    
    try {
      const token = await getIdToken();
      if (token) {
        apiClient.setToken(token);
        const theme = params.theme as string || 'adoración';
        const searchTerms = [
          `${theme} cristiana música`,
          `${theme} alabanza`,
          `${theme} worship español`,
        ];
        
        // Try each search term and combine results
        const allVideos: any[] = [];
        for (const term of searchTerms) {
          try {
            const response = await apiClient.searchYouTube(term);
            if (response.videos) {
              allVideos.push(...response.videos.slice(0, 2));
            }
          } catch (e) {
            // Continue with other search terms
          }
        }
        
        // Remove duplicates and limit to 5
        const uniqueVideos = allVideos
          .filter((video, index, self) => 
            index === self.findIndex(v => v.id === video.id)
          )
          .slice(0, 5);
        
        setYoutubeMusicAISuggestions(uniqueVideos);
      }
    } catch (error: any) {
      console.error('YouTube Music AI error:', error);
      Alert.alert('Error', 'No se pudieron cargar sugerencias de YouTube Music');
    } finally {
      setLoadingYouTubeMusicAI(false);
    }
  };

  const handleYouTubeMusicSelect = async (video: any) => {
    setImporting(true);
    try {
      const token = await getIdToken();
      if (token) {
        apiClient.setToken(token);
        const response = await apiClient.importSong(video.url);
        
        if (response.song) {
          handleSelectSong(response.song);
          Alert.alert('Éxito', `"${video.title}" importada y agregada al bloque`);
        }
      }
    } catch (error: any) {
      console.error('Import error:', error);
      Alert.alert('Error', 'No se pudo importar la canción');
    } finally {
      setImporting(false);
    }
  };

  const loadSpotifyPlaylists = async () => {
    try {
      const token = await getIdToken();
      if (token) {
        apiClient.setToken(token);
        const response = await apiClient.getSpotifyPlaylists();
        setSpotifyPlaylists(response.playlists || []);
      }
    } catch (error) {
      console.error('Error cargando playlists:', error);
    }
  };

  const handleSearchYouTube = async () => {
    if (!searchQuery.trim()) return;
    
    setLoadingSuggestions(true);
    try {
      const token = await getIdToken();
      if (token) {
        apiClient.setToken(token);
        const response = await apiClient.searchYouTube(searchQuery, 15);
        setYoutubeResults(response.videos || []);
      }
    } catch (error: any) {
      Alert.alert('Error', 'No se pudo buscar en YouTube');
      setYoutubeResults([]);
    } finally {
      setLoadingSuggestions(false);
    }
  };

  const handleImportFromYouTube = async (video: YouTubeVideo) => {
    setImporting(true);
    try {
      const token = await getIdToken();
      if (token) {
        apiClient.setToken(token);
        const response = await apiClient.importSong(video.url);
        
        if (response.song) {
          handleSelectSong(response.song);
          Alert.alert('Éxito', `"${video.title}" importado y agregado`);
        }
      }
    } catch (error: any) {
      Alert.alert('Error', 'No se pudo importar la canción');
    } finally {
      setImporting(false);
    }
  };

  const handleSelectSong = (song: Song) => {
    if (!currentBlock) return;

    const setlistSong: SetlistSong = {
      ...song,
      customKey: null, // No custom key initially
    };

    const updatedBlocks = blocks.map((block) => {
      if (block.type === currentBlock.type && block.songs.length < block.maxSongs) {
        return {
          ...block,
          songs: [...block.songs, setlistSong],
        };
      }
      return block;
    });

    setBlocks(updatedBlocks);
    setShowSuggestions(false);
    setCurrentBlock(null);
  };

  const handleRemoveSong = (blockType: string, songIndex: number) => {
    const updatedBlocks = blocks.map((block) => {
      if (block.type === blockType) {
        return {
          ...block,
          songs: block.songs.filter((_, index) => index !== songIndex),
        };
      }
      return block;
    });

    setBlocks(updatedBlocks);
  };

  // Key management functions
  const openBlockKeySelector = (blockType: string) => {
    setKeySelectionTarget({ type: 'block', blockType });
    setShowKeySelector(true);
  };

  const openSongKeySelector = (blockType: string, songIndex: number) => {
    setKeySelectionTarget({ type: 'song', blockType, songIndex });
    setShowKeySelector(true);
  };

  const handleKeySelect = (key: string | null) => {
    if (!keySelectionTarget) return;

    const updatedBlocks = blocks.map((block) => {
      if (block.type === keySelectionTarget.blockType) {
        if (keySelectionTarget.type === 'block') {
          return { ...block, blockKey: key };
        } else if (keySelectionTarget.type === 'song' && keySelectionTarget.songIndex !== undefined) {
          const updatedSongs = [...block.songs];
          updatedSongs[keySelectionTarget.songIndex] = {
            ...updatedSongs[keySelectionTarget.songIndex],
            customKey: key,
          };
          return { ...block, songs: updatedSongs };
        }
      }
      return block;
    });

    setBlocks(updatedBlocks);
    setShowKeySelector(false);
    setKeySelectionTarget(null);
  };

  const getDisplayKey = (key: string): string => {
    const index = MUSICAL_KEYS.indexOf(key);
    if (index !== -1) {
      return `${KEY_DISPLAY[index]}/${key}`;
    }
    return key;
  };

  const getTotalSongs = () => {
    return blocks.reduce((total, block) => total + block.songs.length, 0);
  };

  const getMaxSongs = () => {
    return blocks.reduce((total, block) => total + block.maxSongs, 0);
  };

  const isListComplete = () => {
    return blocks.every((block) => block.songs.length === block.maxSongs);
  };

  const handleSaveList = () => {
    if (getTotalSongs() === 0) {
      Alert.alert('Error', 'Agrega al menos una canción a la lista');
      return;
    }
    setShowSaveModal(true);
  };

  const handleConfirmSave = async () => {
    if (!listName.trim()) {
      Alert.alert('Error', 'Por favor ingresa un nombre para la lista');
      return;
    }

    setSaving(true);
    try {
      const token = await getIdToken();
      if (token) {
        apiClient.setToken(token);
        
        // Include blockKey and customKey for each song
        const setlistData = {
          name: listName,
          theme: params.theme as string || '',
          blocks: blocks.map((b) => ({
            type: b.type,
            blockKey: b.blockKey || null,
            songs: b.songs.map((s) => ({
              id: s.id,
              customKey: s.customKey || null,
            })),
          })),
        };
        
        const response = await apiClient.saveSetlist(setlistData);
        
        if (response.success) {
          Alert.alert(
            'Éxito',
            `Lista "${listName}" guardada correctamente`,
            [
              {
                text: 'OK',
                onPress: () => router.replace('/(tabs)/planner'),
              },
            ]
          );
          setShowSaveModal(false);
        } else {
          Alert.alert('Error', 'No se pudo guardar la lista');
        }
      }
    } catch (error: any) {
      Alert.alert('Error', error.message || 'No se pudo guardar la lista');
    } finally {
      setSaving(false);
    }
  };

  const renderBlock = (block: SetlistBlock) => (
    <View key={block.type} style={styles.blockContainer}>
      <View style={[styles.blockHeader, { backgroundColor: block.color }]}>
        <View style={styles.blockHeaderLeft}>
          <Text style={styles.blockTitle}>{block.title}</Text>
          {/* Block Key Selector */}
          <TouchableOpacity
            style={styles.blockKeyButton}
            onPress={() => openBlockKeySelector(block.type)}
          >
            <Ionicons name="musical-note" size={14} color="#fff" />
            <Text style={styles.blockKeyText}>
              {block.blockKey ? getDisplayKey(block.blockKey) : 'Tono'}
            </Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.blockCount}>
          {block.songs.length}/{block.maxSongs}
        </Text>
      </View>

      <View style={styles.blockContent}>
        {block.songs.map((song, index) => {
          const originalKey = song.metadata?.key;
          const customKey = song.customKey;
          const effectiveKey = customKey || block.blockKey || originalKey;
          
          return (
            <View key={index} style={styles.songCard}>
              <View style={styles.songCardHeader}>
                <Ionicons name="musical-note" size={20} color={block.color} />
                <View style={styles.songCardInfo}>
                  <Text style={styles.songCardTitle} numberOfLines={1}>
                    {song.metadata?.title || 'Sin título'}
                  </Text>
                  {song.metadata?.artist && (
                    <Text style={styles.songCardArtist} numberOfLines={1}>
                      {song.metadata.artist}
                    </Text>
                  )}
                </View>
                <TouchableOpacity
                  style={styles.removeSongButton}
                  onPress={() => handleRemoveSong(block.type, index)}
                >
                  <Ionicons name="close-circle" size={22} color={QuadrangularTheme.error} />
                </TouchableOpacity>
              </View>

              <View style={styles.songMetadata}>
                {/* Key display with custom key option */}
                <TouchableOpacity
                  style={[styles.metadataBadge, { backgroundColor: customKey ? QuadrangularTheme.purple : block.color }]}
                  onPress={() => openSongKeySelector(block.type, index)}
                >
                  <Text style={[styles.metadataText, { color: '#fff' }]}>
                    {customKey 
                      ? `🎵 ${getDisplayKey(customKey)}`
                      : effectiveKey 
                        ? getDisplayKey(effectiveKey)
                        : 'Tono'}
                  </Text>
                </TouchableOpacity>
                
                {/* Show original key if different */}
                {originalKey && customKey && originalKey !== customKey && (
                  <View style={[styles.metadataBadge, { backgroundColor: QuadrangularTheme.background.card }]}>
                    <Text style={styles.metadataText}>Original: {originalKey}</Text>
                  </View>
                )}
                
                {song.metadata?.bpm && (
                  <View style={styles.metadataBadge}>
                    <Text style={styles.metadataText}>{song.metadata.bpm} BPM</Text>
                  </View>
                )}
              </View>
            </View>
          );
        })}

        {block.songs.length < block.maxSongs && (
          <TouchableOpacity
            style={[styles.addSongButton, { borderColor: block.color }]}
            onPress={() => handleAddSong(block)}
          >
            <Ionicons name="add-circle" size={28} color={block.color} />
            <Text style={[styles.addSongText, { color: block.color }]}>
              Agregar Canción
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );

  const renderTabButton = (tab: SuggestionTab, label: string, icon: string) => (
    <TouchableOpacity
      style={[
        styles.tabButton,
        activeTab === tab && styles.tabButtonActive,
        activeTab === tab && { borderBottomColor: currentBlock?.color || QuadrangularTheme.purple },
      ]}
      onPress={() => setActiveTab(tab)}
    >
      <Ionicons
        name={icon as any}
        size={18}
        color={activeTab === tab ? (currentBlock?.color || QuadrangularTheme.purple) : QuadrangularTheme.text.secondary}
      />
      <Text
        style={[
          styles.tabButtonText,
          activeTab === tab && { color: currentBlock?.color || QuadrangularTheme.purple },
        ]}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );

  const renderAITab = () => (
    <ScrollView contentContainerStyle={styles.tabContent}>
      {/* AI Header */}
      <View style={styles.aiHeader}>
        <View style={styles.aiIconContainer}>
          <Ionicons name="sparkles" size={32} color="#fff" />
        </View>
        <View style={styles.aiHeaderInfo}>
          <Text style={styles.aiHeaderTitle}>Sugerencias con IA</Text>
          <Text style={styles.aiHeaderSubtitle}>
            Basado en tu biblioteca y las canciones del listado actual
          </Text>
        </View>
      </View>

      {/* Feedback Message */}
      <View style={styles.aiFeedbackBanner}>
        <Ionicons name="bulb-outline" size={18} color={QuadrangularTheme.yellow} />
        <Text style={styles.aiFeedbackText}>
          Mientras más canciones agregues a tu biblioteca, mejores serán mis sugerencias
        </Text>
      </View>

      {/* Refresh button */}
      {!loadingAI && (
        <TouchableOpacity
          style={[styles.aiRefreshButton, { backgroundColor: currentBlock?.color || QuadrangularTheme.purple }]}
          onPress={() => currentBlock && loadAISuggestions(currentBlock)}
        >
          <Ionicons name="refresh" size={18} color="#fff" />
          <Text style={styles.aiRefreshButtonText}>Generar Nuevas Sugerencias</Text>
        </TouchableOpacity>
      )}

      {loadingAI ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={QuadrangularTheme.purple} />
          <Text style={styles.loadingText}>Gemini está analizando tu biblioteca...</Text>
        </View>
      ) : aiSuggestions.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="sparkles-outline" size={48} color={QuadrangularTheme.text.disabled} />
          <Text style={styles.emptyText}>Sin sugerencias aún</Text>
          <Text style={styles.emptySubtext}>
            {aiMessage || 'Presiona "Generar Sugerencias" o importa más canciones a tu biblioteca'}
          </Text>
        </View>
      ) : (
        <>
          {aiMessage && (
            <View style={styles.aiMessageContainer}>
              <Ionicons name="chatbubble-ellipses" size={16} color={QuadrangularTheme.purple} />
              <Text style={styles.aiMessageText}>{aiMessage}</Text>
            </View>
          )}
          
          {aiSuggestions.map((song, index) => (
            <TouchableOpacity
              key={index}
              style={styles.aiSongItem}
              onPress={() => handleSelectSong(song)}
            >
              <View style={[styles.aiRankBadge, { backgroundColor: currentBlock?.color || QuadrangularTheme.purple }]}>
                <Text style={styles.aiRankText}>#{index + 1}</Text>
              </View>
              <View style={styles.songItemInfo}>
                <Text style={styles.songItemTitle} numberOfLines={1}>{song.metadata?.title || 'Sin título'}</Text>
                <Text style={styles.songItemArtist} numberOfLines={1}>
                  {song.metadata?.artist || 'Artista desconocido'}
                </Text>
                <View style={styles.aiSongMeta}>
                  {song.metadata.bpm && (
                    <Text style={styles.aiSongMetaText}>{song.metadata.bpm} BPM</Text>
                  )}
                  {song.metadata.key && (
                    <Text style={styles.aiSongMetaText}>• {song.metadata.key}</Text>
                  )}
                  {song.metadata.theme && (
                    <Text style={styles.aiSongMetaText}>• {song.metadata.theme}</Text>
                  )}
                </View>
              </View>
              <Ionicons name="add-circle" size={28} color={currentBlock?.color} />
            </TouchableOpacity>
          ))}
        </>
      )}
    </ScrollView>
  );

  // State for YouTube AI suggestions
  const [youtubeAISuggestions, setYoutubeAISuggestions] = useState<YouTubeVideo[]>([]);
  const [loadingYoutubeAI, setLoadingYoutubeAI] = useState(false);
  const [youtubeAIMessage, setYoutubeAIMessage] = useState('');

  const handleYouTubeAISuggest = async () => {
    setLoadingYoutubeAI(true);
    setYoutubeAIMessage('');
    try {
      const existingTitles = blocks.flatMap(b => b.songs.map(s => s.metadata?.title || ''));
      
      const response = await apiClient.getYouTubeAISuggestions({
        theme: params.theme as string || 'adoración',
        block_type: currentBlock?.type || 'rapidas',
        existing_titles: existingTitles,
      });
      
      setYoutubeAISuggestions(response.suggestions || []);
      setYoutubeAIMessage(response.ai_message || '');
    } catch (error: any) {
      console.error('YouTube AI suggestions error:', error);
      setYoutubeAIMessage('No se pudieron cargar sugerencias');
    } finally {
      setLoadingYoutubeAI(false);
    }
  };

  const renderLibraryTab = () => (
    <View style={styles.tabContentContainer}>
      {/* Search bar with AI suggestion button */}
      <View style={styles.searchRow}>
        <View style={styles.searchContainer}>
          <Ionicons name="library" size={20} color={QuadrangularTheme.purple} />
          <TextInput
            style={styles.searchInput}
            placeholder="Buscar en biblioteca..."
            placeholderTextColor={QuadrangularTheme.text.disabled}
            value={searchQuery}
            onChangeText={setSearchQuery}
            returnKeyType="search"
          />
          <TouchableOpacity onPress={() => {/* search handled by filter below */}}>
            <Ionicons name="search" size={22} color={QuadrangularTheme.purple} />
          </TouchableOpacity>
        </View>
        
        {/* AI Suggest Button */}
        <TouchableOpacity
          style={[styles.aiSuggestButton, { backgroundColor: currentBlock?.color || QuadrangularTheme.purple }]}
          onPress={() => currentBlock && loadAISuggestions(currentBlock)}
          disabled={loadingAI}
        >
          {loadingAI ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Ionicons name="sparkles" size={20} color="#fff" />
          )}
        </TouchableOpacity>
      </View>

      {/* Motivational message */}
      <Text style={styles.motivationalText}>
        💡 Mientras más canciones agregues, mejores sugerencias te dará la IA
      </Text>

      <ScrollView contentContainerStyle={styles.tabContent}>
        {/* AI Suggestions Section */}
        {aiSuggestions.length > 0 && (
          <View style={styles.aiSuggestionsSection}>
            <View style={styles.aiSectionHeader}>
              <Ionicons name="sparkles" size={16} color={QuadrangularTheme.purple} />
              <Text style={styles.aiSectionTitle}>Sugerencias IA</Text>
            </View>
            {aiMessage && (
              <Text style={styles.aiSectionMessage}>{aiMessage}</Text>
            )}
            {aiSuggestions.map((song) => {
              const isAlreadyInSetlist = blocks.some(b => 
                b.songs.some(s => s.id === song.id)
              );
              
              return (
                <TouchableOpacity
                  key={song.id}
                  style={[styles.songItem, styles.aiSongItemHighlight]}
                  onPress={() => handleSelectSong(song)}
                  disabled={isAlreadyInSetlist}
                >
                  <Ionicons 
                    name={isAlreadyInSetlist ? "checkmark-circle" : "sparkles"} 
                    size={24} 
                    color={isAlreadyInSetlist ? QuadrangularTheme.text.disabled : QuadrangularTheme.purple} 
                  />
                  <View style={styles.songItemInfo}>
                    <Text style={[styles.songItemTitle, isAlreadyInSetlist && styles.disabledText]} numberOfLines={1}>
                      {song.metadata.title}
                    </Text>
                    <Text style={[styles.songItemArtist, isAlreadyInSetlist && styles.disabledText]} numberOfLines={1}>
                      {song.metadata.artist || 'Artista desconocido'}
                    </Text>
                  </View>
                  <Ionicons 
                    name={isAlreadyInSetlist ? "checkmark-circle" : "add-circle"} 
                    size={28} 
                    color={isAlreadyInSetlist ? QuadrangularTheme.text.disabled : currentBlock?.color} 
                  />
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {/* Library Songs Section */}
        {loadingSuggestions ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={QuadrangularTheme.purple} />
            <Text style={styles.loadingText}>Cargando biblioteca...</Text>
          </View>
        ) : (
          <>
            {librarySongs.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Ionicons name="library-outline" size={48} color={QuadrangularTheme.text.disabled} />
                <Text style={styles.emptyText}>Biblioteca vacía</Text>
                <Text style={styles.emptySubtext}>Importa canciones desde YouTube o Spotify</Text>
              </View>
            ) : (
              <>
                {aiSuggestions.length > 0 && (
                  <View style={styles.sectionDivider}>
                    <Text style={styles.sectionTitle}>Todas las canciones</Text>
                  </View>
                )}
                {librarySongs
                  .filter(song => 
                    searchQuery.trim() === '' || 
                    song.metadata.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                    (song.metadata.artist && song.metadata.artist.toLowerCase().includes(searchQuery.toLowerCase()))
                  )
                  .map((song, index) => {
                    const isAlreadyInSetlist = blocks.some(b => 
                      b.songs.some(s => s.id === song.id)
                    );
                    
                    return (
                      <TouchableOpacity
                        key={index}
                        style={styles.songItem}
                        onPress={() => handleSelectSong(song)}
                        disabled={isAlreadyInSetlist}
                      >
                        <Ionicons 
                          name={isAlreadyInSetlist ? "checkmark-circle" : "musical-note"} 
                          size={24} 
                          color={isAlreadyInSetlist ? QuadrangularTheme.text.disabled : currentBlock?.color} 
                        />
                        <View style={styles.songItemInfo}>
                          <Text style={[styles.songItemTitle, isAlreadyInSetlist && styles.disabledText]} numberOfLines={1}>
                            {song.metadata.title}
                          </Text>
                          <Text style={[styles.songItemArtist, isAlreadyInSetlist && styles.disabledText]} numberOfLines={1}>
                            {song.metadata.artist || 'Artista desconocido'}
                          </Text>
                        </View>
                        <Ionicons 
                          name={isAlreadyInSetlist ? "checkmark-circle" : "add-circle"} 
                          size={28} 
                          color={isAlreadyInSetlist ? QuadrangularTheme.text.disabled : currentBlock?.color} 
                        />
                      </TouchableOpacity>
                    );
                  })}
              </>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );

  const renderYouTubeTab = () => (
    <View style={styles.tabContentContainer}>
      {/* Search bar with AI suggestion button */}
      <View style={styles.searchRow}>
        <View style={styles.searchContainer}>
          <Ionicons name="play-circle" size={20} color="#ff0000" />
          <TextInput
            style={styles.searchInput}
            placeholder="Buscar en YouTube..."
            placeholderTextColor={QuadrangularTheme.text.disabled}
            value={searchQuery}
            onChangeText={setSearchQuery}
            onSubmitEditing={handleSearchYouTube}
            returnKeyType="search"
          />
          <TouchableOpacity onPress={handleSearchYouTube} disabled={loadingSuggestions}>
            {loadingSuggestions ? (
              <ActivityIndicator size="small" color={QuadrangularTheme.purple} />
            ) : (
              <Ionicons name="search" size={22} color={QuadrangularTheme.purple} />
            )}
          </TouchableOpacity>
        </View>
        
        {/* AI Suggest Button */}
        <TouchableOpacity
          style={[styles.aiSuggestButton, { backgroundColor: currentBlock?.color || QuadrangularTheme.purple }]}
          onPress={handleYouTubeAISuggest}
          disabled={loadingYoutubeAI}
        >
          {loadingYoutubeAI ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Ionicons name="sparkles" size={20} color="#fff" />
          )}
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.tabContent}>
        {/* AI Suggestions Section */}
        {youtubeAISuggestions.length > 0 && (
          <View style={styles.aiSuggestionsSection}>
            <View style={styles.aiSectionHeader}>
              <Ionicons name="sparkles" size={16} color={QuadrangularTheme.purple} />
              <Text style={styles.aiSectionTitle}>Sugerencias IA</Text>
            </View>
            {youtubeAIMessage && (
              <Text style={styles.aiSectionMessage}>{youtubeAIMessage}</Text>
            )}
            {youtubeAISuggestions.map((video) => (
              <TouchableOpacity
                key={video.id}
                style={[styles.songItem, styles.aiSongItemHighlight]}
                onPress={() => handleImportFromYouTube(video)}
                disabled={importing}
              >
                <View style={[styles.aiIndicator, { backgroundColor: currentBlock?.color }]}>
                  <Ionicons name="sparkles" size={12} color="#fff" />
                </View>
                <View style={styles.songItemInfo}>
                  <Text style={styles.songItemTitle} numberOfLines={1}>{video.title}</Text>
                  <Text style={styles.songItemArtist} numberOfLines={1}>{video.channel}</Text>
                </View>
                {importing ? (
                  <ActivityIndicator size="small" color={QuadrangularTheme.purple} />
                ) : (
                  <Ionicons name="download-outline" size={22} color={currentBlock?.color} />
                )}
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Search Results */}
        {youtubeResults.length === 0 && youtubeAISuggestions.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="videocam-outline" size={48} color={QuadrangularTheme.text.disabled} />
            <Text style={styles.emptyText}>Busca o sugiere canciones</Text>
            <Text style={styles.emptySubtext}>
              Usa el buscador o presiona ✨ para sugerencias con IA
            </Text>
          </View>
        ) : youtubeResults.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>Resultados de búsqueda</Text>
            {youtubeResults.map((video) => (
              <TouchableOpacity
                key={video.id}
                style={styles.songItem}
                onPress={() => handleImportFromYouTube(video)}
                disabled={importing}
              >
                <Ionicons name="play-circle" size={24} color="#ff0000" />
                <View style={styles.songItemInfo}>
                  <Text style={styles.songItemTitle} numberOfLines={1}>{video.title}</Text>
                  <Text style={styles.songItemArtist} numberOfLines={1}>{video.channel}</Text>
                </View>
                {importing ? (
                  <ActivityIndicator size="small" color={QuadrangularTheme.purple} />
                ) : (
                  <Ionicons name="download-outline" size={22} color={currentBlock?.color} />
                )}
              </TouchableOpacity>
            ))}
          </>
        )}
      </ScrollView>
    </View>
  );

  const renderSpotifyTab = () => (
    <View style={styles.tabContentContainer}>
      {/* Search Bar for Spotify with AI button */}
      <View style={styles.searchRow}>
        <View style={styles.searchContainer}>
          <Ionicons name="musical-notes" size={18} color="#1DB954" />
          <TextInput
            style={styles.searchInput}
            placeholder="Buscar en catálogo de Spotify..."
            placeholderTextColor={QuadrangularTheme.text.disabled}
            value={searchQuery}
            onChangeText={setSearchQuery}
            onSubmitEditing={searchSpotifyCatalog}
            returnKeyType="search"
          />
          <TouchableOpacity onPress={searchSpotifyCatalog} disabled={loadingSpotifySearch}>
            {loadingSpotifySearch ? (
              <ActivityIndicator size="small" color="#1DB954" />
            ) : (
              <Ionicons name="search" size={22} color="#1DB954" />
            )}
          </TouchableOpacity>
        </View>
        
        {/* AI Suggest Button */}
        <TouchableOpacity
          style={[styles.aiSuggestButton, { backgroundColor: '#1DB954' }]}
          onPress={getSpotifyAISuggestions}
          disabled={loadingSpotifyAI}
        >
          {loadingSpotifyAI ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Ionicons name="sparkles" size={20} color="#fff" />
          )}
        </TouchableOpacity>
      </View>

      {/* Note about Christian music */}
      <Text style={styles.motivationalText}>
        🎵 La IA sugiere solo canciones cristianas basadas en el tema del culto
      </Text>

      <ScrollView contentContainerStyle={styles.tabContent}>
        {/* AI Suggestions Section */}
        {spotifyAISuggestions.length > 0 && (
          <View style={styles.spotifySection}>
            <View style={styles.spotifySectionHeader}>
              <Ionicons name="sparkles" size={16} color={QuadrangularTheme.purple} />
              <Text style={styles.spotifySectionTitle}>Sugerencias IA desde Spotify</Text>
            </View>
            {spotifyAISuggestions.map((track) => (
              <TouchableOpacity
                key={track.id}
                style={[styles.songItem, styles.aiSongItemHighlight]}
                onPress={() => handleSpotifyTrackSelect(track)}
              >
                <Ionicons name="sparkles" size={22} color={QuadrangularTheme.purple} />
                <View style={styles.songItemInfo}>
                  <Text style={styles.songItemTitle} numberOfLines={1}>{track.name}</Text>
                  <Text style={styles.songItemArtist} numberOfLines={1}>
                    {track.artists.map(a => a.name).join(', ')}
                  </Text>
                </View>
                <Ionicons name="add-circle" size={24} color={currentBlock?.color} />
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Search Results from Spotify */}
        {spotifySearchResults.length > 0 && (
          <View style={styles.spotifySection}>
            <View style={styles.spotifySectionHeader}>
              <Ionicons name="search" size={16} color="#1DB954" />
              <Text style={styles.spotifySectionTitle}>Resultados de búsqueda</Text>
            </View>
            {spotifySearchResults.map((track) => (
              <TouchableOpacity
                key={track.id}
                style={styles.songItem}
                onPress={() => handleSpotifyTrackSelect(track)}
              >
                <Ionicons name="musical-note" size={22} color="#1DB954" />
                <View style={styles.songItemInfo}>
                  <Text style={styles.songItemTitle} numberOfLines={1}>{track.name}</Text>
                  <Text style={styles.songItemArtist} numberOfLines={1}>
                    {track.artists.map(a => a.name).join(', ')}
                  </Text>
                </View>
                <Ionicons name="add-circle" size={24} color={currentBlock?.color} />
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Selected Playlist View */}
        {selectedPlaylist ? (
          <View style={styles.spotifySection}>
            <TouchableOpacity 
              style={styles.playlistBackButton}
              onPress={() => {
                setSelectedPlaylist(null);
                setPlaylistTracks([]);
              }}
            >
              <Ionicons name="arrow-back" size={20} color={QuadrangularTheme.text.primary} />
              <Text style={styles.playlistBackText}>Volver a playlists</Text>
            </TouchableOpacity>
            
            <Text style={styles.playlistDetailTitle}>{selectedPlaylist.name}</Text>
            
            {loadingPlaylistTracks ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#1DB954" />
                <Text style={styles.loadingText}>Cargando canciones...</Text>
              </View>
            ) : playlistTracks.length === 0 ? (
              <Text style={styles.emptyText}>No hay canciones en esta playlist</Text>
            ) : (
              playlistTracks.map((track, index) => (
                <TouchableOpacity
                  key={track.id || index}
                  style={styles.songItem}
                  onPress={() => handleSpotifyTrackSelect(track)}
                >
                  <View style={styles.trackNumber}>
                    <Text style={styles.trackNumberText}>{index + 1}</Text>
                  </View>
                  <View style={styles.songItemInfo}>
                    <Text style={styles.songItemTitle} numberOfLines={1}>{track.name}</Text>
                    <Text style={styles.songItemArtist} numberOfLines={1}>
                      {track.artists?.map(a => a.name).join(', ') || 'Artista'}
                    </Text>
                  </View>
                  <Ionicons name="add-circle" size={24} color={currentBlock?.color} />
                </TouchableOpacity>
              ))
            )}
          </View>
        ) : (
          /* Playlists List */
          <View style={styles.spotifySection}>
            <View style={styles.spotifySectionHeader}>
              <Ionicons name="list" size={16} color="#1DB954" />
              <Text style={styles.spotifySectionTitle}>Tus Playlists</Text>
            </View>
            {spotifyPlaylists.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Ionicons name="disc-outline" size={48} color={QuadrangularTheme.text.disabled} />
                <Text style={styles.emptyText}>No hay playlists</Text>
                <Text style={styles.emptySubtext}>Crea playlists en Spotify para verlas aquí</Text>
              </View>
            ) : (
              spotifyPlaylists.map((playlist) => (
                <TouchableOpacity
                  key={playlist.id}
                  style={styles.playlistItem}
                  onPress={() => loadPlaylistTracks(playlist)}
                >
                  <View style={styles.playlistIcon}>
                    <Ionicons name="musical-notes" size={20} color="#fff" />
                  </View>
                  <View style={styles.songItemInfo}>
                    <Text style={styles.songItemTitle} numberOfLines={1}>{playlist.name}</Text>
                    <Text style={styles.songItemArtist}>
                      {playlist.tracks?.total || 0} canciones
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={22} color={QuadrangularTheme.text.secondary} />
                </TouchableOpacity>
              ))
            )}
          </View>
        )}
      </ScrollView>
    </View>
  );

  const renderYouTubeMusicTab = () => (
    <View style={styles.tabContentContainer}>
      {/* Search Bar for YouTube Music with AI button */}
      <View style={styles.searchRow}>
        <View style={styles.searchContainer}>
          <Ionicons name="play-circle" size={18} color="#FF0000" />
          <TextInput
            style={styles.searchInput}
            placeholder="Buscar en YouTube Music..."
            placeholderTextColor={QuadrangularTheme.text.disabled}
            value={searchQuery}
            onChangeText={setSearchQuery}
            onSubmitEditing={searchYouTubeMusic}
            returnKeyType="search"
          />
          <TouchableOpacity onPress={searchYouTubeMusic} disabled={loadingYouTubeMusic}>
            {loadingYouTubeMusic ? (
              <ActivityIndicator size="small" color="#FF0000" />
            ) : (
              <Ionicons name="search" size={22} color="#FF0000" />
            )}
          </TouchableOpacity>
        </View>
        
        {/* AI Suggest Button */}
        <TouchableOpacity
          style={[styles.aiSuggestButton, { backgroundColor: '#FF0000' }]}
          onPress={getYouTubeMusicAISuggestions}
          disabled={loadingYouTubeMusicAI}
        >
          {loadingYouTubeMusicAI ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Ionicons name="sparkles" size={20} color="#fff" />
          )}
        </TouchableOpacity>
      </View>

      {/* Note about Christian music */}
      <Text style={styles.motivationalText}>
        🎵 La IA sugiere solo canciones cristianas basadas en el tema del culto
      </Text>

      <ScrollView contentContainerStyle={styles.tabContent}>
        {/* AI Suggestions Section */}
        {youtubeMusicAISuggestions.length > 0 && (
          <View style={styles.spotifySection}>
            <View style={styles.spotifySectionHeader}>
              <Ionicons name="sparkles" size={16} color={QuadrangularTheme.purple} />
              <Text style={styles.spotifySectionTitle}>Sugerencias IA desde YouTube Music</Text>
            </View>
            {youtubeMusicAISuggestions.map((video) => (
              <TouchableOpacity
                key={video.id}
                style={[styles.songItem, styles.aiSongItemHighlight]}
                onPress={() => handleYouTubeMusicSelect(video)}
                disabled={importing}
              >
                <Ionicons name="sparkles" size={22} color={QuadrangularTheme.purple} />
                <View style={styles.songItemInfo}>
                  <Text style={styles.songItemTitle} numberOfLines={1}>{video.title}</Text>
                  <Text style={styles.songItemArtist} numberOfLines={1}>
                    {video.channel}
                  </Text>
                </View>
                {importing ? (
                  <ActivityIndicator size="small" color={currentBlock?.color} />
                ) : (
                  <Ionicons name="add-circle" size={24} color={currentBlock?.color} />
                )}
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Search Results from YouTube Music */}
        {youtubeMusicResults.length > 0 && (
          <View style={styles.spotifySection}>
            <View style={styles.spotifySectionHeader}>
              <Ionicons name="search" size={16} color="#FF0000" />
              <Text style={styles.spotifySectionTitle}>Resultados de búsqueda</Text>
            </View>
            {youtubeMusicResults.map((video) => (
              <TouchableOpacity
                key={video.id}
                style={styles.songItem}
                onPress={() => handleYouTubeMusicSelect(video)}
                disabled={importing}
              >
                <Ionicons name="musical-note" size={22} color="#FF0000" />
                <View style={styles.songItemInfo}>
                  <Text style={styles.songItemTitle} numberOfLines={1}>{video.title}</Text>
                  <Text style={styles.songItemArtist} numberOfLines={1}>
                    {video.channel}
                  </Text>
                </View>
                {importing ? (
                  <ActivityIndicator size="small" color={currentBlock?.color} />
                ) : (
                  <Ionicons name="add-circle" size={24} color={currentBlock?.color} />
                )}
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Empty state */}
        {!loadingYouTubeMusic && youtubeMusicResults.length === 0 && youtubeMusicAISuggestions.length === 0 && (
          <View style={styles.emptyContainer}>
            <Ionicons name="play-circle-outline" size={48} color={QuadrangularTheme.text.disabled} />
            <Text style={styles.emptyText}>Busca canciones en YouTube Music</Text>
            <Text style={styles.emptySubtext}>O usa el botón de IA para obtener sugerencias</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );

  const renderThemeSearchTab = () => (
    <ScrollView contentContainerStyle={styles.tabContent}>
      {/* Search Header */}
      <View style={styles.searchHeader}>
        <Text style={styles.searchHeaderTitle}>Búsqueda Temática</Text>
        <Text style={styles.searchHeaderSubtitle}>
          Busca canciones por tema teológico o contexto litúrgico
        </Text>
      </View>

      {/* Search Input */}
      <View style={styles.themeSearchContainer}>
        <View style={styles.themeSearchInputContainer}>
          <Ionicons 
            name="search" 
            size={20} 
            color={QuadrangularTheme.text.disabled} 
            style={styles.searchIcon}
          />
          <TextInput
            style={styles.themeSearchInput}
            placeholder='Ej: "La gracia de Dios", "Adoración al Padre"'
            placeholderTextColor={QuadrangularTheme.text.disabled}
            value={themeSearchQuery}
            onChangeText={setThemeSearchQuery}
            onSubmitEditing={handleThemeSearch}
          />
        </View>
        <TouchableOpacity
          style={[styles.themeSearchButton, loadingThemeSearch && styles.buttonDisabled]}
          onPress={handleThemeSearch}
          disabled={loadingThemeSearch || !themeSearchQuery.trim()}
        >
          {loadingThemeSearch ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <Ionicons name="search" size={20} color="#fff" />
          )}
        </TouchableOpacity>
      </View>

      {/* Example themes */}
      <View style={styles.examplesContainer}>
        <Text style={styles.examplesTitle}>Ejemplos de temas:</Text>
        <View style={styles.exampleTags}>
          {[
            'Gracia y redención',
            'Santidad de Dios',
            'Adoración al Padre',
            'Unidad de la Iglesia',
            'Espíritu Santo',
            'Reconciliación',
          ].map((theme) => (
            <TouchableOpacity
              key={theme}
              style={styles.exampleTag}
              onPress={() => {
                setThemeSearchQuery(theme);
                handleThemeSearch();
              }}
            >
              <Text style={styles.exampleText}>{theme}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Loading State */}
      {loadingThemeSearch && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={QuadrangularTheme.purple} />
          <Text style={styles.loadingText}>Buscando canciones...</Text>
        </View>
      )}

      {/* Results */}
      {!loadingThemeSearch && themeSearchResults.length > 0 && (
        <>
          <Text style={styles.resultsCount}>
            {themeSearchResults.length} {themeSearchResults.length === 1 ? 'canción encontrada' : 'canciones encontradas'}
          </Text>
          {themeSearchResults.map((song) => {
            const isAlreadyInSetlist = blocks.some(b => 
              b.songs.some(s => s.id === song.id)
            );
            
            return (
              <View key={song.id} style={styles.songCard}>
                <View style={styles.songHeader}>
                  <Ionicons name="musical-note" size={24} color={QuadrangularTheme.purple} />
                  <View style={styles.songInfo}>
                    <Text style={styles.songTitle} numberOfLines={1}>
                      {song.metadata.title}
                    </Text>
                    {song.metadata.artist && (
                      <Text style={styles.songArtist} numberOfLines={1}>
                        {song.metadata.artist}
                      </Text>
                    )}
                  </View>
                </View>

                <View style={styles.songMetadata}>
                  {song.metadata.bpm && (
                    <View style={styles.metadataTag}>
                      <Text style={styles.metadataText}>{song.metadata.bpm} BPM</Text>
                    </View>
                  )}
                  {song.metadata.key && (
                    <View style={styles.metadataTag}>
                      <Text style={styles.metadataText}>Tono: {song.metadata.key}</Text>
                    </View>
                  )}
                  {song.metadata.mood && (
                    <View style={[styles.metadataTag, styles.moodTag]}>
                      <Text style={styles.metadataText}>{song.metadata.mood}</Text>
                    </View>
                  )}
                </View>

                {song.metadata.theme && (
                  <Text style={styles.songTheme} numberOfLines={2}>
                    {song.metadata.theme}
                  </Text>
                )}

                <TouchableOpacity
                  style={[styles.addButton, isAlreadyInSetlist && styles.addButtonDisabled]}
                  onPress={() => handleAddSongToBlock(song)}
                  disabled={isAlreadyInSetlist}
                >
                  <Ionicons 
                    name={isAlreadyInSetlist ? "checkmark-circle" : "add-circle"} 
                    size={20} 
                    color="#fff" 
                  />
                  <Text style={styles.addButtonText}>
                    {isAlreadyInSetlist ? 'Ya agregada' : 'Agregar'}
                  </Text>
                </TouchableOpacity>
              </View>
            );
          })}
        </>
      )}

      {/* Empty State */}
      {!loadingThemeSearch && themeSearchResults.length === 0 && themeSearchQuery && (
        <View style={styles.emptyContainer}>
          <Ionicons name="search-outline" size={64} color={QuadrangularTheme.text.disabled} />
          <Text style={styles.emptyText}>No se encontraron canciones</Text>
          <Text style={styles.emptySubtext}>
            Intenta con otro tema o importa más canciones a tu biblioteca
          </Text>
        </View>
      )}
    </ScrollView>
  );

  const renderSuggestionsModal = () => (
    <Modal
      visible={showSuggestions}
      animationType="slide"
      transparent={false}
      onRequestClose={() => setShowSuggestions(false)}
    >
      <View style={styles.modalContainer}>
        {/* Header */}
        <View style={styles.modalHeader}>
          <TouchableOpacity onPress={() => setShowSuggestions(false)} style={styles.modalCloseButton}>
            <Ionicons name="close" size={26} color={QuadrangularTheme.text.primary} />
          </TouchableOpacity>
          <Text style={styles.modalTitle}>Agregar Canción</Text>
          <View style={{ width: 40 }} />
        </View>

        {/* Tab Buttons - Dynamic based on connection status */}
        <View style={styles.tabsRow}>
          {/* Biblioteca Tab - Always shown */}
          <TouchableOpacity
            style={[styles.tabBtn, activeTab === 'biblioteca' && styles.tabBtnActive]}
            onPress={() => setActiveTab('biblioteca')}
          >
            <Ionicons name="library" size={16} color={activeTab === 'biblioteca' ? '#fff' : QuadrangularTheme.text.secondary} />
            <Text style={[styles.tabBtnText, activeTab === 'biblioteca' && styles.tabBtnTextActive]}>Biblioteca</Text>
          </TouchableOpacity>
          
          {/* Spotify Tab - Only shown if connected */}
          {spotifyConnected && (
            <TouchableOpacity
              style={[styles.tabBtn, activeTab === 'spotify' && styles.tabBtnActive, { backgroundColor: activeTab === 'spotify' ? '#1DB954' : QuadrangularTheme.background.card }]}
              onPress={() => setActiveTab('spotify')}
            >
              <Ionicons name="logo-spotify" size={16} color={activeTab === 'spotify' ? '#fff' : '#1DB954'} />
              <Text style={[styles.tabBtnText, activeTab === 'spotify' && styles.tabBtnTextActive]}>Spotify</Text>
            </TouchableOpacity>
          )}
          
          {/* YouTube Music Tab - Only shown if connected */}
          {youtubeMusicConnected && (
            <TouchableOpacity
              style={[styles.tabBtn, activeTab === 'ytmusic' && styles.tabBtnActive, { backgroundColor: activeTab === 'ytmusic' ? '#FF0000' : QuadrangularTheme.background.card }]}
              onPress={() => setActiveTab('ytmusic')}
            >
              <Ionicons name="logo-youtube" size={16} color={activeTab === 'ytmusic' ? '#fff' : '#FF0000'} />
              <Text style={[styles.tabBtnText, activeTab === 'ytmusic' && styles.tabBtnTextActive]}>YT Music</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Tab Content - Takes remaining space */}
        <View style={styles.tabContentWrapper}>
          {activeTab === 'biblioteca' && renderLibraryTab()}
          {activeTab === 'spotify' && renderSpotifyTab()}
          {activeTab === 'ytmusic' && renderYouTubeMusicTab()}
        </View>
      </View>
    </Modal>
  );

  const renderSaveModal = () => (
    <Modal
      visible={showSaveModal}
      animationType="fade"
      transparent
      onRequestClose={() => setShowSaveModal(false)}
    >
      <View style={styles.saveModalOverlay}>
        <View style={styles.saveModalContent}>
          <Ionicons name="save" size={48} color={QuadrangularTheme.purple} />
          <Text style={styles.saveModalTitle}>Guardar Lista</Text>
          <Text style={styles.saveModalSubtitle}>
            Dale un nombre a tu lista de adoración
          </Text>
          
          <TextInput
            style={styles.saveModalInput}
            placeholder="Ej: Culto Domingo 16 Feb"
            placeholderTextColor={QuadrangularTheme.text.disabled}
            value={listName}
            onChangeText={setListName}
            autoFocus
          />
          
          <View style={styles.saveModalButtons}>
            <TouchableOpacity
              style={[styles.saveModalButton, styles.saveModalButtonCancel]}
              onPress={() => setShowSaveModal(false)}
            >
              <Text style={styles.saveModalButtonTextCancel}>Cancelar</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.saveModalButton, styles.saveModalButtonConfirm]}
              onPress={handleConfirmSave}
              disabled={saving}
            >
              {saving ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <Text style={styles.saveModalButtonText}>Guardar</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );

  const renderKeySelector = () => (
    <Modal
      visible={showKeySelector}
      animationType="fade"
      transparent
      onRequestClose={() => setShowKeySelector(false)}
    >
      <View style={styles.keySelectorOverlay}>
        <View style={styles.keySelectorContent}>
          <Text style={styles.keySelectorTitle}>
            {keySelectionTarget?.type === 'block' ? 'Tonalidad del Bloque' : 'Tonalidad de la Canción'}
          </Text>
          
          <View style={styles.keySelectorGrid}>
            {MUSICAL_KEYS.map((key, index) => (
              <TouchableOpacity
                key={key}
                style={styles.keyOption}
                onPress={() => handleKeySelect(key)}
              >
                <Text style={styles.keyOptionText}>{KEY_DISPLAY[index]}</Text>
                <Text style={styles.keyOptionSubtext}>{key}</Text>
              </TouchableOpacity>
            ))}
          </View>
          
          <View style={styles.keySelectorActions}>
            <TouchableOpacity
              style={styles.keySelectorCancel}
              onPress={() => {
                setShowKeySelector(false);
                setKeySelectionTarget(null);
              }}
            >
              <Text style={styles.keySelectorCancelText}>Cancelar</Text>
            </TouchableOpacity>
            {keySelectionTarget?.type === 'song' && (
              <TouchableOpacity
                style={styles.keySelectorReset}
                onPress={() => handleKeySelect(null)}
              >
                <Text style={styles.keySelectorResetText}>Usar del Bloque</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>
    </Modal>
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
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={QuadrangularTheme.text.primary} />
        </TouchableOpacity>
        <View style={styles.headerInfo}>
          <Text style={styles.headerTitle}>Lista de Adoración</Text>
          <Text style={styles.headerSubtitle}>
            {params.theme ? `Tema: ${params.theme}` : `${getTotalSongs()}/${getMaxSongs()} canciones`}
          </Text>
        </View>
        {getTotalSongs() > 0 && (
          <TouchableOpacity
            style={styles.saveHeaderButton}
            onPress={handleSaveList}
          >
            <Ionicons name="checkmark-circle" size={28} color={QuadrangularTheme.purple} />
          </TouchableOpacity>
        )}
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {blocks.map((block) => renderBlock(block))}
        
        {getTotalSongs() > 0 && (
          <TouchableOpacity
            style={styles.saveListButton}
            onPress={handleSaveList}
          >
            <Ionicons name="save" size={20} color="#fff" />
            <Text style={styles.saveListButtonText}>
              {isListComplete() ? 'Guardar Lista Completa' : 'Guardar Lista'}
            </Text>
          </TouchableOpacity>
        )}
      </ScrollView>

      {renderSuggestionsModal()}
      {renderSaveModal()}
      {renderKeySelector()}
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
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: QuadrangularTheme.background.primary,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: QuadrangularTheme.background.secondary,
    borderBottomWidth: 1,
    borderBottomColor: QuadrangularTheme.background.card,
  },
  backButton: {
    marginRight: 16,
  },
  headerInfo: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: QuadrangularTheme.text.primary,
  },
  headerSubtitle: {
    fontSize: 13,
    color: QuadrangularTheme.text.secondary,
    marginTop: 2,
  },
  saveHeaderButton: {
    padding: 4,
  },
  scrollContent: {
    padding: 12,
    gap: 12,
  },
  blockContainer: {
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: QuadrangularTheme.background.card,
  },
  blockHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
  },
  blockTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#fff',
    letterSpacing: 0.5,
  },
  blockCount: {
    fontSize: 13,
    fontWeight: '600',
    color: '#fff',
  },
  blockContent: {
    backgroundColor: QuadrangularTheme.background.secondary,
    padding: 8,
    gap: 8,
  },
  songCard: {
    backgroundColor: QuadrangularTheme.background.card,
    borderRadius: 8,
    padding: 10,
  },
  songCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  songCardInfo: {
    flex: 1,
    marginLeft: 10,
  },
  songCardTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: QuadrangularTheme.text.primary,
    marginBottom: 2,
  },
  songCardArtist: {
    fontSize: 12,
    color: QuadrangularTheme.text.secondary,
  },
  removeSongButton: {
    padding: 4,
  },
  songMetadata: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  metadataBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: QuadrangularTheme.background.primary,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    gap: 3,
  },
  metadataText: {
    fontSize: 10,
    color: QuadrangularTheme.text.secondary,
    fontWeight: '500',
  },
  addSongButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    gap: 6,
  },
  addSongText: {
    fontSize: 14,
    fontWeight: '600',
  },
  // Modal styles
  modalContainer: {
    flex: 1,
    backgroundColor: QuadrangularTheme.background.primary,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: QuadrangularTheme.background.secondary,
    borderBottomWidth: 1,
    borderBottomColor: QuadrangularTheme.background.card,
  },
  modalCloseButton: {
    padding: 4,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: 'bold',
    color: QuadrangularTheme.text.primary,
  },
  // Tab styles - Fixed row
  tabsRow: {
    flexDirection: 'row',
    backgroundColor: QuadrangularTheme.background.secondary,
    paddingHorizontal: 8,
    paddingVertical: 8,
    gap: 6,
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: 8,
    backgroundColor: QuadrangularTheme.background.card,
    gap: 4,
  },
  tabBtnActive: {
    backgroundColor: QuadrangularTheme.purple,
  },
  tabBtnText: {
    fontSize: 11,
    fontWeight: '600',
    color: QuadrangularTheme.text.secondary,
  },
  tabBtnTextActive: {
    color: '#fff',
  },
  tabContentWrapper: {
    flex: 1,
  },
  // Old tab styles (keep for compatibility)
  tabsContainer: {
    flexDirection: 'row',
    backgroundColor: QuadrangularTheme.background.secondary,
    borderBottomWidth: 1,
    borderBottomColor: QuadrangularTheme.background.card,
    paddingHorizontal: 8,
  },
  tabButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 14,
    gap: 5,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabButtonActive: {
    borderBottomWidth: 2,
  },
  tabButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: QuadrangularTheme.text.secondary,
  },
  tabContentContainer: {
    flex: 1,
  },
  tabContent: {
    padding: 16,
    paddingTop: 8,
    gap: 8,
  },
  // Search
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    margin: 12,
    marginBottom: 0,
    gap: 8,
  },
  searchContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: QuadrangularTheme.background.secondary,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: QuadrangularTheme.background.card,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    height: 42,
    color: QuadrangularTheme.text.primary,
    fontSize: 14,
  },
  aiSuggestButton: {
    width: 42,
    height: 42,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  motivationalText: {
    fontSize: 12,
    color: QuadrangularTheme.text.secondary,
    fontStyle: 'italic',
    paddingHorizontal: 16,
    paddingVertical: 8,
    textAlign: 'center',
  },
  sectionDivider: {
    marginTop: 16,
    marginBottom: 12,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: QuadrangularTheme.background.card,
  },
  disabledText: {
    color: QuadrangularTheme.text.disabled,
  },
  // AI Suggestions Section
  aiSuggestionsSection: {
    marginBottom: 16,
  },
  aiSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  aiSectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: QuadrangularTheme.purple,
  },
  aiSectionMessage: {
    fontSize: 12,
    color: QuadrangularTheme.text.secondary,
    fontStyle: 'italic',
    marginBottom: 10,
    paddingHorizontal: 4,
  },
  aiSongItemHighlight: {
    borderColor: QuadrangularTheme.purple,
    marginBottom: 8,
  },
  aiIndicator: {
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  // Song items
  songItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: QuadrangularTheme.background.secondary,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: QuadrangularTheme.background.card,
    gap: 10,
    marginBottom: 6,
  },
  songItemInfo: {
    flex: 1,
  },
  songItemTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: QuadrangularTheme.text.primary,
    marginBottom: 2,
  },
  songItemArtist: {
    fontSize: 12,
    color: QuadrangularTheme.text.secondary,
  },
  playlistItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: QuadrangularTheme.background.secondary,
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: QuadrangularTheme.background.card,
    gap: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: QuadrangularTheme.text.primary,
    marginBottom: 8,
  },
  // Loading/Empty states
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 64,
    gap: 16,
  },
  loadingText: {
    fontSize: 14,
    color: QuadrangularTheme.text.secondary,
  },
  emptyContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 48,
    paddingHorizontal: 24,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: QuadrangularTheme.text.primary,
    marginTop: 12,
  },
  emptySubtext: {
    fontSize: 14,
    color: QuadrangularTheme.text.secondary,
    textAlign: 'center',
    marginTop: 6,
  },
  // Connect Spotify
  connectContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  connectTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: QuadrangularTheme.text.primary,
    marginBottom: 8,
  },
  connectSubtitle: {
    fontSize: 14,
    color: QuadrangularTheme.text.secondary,
    textAlign: 'center',
    marginBottom: 24,
  },
  connectButton: {
    backgroundColor: '#1DB954',
    paddingHorizontal: 32,
    paddingVertical: 14,
    borderRadius: 24,
  },
  connectButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  // Save list button
  saveListButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: QuadrangularTheme.purple,
    marginTop: 16,
    padding: 16,
    borderRadius: 12,
    gap: 8,
  },
  saveListButtonText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '600',
  },
  // Save modal
  saveModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  saveModalContent: {
    backgroundColor: QuadrangularTheme.background.secondary,
    borderRadius: 16,
    padding: 24,
    width: '100%',
    maxWidth: 400,
    alignItems: 'center',
  },
  saveModalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: QuadrangularTheme.text.primary,
    marginTop: 16,
    textAlign: 'center',
  },
  saveModalSubtitle: {
    fontSize: 14,
    color: QuadrangularTheme.text.secondary,
    marginTop: 8,
    textAlign: 'center',
  },
  saveModalInput: {
    width: '100%',
    height: 52,
    backgroundColor: QuadrangularTheme.background.card,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: QuadrangularTheme.background.card,
    paddingHorizontal: 16,
    marginTop: 20,
    color: QuadrangularTheme.text.primary,
    fontSize: 16,
  },
  saveModalButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
    width: '100%',
  },
  saveModalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  saveModalButtonCancel: {
    backgroundColor: QuadrangularTheme.background.card,
  },
  saveModalButtonConfirm: {
    backgroundColor: QuadrangularTheme.purple,
  },
  saveModalButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  saveModalButtonTextCancel: {
    fontSize: 16,
    fontWeight: '600',
    color: QuadrangularTheme.text.secondary,
  },
  // AI Tab Styles
  aiHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: QuadrangularTheme.background.secondary,
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: QuadrangularTheme.purple,
  },
  aiIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: QuadrangularTheme.purple,
    justifyContent: 'center',
    alignItems: 'center',
  },
  aiHeaderInfo: {
    flex: 1,
    marginLeft: 14,
  },
  aiHeaderTitle: {
    fontSize: 17,
    fontWeight: 'bold',
    color: QuadrangularTheme.text.primary,
    marginBottom: 4,
  },
  aiHeaderSubtitle: {
    fontSize: 13,
    color: QuadrangularTheme.text.secondary,
    lineHeight: 18,
  },
  aiRefreshButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    marginBottom: 16,
    gap: 8,
  },
  aiRefreshButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  aiMessageContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: QuadrangularTheme.purple + '20',
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
    gap: 8,
  },
  aiMessageText: {
    flex: 1,
    fontSize: 13,
    color: QuadrangularTheme.text.primary,
    fontStyle: 'italic',
    lineHeight: 18,
  },
  aiSongItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: QuadrangularTheme.background.secondary,
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: QuadrangularTheme.background.card,
    marginBottom: 10,
    gap: 12,
  },
  aiRankBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  aiRankText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  aiSongMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 4,
    gap: 4,
  },
  aiSongMetaText: {
    fontSize: 11,
    color: QuadrangularTheme.text.disabled,
  },
  // AI Feedback Banner
  aiFeedbackBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: QuadrangularTheme.yellow + '20',
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
    gap: 10,
    borderWidth: 1,
    borderColor: QuadrangularTheme.yellow + '40',
  },
  aiFeedbackText: {
    flex: 1,
    fontSize: 12,
    color: QuadrangularTheme.text.secondary,
    fontStyle: 'italic',
  },
  // Spotify Section Styles
  spotifySection: {
    marginBottom: 16,
  },
  spotifySectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  spotifySectionTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1DB954',
  },
  playlistItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: QuadrangularTheme.background.secondary,
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: QuadrangularTheme.background.card,
    marginBottom: 8,
    gap: 12,
  },
  playlistIcon: {
    width: 44,
    height: 44,
    borderRadius: 8,
    backgroundColor: '#1DB954',
    justifyContent: 'center',
    alignItems: 'center',
  },
  playlistBackButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 8,
  },
  playlistBackText: {
    fontSize: 14,
    color: QuadrangularTheme.text.secondary,
  },
  playlistDetailTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: QuadrangularTheme.text.primary,
    marginBottom: 16,
  },
  trackNumber: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#1DB954',
    justifyContent: 'center',
    alignItems: 'center',
  },
  trackNumberText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: 'bold',
  },
  // Block header left
  blockHeaderLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  blockKeyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    gap: 4,
  },
  blockKeyText: {
    fontSize: 11,
    color: '#fff',
    fontWeight: '600',
  },
  // Key selector modal
  keySelectorOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  keySelectorContent: {
    backgroundColor: QuadrangularTheme.background.secondary,
    borderRadius: 16,
    padding: 20,
    width: '100%',
    maxWidth: 340,
  },
  keySelectorTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: QuadrangularTheme.text.primary,
    textAlign: 'center',
    marginBottom: 20,
  },
  keySelectorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
  },
  keyOption: {
    width: 60,
    height: 60,
    backgroundColor: QuadrangularTheme.background.card,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: QuadrangularTheme.background.card,
  },
  keyOptionText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: QuadrangularTheme.text.primary,
  },
  keyOptionSubtext: {
    fontSize: 11,
    color: QuadrangularTheme.text.secondary,
    marginTop: 2,
  },
  keySelectorActions: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 20,
    gap: 12,
  },
  keySelectorCancel: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
    backgroundColor: QuadrangularTheme.background.card,
  },
  keySelectorCancelText: {
    fontSize: 14,
    color: QuadrangularTheme.text.secondary,
    fontWeight: '600',
  },
  keySelectorReset: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
    backgroundColor: QuadrangularTheme.purple,
  },
  keySelectorResetText: {
    fontSize: 14,
    color: '#fff',
    fontWeight: '600',
  },
  // Theme Search Tab Styles
  searchHeader: {
    marginBottom: 16,
  },
  searchHeaderTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: QuadrangularTheme.text.primary,
    marginBottom: 4,
  },
  searchHeaderSubtitle: {
    fontSize: 14,
    color: QuadrangularTheme.text.secondary,
  },
  themeSearchContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  themeSearchInputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: QuadrangularTheme.background.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: QuadrangularTheme.background.card,
    paddingHorizontal: 12,
  },
  searchIcon: {
    marginRight: 8,
  },
  themeSearchInput: {
    flex: 1,
    height: 48,
    color: QuadrangularTheme.text.primary,
    fontSize: 14,
  },
  themeSearchButton: {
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
  examplesContainer: {
    marginBottom: 20,
  },
  examplesTitle: {
    fontSize: 12,
    color: QuadrangularTheme.text.secondary,
    marginBottom: 8,
  },
  exampleTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  exampleTag: {
    backgroundColor: QuadrangularTheme.background.card,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  exampleText: {
    fontSize: 12,
    color: QuadrangularTheme.text.secondary,
  },
  resultsCount: {
    fontSize: 14,
    color: QuadrangularTheme.text.secondary,
    marginBottom: 12,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 32,
  },
  emptyText: {
    fontSize: 18,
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
