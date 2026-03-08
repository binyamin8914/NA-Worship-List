import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, useColorScheme } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { QuadrangularTheme, getTheme } from '../../constants/theme';
import { Song } from '../../lib/api';
import { getSongTags } from '../../lib/utils';

interface SongListItemProps {
  song: Song;
  onPress: () => void;
  blockColor?: string;
}

export const SongListItem: React.FC<SongListItemProps> = ({
  song,
  onPress,
  blockColor,
}) => {
  const colorScheme = useColorScheme();
  const theme = getTheme(colorScheme === 'dark');

  return (
    <TouchableOpacity style={[styles.songItem, { backgroundColor: theme.background.card }]} onPress={onPress}>
      <Ionicons name="musical-note" size={22} color={blockColor || QuadrangularTheme.purple} />
      <View style={styles.songItemInfo}>
        <Text style={[styles.songItemTitle, { color: theme.text.primary }]} numberOfLines={1}>
          {song.metadata?.title || 'Sin título'}
        </Text>
        <Text style={[styles.songItemArtist, { color: theme.text.secondary }]} numberOfLines={1}>
          {song.metadata?.artist || 'Artista desconocido'}
        </Text>
        {(song.metadata?.theme || song.metadata?.mood) && (
          <View style={styles.songTagsContainer}>
            {getSongTags(song).map((tag, i) => (
              <View key={i} style={[styles.songTag, { backgroundColor: theme.background.secondary }]}>
                <Text style={[styles.songTagText, { color: theme.text.secondary }]}>{tag}</Text>
              </View>
            ))}
          </View>
        )}
      </View>
      <Ionicons name="add-circle" size={24} color={blockColor || QuadrangularTheme.purple} />
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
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
