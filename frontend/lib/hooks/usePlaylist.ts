/**
 * Playlist Hook - Manage playlist linking and syncing
 */
import { useState, useCallback } from 'react';
import { useFocusEffect } from 'expo-router';
import { apiClient } from '../api';

export function usePlaylist(
  getIdToken: () => Promise<string | null>,
  showAlert: (title: string, message: string, buttons?: any[], icon?: string) => void,
  onSyncComplete?: () => void
) {
  const [hasLinkedPlaylist, setHasLinkedPlaylist] = useState(false);
  const [linkedPlaylistName, setLinkedPlaylistName] = useState<string>('');
  const [syncUpdates, setSyncUpdates] = useState<number>(0);

  const checkPlaylistStatus = useCallback(async () => {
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
          }
        } else {
          setHasLinkedPlaylist(false);
          setLinkedPlaylistName('');
        }
      }
    } catch (error) {
      // No linked playlist or error checking - that's ok
      console.log('No linked playlist or error checking');
    }
  }, [getIdToken]);

  // Check playlist status when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      checkPlaylistStatus();
    }, [checkPlaylistStatus])
  );

  const syncPlaylist = useCallback(async (
    setProgressVisible: (visible: boolean) => void,
    setProgressCurrent: (current: number) => void,
    setProgressTotal: (total: number) => void,
    setProgressMessage: (message: string) => void,
    setImporting: (importing: boolean) => void
  ) => {
    setProgressVisible(true);
    setProgressCurrent(0);
    setProgressTotal(100);
    setProgressMessage('Sincronizando playlist...');
    
    let currentProgress = 0;
    const progressInterval = setInterval(() => {
      if (currentProgress < 90) {
        currentProgress += 15;
        setProgressCurrent(currentProgress);
      }
    }, 400);
    
    try {
      const token = await getIdToken();
      if (token) {
        apiClient.setToken(token);
        const linkedResponse = await apiClient.getLinkedPlaylist();
        
        if (linkedResponse.linked_playlist) {
          setImporting(true);
          const response = await apiClient.linkPlaylist(linkedResponse.linked_playlist.playlist_url, true);
          const importedCount = response.imported || syncUpdates;
          
          clearInterval(progressInterval);
          setProgressCurrent(100);
          
          await new Promise(resolve => setTimeout(resolve, 500));
          setProgressVisible(false);
          
          let message = `Se importaron ${importedCount} nueva(s) canción(es) exitosamente.`;
          if (response.failed > 0) {
            message += `\n\nNota: ${response.failed} canción(es) no pudieron ser importadas (videos no disponibles o privados).`;
          }
          
          showAlert('✅ Sincronización Completa', message, [{ text: 'OK' }], 'checkmark-circle');
          setSyncUpdates(0);
          
          if (onSyncComplete) {
            onSyncComplete();
          }
        }
      }
    } catch (error: any) {
      clearInterval(progressInterval);
      setProgressVisible(false);
      console.error('❌ Sync error:', error);
      showAlert('Error', error.message, [{ text: 'OK' }], 'alert-circle');
    } finally {
      setImporting(false);
    }
  }, [getIdToken, showAlert, syncUpdates, onSyncComplete]);

  const unlinkPlaylist = useCallback(async () => {
    showAlert(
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
                showAlert('✅ Éxito', 'Playlist desvinculada correctamente', [{ text: 'OK' }], 'checkmark-circle');
              }
            } catch (error: any) {
              showAlert('Error', error.message, [{ text: 'OK' }], 'alert-circle');
            }
          },
        },
      ],
      'unlink'
    );
  }, [getIdToken, showAlert, linkedPlaylistName]);

  return {
    hasLinkedPlaylist,
    linkedPlaylistName,
    syncUpdates,
    checkPlaylistStatus,
    syncPlaylist,
    unlinkPlaylist,
  };
}
