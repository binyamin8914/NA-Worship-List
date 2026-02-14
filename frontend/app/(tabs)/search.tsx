import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { apiClient, Song } from '../../lib/api';

export default function SearchScreen() {
  const [searchQuery, setSearchQuery] = useState('');
  const [results, setResults] = useState<Song[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const { getIdToken } = useAuth();
  const router = useRouter();

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;

    setLoading(true);
    setSearched(true);
    try {
      const token = await getIdToken();
      if (token) {
        apiClient.setToken(token);
        const response = await apiClient.searchByTheme(searchQuery);
        setResults(response.songs);
      }
    } catch (error: any) {
      console.error('Search failed:', error);
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  const renderSongItem = ({ item }: { item: Song }) => (
    <TouchableOpacity
      style={styles.songCard}
      onPress={() => router.push(`/song/${item.id}`)}
    >
      <View style={styles.songHeader}>
        <Ionicons name="musical-note" size={24} color="#6366f1" />
        <View style={styles.songInfo}>
          <Text style={styles.songTitle} numberOfLines={1}>
            {item.metadata.title}
          </Text>
          {item.metadata.artist && (
            <Text style={styles.songArtist} numberOfLines={1}>
              {item.metadata.artist}
            </Text>
          )}
        </View>
      </View>

      <View style={styles.songMetadata}>
        {item.metadata.bpm && (
          <View style={styles.metadataTag}>
            <Text style={styles.metadataText}>{item.metadata.bpm} BPM</Text>
          </View>
        )}
        {item.metadata.key && (
          <View style={styles.metadataTag}>
            <Text style={styles.metadataText}>Key: {item.metadata.key}</Text>
          </View>
        )}
        {item.metadata.mood && (
          <View style={[styles.metadataTag, styles.moodTag]}>
            <Text style={styles.metadataText}>{item.metadata.mood}</Text>
          </View>
        )}
      </View>

      {item.metadata.theme && (
        <Text style={styles.songTheme} numberOfLines={2}>
          {item.metadata.theme}
        </Text>
      )}
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.searchSection}>
        <Text style={styles.searchTitle}>Search by Theme</Text>
        <Text style={styles.searchSubtitle}>
          Enter a theological theme or topic
        </Text>

        <View style={styles.searchContainer}>
          <View style={styles.inputContainer}>
            <Ionicons name="search" size={20} color="#888" style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder='e.g., "The holiness of God"'
              placeholderTextColor="#666"
              value={searchQuery}
              onChangeText={setSearchQuery}
              onSubmitEditing={handleSearch}
            />
          </View>
          <TouchableOpacity
            style={[styles.searchButton, loading && styles.buttonDisabled]}
            onPress={handleSearch}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Ionicons name="search" size={20} color="#fff" />
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.examplesContainer}>
          <Text style={styles.examplesTitle}>Example themes:</Text>
          <View style={styles.exampleTags}>
            {[
              'Grace and redemption',
              'Unity of the Church',
              'Father-son reconciliation',
              'Worship and adoration',
            ].map((theme) => (
              <TouchableOpacity
                key={theme}
                style={styles.exampleTag}
                onPress={() => {
                  setSearchQuery(theme);
                  handleSearch();
                }}
              >
                <Text style={styles.exampleText}>{theme}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </View>

      {loading && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#6366f1" />
          <Text style={styles.loadingText}>Searching...</Text>
        </View>
      )}

      {!loading && searched && results.length === 0 && (
        <View style={styles.emptyContainer}>
          <Ionicons name="search-outline" size={64} color="#666" />
          <Text style={styles.emptyText}>No results found</Text>
          <Text style={styles.emptySubtext}>
            Try a different theme or import more songs
          </Text>
        </View>
      )}

      {!loading && results.length > 0 && (
        <FlatList
          data={results}
          renderItem={renderSongItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          ListHeaderComponent={
            <Text style={styles.resultsCount}>
              {results.length} {results.length === 1 ? 'song' : 'songs'} found
            </Text>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0c0c0c',
  },
  searchSection: {
    padding: 16,
    backgroundColor: '#1a1a1a',
    borderBottomWidth: 1,
    borderBottomColor: '#2a2a2a',
  },
  searchTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 4,
  },
  searchSubtitle: {
    fontSize: 14,
    color: '#888',
    marginBottom: 16,
  },
  searchContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  inputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0c0c0c',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2a2a2a',
    paddingHorizontal: 12,
  },
  inputIcon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    height: 48,
    color: '#fff',
    fontSize: 14,
  },
  searchButton: {
    width: 48,
    height: 48,
    backgroundColor: '#6366f1',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  examplesContainer: {
    marginTop: 16,
  },
  examplesTitle: {
    fontSize: 12,
    color: '#888',
    marginBottom: 8,
  },
  exampleTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  exampleTag: {
    backgroundColor: '#2a2a2a',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  exampleText: {
    fontSize: 12,
    color: '#888',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#888',
    marginTop: 16,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  emptyText: {
    fontSize: 20,
    fontWeight: '600',
    color: '#fff',
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginTop: 8,
  },
  listContent: {
    padding: 16,
    gap: 12,
  },
  resultsCount: {
    fontSize: 14,
    color: '#888',
    marginBottom: 8,
  },
  songCard: {
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  songHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  songInfo: {
    flex: 1,
    marginLeft: 12,
  },
  songTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 4,
  },
  songArtist: {
    fontSize: 14,
    color: '#888',
  },
  songMetadata: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
  },
  metadataTag: {
    backgroundColor: '#2a2a2a',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  moodTag: {
    backgroundColor: '#6366f1',
  },
  metadataText: {
    fontSize: 12,
    color: '#fff',
  },
  songTheme: {
    fontSize: 14,
    color: '#888',
    fontStyle: 'italic',
  },
});
