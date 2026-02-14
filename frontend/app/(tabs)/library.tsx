import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { apiClient, Song } from '../../lib/api';

export default function LibraryScreen() {
  const [songs, setSongs] = useState<Song[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [importing, setImporting] = useState(false);
  const { getIdToken } = useAuth();
  const router = useRouter();

  const loadSongs = async () => {
    try {
      const token = await getIdToken();
      if (token) {
        apiClient.setToken(token);
        const response = await apiClient.getSongs();
        setSongs(response.songs);
      }
    } catch (error: any) {
      Alert.alert('Error', error.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadSongs();
  }, []);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadSongs();
  }, []);

  const handleImportSong = async () => {
    if (!youtubeUrl) {
      Alert.alert('Error', 'Please enter a YouTube URL');
      return;
    }

    setImporting(true);
    try {
      const token = await getIdToken();
      if (token) {
        apiClient.setToken(token);
        const response = await apiClient.importSong(youtubeUrl);
        Alert.alert('Success', response.message);
        setYoutubeUrl('');
        loadSongs();
      }
    } catch (error: any) {
      Alert.alert('Import Failed', error.message);
    } finally {
      setImporting(false);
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

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#6366f1" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.importSection}>
        <View style={styles.inputContainer}>
          <Ionicons name="logo-youtube" size={20} color="#ff0000" style={styles.inputIcon} />
          <TextInput
            style={styles.input}
            placeholder="Paste YouTube URL"
            placeholderTextColor="#666"
            value={youtubeUrl}
            onChangeText={setYoutubeUrl}
            autoCapitalize="none"
          />
        </View>
        <TouchableOpacity
          style={[styles.importButton, importing && styles.buttonDisabled]}
          onPress={handleImportSong}
          disabled={importing}
        >
          {importing ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <Ionicons name="add" size={24} color="#fff" />
          )}
        </TouchableOpacity>
      </View>

      {songs.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="musical-notes" size={64} color="#666" />
          <Text style={styles.emptyText}>No songs yet</Text>
          <Text style={styles.emptySubtext}>
            Import your first song by pasting a YouTube URL above
          </Text>
        </View>
      ) : (
        <FlatList
          data={songs}
          renderItem={renderSongItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor="#6366f1"
            />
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
  centerContainer: {
    flex: 1,
    backgroundColor: '#0c0c0c',
    justifyContent: 'center',
    alignItems: 'center',
  },
  importSection: {
    flexDirection: 'row',
    padding: 16,
    gap: 12,
    backgroundColor: '#1a1a1a',
    borderBottomWidth: 1,
    borderBottomColor: '#2a2a2a',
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
  importButton: {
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
  listContent: {
    padding: 16,
    gap: 12,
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
});
