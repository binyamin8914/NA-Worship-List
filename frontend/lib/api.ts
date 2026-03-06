import NetInfo from '@react-native-community/netinfo';
import Constants from 'expo-constants';
import * as OfflineSync from './offlineSync';

// Try multiple sources for API URL (in order of priority)
const API_BASE_URL = 
  process.env.EXPO_PUBLIC_API_URL || 
  Constants.expoConfig?.extra?.apiUrl || 
  'https://worshiplist.onrender.com/api';

// Debug: Log API URL on module load
console.log('🌐 API Base URL:', API_BASE_URL);
console.log('📦 process.env.EXPO_PUBLIC_API_URL:', process.env.EXPO_PUBLIC_API_URL);
console.log('📦 Constants.expoConfig.extra.apiUrl:', Constants.expoConfig?.extra?.apiUrl);

if (!API_BASE_URL || API_BASE_URL === 'undefined') {
  console.error('❌ EXPO_PUBLIC_API_URL is not defined! Using fallback.');
}

export interface Song {
  id: string;
  user_id: string;
  metadata: {
    title: string;
    artist?: string;
    youtube_url: string;
    bpm?: number;
    key?: string;
    mood?: string;
    theme?: string;
    lyrics?: string;
    description?: string;
    tags?: string[];  // User-edited tags (priority)
    suggested_tags?: string[];  // AI-suggested tags
  };
  created_at: string;
  updated_at: string;
}

export class ApiClient {
  private token: string | null = null;
  private isOnline: boolean = true;

  constructor() {
    // Monitor network status
    NetInfo.addEventListener(state => {
      this.isOnline = state.isConnected ?? false;
      console.log('🌐 Network status:', this.isOnline ? 'Online' : 'Offline');
      
      // Sync pending operations when going online
      if (this.isOnline) {
        this.syncPendingOperations();
      }
    });
  }

  setToken(token: string | null) {
    this.token = token;
  }

  getIsOnline(): boolean {
    return this.isOnline;
  }

  private async request(endpoint: string, options: RequestInit = {}) {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string>),
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    const fullUrl = `${API_BASE_URL}${endpoint}`;
    const timestamp = new Date().toISOString();
    
