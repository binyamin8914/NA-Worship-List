/**
 * Songs Hook - Manage song library state and operations
 */
import { useState, useCallback } from 'react';
import { apiClient, Song } from '../api';

export function useSongs(getIdToken: () => Promise<string | null>, showAlert: (title: string, message: string, buttons?: any[], icon?: string) => void) {
  const [songs, setSongs] = useState<Song[]>([]);
  const [filteredSongs, setFilteredSongs] = useState<Song[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);

  const loadSongs = useCallback(async () => {
    try {
      console.log('🎵 Loading songs from API...');
      const token = await getIdToken();
      
      if (!token) {
        console.error('❌ No authentication token available');
        showAlert(
          'Error',
          'No se pudo obtener el token de autenticación. Por favor, cierra sesión e ingresa nuevamente.',
          [{ text: 'OK' }],
          'alert-circle'
        );
        return;
      }
      
      apiClient.setToken(token);
      const response = await apiClient.getSongs();
      console.log('✅ Songs loaded:', response.songs.length);
      setSongs(response.songs);
      setFilteredSongs(response.songs);
    } catch (error: any) {
      console.error('❌ Error loading songs:', error);
      showAlert('Error', error.message || 'No se pudieron cargar las canciones', [{ text: 'OK' }], 'alert-circle');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [getIdToken, showAlert]);

  const handleSearch = useCallback(async (query: string) => {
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
      setFilteredSongs(songs);
    } finally {
      setSearching(false);
    }
  }, [songs, getIdToken]);

  const deleteSong = useCallback(async (songId: string, songTitle: string) => {
    showAlert(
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
                showAlert('Éxito', 'Canción eliminada', [{ text: 'OK' }], 'checkmark-circle');
                await loadSongs();
              }
            } catch (error: any) {
              showAlert('Error', error.message, [{ text: 'OK' }], 'alert-circle');
            }
          },
        },
      ],
      'trash'
    );
  }, [getIdToken, showAlert, loadSongs]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadSongs();
  }, [loadSongs]);

  return {
    songs,
    filteredSongs,
    loading,
    refreshing,
    searchQuery,
    searching,
    loadSongs,
    handleSearch,
    deleteSong,
    onRefresh,
  };
}
