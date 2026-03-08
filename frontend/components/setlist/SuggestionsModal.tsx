import React from 'react';
import { Modal, View, Text, StyleSheet, TouchableOpacity, useColorScheme } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { QuadrangularTheme, getTheme } from '../../constants/theme';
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
  onLoadAISuggestions?: (block: SetlistBlock, selectedTags: string[]) => void;
  loadingAI?: boolean;
  aiSuggestions?: Song[];
  aiMessage?: string;
  moodFilter: 'Fast/High-Energy' | 'Slow/Intimate' | '';
  onMoodFilterChange: (filter: 'Fast/High-Energy' | 'Slow/Intimate' | '') => void;
  // New props for tags
  theme: string;
  selectedTags: string[];
  onTagToggle: (tag: string) => void;
  suggestedTags: string[];
  loadingSuggestedTags?: boolean;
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
  moodFilter,
  onMoodFilterChange,
  theme,
  selectedTags,
  onTagToggle,
  suggestedTags,
  loadingSuggestedTags,
}) => {
  const colorScheme = useColorScheme();
  const dynamicTheme = getTheme(colorScheme === 'dark');

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={false}
      onRequestClose={onClose}
    >
      <View style={[styles.modalContainer, { backgroundColor: dynamicTheme.background.primary }]}>
        {/* Header */}
        <View style={[styles.modalHeader, { backgroundColor: dynamicTheme.background.secondary, borderBottomColor: dynamicTheme.background.card }]}>
          <TouchableOpacity onPress={onClose} style={styles.modalCloseButton}>
            <Ionicons name="close" size={26} color={dynamicTheme.text.primary} />
          </TouchableOpacity>
          <Text style={[styles.modalTitle, { color: dynamicTheme.text.primary }]}>Agregar Canción</Text>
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
            moodFilter={moodFilter}
            onMoodFilterChange={onMoodFilterChange}
            theme={theme}
            selectedTags={selectedTags}
            onTagToggle={onTagToggle}
            suggestedTags={suggestedTags}
            loadingSuggestedTags={loadingSuggestedTags}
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
