/**
 * Song Item Component - Display individual song card in library
 */
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Song } from '../../lib/api';
import { QuadrangularTheme, BlockColors } from '../../constants/theme';

interface SongItemProps {
  song: Song;
  onPress: (song: Song) => void;
  onDelete: (songId: string, songTitle: string) => void;
  onCreateList: (song: Song) => void;
}

export function SongItem({ song, onPress, onDelete, onCreateList }: SongItemProps) {
  const displayTags = song.metadata.tags && song.metadata.tags.length > 0 
    ? song.metadata.tags 
    : song.metadata.suggested_tags || [];

  const moodColor = song.metadata.mood === 'Fast/High-Energy'
    ? BlockColors.rapidas
    : BlockColors.lentas;

  return (
    <View style={styles.songCard}>
      <TouchableOpacity
        style={styles.songCardContent}
        onPress={() => onPress(song)}
      >
        <View style={styles.songHeader}>
          <Ionicons
            name="musical-note"
            size={20}
            color={moodColor}
          />
          <View style={styles.songInfo}>
            <Text style={styles.songTitle} numberOfLines={1}>
              {song.metadata.title}
            </Text>
            {song.metadata.artist && (
              <Text style={styles.songArtist} numberOfLines={1}>
                {song.metadata.artist}
              </Text>
            )}
          </View>
          <TouchableOpacity
            style={styles.deleteButton}
            onPress={() => onDelete(song.id, song.metadata.title)}
          >
            <Ionicons name="trash" size={20} color={QuadrangularTheme.red} />
          </TouchableOpacity>
        </View>

        <View style={styles.songMetadata}>
          {song.metadata.key && (
            <View style={[styles.metadataTag, { backgroundColor: moodColor }]}>
              <Ionicons name="musical-note" size={12} color="#fff" />
              <Text style={styles.metadataText}>{song.metadata.key}</Text>
            </View>
          )}
          {song.metadata.bpm && (
            <View style={styles.metadataTag}>
              <Ionicons name="pulse" size={12} color={QuadrangularTheme.text.secondary} />
              <Text style={styles.metadataText}>{song.metadata.bpm} BPM</Text>
            </View>
          )}
          {song.metadata.mood && (
            <View style={[styles.metadataTag, { backgroundColor: moodColor + '40' }]}>
              <Text style={styles.metadataText}>
                {song.metadata.mood === 'Fast/High-Energy' ? 'Rápida' : 'Lenta'}
              </Text>
            </View>
          )}
        </View>

        {displayTags.length > 0 && (
          <View style={styles.tagsContainer}>
            {displayTags.slice(0, 4).map((tag, index) => (
              <View key={index} style={styles.tagBadge}>
                <Text style={styles.tagText}>{tag}</Text>
              </View>
            ))}
            {displayTags.length > 4 && (
              <View style={styles.tagBadge}>
                <Text style={styles.tagText}>+{displayTags.length - 4}</Text>
              </View>
            )}
          </View>
        )}

        {song.metadata.theme && (
          <Text style={styles.songTheme} numberOfLines={2}>
            {song.metadata.theme}
          </Text>
        )}
      </TouchableOpacity>

      <View style={styles.songActions}>
        <TouchableOpacity
          style={styles.createListButton}
          onPress={() => onCreateList(song)}
        >
          <Ionicons name="list" size={20} color={QuadrangularTheme.purple} />
          <Text style={styles.createListButtonText}>Crear Lista</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  songCard: {
    backgroundColor: QuadrangularTheme.background.card,
    borderRadius: 12,
    marginBottom: 12,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  songCardContent: {
    padding: 16,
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
    color: QuadrangularTheme.text.primary,
    marginBottom: 4,
  },
  songArtist: {
    fontSize: 14,
    color: QuadrangularTheme.text.secondary,
  },
  deleteButton: {
    padding: 8,
  },
  songMetadata: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 8,
    gap: 8,
  },
  metadataTag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: QuadrangularTheme.background.secondary,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    gap: 4,
  },
  metadataText: {
    fontSize: 12,
    color: QuadrangularTheme.text.primary,
    fontWeight: '500',
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 8,
    gap: 6,
  },
  tagBadge: {
    backgroundColor: QuadrangularTheme.purple + '20',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  tagText: {
    fontSize: 11,
    color: QuadrangularTheme.purple,
    fontWeight: '600',
  },
  songTheme: {
    fontSize: 13,
    color: QuadrangularTheme.text.secondary,
    fontStyle: 'italic',
  },
  songActions: {
    borderTopWidth: 1,
    borderTopColor: QuadrangularTheme.background.secondary,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  createListButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  createListButtonText: {
    fontSize: 14,
    color: QuadrangularTheme.purple,
    fontWeight: '600',
  },
});
