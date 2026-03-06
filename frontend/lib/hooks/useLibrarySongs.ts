/**
 * useLibrarySongs - Hook for managing song library state and operations
 */
import { useState, useEffect, useCallback } from 'react';
import { apiClient, Song } from '../api';
import { filterSongsByQuery } from '../utils';

interface UseLibrarySongsResult {
  songs: Song[];
  filteredSongs: Song[];
  loading: boolean;
  refreshing: boolean;
  searchQuery: string;
  searching: boolean;
  loadSongs: () => Promise<void>;
  onRefresh: () => void;
  handleSearch: (query: string) => Promise<void>;
  deleteSong: (songId: string) => Promise<void>;
}

export function useLibrarySongs(
  getIdToken: () => Promise<string | null>,
  onError: (title: string, message: string) => void
): UseLibrarySongsResult {
  const [songs, setSongs] = useState<Song[]>([]);
  const [filteredSongs, setFilteredSongs] = useState<Song[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);

  const loadSongs = async () => {
    try {
      console.log('🎵 Loading songs from API...');
      const token = await getIdToken();
      
      if (!token) {
        console.error('❌ No authentication token available');
        onError('Error', 'No se pudo obtener el token de autenticación. Por favor, cierra sesión e ingresa nuevamente.');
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
      onError('Error', error.message || 'No se pudieron cargar las canciones');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadSongs();
  }, []);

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

  const deleteSong = async (songId: string) => {
    const token = await getIdToken();
    if (token) {
      apiClient.setToken(token);
      await apiClient.deleteSong(songId);
      await loadSongs();
    }
  };

  useEffect(() => {
    loadSongs();
  }, []);

  return {
    songs,
    filteredSongs,
    loading,
    refreshing,
    searchQuery,
    searching,
    loadSongs,
    onRefresh,
    handleSearch,
    deleteSong,
  };
}
