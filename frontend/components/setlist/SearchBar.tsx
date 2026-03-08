import React from 'react';
import { View, TextInput, TouchableOpacity, ActivityIndicator, StyleSheet, useColorScheme } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { QuadrangularTheme, getTheme } from '../../constants/theme';
import { SetlistBlock } from './types';

interface SearchBarProps {
  searchQuery: string;
  onSearchQueryChange: (query: string) => void;
  currentBlock: SetlistBlock | null;
  onLoadAISuggestions?: (block: SetlistBlock, selectedTags: string[]) => void;
  selectedTags: string[];
  loadingAI?: boolean;
}

export const SearchBar: React.FC<SearchBarProps> = ({
  searchQuery,
  onSearchQueryChange,
  currentBlock,
  onLoadAISuggestions,
  selectedTags,
  loadingAI,
}) => {
  const colorScheme = useColorScheme();
  const theme = getTheme(colorScheme === 'dark');

  return (
    <View style={styles.searchRow}>
      <View style={[styles.searchContainer, { backgroundColor: theme.background.secondary }]}>
        <Ionicons name="search" size={20} color={theme.text.secondary} />
        <TextInput
          style={[styles.searchInput, { color: theme.text.primary }]}
          placeholder="Buscar por nombre, artista, etiquetas o descripción..."
          placeholderTextColor={theme.text.disabled}
          value={searchQuery}
          onChangeText={onSearchQueryChange}
          returnKeyType="search"
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => onSearchQueryChange('')}>
            <Ionicons name="close-circle" size={20} color={theme.text.secondary} />
          </TouchableOpacity>
        )}
      </View>
      
      {/* AI Suggest Button */}
      {onLoadAISuggestions && currentBlock && (
        <TouchableOpacity
          style={[styles.aiSuggestButton, { backgroundColor: currentBlock.color || QuadrangularTheme.purple }]}
          onPress={() => onLoadAISuggestions(currentBlock, selectedTags)}
          disabled={loadingAI}
        >
          {loadingAI ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Ionicons name="sparkles" size={20} color="#fff" />
          )}
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    margin: 12,
    marginBottom: 8,
    gap: 8,
  },
  searchContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: QuadrangularTheme.background.secondary,
    paddingHorizontal: 12,
    borderRadius: 10,
    height: 44,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: QuadrangularTheme.text.primary,
    paddingVertical: 8,
  },
  aiSuggestButton: {
    width: 44,
    height: 44,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
