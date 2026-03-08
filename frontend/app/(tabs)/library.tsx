import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  RefreshControl,
  Modal,
  ScrollView,
  Switch,
  useColorScheme,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { apiClient, Song } from '../../lib/api';
import { getSongTags, filterSongsByQuery } from '../../lib/utils';
import { QuadrangularTheme, Texts, BlockColors, getTheme } from '../../constants/theme';
import { ImportProgressModal } from '../../components/ImportProgressModal';
import { OfflineStatusBanner } from '../../components/OfflineStatusBanner';
import { DebugLogger } from '../../components/DebugLogger';
import { CustomAlert } from '../../components/CustomAlert';

type ImportTab = 'individual' | 'bulk';
type BulkImportMode = 'add_only' | 'link';

export default function LibraryScreen() {
  const [songs, setSongs] = useState<Song[]>([]);
  const [filteredSongs, setFilteredSongs] = useState<Song[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const colorScheme = useColorScheme();
  const theme = getTheme(colorScheme === 'dark');
  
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
  const [linkedPlaylistName, setLinkedPlaylistName] = useState<string>('');
  const [syncUpdates, setSyncUpdates] = useState<number>(0);
  
  // Song detail modal state
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedSong, setSelectedSong] = useState<Song | null>(null);
  const [editedTags, setEditedTags] = useState<string[]>([]);
  const [newTag, setNewTag] = useState<string>('');
  const [editedBpm, setEditedBpm] = useState<string>('');
  const [editedKey, setEditedKey] = useState<string>('');
  const [editedMood, setEditedMood] = useState<string>('');
  const [editedTheme, setEditedTheme] = useState<string>('');
  const [savingDetails, setSavingDetails] = useState(false);
  const [manualBpmEdit, setManualBpmEdit] = useState(false); // Switch para edición manual de BPM
  const [showThemeModal, setShowThemeModal] = useState(false); // Modal para editar tema

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [songForSetlist, setSongForSetlist] = useState<Song | null>(null);
  
  // Import progress state
  const [progressVisible, setProgressVisible] = useState(false);
  const [progressCurrent, setProgressCurrent] = useState(0);
  const [progressTotal, setProgressTotal] = useState(0);
  const [progressMessage, setProgressMessage] = useState('Analizando canciones...');
  const [currentSongTitle, setCurrentSongTitle] = useState('');
  const [processedSongs, setProcessedSongs] = useState<string[]>([]);
  const [isImportComplete, setIsImportComplete] = useState(false);
  
  // Ref for polling interval
  const pollingIntervalRef = useRef<number | null>(null);
  
  // Debug logger state
  const [showDebugLogger, setShowDebugLogger] = useState(false);
  const [debugTapCount, setDebugTapCount] = useState(0);
  
  // Custom alert state
  const [customAlert, setCustomAlert] = useState<{
    visible: boolean;
    title: string;
    message: string;
    buttons: Array<{ text: string; onPress?: () => void; style?: 'default' | 'cancel' | 'destructive' }>;
    icon?: string;
  }>({
    visible: false,
    title: '',
    message: '',
    buttons: [],
  });
  
  const { getIdToken } = useAuth();
  const router = useRouter();
  
  const showCustomAlert = (
    title: string,
    message: string,
    buttons: Array<{ text: string; onPress?: () => void; style?: 'default' | 'cancel' | 'destructive' }> = [{ text: 'OK' }],
    icon?: string
  ) => {
    setCustomAlert({ visible: true, title, message, buttons, icon });
  };
  
  const hideCustomAlert = () => {
    setCustomAlert((prev) => ({ ...prev, visible: false }));
  };

  const loadSongs = async () => {
    try {
      console.log('🎵 Loading songs from API...');
      const token = await getIdToken();
      console.log('🔑 Token received:', token ? 'YES' : 'NO');
      
      if (!token) {
        console.error('❌ No authentication token available');
        showCustomAlert('Error', 'No se pudo obtener el token de autenticación. Por favor, cierra sesión e ingresa nuevamente.', [{ text: 'OK' }], 'alert-circle');
        return;
      }
      
      apiClient.setToken(token);
      console.log('📡 Fetching songs from backend...');
      const response = await apiClient.getSongs();
      console.log('✅ Songs loaded:', response.songs.length);
      setSongs(response.songs);
      setFilteredSongs(response.songs);
    } catch (error: any) {
      console.error('❌ Error loading songs:', error);
      showCustomAlert('Error', error.message || 'No se pudieron cargar las canciones', [{ text: 'OK' }], 'alert-circle');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadSongs();
  }, []);

  // Cleanup polling interval on unmount
  useEffect(() => {
    return () => {
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
        pollingIntervalRef.current = null;
      }
    };
  }, []);

  // Check playlist status when screen comes into focus (e.g., returning from YouTube)
  useFocusEffect(
    useCallback(() => {
      checkPlaylistStatus();
    }, [])
  );

  const checkPlaylistStatus = async () => {
    try {
      const token = await getIdToken();
      if (token) {
        apiClient.setToken(token);
        // API returns { linked_playlist: { url, name, ... } } or { linked_playlist: null }
        const linkedResponse = await apiClient.getLinkedPlaylist();
        if (linkedResponse.linked_playlist) {
          setHasLinkedPlaylist(true);
          setLinkedPlaylistName(linkedResponse.linked_playlist.playlist_title || 'Playlist Vinculada');
          // API returns { count, new_songs: [...] }
          const syncResponse = await apiClient.checkPlaylistSync();
          if (syncResponse.count > 0) {
            setSyncUpdates(syncResponse.count);
            // Mostrar notificación de nuevas canciones
            showCustomAlert(
              '🎵 Nuevas Canciones Disponibles',
              `Se detectaron ${syncResponse.count} nueva(s) cancion(es) en tu playlist vinculada. ¿Deseas sincronizarlas ahora?`,
              [
                { text: 'Después', style: 'cancel' },
                { text: 'Sincronizar', onPress: handleSyncPlaylist }
              ],
              'musical-notes'
            );
          }
        } else {
          setHasLinkedPlaylist(false);
          setLinkedPlaylistName('');
        }
      }
    } catch (error) {
      // No linked playlist or error checking - that's ok
    }
  };

  const handleSyncPlaylist = async () => {
    setProgressVisible(true);
    setProgressCurrent(0);
    setProgressTotal(100); // Progreso simulado
    setProgressMessage('Sincronizando playlist...');
    
    // Simular progreso mientras se procesa
    const progressInterval = setInterval(() => {
      setProgressCurrent((prev) => {
        if (prev < 90) return prev + 15;
        return prev;
      });
    }, 400);
    
    try {
      const token = await getIdToken();
      if (token) {
        apiClient.setToken(token);
        // Fetch current linked playlist to re-sync
        const linkedResponse = await apiClient.getLinkedPlaylist();
        if (linkedResponse.linked_playlist) {
          setImporting(true);
          console.log('🔄 Syncing playlist:', linkedResponse.linked_playlist.playlist_url);
          const response = await apiClient.linkPlaylist(linkedResponse.linked_playlist.playlist_url, true);
          const importedCount = response.imported || syncUpdates;
          
          clearInterval(progressInterval);
          setProgressCurrent(100);
          
          // Breve pausa para mostrar el 100%
          await new Promise(resolve => setTimeout(resolve, 500));
          setProgressVisible(false);
          
          let message = `Se importaron ${importedCount} nueva(s) canción(es) exitosamente.`;
          if (response.failed > 0) {
            message += `\n\nNota: ${response.failed} canción(es) no pudieron ser importadas (videos no disponibles o privados).`;
          }
          
          showCustomAlert('✅ Sincronización Completa', message, [{ text: 'OK' }], 'checkmark-circle');
          setSyncUpdates(0);
          loadSongs();
        }
      }
    } catch (error: any) {
      clearInterval(progressInterval);
      setProgressVisible(false);
      console.error('❌ Sync error:', error);
      showCustomAlert('Error', error.message, [{ text: 'OK' }], 'alert-circle');
    } finally {
      setImporting(false);
    }
  };

  const handleUnlinkPlaylist = async () => {
    showCustomAlert(
      'Desvincular Playlist',
      `¿Estás seguro que deseas desvincular "${linkedPlaylistName}"?\n\nDejarás de recibir notificaciones de nuevas canciones. Las canciones ya importadas permanecerán en tu biblioteca.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Desvincular',
          style: 'destructive',
          onPress: async () => {
            try {
              const token = await getIdToken();
              if (token) {
                apiClient.setToken(token);
                await apiClient.unlinkPlaylist();
                setHasLinkedPlaylist(false);
                setLinkedPlaylistName('');
                setSyncUpdates(0);
                showCustomAlert('✅ Éxito', 'Playlist desvinculada correctamente', [{ text: 'OK' }], 'checkmark-circle');
              }
            } catch (error: any) {
              showCustomAlert('Error', error.message, [{ text: 'OK' }], 'alert-circle');
            }
          },
        },
      ],
      'unlink'
    );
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
      showCustomAlert('Error', 'Por favor ingresa una URL de YouTube', [{ text: 'OK' }], 'alert-circle');
      return;
    }

    console.log('\n🎬 ========== IMPORT SONG START ==========');
    console.log('📌 URL to import:', youtubeUrl);
    
    setImporting(true);
    setProgressVisible(true);
    setProgressCurrent(0);
    setProgressTotal(1);
    setProgressMessage('Analizando canción...');
    
    try {
      console.log('🔐 Getting Firebase ID token...');
      const token = await getIdToken();
      console.log('✅ Token received:', token ? `YES (${token.substring(0, 30)}...)` : 'NO TOKEN');
      
      if (!token) {
        console.error('❌ No token available!');
        throw new Error('No se pudo obtener el token de autenticación. Cierra sesión y vuelve a ingresar.');
      }
      
      console.log('🔗 Setting token in API client...');
      apiClient.setToken(token);
      
      console.log('📤 Calling apiClient.importSong...');
      setProgressCurrent(1);
      const response = await apiClient.importSong(youtubeUrl);
      
      console.log('✅ Import successful! Response:', response);
      
      // Breve pausa para mostrar el 100%
      await new Promise(resolve => setTimeout(resolve, 500));
      
      setProgressVisible(false);
      showCustomAlert('Éxito', response.message, [{ text: 'OK' }], 'checkmark-circle');
      setYoutubeUrl('');
      setShowImportModal(false);
      loadSongs();
      
      console.log('🎬 ========== IMPORT SONG SUCCESS ==========\n');
    } catch (error: any) {
      console.error('❌ ========== IMPORT SONG FAILED ==========');
      console.error('Error name:', error.name);
      console.error('Error message:', error.message);
      console.error('Error stack:', error.stack);
      console.error('Full error object:', JSON.stringify(error, null, 2));
      console.error('❌ ==========================================\n');
      
      setProgressVisible(false);
      
      // Mostrar error detallado al usuario
      const errorMessage = error.message || 'Error desconocido al importar canción';
      const detailedError = `${errorMessage}\n\n🔍 Detalles técnicos:\nURL: ${youtubeUrl}\nError: ${error.name || 'Unknown'}`;
      
      showCustomAlert(
        'Error al Importar', 
        detailedError,
        [
          { text: 'Copiar Error', onPress: () => console.log('Error to copy:', detailedError) },
          { text: 'OK' }
        ], 
        'alert-circle'
      );
    } finally {
      setImporting(false);
    }
  };

  const handleAddToQueue = () => {
    if (!youtubeUrl) {
      showCustomAlert('Error', 'Por favor ingresa una URL de YouTube', [{ text: 'OK' }], 'alert-circle');
      return;
    }
    if (urlQueue.includes(youtubeUrl)) {
      showCustomAlert('Error', 'Esta URL ya está en la cola', [{ text: 'OK' }], 'alert-circle');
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
      showCustomAlert('Error', 'No hay URLs en la cola', [{ text: 'OK' }], 'alert-circle');
      return;
    }

    setImporting(true);
    setProgressVisible(true);
    setProgressCurrent(0);
    setProgressTotal(urlQueue.length);
    setProgressMessage('Importando y analizando con IA...');
    setProcessedSongs([]);
    setIsImportComplete(false);

    let successCount = 0;
    let failCount = 0;
    const failedUrls: string[] = [];
    const processedTitles: string[] = [];

    try {
      const token = await getIdToken();
      if (token) {
        apiClient.setToken(token);
        
        // Importar canciones una por una para mostrar progreso REAL
        for (let i = 0; i < urlQueue.length; i++) {
          setProgressCurrent(i);
          
          // Extraer título simple del URL para mostrar mientras procesa
          const urlMatch = urlQueue[i].match(/[?&]v=([^&]+)/);
          const tempTitle = urlMatch ? `Video ${urlMatch[1]}` : `Canción ${i + 1}`;
          setCurrentSongTitle(`Procesando: ${tempTitle}...`);
          
          try {
            const response = await apiClient.importSong(urlQueue[i]);
            const songTitle = response.song?.metadata?.title || tempTitle;
            successCount++;
            processedTitles.push(songTitle);
            setProcessedSongs([...processedTitles]);
            setCurrentSongTitle(songTitle);
            
            // Actualizar progreso
            setProgressCurrent(i + 1);
            
            // Pequeña pausa para que se vea el título
            await new Promise(resolve => setTimeout(resolve, 300));
          } catch (error) {
            failCount++;
            failedUrls.push(urlQueue[i]);
            setProcessedSongs([...processedTitles, `❌ Error: ${tempTitle}`]);
          }
        }
        
        // Marcar como completado
        setProgressMessage('¡Importación completada!');
        setCurrentSongTitle('');
        setIsImportComplete(true);
        
        // El usuario debe presionar "Listo" para cerrar
        // No cerrar automáticamente
        
        setUrlQueue([]);
        setShowImportModal(false);
        loadSongs();
      }
    } catch (error: any) {
      setProgressVisible(false);
      setIsImportComplete(false);
      setProcessedSongs([]);
      setCurrentSongTitle('');
      showCustomAlert('Error al Importar', error.message || 'Error importando canciones', [{ text: 'OK' }], 'alert-circle');
    } finally {
      setImporting(false);
    }
  };

  const handleImportPlaylist = async () => {
    if (!playlistUrl) {
      showCustomAlert('Error', 'Por favor ingresa una URL de playlist de YouTube', [{ text: 'OK' }], 'alert-circle');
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
          
          showCustomAlert(
            'Advertencia',
            `Ya tienes una playlist vinculada:\n"${currentPlaylist?.playlist_title || 'Playlist actual'}"\n\nSi vinculas esta nueva playlist, perderás la sincronización automática con la anterior. ¿Deseas continuar?`,
            [
              { text: 'Cancelar', style: 'cancel' },
              {
                text: 'Continuar',
                style: 'destructive',
                onPress: () => executeBulkImport(),
              },
            ],
            'warning'
          );
        }
      } catch (error) {
        // If we can't fetch, show generic warning
        showCustomAlert(
          'Advertencia',
          'Ya tienes una playlist vinculada. Si vinculas esta nueva, perderás la sincronización automática con la anterior. ¿Deseas continuar?',
          [
            { text: 'Cancelar', style: 'cancel' },
            {
              text: 'Continuar',
              style: 'destructive',
              onPress: () => executeBulkImport(),
            },
          ],
          'warning'
        );
      }
    } else {
      executeBulkImport();
    }
  };

  const executeBulkImport = async () => {
    setImporting(true);
    setProgressVisible(true);
    setProgressCurrent(0);
    setProgressTotal(1); // Will be updated when we get actual count
    setProgressMessage('Conectando con YouTube...');
    setProcessedSongs([]);
    setIsImportComplete(false);
    setCurrentSongTitle('Extrayendo videos de la playlist...');
    
    try {
      const token = await getIdToken();
      if (token) {
        apiClient.setToken(token);
        const shouldLink = bulkMode === 'link';
        
        // Mensaje inicial
        setProgressMessage('Analizando playlist...');
        setCurrentSongTitle('Detectando canciones...');
        
        // Start the import (don't await - we'll poll for progress)
        apiClient.linkPlaylist(playlistUrl, shouldLink)
          .then((response) => {
            // Import completed
            console.log('✅ Import completed:', response);
            
            // Stop polling
            if (pollingIntervalRef.current) {
              clearInterval(pollingIntervalRef.current);
              pollingIntervalRef.current = null;
            }
            
            // Update final state
            const totalSongs = response.imported + response.failed;
            setProgressTotal(totalSongs);
            setProgressCurrent(totalSongs);
            setProgressMessage('¡Importación completada!');
            setIsImportComplete(true);
            
            if (shouldLink) {
              setHasLinkedPlaylist(true);
              setLinkedPlaylistName(response.playlist_title || 'Playlist Vinculada');
            }
            
            setPlaylistUrl('');
            setShowImportModal(false);
            loadSongs();
            
            // Mostrar mensaje detallado con estadísticas de análisis de IA
            const newAnalyses = response.new_analyses || 0;
            const cacheHits = response.cache_hits || 0;
            const aiFailures = response.ai_failures || 0;
            const totalAnalyzed = newAnalyses + cacheHits;
            
            let detailMessage = `Se importaron ${response.imported} canción(es) exitosamente.`;
            
            if (newAnalyses > 0) {
              detailMessage += `\n\n📊 Se analizaron ${newAnalyses} canción(es) con IA.`;
              
              if (aiFailures > 0) {
                const remainingQuota = newAnalyses - aiFailures;
                detailMessage += `\n\n⚠️ Límite de IA alcanzado después de ${remainingQuota} análisis.`;
                detailMessage += `\n\nℹ️ Las ${aiFailures} canciones restantes se guardaron con análisis básico.`;
                detailMessage += `\n\n💎 Contrata Premium para análisis ilimitados, o espera 24 horas para que se renueve tu cuota gratuita y puedas analizar las canciones faltantes.`;
              }
            }
            
            if (cacheHits > 0) {
              detailMessage += `\n\n⚡ ${cacheHits} canción(es) usaron análisis previo (sin consumir cuota de IA).`;
            }
            
            if (response.failed > 0) {
              detailMessage += `\n\n❌ ${response.failed} canción(es) no pudieron importarse (videos privados o no disponibles).`;
            }
            
            showCustomAlert('✅ Importación Completa', detailMessage, [{ text: 'OK' }], 'checkmark-circle');
            
            if (shouldLink) {
              setTimeout(checkPlaylistStatus, 1000);
            }
          })
          .catch((error: any) => {
            // Stop polling on error
            if (pollingIntervalRef.current) {
              clearInterval(pollingIntervalRef.current);
              pollingIntervalRef.current = null;
            }
            
            setProgressVisible(false);
            setIsImportComplete(false);
            setProcessedSongs([]);
            setCurrentSongTitle('');
            showCustomAlert('Error al Importar', error.message, [{ text: 'OK' }], 'alert-circle');
            setImporting(false);
          });
        
        // Start polling for progress every 2 seconds
        pollingIntervalRef.current = setInterval(async () => {
          try {
            const progressData = await apiClient.getImportProgress();
            
            if (progressData.has_progress) {
              // Update progress UI
              setProgressTotal(progressData.total);
              setProgressCurrent(progressData.current);
              setCurrentSongTitle(progressData.current_song || '');
              
              if (progressData.processed_songs && progressData.processed_songs.length > 0) {
                setProcessedSongs(progressData.processed_songs);
              }
              
              // Update message based on progress
              const percentage = progressData.total > 0 
                ? Math.round((progressData.current / progressData.total) * 100)
                : 0;
              setProgressMessage(`Procesando canciones (${percentage}%)...`);
              
              // If completed, stop polling
              if (progressData.status === 'completed' && pollingIntervalRef.current) {
                clearInterval(pollingIntervalRef.current);
                pollingIntervalRef.current = null;
              }
            }
          } catch (pollingError) {
            console.error('⚠️ Error polling progress:', pollingError);
          }
        }, 2000);
      }
    } catch (error: any) {
      // Stop polling on error
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
        pollingIntervalRef.current = null;
      }
      
      setProgressVisible(false);
      setIsImportComplete(false);
      setProcessedSongs([]);
      setCurrentSongTitle('');
      showCustomAlert('Error al Importar', error.message, [{ text: 'OK' }], 'alert-circle');
      setImporting(false);
    }
  };

  const handleDeleteSong = async (songId: string, songTitle: string) => {
    showCustomAlert(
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
                showCustomAlert('Éxito', 'Canción eliminada', [{ text: 'OK' }], 'checkmark-circle');
                loadSongs();
              }
            } catch (error: any) {
              showCustomAlert('Error', error.message, [{ text: 'OK' }], 'alert-circle');
            }
          },
        },
      ],
      'trash'
    );
  };

  const handleOpenSongDetails = (song: Song) => {
    setSelectedSong(song);
    setEditedTags([...(song.metadata.tags || [])]);
    setNewTag('');
    setEditedBpm(song.metadata.bpm?.toString() || '');
    setEditedKey(song.metadata.key || '');
    setEditedMood(song.metadata.mood || '');
    setEditedTheme(song.metadata.theme || '');
    setManualBpmEdit(false); // Siempre inicia deshabilitado
    setShowDetailModal(true);
  };

  const handleAddTag = () => {
    const trimmedTag = newTag.trim();
    if (trimmedTag && !editedTags.includes(trimmedTag)) {
      setEditedTags([...editedTags, trimmedTag]);
      setNewTag('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setEditedTags(editedTags.filter(tag => tag !== tagToRemove));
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
        
        // Use edited tags array directly
        if (editedTags.length > 0) {
          updates.tags = editedTags;
        }
        
        // Solo enviar BPM si está en modo manual Y cambió
        if (manualBpmEdit) {
          const originalBpm = selectedSong.metadata.bpm;
          const newBpm = editedBpm ? parseInt(editedBpm) : undefined;
          if (newBpm !== undefined && newBpm !== originalBpm) {
            updates.bpm = newBpm;
          }
        }
        
        // Only send key if it changed
        if (editedKey && editedKey !== selectedSong.metadata.key) {
          updates.key = editedKey;
        }
        
        // Only send mood if it changed
        if (editedMood && editedMood !== selectedSong.metadata.mood) {
          updates.mood = editedMood;
        }
        
        // Only send theme if it changed
        if (editedTheme && editedTheme !== selectedSong.metadata.theme) {
          updates.theme = editedTheme;
        }

        await apiClient.updateSong(selectedSong.id, updates);
        
        // Reload songs to get updated data including auto-adjusted BPM
        await loadSongs();
        
        showCustomAlert('Éxito', 'Canción actualizada', [{ text: 'OK' }], 'checkmark-circle');
        setShowDetailModal(false);
      }
    } catch (error: any) {
      showCustomAlert('Error', error.message, [{ text: 'OK' }], 'alert-circle');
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
      <Text style={[styles.tabDescription, { color: theme.text.secondary }]}>
        Pega el enlace de YouTube de la canción que deseas agregar a tu biblioteca
      </Text>
      <View style={[styles.inputContainer, { backgroundColor: theme.background.secondary, borderColor: theme.background.card }]}>
        <Ionicons name="logo-youtube" size={20} color="#ff0000" style={styles.inputIcon} />
        <TextInput
          style={[styles.input, { color: theme.text.primary }]}
          placeholder="https://youtube.com/watch?v=..."
          placeholderTextColor={theme.text.disabled}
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
        <Text style={[styles.addToQueueButtonText, { color: QuadrangularTheme.purple }]}>Agregar a Cola</Text>
      </TouchableOpacity>

      {/* Queue Display */}
      {urlQueue.length > 0 && (
        <View style={[styles.queueContainer, { backgroundColor: theme.background.secondary }]}>
          <Text style={[styles.queueTitle, { color: theme.text.primary }]}>Cola de Importación ({urlQueue.length})</Text>
          {urlQueue.map((url, index) => (
            <View key={index} style={[styles.queueItem, { backgroundColor: theme.background.card }]}>
              <Text style={[styles.queueItemText, { color: theme.text.primary }]} numberOfLines={1}>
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

      <Text style={[styles.helpText, { color: theme.text.secondary }]}>
        💡 Agrega múltiples URLs a la cola antes de importar
      </Text>
    </View>
  );

  // Render function for bulk/playlist import tab
  const renderBulkTab = () => (
    <View style={styles.tabPane}>
      <Text style={[styles.tabDescription, { color: theme.text.secondary }]}>
        Importa todas las canciones de una playlist de YouTube
      </Text>
      <Text style={[styles.helpText, { marginBottom: 12, marginTop: 4, color: theme.text.secondary }]}>
        ℹ️ Puedes importar hasta 200 canciones por playlist
      </Text>
      <View style={[styles.inputContainer, { backgroundColor: theme.background.secondary, borderColor: theme.background.card }]}>
        <Ionicons name="list" size={20} color="#ff0000" style={styles.inputIcon} />
        <TextInput
          style={[styles.input, { color: theme.text.primary }]}
          placeholder="https://youtube.com/playlist?list=..."
          placeholderTextColor={theme.text.disabled}
          value={playlistUrl}
          onChangeText={setPlaylistUrl}
          autoCapitalize="none"
          autoCorrect={false}
          editable={!importing}
        />
      </View>

      {/* Mode Selection */}
      <View style={styles.modeSelectionContainer}>
        <Text style={[styles.modeLabel, { color: theme.text.primary }]}>Modo de Importación:</Text>
        
        <TouchableOpacity
          style={[styles.radioOption, { backgroundColor: theme.background.secondary }]}
          onPress={() => setBulkMode('add_only')}
          disabled={importing}
        >
          <View style={styles.radioCircle}>
            {bulkMode === 'add_only' && <View style={styles.radioSelected} />}
          </View>
          <View style={styles.radioTextContainer}>
            <Text style={[styles.radioText, { color: theme.text.primary }]}>Solo agregar canciones</Text>
            <Text style={[styles.radioSubtext, { color: theme.text.secondary }]}>Importa las canciones sin vincular la playlist</Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.radioOption, { backgroundColor: theme.background.secondary }]}
          onPress={() => setBulkMode('link')}
          disabled={importing}
        >
          <View style={styles.radioCircle}>
            {bulkMode === 'link' && <View style={styles.radioSelected} />}
          </View>
          <View style={styles.radioTextContainer}>
            <Text style={[styles.radioText, { color: theme.text.primary }]}>Vincular Playlist</Text>
            <Text style={[styles.radioSubtext, { color: theme.text.secondary }]}>Sincroniza automáticamente nuevas canciones</Text>
            <Text style={styles.radioWarning}>⚠️ La playlist debe ser pública o sin listar</Text>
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
      <Text style={[styles.helpText, { color: theme.text.secondary }]}>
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
      <View style={[styles.songCard, { backgroundColor: theme.background.secondary, borderColor: theme.background.card }]}>
        <TouchableOpacity
          style={styles.songCardContent}
          onPress={() => handleOpenSongDetails(item)}
        >
          <View style={styles.songHeader}>
            <Ionicons
              name="musical-note"
              size={20}
              color={
                item.metadata.mood === 'Fast/High-Energy'
                  ? BlockColors.rapidas
                  : BlockColors.lentas
              }
            />
            <View style={styles.songInfo}>
              <Text style={[styles.songTitle, { color: theme.text.primary }]} numberOfLines={1}>
                {item.metadata.title}
              </Text>
              {item.metadata.artist && (
                <Text style={[styles.songArtist, { color: theme.text.secondary }]} numberOfLines={1}>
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
              <View style={[styles.metadataTag, { backgroundColor: theme.background.card, borderColor: theme.background.card }]}>
                <Ionicons name="pulse" size={12} color={theme.text.secondary} />
                <Text style={[styles.metadataText, { color: theme.text.secondary }]}>{item.metadata.bpm} BPM</Text>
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
                <View key={index} style={[styles.tagBadge, { backgroundColor: theme.background.card, borderColor: theme.background.card }]}>
                  <Text style={[styles.tagText, { color: theme.text.secondary }]}>{tag}</Text>
                </View>
              ))}
              {displayTags.length > 4 && (
                <View style={[styles.tagBadge, { backgroundColor: theme.background.card, borderColor: theme.background.card }]}>
                  <Text style={[styles.tagText, { color: theme.text.secondary }]}>+{displayTags.length - 4}</Text>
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
      <View style={[styles.centerContainer, { backgroundColor: theme.background.primary }]}>
        <ActivityIndicator size="large" color={QuadrangularTheme.purple} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.background.primary }]}>
      <OfflineStatusBanner />

      {/* Linked Playlist Banner */}
      {hasLinkedPlaylist && !syncUpdates && (
        <View style={[styles.linkedPlaylistBanner, { backgroundColor: theme.background.secondary, borderBottomColor: theme.background.card }]}>
          <View style={styles.linkedPlaylistContent}>
            <Ionicons name="link" size={20} color={QuadrangularTheme.purple} />
            <Text style={[styles.linkedPlaylistText, { color: theme.text.primary }]} numberOfLines={1}>
              {linkedPlaylistName}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.unlinkButton}
            onPress={handleUnlinkPlaylist}
          >
            <Ionicons name="close-circle-outline" size={20} color={theme.text.secondary} />
          </TouchableOpacity>
        </View>
      )}

      {/* Sync Banner */}
      {syncUpdates > 0 && (
        <View style={[styles.syncBanner, { backgroundColor: theme.background.secondary, borderBottomColor: theme.background.card }]}>
          <View style={styles.syncBannerContent}>
            <Ionicons name="sync" size={20} color={QuadrangularTheme.purple} />
            <Text style={[styles.syncBannerText, { color: theme.text.primary }]}>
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
      <TouchableOpacity
          onPress={() => {
            const newCount = debugTapCount + 1;
            setDebugTapCount(newCount);
            if (newCount >= 7) {
              setShowDebugLogger(true);
              setDebugTapCount(0);
            }
            setTimeout(() => setDebugTapCount(0), 2000);
          }}
        >
          <Ionicons name="search" size={20} color={theme.text.secondary} style={styles.searchIcon} />
        </TouchableOpacity>

      {/* Search Bar */}
      <View style={[styles.searchBarContainer, { backgroundColor: theme.background.secondary, borderColor: theme.background.card }]}>
        <Ionicons name="search" size={20} color={theme.text.secondary} style={styles.searchIcon} />
        <TextInput
          style={[styles.searchBar, { color: theme.text.primary }]}
          placeholder="Buscar por nombre, artista, etiquetas o descripción..."
          placeholderTextColor={theme.text.disabled}
          value={searchQuery}
          onChangeText={handleSearch}
          returnKeyType="search"
        />
        {searching && <ActivityIndicator size="small" color={QuadrangularTheme.purple} />}
        {searchQuery.length > 0 && !searching && (
          <TouchableOpacity onPress={() => handleSearch('')}>
            <Ionicons name="close-circle" size={20} color={theme.text.secondary} />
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
          <Ionicons name="musical-notes" size={64} color={theme.text.disabled} />
          <Text style={[styles.emptyText, { color: theme.text.primary }]}>
            {searchQuery ? 'No se encontraron canciones' : Texts.library.empty}
          </Text>
          <Text style={[styles.emptySubtext, { color: theme.text.secondary }]}>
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
        <View style={[styles.modalContainer, { backgroundColor: theme.background.primary }]}>
          <View style={[styles.modalHeader, { backgroundColor: theme.background.secondary, borderBottomColor: theme.background.card }]}>
            <Text style={[styles.modalTitle, { color: theme.text.primary }]}>Agregar a Biblioteca</Text>
            <TouchableOpacity onPress={() => setShowImportModal(false)}>
              <Ionicons name="close" size={28} color={theme.text.primary} />
            </TouchableOpacity>
          </View>

          {/* Tabs */}
          <View style={[styles.tabsContainer, { backgroundColor: theme.background.secondary }]}>
            <TouchableOpacity
              style={[styles.tab, activeTab === 'individual' && styles.tabActive]}
              onPress={() => setActiveTab('individual')}
            >
              <Ionicons
                name="musical-note"
                size={20}
                color={activeTab === 'individual' ? QuadrangularTheme.purple : theme.text.secondary}
              />
              <Text style={[styles.tabText, activeTab === 'individual' && styles.tabTextActive, { color: activeTab === 'individual' ? QuadrangularTheme.purple : theme.text.secondary }]}>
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
                color={activeTab === 'bulk' ? QuadrangularTheme.purple : theme.text.secondary}
              />
              <Text style={[styles.tabText, activeTab === 'bulk' && styles.tabTextActive, { color: activeTab === 'bulk' ? QuadrangularTheme.purple : theme.text.secondary }]}>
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
        <View style={[styles.modalContainer, { backgroundColor: theme.background.primary }]}>
          <View style={[styles.modalHeader, { backgroundColor: theme.background.secondary, borderBottomColor: theme.background.card }]}>
            <Text style={[styles.modalTitle, { color: theme.text.primary }]}>Detalles de la Canción</Text>
            <TouchableOpacity onPress={() => setShowDetailModal(false)}>
              <Ionicons name="close" size={28} color={theme.text.primary} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.detailContent}>
            {selectedSong && (
              <>
                <View style={styles.detailSection}>
                  <Text style={[styles.detailTitle, { color: theme.text.primary }]}>{selectedSong.metadata.title}</Text>
                  {selectedSong.metadata.artist && (
                    <Text style={[styles.detailArtist, { color: theme.text.secondary }]}>{selectedSong.metadata.artist}</Text>
                  )}
                </View>

                <View style={styles.detailSection}>
                  <Text style={[styles.detailLabel, { color: theme.text.primary }]}>Etiquetas</Text>
                  
                  {/* Current tags as chips */}
                  {editedTags.length > 0 && (
                    <View style={styles.currentTagsWrapper}>
                      {editedTags.map((tag, index) => (
                        <View key={index} style={[styles.tagChip, { backgroundColor: theme.background.card }]}>
                          <Text style={[styles.tagChipText, { color: theme.text.primary }]}>{tag}</Text>
                          <TouchableOpacity
                            onPress={() => handleRemoveTag(tag)}
                            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                          >
                            <Ionicons name="close-circle" size={18} color={theme.text.secondary} />
                          </TouchableOpacity>
                        </View>
                      ))}
                    </View>
                  )}
                  
                  {/* Add new tag input */}
                  <View style={[styles.addTagContainer, { backgroundColor: theme.background.card }]}>
                    <TextInput
                      style={[styles.tagInput, { color: theme.text.primary }]}
                      placeholder="Agregar etiqueta..."
                      placeholderTextColor={theme.text.disabled}
                      value={newTag}
                      onChangeText={setNewTag}
                      onSubmitEditing={handleAddTag}
                    />
                    <TouchableOpacity
                      style={styles.addTagButton}
                      onPress={handleAddTag}
                      disabled={!newTag.trim()}
                    >
                      <Ionicons name="add-circle" size={28} color={newTag.trim() ? QuadrangularTheme.purple : theme.text.disabled} />
                    </TouchableOpacity>
                  </View>
                  
                  {selectedSong.metadata.suggested_tags && selectedSong.metadata.suggested_tags.length > 0 && (
                    <View style={styles.suggestedTagsContainer}>
                      <Text style={[styles.suggestedTagsLabel, { color: theme.text.secondary }]}>Sugerencias de IA:</Text>
                      <View style={styles.suggestedTagsWrapper}>
                        {selectedSong.metadata.suggested_tags
                          .filter(tag => !editedTags.includes(tag))
                          .map((tag, index) => (
                            <TouchableOpacity
                              key={index}
                              style={[styles.suggestedTagBadge, { backgroundColor: theme.background.secondary, borderColor: QuadrangularTheme.purple + '40' }]}
                              onPress={() => {
                                if (!editedTags.includes(tag)) {
                                  setEditedTags([...editedTags, tag]);
                                }
                              }}
                            >
                              <Text style={[styles.suggestedTagText, { color: theme.text.primary }]}>{tag}</Text>
                              <Ionicons name="add-circle-outline" size={14} color={QuadrangularTheme.purple} />
                            </TouchableOpacity>
                          ))}
                      </View>
                    </View>
                  )}
                </View>

                <View style={styles.metadataRow}>
                  <View style={styles.metadataColumn}>
                    <View style={styles.fieldHeader}>
                      <Text style={[styles.detailLabel, { color: theme.text.primary }]}>BPM</Text>
                      <View style={styles.switchContainer}>
                        <Text style={[styles.switchLabel, { color: theme.text.secondary }]}>Manual</Text>
                        <Switch
                          value={manualBpmEdit}
                          onValueChange={setManualBpmEdit}
                          trackColor={{ false: theme.background.card, true: QuadrangularTheme.purple + '60' }}
                          thumbColor={manualBpmEdit ? QuadrangularTheme.purple : theme.text.disabled}
                        />
                      </View>
                    </View>
                    <TextInput
                      style={[
                        styles.smallInput,
                        { backgroundColor: theme.background.secondary, borderColor: theme.background.card, color: theme.text.primary },
                        !manualBpmEdit && { backgroundColor: theme.background.card + '40', color: theme.text.disabled }
                      ]}
                      placeholder="120"
                      placeholderTextColor={theme.text.disabled}
                      value={editedBpm}
                      onChangeText={setEditedBpm}
                      keyboardType="number-pad"
                      editable={manualBpmEdit}
                    />
                    <Text style={[styles.helpTextSmall, { color: theme.text.disabled }]}>
                      {manualBpmEdit 
                        ? 'Edición manual activada'
                        : 'La IA ajusta BPM automáticamente'}
                    </Text>
                  </View>
                  
                  <View style={styles.metadataColumn}>
                    <View style={styles.fieldHeader}>
                      <Text style={[styles.detailLabel, { color: theme.text.primary }]}>Tono</Text>
                    </View>
                    <TextInput
                      style={[styles.smallInput, { backgroundColor: theme.background.secondary, borderColor: theme.background.card, color: theme.text.primary }]}
                      placeholder="C, G, Am"
                      placeholderTextColor={theme.text.disabled}
                      value={editedKey}
                      onChangeText={setEditedKey}
                    />
                  </View>
                </View>

                <View style={styles.detailSection}>
                  <Text style={[styles.detailLabel, { color: theme.text.primary }]}>Velocidad</Text>
                  <View style={styles.moodButtons}>
                    <TouchableOpacity
                      style={[
                        styles.moodButton,
                        { backgroundColor: theme.background.secondary, borderColor: theme.background.card },
                        editedMood === 'Fast/High-Energy' && styles.moodButtonActive,
                      ]}
                      onPress={() => setEditedMood('Fast/High-Energy')}
                    >
                      <Text style={[
                        styles.moodButtonText,
                        { color: theme.text.primary },
                        editedMood === 'Fast/High-Energy' && styles.moodButtonTextActive,
                      ]}>
                        Rápida
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[
                        styles.moodButton,
                        { backgroundColor: theme.background.secondary, borderColor: theme.background.card },
                        editedMood === 'Slow/Intimate' && styles.moodButtonActive,
                      ]}
                      onPress={() => setEditedMood('Slow/Intimate')}
                    >
                      <Text style={[
                        styles.moodButtonText,
                        { color: theme.text.primary },
                        editedMood === 'Slow/Intimate' && styles.moodButtonTextActive,
                      ]}>
                        Lenta
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.detailSection}>
                  <Text style={[styles.detailLabel, { color: theme.text.primary }]}>Tema</Text>
                  <TouchableOpacity
                    style={[styles.themePreview, { backgroundColor: theme.background.secondary, borderColor: theme.background.card }]}
                    onPress={() => setShowThemeModal(true)}
                  >
                    <Text 
                      style={[
                        styles.themePreviewText,
                        { color: theme.text.primary },
                        !editedTheme && { color: theme.text.disabled }
                      ]}
                      numberOfLines={2}
                    >
                      {editedTheme || 'Tocar para editar tema...'}
                    </Text>
                    <Ionicons name="create-outline" size={20} color={QuadrangularTheme.purple} />
                  </TouchableOpacity>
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

      {/* Modal flotante para editar Tema */}
      <Modal
        visible={showThemeModal}
        animationType="fade"
        transparent
        onRequestClose={() => setShowThemeModal(false)}
      >
        <TouchableOpacity 
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowThemeModal(false)}
        >
          <TouchableOpacity 
            style={[styles.themeModalContent, { backgroundColor: theme.background.secondary }]}
            activeOpacity={1}
          >
            <View style={styles.themeModalHeader}>
              <Text style={[styles.themeModalTitle, { color: theme.text.primary }]}>Editar Tema</Text>
              <TouchableOpacity onPress={() => setShowThemeModal(false)}>
                <Ionicons name="close-circle" size={28} color={theme.text.secondary} />
              </TouchableOpacity>
            </View>
            <ScrollView 
              style={styles.themeModalScroll}
              keyboardShouldPersistTaps="handled"
            >
              <TextInput
                style={[styles.themeModalInput, { backgroundColor: theme.background.card, color: theme.text.primary }]}
                placeholder="Escribe el tema de la canción...\n\nEjemplo: Adoración y alabanza a Dios, Gratitud por su amor"
                placeholderTextColor={theme.text.disabled}
                value={editedTheme}
                onChangeText={setEditedTheme}
                multiline
                autoFocus
                textAlignVertical="top"
              />
            </ScrollView>
            <TouchableOpacity
              style={styles.themeModalSaveButton}
              onPress={() => setShowThemeModal(false)}
            >
              <Ionicons name="checkmark-circle" size={24} color="#fff" />
              <Text style={styles.themeModalSaveText}>Listo</Text>
            </TouchableOpacity>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {/* Modal de confirmación para crear setlist */}
      <Modal
        visible={showCreateModal}
        animationType="fade"
        transparent
        onRequestClose={() => setShowCreateModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.background.secondary }]}>
            <Ionicons name="list" size={48} color={QuadrangularTheme.purple} />
            <Text style={[styles.confirmModalTitle, { color: theme.text.primary }]}>Crear Lista desde Canción</Text>
            <Text style={[styles.modalSubtitle, { color: theme.text.secondary }]}>
              Se creará una nueva lista de adoración comenzando con:
            </Text>
            <Text style={[styles.modalSongTitle, { color: theme.text.primary }]}>{songForSetlist?.metadata.title}</Text>
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonCancel, { backgroundColor: theme.background.card, borderColor: theme.text.disabled }]}
                onPress={() => setShowCreateModal(false)}
              >
                <Text style={[styles.modalButtonTextCancel, { color: theme.text.primary }]}>Cancelar</Text>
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

      {/* Custom Alert Modal */}
      <CustomAlert
        visible={customAlert.visible}
        title={customAlert.title}
        message={customAlert.message}
        buttons={customAlert.buttons}
        icon={customAlert.icon}
        onDismiss={hideCustomAlert}
      />

      {/* Import Progress Modal */}
      <ImportProgressModal
        visible={progressVisible}
        current={progressCurrent}
        total={progressTotal}
        message={progressMessage}
        currentSongTitle={currentSongTitle}
        processedSongs={processedSongs}
        isComplete={isImportComplete}
        onComplete={() => {
          setProgressVisible(false);
          setIsImportComplete(false);
          setProcessedSongs([]);
          setCurrentSongTitle('');
        }}
      />

      {/* Debug Logger (activado tocando 7 veces el ícono de búsqueda) */}
      <DebugLogger 
        visible={showDebugLogger}
        onClose={() => setShowDebugLogger(false)}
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
    borderRadius: 8,
    marginBottom: 8,
    overflow: 'hidden',
  },
  songCardContent: {
    padding: 10,
  },
  songHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 6,
  },
  songInfo: {
    flex: 1,
    marginLeft: 8,
  },
  songTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: QuadrangularTheme.text.primary,
    lineHeight: 18,
  },
  songArtist: {
    fontSize: 12,
    color: QuadrangularTheme.text.secondary,
    marginTop: 1,
  },
  deleteButton: {
    padding: 4,
  },
  songMetadata: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    marginBottom: 4,
  },
  metadataTag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: QuadrangularTheme.background.card,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 5,
    gap: 2,
  },
  metadataText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#fff',
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    marginBottom: 4,
  },
  tagBadge: {
    backgroundColor: QuadrangularTheme.purple + '20',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: QuadrangularTheme.purple + '40',
  },
  tagText: {
    fontSize: 9,
    color: QuadrangularTheme.purple,
    fontWeight: '600',
  },
  songTheme: {
    fontSize: 11,
    color: QuadrangularTheme.text.secondary,
    fontStyle: 'italic',
  },
  songActions: {
    borderTopWidth: 1,
    borderTopColor: QuadrangularTheme.background.card,
    padding: 8,
  },
  createListButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  createListButtonText: {
    fontSize: 13,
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
    paddingVertical: 10,
    fontSize: 14,
    color: QuadrangularTheme.text.primary,
  },
  currentTagsWrapper: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  tagChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: QuadrangularTheme.purple + '20',
    borderWidth: 1,
    borderColor: QuadrangularTheme.purple + '40',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    gap: 6,
  },
  tagChipText: {
    fontSize: 13,
    color: QuadrangularTheme.text.primary,
    fontWeight: '500',
  },
  addTagContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  tagInput: {
    flex: 1,
    backgroundColor: QuadrangularTheme.background.secondary,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: QuadrangularTheme.background.card,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
    color: QuadrangularTheme.text.primary,
  },
  addTagButton: {
    padding: 2,
  },
  metadataRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  metadataColumn: {
    flex: 1,
  },
  fieldHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: 32,
    marginBottom: 6,
  },
  switchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  switchLabel: {
    fontSize: 11,
    color: QuadrangularTheme.text.secondary,
    fontWeight: '500',
  },
  smallInput: {
    backgroundColor: QuadrangularTheme.background.secondary,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: QuadrangularTheme.background.card,
    paddingHorizontal: 10,
    paddingVertical: 10,
    fontSize: 14,
    color: QuadrangularTheme.text.primary,
  },
  inputDisabled: {
    backgroundColor: QuadrangularTheme.background.card + '40',
    color: QuadrangularTheme.text.disabled,
  },
  helpTextSmall: {
    fontSize: 10,
    color: QuadrangularTheme.text.disabled,
    marginTop: 4,
    fontStyle: 'italic',
  },
  suggestedTagsContainer: {
    marginTop: 8,
  },
  suggestedTagsLabel: {
    fontSize: 11,
    color: QuadrangularTheme.text.secondary,
    marginBottom: 6,
  },
  suggestedTagsWrapper: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  suggestedTagBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: QuadrangularTheme.background.secondary,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: QuadrangularTheme.purple + '40',
    gap: 4,
  },
  suggestedTagText: {
    fontSize: 11,
    color: QuadrangularTheme.text.primary,
  },
  moodButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  moodButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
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
    fontSize: 13,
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
    paddingVertical: 12,
    borderRadius: 10,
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
  radioWarning: {
    fontSize: 11,
    color: QuadrangularTheme.yellow,
    marginTop: 4,
    fontWeight: '500',
  },
  linkedPlaylistBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: QuadrangularTheme.purple + '15',
    borderBottomWidth: 1,
    borderBottomColor: QuadrangularTheme.purple + '30',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  linkedPlaylistContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 10,
  },
  linkedPlaylistText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: QuadrangularTheme.text.primary,
  },
  unlinkButton: {
    padding: 4,
  },
  themePreview: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: QuadrangularTheme.background.secondary,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: QuadrangularTheme.background.card,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 10,
  },
  themePreviewText: {
    flex: 1,
    fontSize: 14,
    color: QuadrangularTheme.text.primary,
    lineHeight: 20,
  },
  themePreviewPlaceholder: {
    color: QuadrangularTheme.text.disabled,
    fontStyle: 'italic',
  },
  themeModalContent: {
    backgroundColor: QuadrangularTheme.background.secondary,
    borderRadius: 20,
    width: '90%',
    maxHeight: '70%',
    overflow: 'hidden',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  themeModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: QuadrangularTheme.background.card,
  },
  themeModalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: QuadrangularTheme.text.primary,
  },
  themeModalScroll: {
    maxHeight: 300,
  },
  themeModalInput: {
    fontSize: 15,
    color: QuadrangularTheme.text.primary,
    padding: 16,
    minHeight: 150,
    lineHeight: 22,
  },
  themeModalSaveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: QuadrangularTheme.purple,
    paddingVertical: 14,
    margin: 16,
    borderRadius: 12,
    gap: 8,
  },
  themeModalSaveText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
});
