/**
 * Song Details Hook - Manage song details editing modal
 */
import { useState, useCallback } from 'react';
import { apiClient, Song } from '../api';

export function useSongDetails(
  getIdToken: () => Promise<string | null>,
  showAlert: (title: string, message: string, buttons?: any[], icon?: string) => void,
  onSongUpdated?: () => void
) {
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedSong, setSelectedSong] = useState<Song | null>(null);
  const [editedTags, setEditedTags] = useState<string[]>([]);
  const [newTag, setNewTag] = useState<string>('');
  const [editedBpm, setEditedBpm] = useState<string>('');
  const [editedKey, setEditedKey] = useState<string>('');
  const [editedMood, setEditedMood] = useState<string>('');
  const [editedTheme, setEditedTheme] = useState<string>('');
  const [savingDetails, setSavingDetails] = useState(false);
  const [manualBpmEdit, setManualBpmEdit] = useState(false);
  const [showThemeModal, setShowThemeModal] = useState(false);

  const openSongDetails = useCallback((song: Song) => {
    setSelectedSong(song);
    setEditedTags([...(song.metadata.tags || [])]);
    setNewTag('');
    setEditedBpm(song.metadata.bpm?.toString() || '');
    setEditedKey(song.metadata.key || '');
    setEditedMood(song.metadata.mood || '');
    setEditedTheme(song.metadata.theme || '');
    setManualBpmEdit(false);
    setShowDetailModal(true);
  }, []);

  const addTag = useCallback(() => {
    const trimmedTag = newTag.trim();
    if (trimmedTag && !editedTags.includes(trimmedTag)) {
      setEditedTags([...editedTags, trimmedTag]);
      setNewTag('');
    }
  }, [newTag, editedTags]);

  const removeTag = useCallback((tagToRemove: string) => {
    setEditedTags(editedTags.filter(tag => tag !== tagToRemove));
  }, [editedTags]);

  const saveDetails = useCallback(async () => {
    if (!selectedSong) return;

    setSavingDetails(true);
    try {
      const token = await getIdToken();
      if (token) {
        apiClient.setToken(token);
        
        const updates: {
          tags?: string[];
          bpm?: number;
          key?: string;
          mood?: string;
          theme?: string;
        } = {};
        
        if (editedTags.length > 0) {
          updates.tags = editedTags;
        }
        
        if (manualBpmEdit) {
          const originalBpm = selectedSong.metadata.bpm;
          const newBpm = editedBpm ? parseInt(editedBpm) : undefined;
          if (newBpm !== undefined && newBpm !== originalBpm) {
            updates.bpm = newBpm;
          }
        }
        
        if (editedKey && editedKey !== selectedSong.metadata.key) {
          updates.key = editedKey;
        }
        
        if (editedMood && editedMood !== selectedSong.metadata.mood) {
          updates.mood = editedMood;
        }
        
        if (editedTheme && editedTheme !== selectedSong.metadata.theme) {
          updates.theme = editedTheme;
        }

        await apiClient.updateSong(selectedSong.id, updates);
        
        if (onSongUpdated) {
          await onSongUpdated();
        }
        
        showAlert('Éxito', 'Canción actualizada', [{ text: 'OK' }], 'checkmark-circle');
        setShowDetailModal(false);
      }
    } catch (error: any) {
      showAlert('Error', error.message, [{ text: 'OK' }], 'alert-circle');
    } finally {
      setSavingDetails(false);
    }
  }, [selectedSong, editedTags, manualBpmEdit, editedBpm, editedKey, editedMood, editedTheme, getIdToken, showAlert, onSongUpdated]);

  const closeDetailModal = useCallback(() => {
    setShowDetailModal(false);
    setSelectedSong(null);
  }, []);

  return {
    showDetailModal,
    selectedSong,
    editedTags,
    newTag,
    setNewTag,
    editedBpm,
    setEditedBpm,
    editedKey,
    setEditedKey,
    editedMood,
    setEditedMood,
    editedTheme,
    setEditedTheme,
    savingDetails,
    manualBpmEdit,
    setManualBpmEdit,
    showThemeModal,
    setShowThemeModal,
    openSongDetails,
    addTag,
    removeTag,
    saveDetails,
    closeDetailModal,
  };
}
