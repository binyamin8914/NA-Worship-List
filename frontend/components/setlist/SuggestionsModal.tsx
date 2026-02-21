import React from 'react';
import { Modal, View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { QuadrangularTheme } from '../../constants/theme';
import { LibraryTab } from './LibraryTab';
import { Song } from '../../lib/api';
import { SetlistBlock } from './types';

interface SuggestionsModalProps {
  visible: boolean;
  onClose: () => void;
  currentBlock: SetlistBlock | null;
  searchQuery: string;
  onSearchQueryChange: (query: string) => void;
  librarySongs: Song[];
  loadingSuggestions: boolean;
  onSelectSong: (song: Song) => void;
  onLoadAISuggestions?: (block: SetlistBlock) => void;
  loadingAI?: boolean;
  aiSuggestions?: Song[];
  aiMessage?: string;
  themeSearchQuery: string;
  onThemeSearchQueryChange: (query: string) => void;
  onThemeSearch: () => void;
  themeSearchResults: Song[];
  loadingThemeSearch: boolean;
  moodFilter: 'Fast/High-Energy' | 'Slow/Intimate' | '';
  onMoodFilterChange: (filter: 'Fast/High-Energy' | 'Slow/Intimate' | '') => void;
}

export const SuggestionsModal: React.FC<SuggestionsModalProps> = ({
  visible,
  onClose,
  currentBlock,
  searchQuery,
  onSearchQueryChange,
  librarySongs,
  loadingSuggestions,
  onSelectSong,
  onLoadAISuggestions,
  loadingAI,
  aiSuggestions,
  aiMessage,
  themeSearchQuery,
  onThemeSearchQueryChange,
  onThemeSearch,
  themeSearchResults,
  loadingThemeSearch,
  moodFilter,
  onMoodFilterChange,
}) => {
  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={false}
      onRequestClose={onClose}
    >
      <View style={styles.modalContainer}>
        {/* Header */}
        <View style={styles.modalHeader}>
          <TouchableOpacity onPress={onClose} style={styles.modalCloseButton}>
            <Ionicons name="close" size={26} color={QuadrangularTheme.text.primary} />
          </TouchableOpacity>
          <Text style={styles.modalTitle}>Agregar Canción</Text>
          <View style={{ width: 40 }} />
        </View>

        {/* Library Content */}
        <View style={styles.tabContentWrapper}>
          <LibraryTab
            searchQuery={searchQuery}
            onSearchQueryChange={onSearchQueryChange}
            librarySongs={librarySongs}
            loadingSuggestions={loadingSuggestions}
            onSelectSong={onSelectSong}
            currentBlock={currentBlock}
            onLoadAISuggestions={onLoadAISuggestions}
            loadingAI={loadingAI}
            aiSuggestions={aiSuggestions || []}
            aiMessage={aiMessage || ''}
            themeSearchQuery={themeSearchQuery}
            onThemeSearchQueryChange={onThemeSearchQueryChange}
            onThemeSearch={onThemeSearch}
            moodFilter={moodFilter}
            onMoodFilterChange={onMoodFilterChange}
            themeSearchResults={themeSearchResults}
            loadingThemeSearch={loadingThemeSearch}
          />
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
    backgroundColor: QuadrangularTheme.background.primary,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: QuadrangularTheme.background.secondary,
    borderBottomWidth: 1,
    borderBottomColor: QuadrangularTheme.background.card,
  },
  modalCloseButton: {
    padding: 4,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: 'bold',
    color: QuadrangularTheme.text.primary,
  },
  tabContentWrapper: {
    flex: 1,
  },
});
