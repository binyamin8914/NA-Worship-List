/**
 * Import Progress Hook - Manage import progress polling and state
 */
import { useState, useRef, useEffect } from 'react';
import { apiClient } from '../api';

export function useImportProgress() {
  const [progressVisible, setProgressVisible] = useState(false);
  const [progressCurrent, setProgressCurrent] = useState(0);
  const [progressTotal, setProgressTotal] = useState(0);
  const [progressMessage, setProgressMessage] = useState('Analizando canciones...');
  const [currentSongTitle, setCurrentSongTitle] = useState('');
  const [processedSongs, setProcessedSongs] = useState<string[]>([]);
  const [isImportComplete, setIsImportComplete] = useState(false);
  
  const pollingIntervalRef = useRef<number | null>(null);

  // Cleanup polling interval on unmount
  useEffect(() => {
    return () => {
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
        pollingIntervalRef.current = null;
      }
    };
  }, []);

  const startPolling = () => {
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current);
    }

    pollingIntervalRef.current = setInterval(async () => {
      try {
        const progressData = await apiClient.getImportProgress();
        
        // Check if we have progress data
        if (progressData.total > 0) {
          setProgressTotal(progressData.total);
          setProgressCurrent(progressData.current);
          setCurrentSongTitle(progressData.current_song || '');
          
          if (progressData.processed_songs && progressData.processed_songs.length > 0) {
            setProcessedSongs(progressData.processed_songs);
          }
          
          const percentage = progressData.total > 0 
            ? Math.round((progressData.current / progressData.total) * 100)
            : 0;
          setProgressMessage(`Procesando canciones (${percentage}%)...`);
          
          // If completed, stop polling
          if (progressData.current >= progressData.total && pollingIntervalRef.current) {
            clearInterval(pollingIntervalRef.current);
            pollingIntervalRef.current = null;
          }
        }
      } catch (pollingError) {
        console.error('⚠️ Error polling progress:', pollingError);
      }
    }, 2000) as unknown as number;
  };

  const stopPolling = () => {
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current);
      pollingIntervalRef.current = null;
    }
  };

  const resetProgress = () => {
    setProgressVisible(false);
    setProgressCurrent(0);
    setProgressTotal(0);
    setProgressMessage('Analizando canciones...');
    setCurrentSongTitle('');
    setProcessedSongs([]);
    setIsImportComplete(false);
    stopPolling();
  };

  const showProgress = (total: number = 0, message: string = 'Analizando canciones...') => {
    setProgressVisible(true);
    setProgressCurrent(0);
    setProgressTotal(total);
    setProgressMessage(message);
    setIsImportComplete(false);
    setProcessedSongs([]);
    setCurrentSongTitle('');
  };

  const completeProgress = () => {
    setIsImportComplete(true);
    setProgressCurrent(progressTotal);
    stopPolling();
  };

  return {
    progressVisible,
    progressCurrent,
    progressTotal,
    progressMessage,
    currentSongTitle,
    processedSongs,
    isImportComplete,
    showProgress,
    resetProgress,
    completeProgress,
    startPolling,
    stopPolling,
    setProgressVisible,
    setProgressCurrent,
    setProgressMessage,
  };
}
