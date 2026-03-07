/**
 * Setlists Service - CRUD operations for setlists
 */
import { httpRequest } from './apiConfig';
import * as OfflineSync from '../offlineSync';

export interface Setlist {
  id: string;
  name: string;
  theme: string;
  blocks: any[];
  user_id: string;
  created_at: string;
  updated_at: string;
}

/**
 * Save a new setlist or update existing one
 */
export async function saveSetlist(
  data: { id?: string; name: string; theme: string; blocks: any[] },
  token: string | null,
  isOnline: boolean
): Promise<{ success: boolean; id: string; message: string }> {
  if (!isOnline) {
    console.log('📴 Offline - queueing setlist save');
    const offlineId = data.id || `offline-${Date.now()}`;
    
    await OfflineSync.addPendingOperation({
      type: data.id ? 'update_setlist' : 'create_setlist',
      data: { ...data, id: offlineId },
    });
    
    await OfflineSync.addCachedSetlist({ ...data, id: offlineId } as any);
    
    return {
      success: true,
      id: offlineId,
      message: 'Setlist saved offline',
    };
  }

  return await httpRequest<{ success: boolean; id: string; message: string }>('/setlists', {
    method: 'POST',
    body: JSON.stringify(data),
  }, token);
}

/**
 * Get all setlists for the user
 */
export async function getSetlists(token: string): Promise<{ setlists: Setlist[] }> {
  try {
    return await httpRequest<{ setlists: Setlist[] }>('/setlists', {
      method: 'GET',
    }, token);
  } catch (error: any) {
    console.warn('Failed to fetch setlists from server, checking offline cache...');
    const offlineSetlists = await OfflineSync.getCachedSetlists();
    
    if (offlineSetlists && offlineSetlists.length > 0) {
      console.log(`✅ Retrieved ${offlineSetlists.length} setlists from offline cache`);
      return { setlists: offlineSetlists as any };
    }
    
    throw error;
  }
}

/**
 * Get detailed information for a specific setlist
 * Note: Detail view requires server connection (doesn't use offline cache)
 */
export async function getSetlistDetail(setlistId: string, token: string): Promise<{ setlist: Setlist }> {
  // Setlist detail requires full song data with blocks_with_songs
  // Offline cache only has blocks with song IDs, not full song metadata
  // So we don't fallback to cache - require server connection
  return await httpRequest<{ setlist: Setlist }>(`/setlists/${setlistId}`, {
    method: 'GET',
  }, token);
}

/**
 * Delete a setlist
 */
export async function deleteSetlist(setlistId: string, token: string): Promise<{
  success: boolean;
  message: string;
}> {
  return await httpRequest<{ success: boolean; message: string }>(`/setlists/${setlistId}`, {
    method: 'DELETE',
  }, token);
}
