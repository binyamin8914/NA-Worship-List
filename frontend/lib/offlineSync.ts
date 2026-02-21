/**
 * Offline Sync Utilities
 * Maneja el almacenamiento local y sincronización con Firebase
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { Song } from './api';

// Storage Keys
const KEYS = {
  SONGS: '@worship_songs',
  SETLISTS: '@worship_setlists',
  PENDING_SYNC: '@worship_pending_sync',
  LAST_SYNC: '@worship_last_sync',
};

// ============================================================================
// SONGS CACHE
// ============================================================================

export const cacheSongs = async (songs: Song[]): Promise<void> => {
  try {
    await AsyncStorage.setItem(KEYS.SONGS, JSON.stringify(songs));
    console.log('✅ Canciones guardadas localmente:', songs.length);
  } catch (error) {
    console.error('Error guardando canciones localmente:', error);
  }
};

export const getCachedSongs = async (): Promise<Song[] | null> => {
  try {
    const cached = await AsyncStorage.getItem(KEYS.SONGS);
    if (cached) {
      const songs = JSON.parse(cached);
      console.log('📦 Canciones cargadas del caché:', songs.length);
      return songs;
    }
    return null;
  } catch (error) {
    console.error('Error leyendo canciones del caché:', error);
    return null;
  }
};

export const updateCachedSong = async (songId: string, updates: Partial<Song>): Promise<void> => {
  try {
    const songs = await getCachedSongs();
    if (!songs) return;

    const updatedSongs = songs.map(song =>
      song.id === songId ? { ...song, ...updates } : song
    );

    await cacheSongs(updatedSongs);
    console.log('✅ Canción actualizada en caché:', songId);
  } catch (error) {
    console.error('Error actualizando canción en caché:', error);
  }
};

export const deleteCachedSong = async (songId: string): Promise<void> => {
  try {
    const songs = await getCachedSongs();
    if (!songs) return;

    const filteredSongs = songs.filter(song => song.id !== songId);
    await cacheSongs(filteredSongs);
    console.log('✅ Canción eliminada del caché:', songId);
  } catch (error) {
    console.error('Error eliminando canción del caché:', error);
  }
};

// ============================================================================
// SETLISTS CACHE
// ============================================================================

export interface CachedSetlist {
  id: string;
  name: string;
  theme: string;
  blocks: any[];
  created_at: string;
  updated_at: string;
  user_id: string;
}

export const cacheSetlists = async (setlists: CachedSetlist[]): Promise<void> => {
  try {
    await AsyncStorage.setItem(KEYS.SETLISTS, JSON.stringify(setlists));
    console.log('✅ Listados guardados localmente:', setlists.length);
  } catch (error) {
    console.error('Error guardando listados localmente:', error);
  }
};

export const getCachedSetlists = async (): Promise<CachedSetlist[] | null> => {
  try {
    const cached = await AsyncStorage.getItem(KEYS.SETLISTS);
    if (cached) {
      const setlists = JSON.parse(cached);
      console.log('📦 Listados cargados del caché:', setlists.length);
      return setlists;
    }
    return null;
  } catch (error) {
    console.error('Error leyendo listados del caché:', error);
    return null;
  }
};

export const addCachedSetlist = async (setlist: CachedSetlist): Promise<void> => {
  try {
    const setlists = await getCachedSetlists() || [];
    setlists.unshift(setlist); // Add to beginning
    await cacheSetlists(setlists);
    console.log('✅ Listado agregado al caché:', setlist.name);
  } catch (error) {
    console.error('Error agregando listado al caché:', error);
  }
};

export const updateCachedSetlist = async (setlistId: string, updates: Partial<CachedSetlist>): Promise<void> => {
  try {
    const setlists = await getCachedSetlists();
    if (!setlists) return;

    const updatedSetlists = setlists.map(setlist =>
      setlist.id === setlistId ? { ...setlist, ...updates, updated_at: new Date().toISOString() } : setlist
    );

    await cacheSetlists(updatedSetlists);
    console.log('✅ Listado actualizado en caché:', setlistId);
  } catch (error) {
    console.error('Error actualizando listado en caché:', error);
  }
};

export const deleteCachedSetlist = async (setlistId: string): Promise<void> => {
  try {
    const setlists = await getCachedSetlists();
    if (!setlists) return;

    const filteredSetlists = setlists.filter(setlist => setlist.id !== setlistId);
    await cacheSetlists(filteredSetlists);
    console.log('✅ Listado eliminado del caché:', setlistId);
  } catch (error) {
    console.error('Error eliminando listado del caché:', error);
  }
};

export const getCachedSetlistById = async (setlistId: string): Promise<CachedSetlist | null> => {
  try {
    const setlists = await getCachedSetlists();
    if (!setlists) return null;

    return setlists.find(s => s.id === setlistId) || null;
  } catch (error) {
    console.error('Error obteniendo listado del caché:', error);
    return null;
  }
};

// ============================================================================
// PENDING SYNC - Para cambios offline
// ============================================================================

export interface PendingOperation {
  id: string;
  type: 'create_setlist' | 'update_setlist' | 'delete_setlist' | 'update_song' | 'delete_song';
  data: any;
  timestamp: string;
}

export const addPendingOperation = async (operation: Omit<PendingOperation, 'id' | 'timestamp'>): Promise<void> => {
  try {
    const pending = await getPendingOperations() || [];
    const newOp: PendingOperation = {
      ...operation,
      id: `${Date.now()}_${Math.random()}`,
      timestamp: new Date().toISOString(),
    };
    
    pending.push(newOp);
    await AsyncStorage.setItem(KEYS.PENDING_SYNC, JSON.stringify(pending));
    console.log('📝 Operación pendiente guardada:', operation.type);
  } catch (error) {
    console.error('Error guardando operación pendiente:', error);
  }
};

export const getPendingOperations = async (): Promise<PendingOperation[] | null> => {
  try {
    const cached = await AsyncStorage.getItem(KEYS.PENDING_SYNC);
    return cached ? JSON.parse(cached) : null;
  } catch (error) {
    console.error('Error leyendo operaciones pendientes:', error);
    return null;
  }
};

export const clearPendingOperations = async (): Promise<void> => {
  try {
    await AsyncStorage.removeItem(KEYS.PENDING_SYNC);
    console.log('✅ Operaciones pendientes limpiadas');
  } catch (error) {
    console.error('Error limpiando operaciones pendientes:', error);
  }
};

export const removePendingOperation = async (operationId: string): Promise<void> => {
  try {
    const pending = await getPendingOperations() || [];
    const filtered = pending.filter(op => op.id !== operationId);
    await AsyncStorage.setItem(KEYS.PENDING_SYNC, JSON.stringify(filtered));
  } catch (error) {
    console.error('Error removiendo operación pendiente:', error);
  }
};

// ============================================================================
// SYNC METADATA
// ============================================================================

export const updateLastSyncTime = async (): Promise<void> => {
  try {
    await AsyncStorage.setItem(KEYS.LAST_SYNC, new Date().toISOString());
  } catch (error) {
    console.error('Error actualizando tiempo de sincronización:', error);
  }
};

export const getLastSyncTime = async (): Promise<string | null> => {
  try {
    return await AsyncStorage.getItem(KEYS.LAST_SYNC);
  } catch (error) {
    console.error('Error leyendo tiempo de sincronización:', error);
    return null;
  }
};

// ============================================================================
// CLEAR ALL CACHE
// ============================================================================

export const clearAllCache = async (): Promise<void> => {
  try {
    await AsyncStorage.multiRemove([
      KEYS.SONGS,
      KEYS.SETLISTS,
      KEYS.PENDING_SYNC,
      KEYS.LAST_SYNC,
    ]);
    console.log('✅ Todo el caché eliminado');
  } catch (error) {
    console.error('Error limpiando caché:', error);
  }
};
