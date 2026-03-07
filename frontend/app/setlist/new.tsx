import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Modal,
} from 'react-native';
import DraggableFlatList, { RenderItemParams } from 'react-native-draggable-flatlist';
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
  
  // Dynamic Tags state
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [suggestedTags, setSuggestedTags] = useState<string[]>([]);
  const [loadingSuggestedTags, setLoadingSuggestedTags] = useState(false);
  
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
  
  // Track if preselected song was added
  const [preselectedSongAdded, setPreselectedSongAdded] = useState(false);

  // Intersection dialog state for drag & drop
  const [showIntersectionDialog, setShowIntersectionDialog] = useState(false);
  const [intersectionData, setIntersectionData] = useState<{
    draggedBlock: SetlistBlock;
    prevBlock: SetlistBlock | null;
    nextBlock: SetlistBlock | null;
    newBlocks: SetlistBlock[];
    draggedIndex: number;
  } | null>(null);

  useEffect(() => {
    initializeBlocks();
  }, []);

  /**
   * Lógica Camaleónica: Determina el color del bloque "Otros" según su posición
   * - Rojo: Si está cerca de "Rápidas"
   * - Azul: Si está cerca de "Lentas" o "Post Predicación"  
   * - Amarillo: Si está cerca de "Ofrenda" (o por defecto si está solo al final)
   * - Morado: Si está cerca de "Final"
   */
  const getChameleonicColor = (blocks: SetlistBlock[], othersIndex: number): string => {
    // Si es el único bloque o está aislado, usar amarillo por defecto
    if (blocks.length === 1) return QuadrangularTheme.yellow;
    
    const prevBlock = othersIndex > 0 ? blocks[othersIndex - 1] : null;
    const nextBlock = othersIndex < blocks.length - 1 ? blocks[othersIndex + 1] : null;
    
    // Prioridad 1: Verificar bloques adyacentes
    if (prevBlock?.type === 'rapidas' || nextBlock?.type === 'rapidas') {
      return QuadrangularTheme.red; // Rojo
    }
    if (prevBlock?.type === 'final' || nextBlock?.type === 'final') {
      return QuadrangularTheme.purple; // Morado
    }
    if (prevBlock?.type === 'lentas' || nextBlock?.type === 'lentas' || 
        prevBlock?.type === 'postPreaching' || nextBlock?.type === 'postPreaching') {
      return QuadrangularTheme.blue; // Azul
    }
    if (prevBlock?.type === 'ofrenda' || nextBlock?.type === 'ofrenda') {
      return QuadrangularTheme.yellow; // Amarillo
    }
    
    // Por defecto: Amarillo (si está al final o aislado)
    return QuadrangularTheme.yellow;
  };

  /**
   * Actualiza el color del bloque "Otros" según su posición actual
   */
  const updateChameleonicColors = (blocksArray: SetlistBlock[]): SetlistBlock[] => {
    return blocksArray.map((block, index) => {
      if (block.type === 'others') {
        return {
          ...block,
          color: getChameleonicColor(blocksArray, index),
        };
      }
      return block;
    });
  };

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

    if (params.postPreaching === 'true') {
      newBlocks.push({
        type: 'postPreaching',
        title: Texts.blocks.postPreaching,
        color: BlockColors.postPreaching,
        songs: [],
        maxSongs: 2,
        blockKey: null,
      });
    }

    if (params.closingSong === 'true') {
      newBlocks.push({
        type: 'final',
        title: Texts.blocks.final,
        color: BlockColors.final,
        songs: [],
        maxSongs: 1,
        blockKey: null,
      });
    }

    // "Otros" siempre al FINAL para que el usuario tenga contexto de todos los bloques
    if (params.others === 'true') {
      const othersTitle = params.othersReason ? `Otros (${params.othersReason})` : 'Otros (Especial)';
      const othersCount = parseInt(params.othersCount as string) || 3;
      newBlocks.push({
        type: 'others',
        title: othersTitle,
        color: QuadrangularTheme.yellow, // Color temporal, se actualizar\u00e1 con l\u00f3gica camale\u00f3nica
        songs: [],
        maxSongs: othersCount,
        blockKey: null,
      });
    }

    // Aplicar l\u00f3gica camale\u00f3nica a bloques "Otros"
    const blocksWithChameleonicColors = updateChameleonicColors(newBlocks);

    setBlocks(blocksWithChameleonicColors);
    setLoading(false);
  };

  /**
   * Renderiza cada bloque en el DraggableFlatList
   */
  const renderBlockItem = ({ item, drag, isActive }: RenderItemParams<SetlistBlock>) => (
    <TouchableOpacity onLongPress={drag} disabled={isActive} activeOpacity={1}>
      <SetlistBlockComponent
        block={item}
        onAddSong={handleAddSong}
        onRemoveSong={handleRemoveSong}
        onOpenBlockKeySelector={openBlockKeySelector}
        onOpenSongKeySelector={openSongKeySelector}
        onReorderSongs={handleReorderSongs}
      />
    </TouchableOpacity>
  );

  /**
   * Maneja el drag & drop de bloques con detección de intersección
   */
  const handleDragEnd = ({ data, from, to }: { data: SetlistBlock[], from: number, to: number }) => {
    // Si no hubo movimiento, no hacer nada
    if (from === to) {
      return;
    }

    // Si el bloque fue soltado entre dos bloques (diferencia > 1), mostrar diálogo de intersección
    const draggedBlock = data[to];
    const prevBlock = to > 0 ? data[to - 1] : null;
    const nextBlock = to < data.length - 1 ? data[to + 1] : null;

    // Solo mostrar diálogo si hay bloques adyacentes (no en los extremos)
    if (prevBlock && nextBlock) {
      setIntersectionData({
        draggedBlock,
        prevBlock,
        nextBlock,
        newBlocks: data,
        draggedIndex: to,
      });
      setShowIntersectionDialog(true);
    } else {
      // Si está en un extremo, aplicar el reorden directamente
      const blocksWithChameleonicColors = updateChameleonicColors(data);
      setBlocks(blocksWithChameleonicColors);
    }
  };

  /**
   * Maneja la selección en el diálogo de intersección
   */
  const handleIntersectionChoice = (choice: 'before' | 'after') => {
    if (!intersectionData) return;

    const { draggedBlock, prevBlock, nextBlock, newBlocks, draggedIndex } = intersectionData;

    // Actualizar el color del bloque según la elección
    let newColor = draggedBlock.color;
    if (choice === 'before' && nextBlock) {
      // "Antes de X" hereda el color de X (nextBlock)
      newColor = nextBlock.color;
    } else if (choice === 'after' && prevBlock) {
      // "Después de Y" hereda el color de Y (prevBlock)
      newColor = prevBlock.color;
    }

    // Actualizar el bloque con el nuevo color
    const updatedBlocks = [...newBlocks];
    updatedBlocks[draggedIndex] = { ...draggedBlock, color: newColor };

    // Cerrar el diálogo
    setShowIntersectionDialog(false);
    setIntersectionData(null);

    // Aplicar la lógica camaleónica al resto de los bloques
    const blocksWithChameleonicColors = updateChameleonicColors(updatedBlocks);
    setBlocks(blocksWithChameleonicColors);
  };

  const handleAddSong = async (block: SetlistBlock) => {
    setCurrentBlock(block);
    setShowSuggestions(true);
    setSearchQuery('');
    setSelectedTags([]);
    
    // Inicializar mood filter seg\u00fan el tipo de bloque (TODOS los bloques tienen filtro ahora)
    if (block.type === 'rapidas') {
      setMoodFilter('Fast/High-Energy');
    } else if (block.type === 'lentas' || block.type === 'postPreaching') {
      setMoodFilter('Slow/Intimate');
    } else if (block.type === 'ofrenda' || block.type === 'final' || block.type === 'others') {
      // Bloques especiales: sin filtro por defecto, pero switch disponible
      setMoodFilter('');
    } else {
      setMoodFilter('');
    }
    
    loadLibrarySongs(block);
    // Tags will be loaded automatically by useEffect when librarySongs updates
  };

  const loadAISuggestions = async (block: SetlistBlock, tags: string[]) => {
    setLoadingAI(true);
    setAiSuggestions([]);
    setAiMessage('');
    
    try {
      const token = await getIdToken();
      if (token) {
        apiClient.setToken(token);
        
        // Get IDs of songs already in setlist
        const existingSongIds = blocks.flatMap(b => b.songs.map(s => s.id));
        
        // Build request with selected tags
        const theme = params.theme as string || 'adoración';
        const themeWithTags = tags.length > 0 
          ? `${theme} con enfoque en: ${tags.join(', ')}`
          : theme;
        
        const response = await apiClient.getAISuggestions({
          theme: themeWithTags,
          block_type: block.type,
          existing_songs: existingSongIds,
        });
        
        // Show only AI suggestions (up to 5)
        if (response.songs && response.songs.length > 0) {
          const topSuggestions = response.songs.slice(0, 5);
          setAiSuggestions(topSuggestions);
          
          // Build message
          let message = `Te sugiero estas canciones conforme a "${theme}"`;
          if (tags.length > 0) {
            message += ` (${tags.join(', ')})`;
          }
          setAiMessage(message);
        } else {
          setAiMessage('No se encontraron sugerencias para este tema');
        }
      }
    } catch (error: any) {
      console.error('AI suggestions error:', error);
      
      // Mostrar mensaje específico según el tipo de error
      let errorTitle = '⚠️ No se pudieron generar sugerencias';
      let errorMessage = '';
      
      if (error.message && (error.message.includes('429') || error.message.includes('alcanzado') || error.message.includes('límite'))) {
        errorTitle = '🚫 Límite de Sugerencias de IA Alcanzado';
        errorMessage = 'Has alcanzado el límite diario de sugerencias con IA.\n\n';
        errorMessage += 'Esto puede ocurrir si importaste muchas canciones hoy (cada canción usa análisis de IA).\n\n';
        errorMessage += '✅ Soluciones:\n';
        errorMessage += '• Usa el buscador manual y filtros por Tags/Mood\n';
        errorMessage += '• Espera 24 horas para que se renueve tu cuota gratuita\n';
        errorMessage += '• 💎 Contrata Premium para no tener límites';
        
        // Mostrar alerta con botón de cerrar
        showAlert(errorTitle, errorMessage, [
          { text: 'Entendido', onPress: () => {} }
        ], 'alert-circle');
        
        setAiMessage('⚠️ Límite de IA alcanzado. Usa filtros manuales.');
      } else if (error.message && error.message.includes('quota')) {
        errorTitle = '🚫 Cuota de IA Agotada';
        errorMessage = 'La cuota gratuita de análisis con IA se ha agotado por hoy.\n\n';
        errorMessage += 'Se renueva automáticamente cada 24 horas.\n\n';
        errorMessage += '💎 Con Premium no tendrás límites de análisis.';
        
        showAlert(errorTitle, errorMessage, [
          { text: 'Cerrar', onPress: () => {} }
        ], 'information-circle');
        
        setAiMessage('⚠️ Cuota de IA agotada. Se renueva en 24h.');
      } else {
        errorMessage = 'No se pudieron generar sugerencias automáticas.\n\n';
        errorMessage += 'Puedes usar el buscador manual y los filtros por Tags y Mood para encontrar canciones apropiadas.';
        
        showAlert(errorTitle, errorMessage, [
          { text: 'OK', onPress: () => {} }
        ], 'alert-circle');
        
        setAiMessage('❌ Error al cargar sugerencias. Usa buscador manual.');
      }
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

  // Load suggested tags based on theme or search query
  const loadSuggestedTagsForTheme = async () => {
    setLoadingSuggestedTags(true);
    try {
      const theme = params.theme as string || 'adoración';
      
      console.log('🏷️ Loading tags for theme:', theme);
      console.log('📚 Total library songs:', librarySongs.length);
      
      if (librarySongs.length === 0) {
        // If no songs loaded yet, wait a bit and try again
        console.log('⚠️ No songs loaded yet');
        setSuggestedTags([]);
        setLoadingSuggestedTags(false);
        return;
      }
      
      // Filter songs that match the theme (by theme field or tags)
      const themeLower = theme.toLowerCase();
      const themeSongs = librarySongs.filter(song => {
        const songTheme = song.metadata?.theme?.toLowerCase() || '';
        const songTags = song.metadata?.tags?.map(t => t.toLowerCase()) || [];
        const songTitle = song.metadata?.title?.toLowerCase() || '';
        const songDescription = song.metadata?.description?.toLowerCase() || '';
        
        return songTheme.includes(themeLower) || 
               songTags.some(tag => tag.includes(themeLower)) ||
               songTitle.includes(themeLower) ||
               songDescription.includes(themeLower);
      });
      
      console.log('🎯 Songs matching theme:', themeSongs.length);
      
      // If no songs match theme, use all library songs for general tags
      const songsToProcess = themeSongs.length > 0 ? themeSongs : librarySongs;
      
      console.log('🔍 Processing songs:', songsToProcess.length);
      
      // Log first song metadata to see what we have
      if (songsToProcess.length > 0) {
        console.log('📝 Sample song metadata:', {
          title: songsToProcess[0].metadata?.title,
          theme: songsToProcess[0].metadata?.theme,
          tags: songsToProcess[0].metadata?.tags,
          mood: songsToProcess[0].metadata?.mood,
        });
      }
      
      if (songsToProcess.length > 0) {
        const allTags = extractTagsFromSongs(songsToProcess);
        console.log('✅ Extracted tags:', allTags.slice(0, 10));
        setSuggestedTags(allTags.slice(0, 10)); // Top 10 most common tags
      } else {
        console.log('❌ No songs to process');
        setSuggestedTags([]);
      }
    } catch (error: any) {
      console.error('Error loading suggested tags:', error);
      setSuggestedTags([]);
    } finally {
      setLoadingSuggestedTags(false);
    }
  };

  // Update suggested tags based on search query
  const updateSuggestedTagsForSearch = (query: string) => {
    if (!query.trim()) {
      // If search is empty, reload theme-based tags
      loadSuggestedTagsForTheme();
      return;
    }

    // Filter library songs by query and extract tags
    const filteredSongs = librarySongs.filter(song => {
      const title = song.metadata?.title?.toLowerCase() || '';
      const artist = song.metadata?.artist?.toLowerCase() || '';
      const description = song.metadata?.description?.toLowerCase() || '';
      const searchLower = query.toLowerCase();
      return title.includes(searchLower) || 
             artist.includes(searchLower) || 
             description.includes(searchLower);
    });

    if (filteredSongs.length > 0) {
      const tags = extractTagsFromSongs(filteredSongs);
      setSuggestedTags(tags.slice(0, 10));
    } else {
      setSuggestedTags([]);
    }
  };

  // Extract and count tags from songs
  const extractTagsFromSongs = (songs: Song[]): string[] => {
    const tagCounts: { [key: string]: number } = {};
    
    console.log('🔍 Extracting tags from', songs.length, 'songs');
    
    songs.forEach(song => {
      // Combine both user tags and suggested tags
      const userTags = song.metadata?.tags || [];
      const suggestedTags = song.metadata?.suggested_tags || [];
      const allSongTags = [...userTags, ...suggestedTags];
      
      console.log(`  📌 ${song.metadata?.title}: user_tags=${userTags.length}, suggested_tags=${suggestedTags.length}, theme="${song.metadata?.theme || ''}"`);
      
      allSongTags.forEach(tag => {
        const tagLower = tag.toLowerCase();
        tagCounts[tagLower] = (tagCounts[tagLower] || 0) + 1;
      });
      
      // Also add theme as a tag (weighted higher)
      if (song.metadata?.theme) {
        const theme = song.metadata.theme.toLowerCase();
        tagCounts[theme] = (tagCounts[theme] || 0) + 2; // Weight theme higher
      }
      
      // Add mood as a tag too
      if (song.metadata?.mood) {
        const mood = song.metadata.mood.toLowerCase();
        tagCounts[mood] = (tagCounts[mood] || 0) + 1;
      }
    });

    console.log('📊 Tag counts:', tagCounts);

    // Sort by frequency and return unique tags
    const sortedTags = Object.entries(tagCounts)
      .sort((a, b) => b[1] - a[1])
      .map(([tag]) => tag);
      
    console.log('🏆 Top tags:', sortedTags.slice(0, 10));
    
    return sortedTags;
  };

  // Toggle tag selection
  const handleTagToggle = (tag: string) => {
    setSelectedTags(prev => {
      if (prev.includes(tag)) {
        return prev.filter(t => t !== tag);
      } else {
        return [...prev, tag];
      }
    });
  };

  // Update tags when search query changes
  useEffect(() => {
    if (showSuggestions && librarySongs.length > 0) {
      const handler = setTimeout(() => {
        updateSuggestedTagsForSearch(searchQuery);
      }, 300); // Debounce 300ms
      
      return () => clearTimeout(handler);
    }
  }, [searchQuery, showSuggestions, librarySongs]);

  // Add preselected song if coming from library "Crear Lista" button
  useEffect(() => {
    const addPreselectedSong = async () => {
      if (preselectedSongAdded || !params.preselectedSong || !params.preselectedBlock || blocks.length === 0) {
        return;
      }

      try {
        // Load song from backend
        const token = await getIdToken();
        if (token) {
          apiClient.setToken(token);
          const response = await apiClient.getSongs();
          
          // Find the preselected song
          const song = response.songs.find(s => s.id === params.preselectedSong);
          if (song) {
            const blockType = params.preselectedBlock as string;
            const setlistSong: SetlistSong = {
              ...song,
              customKey: null,
            };

            const updatedBlocks = blocks.map((block) => {
              if (block.type === blockType && block.songs.length < block.maxSongs) {
                return {
                  ...block,
                  songs: [...block.songs, setlistSong],
                };
              }
              return block;
            });

            setBlocks(updatedBlocks);
            setPreselectedSongAdded(true);
            console.log('✅ Canción preseleccionada agregada al bloque', blockType);
          }
        }
      } catch (error) {
        console.error('Error agregando canción preseleccionada:', error);
      }
    };

    addPreselectedSong();
  }, [blocks, params.preselectedSong, params.preselectedBlock, preselectedSongAdded]);

  const handleSelectSong = (song: Song) => {
    if (!currentBlock) return;

    // Automatizaci\u00f3n de BPM: Verificar compatibilidad entre mood de canci\u00f3n y tipo de bloque
    const songMood = song.metadata?.mood;
    const songBpm = song.metadata?.bpm || 0;
    
    let shouldWarn = false;
    let warningMessage = '';
    
    // Verificar incompatibilidad mood vs tipo de bloque
    if (currentBlock.type === 'rapidas' && songMood === 'Slow/Intimate') {
      shouldWarn = true;
      warningMessage = `\u26a0\ufe0f Esta canci\u00f3n es lenta (${songBpm} BPM) pero la est\u00e1s agregando al bloque de R\u00e1pidas.\n\nSe agregar\u00e1 de todos modos, pero considera que puede romper el flujo energ\u00e9tico del servicio.`;
    } else if ((currentBlock.type === 'lentas' || currentBlock.type === 'postPreaching') && songMood === 'Fast/High-Energy') {
      shouldWarn = true;
      warningMessage = `\u26a0\ufe0f Esta canci\u00f3n es r\u00e1pida (${songBpm} BPM) pero la est\u00e1s agregando al bloque de Lentas${currentBlock.type === 'postPreaching' ? '/Post Predicaci\u00f3n' : ''}.\n\nSe agregar\u00e1 de todos modos, pero considera que puede romper el flujo contemplativo del servicio.`;
    }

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
    setSelectedTags([]);
    setSuggestedTags([]);
    
    // Mostrar advertencia si hay incompatibilidad
    if (shouldWarn) {
      setTimeout(() => {
        showAlert('Advertencia de BPM', warningMessage, [{ text: 'Entendido' }], 'alert-circle');
      }, 300); // Delay para que se cierre el modal de sugerencias primero
    }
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

  /**
   * Maneja el reordenamiento de canciones dentro de un bloque
   */
  const handleReorderSongs = (blockType: string, reorderedSongs: SetlistSong[]) => {
    const updatedBlocks = blocks.map((block) => {
      if (block.type === blockType) {
        return {
          ...block,
          songs: reorderedSongs,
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
            title: b.title,  // Incluir título personalizado (ej: "Otros (Bautismos)")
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

      <DraggableFlatList
        data={blocks}
        onDragEnd={handleDragEnd}
        keyExtractor={(item) => item.type}
        renderItem={renderBlockItem}
        contentContainerStyle={styles.scrollContent}
        ListFooterComponent={
          getTotalSongs() > 0 ? (
            <TouchableOpacity
              style={styles.saveListButton}
              onPress={handleSaveList}
            >
              <Ionicons name="save" size={20} color="#fff" />
              <Text style={styles.saveListButtonText}>
                {isListComplete() ? 'Guardar Lista Completa' : 'Guardar Lista'}
              </Text>
            </TouchableOpacity>
          ) : null
        }
      />

      <SuggestionsModal
        visible={showSuggestions}
        onClose={() => {
          setShowSuggestions(false);
          setCurrentBlock(null);
          setSearchQuery('');
          setSelectedTags([]);
          setSuggestedTags([]);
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
        moodFilter={moodFilter}
        onMoodFilterChange={setMoodFilter}
        theme={params.theme as string || 'adoración'}
        selectedTags={selectedTags}
        onTagToggle={handleTagToggle}
        suggestedTags={suggestedTags}
        loadingSuggestedTags={loadingSuggestedTags}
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

      {/* Intersection Dialog Modal */}
      <Modal
        visible={showIntersectionDialog && intersectionData !== null}
        transparent={true}
        animationType="fade"
        onRequestClose={() => {
          setShowIntersectionDialog(false);
          setIntersectionData(null);
        }}
      >
        <View style={styles.intersectionModalOverlay}>
          <View style={styles.intersectionModalContent}>
            <Text style={styles.intersectionModalTitle}>
              ¿Dónde deseas colocar "{intersectionData?.draggedBlock.title}"?
            </Text>
            
            <TouchableOpacity
              style={[
                styles.intersectionButton,
                { borderColor: intersectionData?.nextBlock?.color || QuadrangularTheme.purple }
              ]}
              onPress={() => handleIntersectionChoice('before')}
            >
              <Text style={styles.intersectionButtonText}>
                Antes de "{intersectionData?.nextBlock?.title}"
              </Text>
              <Text style={styles.intersectionButtonSubtext}>
                (Heredará color {intersectionData?.nextBlock?.color === QuadrangularTheme.red ? 'Rojo' : 
                  intersectionData?.nextBlock?.color === QuadrangularTheme.blue ? 'Azul' : 
                  intersectionData?.nextBlock?.color === QuadrangularTheme.yellow ? 'Amarillo' : 'Morado'})
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[
                styles.intersectionButton,
                { borderColor: intersectionData?.prevBlock?.color || QuadrangularTheme.purple }
              ]}
              onPress={() => handleIntersectionChoice('after')}
            >
              <Text style={styles.intersectionButtonText}>
                Después de "{intersectionData?.prevBlock?.title}"
              </Text>
              <Text style={styles.intersectionButtonSubtext}>
                (Heredará color {intersectionData?.prevBlock?.color === QuadrangularTheme.red ? 'Rojo' : 
                  intersectionData?.prevBlock?.color === QuadrangularTheme.blue ? 'Azul' : 
                  intersectionData?.prevBlock?.color === QuadrangularTheme.yellow ? 'Amarillo' : 'Morado'})
              </Text>
            </TouchableOpacity>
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
  intersectionModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  intersectionModalContent: {
    backgroundColor: QuadrangularTheme.background.secondary,
    borderRadius: 16,
    padding: 24,
    width: '85%',
    gap: 16,
  },
  intersectionModalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: QuadrangularTheme.text.primary,
    textAlign: 'center',
    marginBottom: 8,
  },
  intersectionButton: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 2,
    backgroundColor: QuadrangularTheme.background.card,
  },
  intersectionButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: QuadrangularTheme.text.primary,
    textAlign: 'center',
  },
  intersectionButtonSubtext: {
    fontSize: 13,
    color: QuadrangularTheme.text.secondary,
    textAlign: 'center',
    marginTop: 4,
  },
});
