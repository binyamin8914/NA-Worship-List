/**
 * Songs Service - CRUD operations for songs
 */
import { httpRequest, Song } from './apiConfig';
import * as OfflineSync from '../offlineSync';

/**
 * Get all songs for the authenticated user
 */
export async function getSongs(token: string): Promise<{ songs: Song[] }> {
  try {
    return await httpRequest<{ songs: Song[] }>('/songs', {
      method: 'GET',
    }, token);
  } catch (error: any) {
    console.warn('Failed to fetch songs from server, checking offline cache...');
    const offlineSongs = await OfflineSync.getCachedSongs();
    
    if (offlineSongs && offlineSongs.length > 0) {
      console.log(`✅ Retrieved ${offlineSongs.length} songs from offline cache`);
      return { songs: offlineSongs };
    }
    
    throw error;
  }
}

/**
 * Get a single song by ID
 */
export async function getSong(songId: string, token: string): Promise<Song> {
  return await httpRequest<Song>(`/songs/${songId}`, {
    method: 'GET',
  }, token);
}

/**
 * Update a song
 */
export async function updateSong(
  songId: string,
  updates: {
    title?: string;
    artist?: string;
    bpm?: number;
    key?: string;
    mood?: string;
    theme?: string;
    tags?: string[];
  },
  token: string | null,
  isOnline: boolean
): Promise<Song> {
  if (!isOnline) {
    console.log('📴 Offline - queueing song update');
    await OfflineSync.addPendingOperation({
      type: 'update_song',
      data: { songId, updates },
    });
    
    // Update cached version
    await OfflineSync.updateCachedSong(songId, updates as any);
    
    // Return optimistic update
    const cachedSongs = await OfflineSync.getCachedSongs();
    const song = cachedSongs?.find((s: Song) => s.id === songId);
    if (song) {
      return {
        ...song,
        metadata: {
          ...song.metadata,
          ...updates,
        },
      };
    }
    throw new Error('Song not found in cache');
  }

  return await httpRequest<Song>(`/songs/${songId}`, {
    method: 'PUT',
    body: JSON.stringify(updates),
  }, token);
}

/**
 * Delete a song
 */
export async function deleteSong(songId: string, token: string): Promise<void> {
  await httpRequest(`/songs/${songId}`, {
    method: 'DELETE',
  }, token);
}

/**
 * Search songs by theme (semantic search)
 */
export async function searchByTheme(
  theme: string,
  limit: number = 10,
  token: string
): Promise<{ songs: Song[] }> {
  return await httpRequest<{ songs: Song[] }>('/songs/search', {
    method: 'POST',
    body: JSON.stringify({ query: theme, limit }),
  }, token);
}

/**
 * Search songs by text (title/artist/tags)
 */
export async function searchByText(query: string, token: string): Promise<{ songs: Song[] }> {
  return await httpRequest<{ songs: Song[] }>(`/songs/search-text?query=${encodeURIComponent(query)}`, {
    method: 'GET',
  }, token);
}

/**
 * Get similar song suggestions
 */
export async function getSuggestionsFor(songId: string, token: string): Promise<{ songs: Song[] }> {
  return await httpRequest<{ songs: Song[] }>('/songs/suggest', {
    method: 'POST',
    body: JSON.stringify({ song_id: songId }),
  }, token);
}
