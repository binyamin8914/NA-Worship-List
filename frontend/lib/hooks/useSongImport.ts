/**
 * Song Import Hook - Manage song import operations
 */
import { useState, useCallback } from 'react';
import { apiClient } from '../api';

type ImportTab = 'individual' | 'bulk';
type BulkImportMode = 'add_only' | 'link';

export function useSongImport(
  getIdToken: () => Promise<string | null>,
  showAlert: (title: string, message: string, buttons?: any[], icon?: string) => void
) {
  const [showImportModal, setShowImportModal] = useState(false);
  const [activeTab, setActiveTab] = useState<ImportTab>('individual');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [urlQueue, setUrlQueue] = useState<string[]>([]);
  const [playlistUrl, setPlaylistUrl] = useState('');
  const [bulkMode, setBulkMode] = useState<BulkImportMode>('add_only');
  const [importing, setImporting] = useState(false);

  const addToQueue = useCallback(() => {
    const trimmed = youtubeUrl.trim();
    if (!trimmed) {
      showAlert('Error', 'Por favor ingresa un enlace de YouTube', [{ text: 'OK' }], 'alert-circle');
      return;
    }

    if (!trimmed.includes('youtube.com') && !trimmed.includes('youtu.be')) {
      showAlert('Error', 'El enlace debe ser de YouTube', [{ text: 'OK' }], 'alert-circle');
      return;
    }

    if (urlQueue.includes(trimmed)) {
      showAlert('Duplicado', 'Esta canción ya está en la cola', [{ text: 'OK' }], 'alert-circle');
      return;
    }

    setUrlQueue([...urlQueue, trimmed]);
    setYoutubeUrl('');
  }, [youtubeUrl, urlQueue, showAlert]);

  const removeFromQueue = useCallback((index: number) => {
    setUrlQueue(urlQueue.filter((_, i) => i !== index));
  }, [urlQueue]);

  const clearQueue = useCallback(() => {
    setUrlQueue([]);
    setYoutubeUrl('');
  }, []);

  const resetImportState = useCallback(() => {
    setShowImportModal(false);
    setActiveTab('individual');
    setYoutubeUrl('');
    setUrlQueue([]);
    setPlaylistUrl('');
    setBulkMode('add_only');
    setImporting(false);
  }, []);

  return {
    showImportModal,
    setShowImportModal,
    activeTab,
    setActiveTab,
    youtubeUrl,
    setYoutubeUrl,
    urlQueue,
    setUrlQueue,
    playlistUrl,
    setPlaylistUrl,
    bulkMode,
    setBulkMode,
    importing,
    setImporting,
    addToQueue,
    removeFromQueue,
    clearQueue,
    resetImportState,
  };
}
