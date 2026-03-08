import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  TouchableOpacity,
  useColorScheme,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { QuadrangularTheme, getTheme } from '../../constants/theme';
import { Song } from '../../lib/api';
import { SetlistBlock } from './types';
import { filterSongsByQuery, getSongTags } from '../../lib/utils';
import { SearchBar } from './SearchBar';
import { TagChipsRow } from './TagChipsRow';
import { MoodFilters } from './MoodFilters';
import { SongListItem } from './SongListItem';

interface LibraryTabProps {
  searchQuery: string;
  onSearchQueryChange: (query: string) => void;
  librarySongs: Song[];
  loadingSuggestions: boolean;
  onSelectSong: (song: Song) => void;
  currentBlock: SetlistBlock | null;
  onLoadAISuggestions?: (block: SetlistBlock, selectedTags: string[]) => void;
  loadingAI?: boolean;
  aiSuggestions: Song[];
  aiMessage: string;
  moodFilter: 'Fast/High-Energy' | 'Slow/Intimate' | '';
  onMoodFilterChange: (filter: 'Fast/High-Energy' | 'Slow/Intimate' | '') => void;
  // New props for dynamic tags
  theme: string;
  selectedTags: string[];
  onTagToggle: (tag: string) => void;
  suggestedTags: string[];
  loadingSuggestedTags?: boolean;
}

export const LibraryTab: React.FC<LibraryTabProps> = ({
  searchQuery,
  onSearchQueryChange,
  librarySongs,
  loadingSuggestions,
  onSelectSong,
  currentBlock,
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

  // Apply mood filter first, then search filter
  let songs = librarySongs;
  
  // Filter by mood if filter is active
  if (moodFilter) {
    songs = songs.filter((song: Song) => song.metadata?.mood === moodFilter);
  }
  
  // Filter by selected tags (AND operation)
  if (selectedTags.length > 0) {
    songs = songs.filter((song: Song) => {
      const songTags = getSongTags(song).map(t => t.toLowerCase());
      return selectedTags.every(selectedTag => 
        songTags.some(songTag => songTag.includes(selectedTag.toLowerCase()))
      );
    });
  }
  
  // Then apply search query
  const filteredSongs = searchQuery.trim()
    ? filterSongsByQuery(songs, searchQuery)
    : songs;

  // Priority: AI Suggestions > Filtered Songs
  const displaySongs = aiSuggestions.length > 0 
    ? aiSuggestions 
    : filteredSongs;

  const renderSongItem = ({ item: song }: { item: Song }) => (
    <SongListItem
      song={song}
      onPress={() => onSelectSong(song)}
      blockColor={currentBlock?.color}
    />
  );

  return (
    <View style={styles.tabContentContainer}>
      {/* Mood Filter Switch - Ahora disponible para TODOS los bloques */}
      {currentBlock && (
        <MoodFilters
          moodFilter={moodFilter}
          onMoodFilterChange={onMoodFilterChange}
        />
      )}
      
      {/* Search bar */}
      <SearchBar
        searchQuery={searchQuery}
        onSearchQueryChange={onSearchQueryChange}
        currentBlock={currentBlock}
        onLoadAISuggestions={onLoadAISuggestions}
        selectedTags={selectedTags}
        loadingAI={loadingAI}
      />

      {/* Dynamic Tags/Chips Row */}
      <TagChipsRow
        suggestedTags={suggestedTags}
        selectedTags={selectedTags}
        onTagToggle={onTagToggle}
        currentBlock={currentBlock}
        loadingSuggestedTags={loadingSuggestedTags}
        searchQuery={searchQuery}
      />

      {/* AI Message Banner */}
      {aiSuggestions.length > 0 && aiMessage && (
        <View style={styles.aiMessageBanner}>
          <View style={styles.aiMessageContent}>
            <Ionicons name="sparkles" size={18} color={QuadrangularTheme.purple} />
            <Text style={styles.aiMessageText}>{aiMessage}</Text>
          </View>
        </View>
      )}

      {/* Active Filters Indicator */}
      {selectedTags.length > 0 && (
        <View style={styles.activeFiltersContainer}>
          <Text style={styles.activeFiltersText}>
            Filtrando por {selectedTags.length} etiqueta{selectedTags.length !== 1 ? 's' : ''}
          </Text>
          <TouchableOpacity onPress={() => selectedTags.forEach(tag => onTagToggle(tag))}>
            <Text style={styles.clearFiltersText}>Limpiar</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Loading or Results */}
      {loadingSuggestions ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={QuadrangularTheme.purple} />
          <Text style={[styles.loadingText, { color: dynamicTheme.text.secondary }]}>Cargando biblioteca...</Text>
        </View>
      ) : displaySongs.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="library-outline" size={64} color={dynamicTheme.text.disabled} />
          <Text style={[styles.emptyText, { color: dynamicTheme.text.primary }]}>No se encontraron canciones</Text>
          <Text style={[styles.emptySubtext, { color: dynamicTheme.text.secondary }]}>
            {searchQuery || selectedTags.length > 0
              ? 'Intenta con otros términos o quita algunos filtros'
              : 'Agrega canciones a tu biblioteca primero'}
          </Text>
        </View>
      ) : (
        <FlatList
          data={displaySongs}
          renderItem={renderSongItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  tabContentContainer: {
    flex: 1,
  },
  activeFiltersContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginHorizontal: 12,
    marginBottom: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: QuadrangularTheme.purple + '15',
    borderRadius: 8,
  },
  activeFiltersText: {
    fontSize: 12,
    color: QuadrangularTheme.text.secondary,
  },
  clearFiltersText: {
    fontSize: 12,
    fontWeight: '600',
    color: QuadrangularTheme.purple,
  },
  aiMessageBanner: {
    backgroundColor: QuadrangularTheme.purple + '15',
    borderLeftWidth: 3,
    borderLeftColor: QuadrangularTheme.purple,
    marginHorizontal: 12,
    marginVertical: 8,
    padding: 12,
    borderRadius: 8,
  },
  aiMessageContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  aiMessageText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
    color: QuadrangularTheme.text.primary,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 14,
    color: QuadrangularTheme.text.secondary,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 32,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: QuadrangularTheme.text.primary,
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: QuadrangularTheme.text.secondary,
    textAlign: 'center',
    marginTop: 8,
  },
  listContent: {
    padding: 12,
    paddingTop: 4,
  },
});
