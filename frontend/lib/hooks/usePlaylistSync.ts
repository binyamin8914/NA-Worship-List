/**
 * usePlaylistSync - Hook for managing YouTube playlist linking and syncing
 */
import { useState, useCallback } from 'react';
import { useFocusEffect } from 'expo-router';
import { apiClient } from '../api';

interface UsePlaylistSyncResult {
  hasLinkedPlaylist: boolean;
  linkedPlaylistName: string;
  syncUpdates: number;
  checkPlaylistStatus: () => Promise<void>;
  handleSyncPlaylist: () => Promise<void>;
  handleUnlinkPlaylist: () => Promise<void>;
}

export function usePlaylistSync(
  getIdToken: () => Promise<string | null>,
  onError: (title: string, message: string) => void,
  onSuccess: (title: string, message: string) => void,
  onSyncPrompt: (count: number, onSync: () => void) => void,
  setProgressState: (visible: boolean, current?: number, total?: number, message?: string) => void,
  onSongsUpdated: () => void
): UsePlaylistSyncResult {
  const [hasLinkedPlaylist, setHasLinkedPlaylist] = useState(false);
  const [linkedPlaylistName, setLinkedPlaylistName] = useState<string>('');
  const [syncUpdates, setSyncUpdates] = useState<number>(0);

  const checkPlaylistStatus = async () => {
    try {
      const token = await getIdToken();
      if (token) {
        apiClient.setToken(token);
        const linkedResponse = await apiClient.getLinkedPlaylist();
        
        if (linkedResponse.linked_playlist) {
          setHasLinkedPlaylist(true);
          setLinkedPlaylistName(linkedResponse.linked_playlist.playlist_title || 'Playlist Vinculada');
          
          const syncResponse = await apiClient.checkPlaylistSync();
          if (syncResponse.count > 0) {
            setSyncUpdates(syncResponse.count);
            onSyncPrompt(syncResponse.count, handleSyncPlaylist);
          }
        } else {
          setHasLinkedPlaylist(false);
          setLinkedPlaylistName('');
        }
      }
    } catch (error) {
      // No linked playlist or error checking - that's ok
      console.log('No linked playlist or error checking status');
    }
  };

  const handleSyncPlaylist = async () => {
    setProgressState(true, 0, 100, 'Sincronizando playlist...');
    
    const progressInterval = setInterval(() => {
      setProgressState(true, undefined, undefined, undefined);
    }, 400);
    
    try {
      const token = await getIdToken();
      if (token) {
        apiClient.setToken(token);
        const linkedResponse = await apiClient.getLinkedPlaylist();
        
        if (linkedResponse.linked_playlist) {
          const response = await apiClient.linkPlaylist(
            linkedResponse.linked_playlist.playlist_url,
            true
          );
          
          const importedCount = response.imported || syncUpdates;
          clearInterval(progressInterval);
          setProgressState(true, 100, 100, 'Completado');
          
          await new Promise(resolve => setTimeout(resolve, 500));
          setProgressState(false);
          
          let message = `Se importaron ${importedCount} nueva(s) canción(es) exitosamente.`;
          if (response.failed > 0) {
            message += `\n\nNota: ${response.failed} canción(es) no pudieron ser importadas.`;
          }
          
          onSuccess('✅ Sincronización Completa', message);
          setSyncUpdates(0);
          onSongsUpdated();
        }
      }
    } catch (error: any) {
      clearInterval(progressInterval);
      setProgressState(false);
      console.error('❌ Sync error:', error);
      onError('Error', error.message);
    }
  };

  const handleUnlinkPlaylist = async () => {
    try {
      const token = await getIdToken();
      if (token) {
        apiClient.setToken(token);
        await apiClient.unlinkPlaylist();
        setHasLinkedPlaylist(false);
        setLinkedPlaylistName('');
        setSyncUpdates(0);
        onSuccess('✅ Éxito', 'Playlist desvinculada correctamente');
      }
    } catch (error: any) {
      onError('Error', error.message);
    }
  };

  // Check playlist status when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      checkPlaylistStatus();
    }, [])
  );

  return {
    hasLinkedPlaylist,
    linkedPlaylistName,
    syncUpdates,
    checkPlaylistStatus,
    handleSyncPlaylist,
    handleUnlinkPlaylist,
  };
}