    console.log(`\n🚀 [${timestamp}] REQUEST START ============================`);
    console.log(`📡 ${options.method || 'GET'} ${fullUrl}`);
    console.log(`🔑 Token present: ${this.token ? 'YES (' + this.token.substring(0, 20) + '...)' : 'NO'}`);
    console.log(`📦 Headers:`, JSON.stringify(headers, null, 2));
    if (options.body) {
      console.log(`📝 Body:`, options.body);
    }

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 60000); // 60 second timeout
      
      const response = await fetch(fullUrl, {
        ...options,
        headers,
        signal: controller.signal,
      });
      
      clearTimeout(timeoutId);
      
      console.log(`✅ Response received: ${response.status} ${response.statusText}`);

      if (!response.ok) {
        let errorData;
        const contentType = response.headers.get('content-type');
        
        if (contentType?.includes('application/json')) {
          errorData = await response.json().catch(() => ({ detail: 'Unknown error' }));
        } else {
          const text = await response.text();
          errorData = { detail: text || 'Unknown error' };
        }
        
        console.error(`❌ HTTP ERROR ${response.status}:`);
        console.error(`   Error data:`, JSON.stringify(errorData, null, 2));
        console.log(`❌ [${timestamp}] REQUEST FAILED ============================\n`);
        
        throw new Error(errorData.detail || `HTTP ${response.status}`);
      }

      const data = await response.json();
      console.log(`✅ Response data:`, JSON.stringify(data, null, 2).substring(0, 500));
      console.log(`✅ [${timestamp}] REQUEST SUCCESS ============================\n`);
      
      return data;
    } catch (error: any) {
      console.error(`\n❌ [${timestamp}] REQUEST EXCEPTION ============================`);
      console.error(`   Error name: ${error.name}`);
      console.error(`   Error message: ${error.message}`);
      console.error(`   Full error:`, error);
      
      if (error.name === 'AbortError') {
        console.error('   ⏱️  Request timeout after 60 seconds');
        throw new Error('Request timeout - El servidor tardó demasiado en responder');
      }
      
      if (error.message === 'Network request failed') {
        console.error('   🌐 Network Error - Cannot reach server at:', fullUrl);
        console.error('   📍 API_BASE_URL:', API_BASE_URL);
        console.error('   ⚠️  Check: Internet connection, Backend URL, Firewall');
        throw new Error('Error de red - No se puede conectar al servidor. Verifica tu conexión.');
      }
      
      console.log(`❌ [${timestamp}] REQUEST EXCEPTION END ============================\n`);
      throw error;
    }
  }

  async importSong(youtubeUrl: string) {
    console.log('🎵 importSong called with URL:', youtubeUrl);
    console.log('🔐 Current token:', this.token ? 'SET' : 'NOT SET');
    
    try {
      const result = await this.request('/songs/import', {
        method: 'POST',
        body: JSON.stringify({ youtube_url: youtubeUrl }),
      });
      console.log('✅ importSong SUCCESS:', result.message || 'OK');
      return result;
    } catch (error: any) {
      console.error('❌ importSong FAILED:', error.message);
      throw error;
    }
  }

  async importPlaylist(playlistUrl: string, maxSongs: number = 50) {
    return this.request('/songs/import-playlist', {
      method: 'POST',
      body: JSON.stringify({ playlist_url: playlistUrl, max_songs: maxSongs }),
    });
  }

  async importBatch(urls: string[]) {
    return this.request('/songs/import-batch', {
      method: 'POST',
      body: JSON.stringify(urls),
    });
  }

  // Playlist linking methods
  async linkPlaylist(playlistUrl: string, linkPlaylist: boolean) {
    console.log('🔗 Link/Sync playlist request:', { playlistUrl, linkPlaylist });
    return this.request('/playlists/link', {
      method: 'POST',
      body: JSON.stringify({ playlist_url: playlistUrl, link_playlist: linkPlaylist }),
    });
  }

  async getLinkedPlaylist() {
    return this.request('/playlists/linked');
  }

  async unlinkPlaylist() {
    return this.request('/playlists/unlink', {
      method: 'DELETE',
    });
  }

  async checkPlaylistSync() {
    return this.request('/playlists/check-sync');
  }

  async getImportProgress() {
    return this.request('/songs/import-progress');
  }

  async getSongs(): Promise<{ songs: Song[] }> {
    try {
      // Try fetching from API
      const response = await this.request('/songs');
      
      // Update cache on success
      await OfflineSync.cacheSongs(response.songs);
      await OfflineSync.updateLastSyncTime();
      
      return response;
    } catch (error) {
      // If offline or error, return cached data
      console.log('⚠️ Usando canciones del caché (offline o error)');
      const cached = await OfflineSync.getCachedSongs();
      if (cached) {
        return { songs: cached };
      }
      throw new Error('No hay canciones en caché y no hay conexión');
    }
  }

  async getSong(songId: string): Promise<Song> {
    return this.request(`/songs/${songId}`);
  }

  async updateSong(
    songId: string,
    updates: {
      bpm?: number;
      key?: string;
      mood?: string;
      theme?: string;
      tags?: string[];  // Manual tag editing
    }
  ) {
    if (this.isOnline) {
      try {
        const response = await this.request(`/songs/${songId}`, {
          method: 'PUT',
          body: JSON.stringify(updates),
        });

        // Update cache after successful online update
        await OfflineSync.updateCachedSong(songId, { metadata: updates } as Partial<Song>);
        await OfflineSync.updateLastSyncTime();

        return response;
      } catch (error) {
        console.error('Error updating song online, saving offline');
        // Fallback to offline behavior
        await OfflineSync.updateCachedSong(songId, { metadata: updates } as Partial<Song>);
        await OfflineSync.addPendingOperation({
          type: 'update_song',
          data: { songId, updates },
        });
        return { success: true, offline: true };
      }
    } else {
      // Offline: update cache and queue sync
      await OfflineSync.updateCachedSong(songId, { metadata: updates } as Partial<Song>);
      await OfflineSync.addPendingOperation({
        type: 'update_song',
        data: { songId, updates },
      });
      
      return { success: true, offline: true };
    }
  }

  async deleteSong(songId: string) {
    return this.request(`/songs/${songId}`, {
      method: 'DELETE',
    });
  }

  async searchByTheme(theme: string, limit: number = 10) {
    return this.request('/songs/search', {
      method: 'POST',
      body: JSON.stringify({ theme, limit }),
    });
  }

  async searchByText(query: string): Promise<{ songs: Song[] }> {
    return this.request(`/songs/search-text?q=${encodeURIComponent(query)}`);
  }

  async getSuggestionsFor(songId: string) {
    return this.request(`/songs/suggest?song_id=${songId}`, {
      method: 'POST',
    });
  }

  // YouTube methods (non-authenticated)
  async searchYouTube(query: string, maxResults: number = 20) {
    return this.request(`/youtube/search?query=${encodeURIComponent(query)}&max_results=${maxResults}`);
  }

  // YouTube OAuth methods
  async getYouTubeAuthUrl() {
    return this.request('/auth/youtube/authorize');
  }

  async exchangeYouTubeCode(code: string) {
    return this.request('/auth/youtube/exchange', {
      method: 'POST',
      body: JSON.stringify({ code }),
    });
  }

  async getYouTubeAuthStatus() {
    return this.request('/auth/youtube/status');
  }

  async revokeYouTubeAuth() {
    return this.request('/auth/youtube/revoke', {
      method: 'DELETE',
    });
  }

  // Setlist methods
  async saveSetlist(data: { name: string; theme: string; blocks: any[] }) {
    if (this.isOnline) {
      try {
        const response = await this.request('/setlists', {
          method: 'POST',
          body: JSON.stringify(data),
        });
        
        // Add to cache
        await OfflineSync.addCachedSetlist(response.setlist);
        
        return response;
      } catch (error) {
        console.error('Error saving setlist online, saving offline');
        throw error;
      }
    } else {
      // Offline: create temporary ID and save locally
      const tempSetlist: OfflineSync.CachedSetlist = {
        id: `temp_${Date.now()}`,
        ...data,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        user_id: 'local', // Will be updated on sync
      };
      
      await OfflineSync.addCachedSetlist(tempSetlist);
      await OfflineSync.addPendingOperation({
        type: 'create_setlist',
        data: tempSetlist,
      });
      
      return { success: true, setlist: tempSetlist, offline: true };
    }
  }

  async getSetlists() {
    try {
      // Try fetching from API
      const response = await this.request('/setlists');
      
      // Update cache on success
      await OfflineSync.cacheSetlists(response.setlists || []);
      await OfflineSync.updateLastSyncTime();
      
      return response;
    } catch (error) {
      // If offline or error, return cached data
      console.log('⚠️ Usando listados del caché (offline o error)');
      const cached = await OfflineSync.getCachedSetlists();
      if (cached) {
        return { setlists: cached };
      }
      throw new Error('No hay listados en caché y no hay conexión');
    }
  }

  async getSetlistDetail(setlistId: string) {
    try {
      // Try fetching from API
      return await this.request(`/setlists/${setlistId}`);
    } catch (error) {
      // If offline or error, return cached data
      console.log('⚠️ Usando listado del caché (offline o error)');
      const cached = await OfflineSync.getCachedSetlistById(setlistId);
      if (cached) {
        // For offline, return setlist with basic structure
        return { 
          setlist: {
            ...cached,
            blocks_with_songs: cached.blocks.map((block: any) => ({
              ...block,
              songs: [] // TODO: Could populate from cached songs
            }))
          } 
        };
      }
      throw new Error('Listado no encontrado en caché');
    }
  }

  async deleteSetlist(setlistId: string) {
    if (this.isOnline) {
      try {
        const response = await this.request(`/setlists/${setlistId}`, {
          method: 'DELETE',
        });
        
        // Update cache
        await OfflineSync.deleteCachedSetlist(setlistId);
        
        return response;
      } catch (error) {
        console.error('Error deleting setlist online');
        throw error;
      }
    } else {
      // Offline: update cache and queue sync
      await OfflineSync.deleteCachedSetlist(setlistId);
      await OfflineSync.addPendingOperation({
        type: 'delete_setlist',
        data: { setlistId },
      });
      
      return { success: true, offline: true };
    }
  }

  // AI Suggestions
  async getAISuggestions(data: { theme: string; block_type: string; existing_songs: string[] }) {
    return this.request('/suggestions/ai', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getYouTubeAISuggestions(data: { theme: string; block_type: string; existing_titles: string[] }) {
    return this.request('/suggestions/youtube-ai', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  // ============================================================================
  // OFFLINE SYNC
  // ============================================================================

  async syncPendingOperations(): Promise<void> {
    if (!this.isOnline || !this.token) {
      console.log('⚠️ No se puede sincronizar: offline o sin token');
      return;
    }

    const pending = await OfflineSync.getPendingOperations();
    if (!pending || pending.length === 0) {
      console.log('✅ No hay operaciones pendientes para sincronizar');
      return;
    }

    console.log(`🔄 Sincronizando ${pending.length} operaciones pendientes...`);

    for (const operation of pending) {
      try {
        switch (operation.type) {
          case 'create_setlist':
            const setlistData = operation.data;
            // Remove temp ID if present
            const isTemp = setlistData.id.startsWith('temp_');
            const oldId = setlistData.id;
            
            if (isTemp) {
              delete setlistData.id;
            }
            
            const response = await this.request('/setlists', {
              method: 'POST',
              body: JSON.stringify(setlistData),
            });
            
            // Update cache with real ID
            if (isTemp) {
              await OfflineSync.deleteCachedSetlist(oldId);
              await OfflineSync.addCachedSetlist(response.setlist);
            }
            break;

          case 'update_setlist':
            await this.request(`/setlists/${operation.data.setlistId}`, {
              method: 'PUT',
              body: JSON.stringify(operation.data.updates),
            });
            break;

          case 'delete_setlist':
            await this.request(`/setlists/${operation.data.setlistId}`, {
              method: 'DELETE',
            });
            break;

          case 'update_song':
            await this.request(`/songs/${operation.data.songId}`, {
              method: 'PUT',
              body: JSON.stringify(operation.data.updates),
            });
            break;

          case 'delete_song':
            await this.request(`/songs/${operation.data.songId}`, {
              method: 'DELETE',
            });
            break;
        }

        // Remove successful operation
        await OfflineSync.removePendingOperation(operation.id);
        console.log(`✅ Sincronizado: ${operation.type}`);
      } catch (error) {
        console.error(`❌ Error sincronizando ${operation.type}:`, error);
        // Keep operation in queue for retry
      }
    }

    // Refresh data after sync
    await this.getSongs();
    await this.getSetlists();
    await OfflineSync.updateLastSyncTime();
    
    console.log('✅ Sincronización completada');
  }

  async forceSyncNow(): Promise<void> {
    console.log('🔄 Forzando sincronización manual...');
    await this.syncPendingOperations();
  }

  async getPendingSyncCount(): Promise<number> {
    const pending = await OfflineSync.getPendingOperations();
    return pending?.length || 0;
  }
}

export const apiClient = new ApiClient();
