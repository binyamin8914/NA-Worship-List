import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  FlatList,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { QuadrangularTheme } from '../../constants/theme';
import { Song } from '../../lib/api';
import { SetlistBlock } from './types';
import { filterSongsByQuery, getSongTags } from '../../lib/utils';

interface LibraryTabProps {
  searchQuery: string;
  onSearchQueryChange: (query: string) => void;
  librarySongs: Song[];
  loadingSuggestions: boolean;
  onSelectSong: (song: Song) => void;
  currentBlock: SetlistBlock | null;
  onLoadAISuggestions?: (block: SetlistBlock) => void;
  loadingAI?: boolean;
  aiSuggestions: Song[];
  aiMessage: string;
  themeSearchQuery: string;
  onThemeSearchQueryChange: (query: string) => void;
  onThemeSearch: () => void;
  themeSearchResults: Song[];
  loadingThemeSearch: boolean;
  moodFilter: 'Fast/High-Energy' | 'Slow/Intimate' | '';
  onMoodFilterChange: (filter: 'Fast/High-Energy' | 'Slow/Intimate' | '') => void;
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
  themeSearchQuery,
  onThemeSearchQueryChange,
  onThemeSearch,
  themeSearchResults,
  loadingThemeSearch,
  moodFilter,
  onMoodFilterChange,
}) => {
  // Apply mood filter first, then search filter
  let songs = librarySongs;
  
  // Filter by mood if filter is active
  if (moodFilter) {
    songs = songs.filter((song: Song) => song.metadata?.mood === moodFilter);
  }
  
  // Then apply search query
  const filteredSongs = searchQuery.trim()
    ? filterSongsByQuery(songs, searchQuery)
    : songs;

  // Priority: AI Suggestions > Theme Search Results > Filtered Songs
  const displaySongs = aiSuggestions.length > 0 
    ? aiSuggestions 
    : themeSearchResults.length > 0 
      ? themeSearchResults 
      : filteredSongs;

  const renderSongItem = ({ item: song }: { item: Song }) => (
    <TouchableOpacity
      style={styles.songItem}
      onPress={() => onSelectSong(song)}
    >
      <Ionicons name="musical-note" size={22} color={currentBlock?.color} />
      <View style={styles.songItemInfo}>
        <Text style={styles.songItemTitle} numberOfLines={1}>
          {song.metadata?.title || 'Sin título'}
        </Text>
        <Text style={styles.songItemArtist} numberOfLines={1}>
          {song.metadata?.artist || 'Artista desconocido'}
        </Text>
        {(song.metadata?.theme || song.metadata?.mood) && (
          <View style={styles.songTagsContainer}>
            {getSongTags(song).map((tag, i) => (
              <View key={i} style={styles.songTag}>
                <Text style={styles.songTagText}>{tag}</Text>
              </View>
            ))}
          </View>
        )}
      </View>
      <Ionicons name="add-circle" size={24} color={currentBlock?.color} />
    </TouchableOpacity>
  );

  return (
    <View style={styles.tabContentContainer}>
      {/* Mood Filter Switch - Only show for fast/slow blocks */}
      {(currentBlock?.type === 'rapidas' || currentBlock?.type === 'lentas') && (
        <View style={styles.moodFilterContainer}>
          <TouchableOpacity
            style={[
              styles.moodFilterButton,
              moodFilter === 'Fast/High-Energy' && styles.moodFilterButtonActive
            ]}
            onPress={() => onMoodFilterChange(moodFilter === 'Fast/High-Energy' ? '' : 'Fast/High-Energy')}
          >
            <Ionicons 
              name="flash" 
              size={18} 
              color={moodFilter === 'Fast/High-Energy' ? '#fff' : QuadrangularTheme.text.secondary} 
            />
            <Text style={[
              styles.moodFilterText,
              moodFilter === 'Fast/High-Energy' && styles.moodFilterTextActive
            ]}>
              Rápidas
            </Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[
              styles.moodFilterButton,
              moodFilter === 'Slow/Intimate' && styles.moodFilterButtonActive
            ]}
            onPress={() => onMoodFilterChange(moodFilter === 'Slow/Intimate' ? '' : 'Slow/Intimate')}
          >
            <Ionicons 
              name="heart" 
              size={18} 
              color={moodFilter === 'Slow/Intimate' ? '#fff' : QuadrangularTheme.text.secondary} 
            />
            <Text style={[
              styles.moodFilterText,
              moodFilter === 'Slow/Intimate' && styles.moodFilterTextActive
            ]}>
              Lentas
            </Text>
          </TouchableOpacity>
        </View>
      )}
      
      {/*     </View>
            ))}
          </View>
        )}
      </View>
      <Ionicons name="add-circle" size={24} color={currentBlock?.color} />
    </TouchableOpacity>
  );

  return (
    <View style={styles.tabContentContainer}>
      {/* Search bar */}
      <View style={styles.searchRow}>
        <View style={styles.searchContainer}>
          <Ionicons name="search" size={20} color={QuadrangularTheme.text.secondary} />
          <TextInput
            style={styles.searchInput}
            placeholder="Buscar por nombre, artista o etiquetas..."
            placeholderTextColor={QuadrangularTheme.text.disabled}
            value={searchQuery}
            onChangeText={onSearchQueryChange}
            returnKeyType="search"
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => onSearchQueryChange('')}>
              <Ionicons name="close-circle" size={20} color={QuadrangularTheme.text.secondary} />
            </TouchableOpacity>
          )}
        </View>
        
        {/* AI Suggest Button (optional) */}
        {onLoadAISuggestions && currentBlock && (
          <TouchableOpacity
            style={[styles.aiSuggestButton, { backgroundColor: currentBlock.color || QuadrangularTheme.purple }]}
            onPress={() => onLoadAISuggestions(currentBlock)}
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

      {/* Semantic Search Section */}
      <View style={styles.themeSearchSection}>
        <View style={styles.themeSearchHeader}>
          <Ionicons name="bulb-outline" size={18} color={QuadrangularTheme.yellow} />
          <Text style={styles.themeSearchTitle}>Búsqueda Semántica</Text>
        </View>
        <Text style={styles.themeSearchSubtitle}>
          Búsca por tema o emoción (ej: "alegría", "esperanza", "navidad")
        </Text>
        <View style={styles.themeSearchRow}>
          <TextInput
            style={styles.themeSearchInput}
            placeholder="Ej: amor de Dios, esperanza..."
            placeholderTextColor={QuadrangularTheme.text.disabled}
            value={themeSearchQuery}
            onChangeText={onThemeSearchQueryChange}
            onSubmitEditing={onThemeSearch}
            returnKeyType="search"
          />
          <TouchableOpacity
            style={[styles.themeSearchButton, { backgroundColor: currentBlock?.color || QuadrangularTheme.purple }]}
            onPress={onThemeSearch}
            disabled={loadingThemeSearch || !themeSearchQuery.trim()}
          >
            {loadingThemeSearch ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Ionicons name="search" size={20} color="#fff" />
            )}
          </TouchableOpacity>
        </View>
        
        {/* Example queries */}
        <View style={styles.exampleQueriesRow}>
          {['amor', 'esperanza', 'victoria'].map((example) => (
            <TouchableOpacity
              key={example}
              style={styles.exampleQuery}
              onPress={() => {
                onThemeSearchQueryChange(example);
                onThemeSearch();
              }}
            >
              <Text style={styles.exampleText}>{example}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Results count */}
      {aiSuggestions.length > 0 && aiMessage && (
        <View style={styles.aiMessageBanner}>
          <View style={styles.aiMessageContent}>
            <Ionicons name="sparkles" size={18} color={QuadrangularTheme.purple} />
            <Text style={styles.aiMessageText}>{aiMessage}</Text>
          </View>
        </View>
      )}

      {themeSearchResults.length > 0 && aiSuggestions.length === 0 && (
        <View style={styles.resultsHeader}>
          <Text style={styles.resultsCount}>
            {themeSearchResults.length} resultado{themeSearchResults.length !== 1 ? 's' : ''} para "{themeSearchQuery}"
          </Text>
          <TouchableOpacity onPress={() => onThemeSearchQueryChange('')}>
            <Ionicons name="close-circle" size={20} color={QuadrangularTheme.text.secondary} />
          </TouchableOpacity>
        </View>
      )}

      {/* Loading or Results */}
      {loadingSuggestions ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={QuadrangularTheme.purple} />
          <Text style={styles.loadingText}>Cargando biblioteca...</Text>
        </View>
      ) : displaySongs.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="library-outline" size={64} color={QuadrangularTheme.text.disabled} />
          <Text style={styles.emptyText}>No se encontraron canciones</Text>
          <Text style={styles.emptySubtext}>
            {searchQuery || themeSearchQuery
              ? 'Intenta con otros términos'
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
  moodFilterContainer: {
    flexDirection: 'row',
    margin: 12,
    marginBottom: 8,
    gap: 8,
  },
  moodFilterButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: QuadrangularTheme.background.secondary,
    paddingVertical: 10,
    borderRadius: 10,
    gap: 6,
  },
  moodFilterButtonActive: {
    backgroundColor: QuadrangularTheme.purple,
  },
  moodFilterText: {
    fontSize: 14,
    fontWeight: '600',
    color: QuadrangularTheme.text.secondary,
  },
  moodFilterTextActive: {
    color: '#fff',
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    margin: 12,
    marginBottom: 0,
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
  themeSearchSection: {
    backgroundColor: QuadrangularTheme.background.card,
    margin: 12,
    marginTop: 8,
    padding: 12,
    borderRadius: 10,
  },
  themeSearchHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  themeSearchTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: QuadrangularTheme.text.primary,
  },
  themeSearchSubtitle: {
    fontSize: 12,
    color: QuadrangularTheme.text.secondary,
    marginBottom: 10,
  },
  themeSearchRow: {
    flexDirection: 'row',
    gap: 8,
  },
  themeSearchInput: {
    flex: 1,
    backgroundColor: QuadrangularTheme.background.secondary,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 8,
    color: QuadrangularTheme.text.primary,
    fontSize: 14,
  },
  themeSearchButton: {
    width: 40,
    height: 40,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  exampleQueriesRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  exampleQuery: {
    backgroundColor: QuadrangularTheme.background.secondary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  exampleText: {
    fontSize: 12,
    color: QuadrangularTheme.text.secondary,
  },
  resultsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  resultsCount: {
    fontSize: 14,
    color: QuadrangularTheme.text.secondary,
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
  songItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: QuadrangularTheme.background.card,
    padding: 12,
    borderRadius: 10,
    marginBottom: 8,
    gap: 10,
  },
  songItemInfo: {
    flex: 1,
  },
  songItemTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: QuadrangularTheme.text.primary,
    marginBottom: 2,
  },
  songItemArtist: {
    fontSize: 13,
    color: QuadrangularTheme.text.secondary,
    marginBottom: 4,
  },
  songTagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    marginTop: 4,
  },
  songTag: {
    backgroundColor: QuadrangularTheme.background.secondary,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  songTagText: {
    fontSize: 10,
    color: QuadrangularTheme.text.secondary,
    fontWeight: '500',
  },
});
