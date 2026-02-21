import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { QuadrangularTheme, Texts, BlockColors } from '../../constants/theme';
import { useAuth } from '../../contexts/AuthContext';
import { apiClient, Song } from '../../lib/api';
import { SetlistBlockComponent } from '../../components/setlist/SetlistBlock';
import { SaveModal } from '../../components/setlist/SaveModal';
import { KeySelectorModal } from '../../components/setlist/KeySelectorModal';
import { SuggestionsModal } from '../../components/setlist/SuggestionsModal';
import { SetlistBlock, SetlistSong } from '../../components/setlist/types';
import { CustomAlert, useCustomAlert } from '../../components/CustomAlert';

export default function SetlistScreen() {
  const params = useLocalSearchParams();
  const router = useRouter();
  const { getIdToken } = useAuth();
  const { alertState, showAlert, hideAlert } = useCustomAlert();
  
  const [blocks, setBlocks] = useState<SetlistBlock[]>([]);
  const [loading, setLoading] = useState(true);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [currentBlock, setCurrentBlock] = useState<SetlistBlock | null>(null);
  
  // Suggestions state
  const [librarySongs, setLibrarySongs] = useState<Song[]>([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [moodFilter, setMoodFilter] = useState<'Fast/High-Energy' | 'Slow/Intimate' | ''>('');
  
  // AI Suggestions state
  const [loadingAI, setLoadingAI] = useState(false);
  const [aiSuggestions, setAiSuggestions] = useState<Song[]>([]);
  const [aiMessage, setAiMessage] = useState<string>('');
  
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
      const othersCount = parseInt(params.othersCount as string) || 3;
      newBlocks.push({
        type: 'others',
        title: othersTitle,
        color: QuadrangularTheme.yellow,
        songs: [],
        maxSongs: othersCount,
        blockKey: null,
      });
    }

    setBlocks(newBlocks);
    setLoading(false);
  };

  const handleAddSong = async (block: SetlistBlock) => {
    setCurrentBlock(block);
    setShowSuggestions(true);
    setSearchQuery('');
    setThemeSearchQuery('');
    setThemeSearchResults([]);
    
    // Inicializar mood filter según el tipo de bloque
    if (block.type === 'rapidas') {
      setMoodFilter('Fast/High-Energy');
    } else if (block.type === 'lentas') {
      setMoodFilter('Slow/Intimate');
    } else {
      setMoodFilter(''); // Sin filtro para otros bloques
    }
    
    loadLibrarySongs(block);
  };

  const loadAISuggestions = async (block: SetlistBlock) => {
    setLoadingAI(true);
    setAiSuggestions([]);
    setAiMessage('');
    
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
        
        // Show only AI suggestions (up to 5)
        if (response.suggestions && response.suggestions.length > 0) {
          const topSuggestions = response.suggestions.slice(0, 5);
          setAiSuggestions(topSuggestions);
          
          // Short message
          const theme = params.theme as string || 'adoración';
          setAiMessage(`Te sugiero estas canciones conforme a "${theme}"`);
        } else {
          setAiMessage('No se encontraron sugerencias para este tema');
        }
      }
    } catch (error: any) {
      console.error('AI suggestions error:', error);
      setAiMessage('Error al cargar sugerencias. Inténtalo de nuevo.');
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
        
        const response = await apiClient.getSongs();
        setLibrarySongs(response.songs);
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
      showAlert('Error', 'No se pudo realizar la búsqueda temática', [{ text: 'OK' }], 'alert-circle');
    } finally {
      setLoadingThemeSearch(false);
    }
  };

  const handleSelectSong = (song: Song) => {
    if (!currentBlock) return;

    const setlistSong: SetlistSong = {
      ...song,
      customKey: null,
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
    setSearchQuery('');
    setThemeSearchQuery('');
    setThemeSearchResults([]);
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
      showAlert('Error', 'Agrega al menos una canción a la lista', [{ text: 'OK' }], 'alert-circle');
      return;
    }
    setShowSaveModal(true);
  };

  const handleConfirmSave = async (name: string) => {
    if (!name.trim()) {
      showAlert('Error', 'Por favor ingresa un nombre para la lista', [{ text: 'OK' }], 'alert-circle');
      return;
    }

    setSaving(true);
    try {
      const token = await getIdToken();
      if (token) {
        apiClient.setToken(token);
        
        const setlistData = {
          name: name,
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
          showAlert(
            'Éxito',
            `Lista "${name}" guardada correctamente`,
            [
              {
                text: 'OK',
                onPress: () => router.replace('/(tabs)/planner'),
              },
            ],
            'checkmark-circle'
          );
          setShowSaveModal(false);
        } else {
          showAlert('Error', 'No se pudo guardar la lista', [{ text: 'OK' }], 'alert-circle');
        }
      }
    } catch (error: any) {
      showAlert('Error', error.message || 'No se pudo guardar la lista', [{ text: 'OK' }], 'alert-circle');
    } finally {
      setSaving(false);
    }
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
        {blocks.map((block) => (
          <SetlistBlockComponent
            key={block.type}
            block={block}
            onAddSong={handleAddSong}
            onRemoveSong={handleRemoveSong}
            onOpenBlockKeySelector={openBlockKeySelector}
            onOpenSongKeySelector={openSongKeySelector}
          />
        ))}
        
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

      <SuggestionsModal
        visible={showSuggestions}
        onClose={() => {
          setShowSuggestions(false);
          setCurrentBlock(null);
          setSearchQuery('');
          setThemeSearchQuery('');
          setThemeSearchResults([]);
          setAiSuggestions([]);
          setAiMessage('');
          setMoodFilter('');
        }}
        currentBlock={currentBlock}
        searchQuery={searchQuery}
        onSearchQueryChange={setSearchQuery}
        librarySongs={librarySongs}
        loadingSuggestions={loadingSuggestions}
        onSelectSong={handleSelectSong}
        onLoadAISuggestions={loadAISuggestions}
        loadingAI={loadingAI}
        aiSuggestions={aiSuggestions}
        aiMessage={aiMessage}
        themeSearchQuery={themeSearchQuery}
        onThemeSearchQueryChange={(query) => {
          setThemeSearchQuery(query);
          if (!query.trim()) {
            setThemeSearchResults([]);
          }
        }}
        onThemeSearch={handleThemeSearch}
        themeSearchResults={themeSearchResults}
        loadingThemeSearch={loadingThemeSearch}
        moodFilter={moodFilter}
        onMoodFilterChange={setMoodFilter}
      />

      <SaveModal
        visible={showSaveModal}
        onClose={() => setShowSaveModal(false)}
        onSave={handleConfirmSave}
        saving={saving}
        listName={listName}
        onChangeListName={setListName}
      />

      <KeySelectorModal
        visible={showKeySelector}
        onClose={() => {
          setShowKeySelector(false);
          setKeySelectionTarget(null);
        }}
        onSelectKey={handleKeySelect}
        selectionTarget={keySelectionTarget}
      />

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
});
