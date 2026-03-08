import React from 'react';
import { View, Text, TouchableOpacity, ScrollView, ActivityIndicator, StyleSheet, useColorScheme } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { QuadrangularTheme, getTheme } from '../../constants/theme';
import { SetlistBlock } from './types';

interface TagChipsRowProps {
  suggestedTags: string[];
  selectedTags: string[];
  onTagToggle: (tag: string) => void;
  currentBlock: SetlistBlock | null;
  loadingSuggestedTags?: boolean;
  searchQuery: string;
}

export const TagChipsRow: React.FC<TagChipsRowProps> = ({
  suggestedTags,
  selectedTags,
  onTagToggle,
  currentBlock,
  loadingSuggestedTags,
  searchQuery,
}) => {
  const colorScheme = useColorScheme();
  const theme = getTheme(colorScheme === 'dark');

  return (
    <View style={styles.tagsSection}>
      <ScrollView 
        horizontal 
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.tagsScrollContent}
      >
        {loadingSuggestedTags ? (
          <View style={styles.tagsLoadingContainer}>
            <ActivityIndicator size="small" color={QuadrangularTheme.purple} />
            <Text style={[styles.tagsLoadingText, { color: theme.text.secondary }]}>Cargando etiquetas...</Text>
          </View>
        ) : suggestedTags.length > 0 ? (
          suggestedTags.map((tag, index) => {
            const isSelected = selectedTags.includes(tag);
            return (
              <TouchableOpacity
                key={`${tag}-${index}`}
                style={[
                  styles.tagChip,
                  { backgroundColor: theme.background.secondary, borderColor: theme.background.card },
                  isSelected && { 
                    backgroundColor: currentBlock?.color || QuadrangularTheme.purple,
                    borderColor: currentBlock?.color || QuadrangularTheme.purple,
                  }
                ]}
                onPress={() => onTagToggle(tag)}
              >
                <Text style={[
                  styles.tagChipText,
                  { color: theme.text.secondary },
                  isSelected && styles.tagChipTextSelected
                ]}>
                  {tag}
                </Text>
                {isSelected && (
                  <Ionicons name="checkmark-circle" size={14} color="#fff" />
                )}
              </TouchableOpacity>
            );
          })
        ) : (
          <Text style={[styles.noTagsText, { color: theme.text.disabled }]}>
            {searchQuery ? 'Escribe para ver etiquetas relacionadas' : 'No hay etiquetas disponibles'}
          </Text>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  tagsSection: {
    marginHorizontal: 12,
    marginBottom: 8,
  },
  tagsScrollContent: {
    paddingVertical: 2,
    gap: 8,
  },
  tagsLoadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 4,
  },
  tagsLoadingText: {
    fontSize: 13,
    color: QuadrangularTheme.text.secondary,
  },
  tagChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: QuadrangularTheme.background.secondary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: QuadrangularTheme.background.card,
    gap: 6,
  },
  tagChipText: {
    fontSize: 13,
    fontWeight: '500',
    color: QuadrangularTheme.text.secondary,
  },
  tagChipTextSelected: {
    color: '#fff',
    fontWeight: '600',
  },
  noTagsText: {
    fontSize: 13,
    color: QuadrangularTheme.text.disabled,
    fontStyle: 'italic',
    paddingVertical: 4,
  },
});
