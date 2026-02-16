import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Modal,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { QuadrangularTheme, Texts, BlockColors } from '../../constants/theme';
import { useAuth } from '../../contexts/AuthContext';
import { apiClient, Song } from '../../lib/api';

interface SetlistBlock {
  type: 'rapidas' | 'ofrenda' | 'lentas' | 'final';
  title: string;
  color: string;
  songs: Song[];
  maxSongs: number;
}

export default function SetlistScreen() {
  const params = useLocalSearchParams();
  const router = useRouter();
  const { getIdToken } = useAuth();
  
  const [blocks, setBlocks] = useState<SetlistBlock[]>([]);
  const [loading, setLoading] = useState(true);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [currentBlock, setCurrentBlock] = useState<SetlistBlock | null>(null);
  const [suggestions, setSuggestions] = useState<Song[]>([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);

  useEffect(() => {
    initializeBlocks();
  }, []);

  const initializeBlocks = () => {
    const newBlocks: SetlistBlock[] = [];

    // Bloque de R\u00e1pidas
    if (params.fastSongs) {
      newBlocks.push({
        type: 'rapidas',
        title: Texts.blocks.rapidas,
        color: BlockColors.rapidas,
        songs: [],
        maxSongs: parseInt(params.fastSongs as string),
      });
    }

    // Bloque de Ofrenda
    if (params.offering && parseInt(params.offering as string) > 0) {
      newBlocks.push({
        type: 'ofrenda',
        title: Texts.blocks.ofrenda,
        color: BlockColors.ofrenda,
        songs: [],
        maxSongs: parseInt(params.offering as string),
      });
    }

    // Bloque de Lentas
    if (params.slowSongs) {
      newBlocks.push({
        type: 'lentas',
        title: Texts.blocks.lentas,
        color: BlockColors.lentas,
        songs: [],
        maxSongs: parseInt(params.slowSongs as string),
      });
    }

    // Bloque Final
    if (params.closingSong === 'true' || params.closingSong === true) {
      newBlocks.push({
        type: 'final',
        title: Texts.blocks.final,
        color: BlockColors.final,
        songs: [],
        maxSongs: 1,
      });
    }

    setBlocks(newBlocks);
    setLoading(false);
  };

  const handleAddSong = async (block: SetlistBlock) => {
    setCurrentBlock(block);
    setShowSuggestions(true);
    setLoadingSuggestions(true);

    try {
      const token = await getIdToken();
      if (token) {
        apiClient.setToken(token);
        
        // Determinar el mood seg\u00fan el tipo de bloque
        let moodFilter = '';
        if (block.type === 'rapidas') {
          moodFilter = 'Fast/High-Energy';
        } else if (block.type === 'lentas') {
          moodFilter = 'Slow/Intimate';
        }

        // Buscar canciones por tema y mood
        const response = await apiClient.searchByTheme(
          params.theme as string || 'adoraci\u00f3n',
          10
        );

        // Filtrar por mood si es necesario
        let filteredSongs = response.songs;
        if (moodFilter) {
          filteredSongs = filteredSongs.filter(
            (song: Song) => song.metadata.mood === moodFilter
          );
        }

        setSuggestions(filteredSongs);
      }
    } catch (error: any) {
      console.error('\u274c Error cargando sugerencias:', error);
      Alert.alert('Error', 'No se pudieron cargar sugerencias');
      setSuggestions([]);
    } finally {
      setLoadingSuggestions(false);
    }
  };

  const handleSelectSong = (song: Song) => {
    if (!currentBlock) return;

    const updatedBlocks = blocks.map((block) => {
      if (block.type === currentBlock.type && block.songs.length < block.maxSongs) {
        return {
          ...block,
          songs: [...block.songs, song],
        };
      }
      return block;
    });

    setBlocks(updatedBlocks);
    setShowSuggestions(false);
    setCurrentBlock(null);
  };

  const handleRemoveSong = (blockType: string, songIndex: number) => {
    const updatedBlocks = blocks.map((block) => {
      if (block.type === blockType) {
        return {
          ...block,
          songs: block.songs.filter((_, index) => index !== songIndex),
        };
      }
      return block;
    });

    setBlocks(updatedBlocks);
  };

  const renderBlock = (block: SetlistBlock) => (
    <View key={block.type} style={styles.blockContainer}>
      <View style={[styles.blockHeader, { backgroundColor: block.color }]}>
        <Text style={styles.blockTitle}>{block.title}</Text>
        <Text style={styles.blockCount}>
          {block.songs.length}/{block.maxSongs}
        </Text>
      </View>

      <View style={styles.blockContent}>
        {block.songs.map((song, index) => (
          <View key={index} style={styles.songCard}>
            <View style={styles.songCardHeader}>
              <Ionicons name=\"musical-note\" size={24} color={block.color} />
              <View style={styles.songCardInfo}>
                <Text style={styles.songCardTitle} numberOfLines={1}>
                  {song.metadata.title}
                </Text>
                {song.metadata.artist && (
                  <Text style={styles.songCardArtist} numberOfLines={1}>
                    {song.metadata.artist}
                  </Text>
                )}
              </View>
              <TouchableOpacity
                style={styles.removeSongButton}
                onPress={() => handleRemoveSong(block.type, index)}
              >
                <Ionicons name=\"close-circle\" size={24} color={QuadrangularTheme.error} />
              </TouchableOpacity>
            </View>

            {/* Metadatos */}
            <View style={styles.songMetadata}>
              {song.metadata.key && (
                <View style={[styles.metadataBadge, { backgroundColor: block.color }]}>
                  <Ionicons name=\"musical-note\" size={12} color=\"#fff\" />
                  <Text style={styles.metadataText}>{song.metadata.key}</Text>
                </View>
              )}
              {song.metadata.bpm && (
                <View style={styles.metadataBadge}>
                  <Ionicons name=\"pulse\" size={12} color={QuadrangularTheme.text.secondary} />
                  <Text style={styles.metadataText}>{song.metadata.bpm} BPM</Text>
                </View>
              )}
            </View>
          </View>
        ))}

        {/* Bot\u00f3n para agregar canci\u00f3n */}
        {block.songs.length < block.maxSongs && (
          <TouchableOpacity
            style={[styles.addSongButton, { borderColor: block.color }]}
            onPress={() => handleAddSong(block)}
          >
            <Ionicons name=\"add-circle\" size={32} color={block.color} />
            <Text style={[styles.addSongText, { color: block.color }]}>
              Agregar Canci\u00f3n
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );

  const renderSuggestionsModal = () => (
    <Modal
      visible={showSuggestions}
      animationType=\"slide\"
      presentationStyle=\"pageSheet\"
      onRequestClose={() => setShowSuggestions(false)}
    >
      <View style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <TouchableOpacity onPress={() => setShowSuggestions(false)}>
            <Ionicons name=\"close\" size={28} color={QuadrangularTheme.text.primary} />
          </TouchableOpacity>
          <Text style={styles.modalTitle}>
            {Texts.suggestions.title}
          </Text>
          <View style={{ width: 28 }} />
        </View>

        {loadingSuggestions ? (
          <View style={styles.modalLoading}>
            <ActivityIndicator size=\"large\" color={QuadrangularTheme.purple} />
            <Text style={styles.loadingText}>Buscando canciones...</Text>
          </View>
        ) : (
          <ScrollView contentContainerStyle={styles.suggestionsContent}>
            {suggestions.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Ionicons name=\"search-outline\" size={64} color={QuadrangularTheme.text.disabled} />
                <Text style={styles.emptyText}>No hay sugerencias</Text>
                <Text style={styles.emptySubtext}>
                  Importa m\u00e1s canciones a tu biblioteca
                </Text>
              </View>
            ) : (
              suggestions.map((song, index) => (
                <TouchableOpacity
                  key={index}
                  style={styles.suggestionCard}
                  onPress={() => handleSelectSong(song)}
                >
                  <View style={styles.suggestionCardHeader}>
                    <Ionicons
                      name=\"musical-note\"
                      size={24}
                      color={currentBlock?.color || QuadrangularTheme.purple}
                    />
                    <View style={styles.suggestionCardInfo}>
                      <Text style={styles.suggestionCardTitle} numberOfLines={1}>
                        {song.metadata.title}
                      </Text>
                      {song.metadata.artist && (
                        <Text style={styles.suggestionCardArtist} numberOfLines={1}>
                          {song.metadata.artist}
                        </Text>
                      )}
                    </View>
                    <Ionicons name=\"add-circle\" size={28} color={currentBlock?.color} />
                  </View>

                  <View style={styles.suggestionMetadata}>
                    {song.metadata.key && (
                      <View style={styles.metadataBadge}>
                        <Text style={styles.metadataText}>
                          Tonalidad: {song.metadata.key}
                        </Text>
                      </View>
                    )}
                    {song.metadata.bpm && (
                      <View style={styles.metadataBadge}>
                        <Text style={styles.metadataText}>{song.metadata.bpm} BPM</Text>
                      </View>
                    )}
                    {song.metadata.mood && (
                      <View style={[styles.metadataBadge, { backgroundColor: currentBlock?.color }]}>
                        <Text style={[styles.metadataText, { color: '#fff' }]}>
                          {song.metadata.mood}
                        </Text>
                      </View>
                    )}
                  </View>

                  {song.metadata.theme && (
                    <Text style={styles.suggestionTheme} numberOfLines={2}>
                      {song.metadata.theme}
                    </Text>
                  )}
                </TouchableOpacity>
              ))
            )}
          </ScrollView>
        )}
      </View>
    </Modal>
  );

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size=\"large\" color={QuadrangularTheme.purple} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name=\"arrow-back\" size={24} color={QuadrangularTheme.text.primary} />
        </TouchableOpacity>
        <View style={styles.headerInfo}>
          <Text style={styles.headerTitle}>Lista de Adoraci\u00f3n</Text>
          <Text style={styles.headerSubtitle}>
            Tema: {params.theme || 'Sin tema'}
          </Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {blocks.map((block) => renderBlock(block))}
      </ScrollView>

      {renderSuggestionsModal()}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: QuadrangularTheme.background.primary,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: QuadrangularTheme.background.primary,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: QuadrangularTheme.background.secondary,
    borderBottomWidth: 1,
    borderBottomColor: QuadrangularTheme.background.card,
  },
  backButton: {
    marginRight: 16,
  },
  headerInfo: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: QuadrangularTheme.text.primary,
  },
  headerSubtitle: {
    fontSize: 14,
    color: QuadrangularTheme.text.secondary,
    marginTop: 2,
  },
  scrollContent: {
    padding: 16,
    gap: 24,
  },
  blockContainer: {
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: QuadrangularTheme.background.card,
  },
  blockHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
  },
  blockTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    letterSpacing: 1,
  },
  blockCount: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
  },
  blockContent: {
    backgroundColor: QuadrangularTheme.background.secondary,
    padding: 12,
    gap: 12,
  },
  songCard: {
    backgroundColor: QuadrangularTheme.background.card,
    borderRadius: 12,
    padding: 12,
  },
  songCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  songCardInfo: {
    flex: 1,
    marginLeft: 12,
  },
  songCardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: QuadrangularTheme.text.primary,
    marginBottom: 2,
  },
  songCardArtist: {
    fontSize: 14,
    color: QuadrangularTheme.text.secondary,
  },
  removeSongButton: {
    padding: 4,
  },
  songMetadata: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  metadataBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: QuadrangularTheme.background.primary,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    gap: 4,
  },
  metadataText: {
    fontSize: 12,
    color: QuadrangularTheme.text.secondary,
    fontWeight: '500',
  },
  addSongButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    borderRadius: 12,
    borderWidth: 2,
    borderStyle: 'dashed',
    gap: 8,
  },
  addSongText: {
    fontSize: 16,
    fontWeight: '600',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: QuadrangularTheme.background.primary,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: QuadrangularTheme.background.secondary,
    borderBottomWidth: 1,
    borderBottomColor: QuadrangularTheme.background.card,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: QuadrangularTheme.text.primary,
  },
  modalLoading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
  },
  loadingText: {
    fontSize: 16,
    color: QuadrangularTheme.text.secondary,
  },
  suggestionsContent: {
    padding: 16,
    gap: 12,
  },
  suggestionCard: {
    backgroundColor: QuadrangularTheme.background.secondary,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: QuadrangularTheme.background.card,
  },
  suggestionCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  suggestionCardInfo: {
    flex: 1,
    marginLeft: 12,
  },
  suggestionCardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: QuadrangularTheme.text.primary,
    marginBottom: 2,
  },
  suggestionCardArtist: {
    fontSize: 14,
    color: QuadrangularTheme.text.secondary,
  },
  suggestionMetadata: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
  },
  suggestionTheme: {
    fontSize: 14,
    color: QuadrangularTheme.text.secondary,
    fontStyle: 'italic',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 64,
    paddingHorizontal: 32,
  },
  emptyText: {
    fontSize: 20,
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
});
