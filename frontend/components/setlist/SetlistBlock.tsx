import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, useColorScheme } from 'react-native';
import DraggableFlatList, { RenderItemParams } from 'react-native-draggable-flatlist';
import { Ionicons } from '@expo/vector-icons';
import { QuadrangularTheme, getTheme } from '../../constants/theme';
import { SetlistBlock, SetlistSong, getDisplayKey } from './types';

interface SetlistBlockComponentProps {
  block: SetlistBlock;
  onAddSong: (block: SetlistBlock) => void;
  onRemoveSong: (blockType: string, songIndex: number) => void;
  onOpenBlockKeySelector: (blockType: string) => void;
  onOpenSongKeySelector: (blockType: string, songIndex: number) => void;
  onReorderSongs: (blockType: string, songs: SetlistSong[]) => void;
  onDrag?: () => void;
  isActive?: boolean;
}

export const SetlistBlockComponent: React.FC<SetlistBlockComponentProps> = ({
  block,
  onAddSong,
  onRemoveSong,
  onOpenBlockKeySelector,
  onOpenSongKeySelector,
  onReorderSongs,
  onDrag,
  isActive,
}) => {
  const colorScheme = useColorScheme();
  const theme = getTheme(colorScheme === 'dark');
  
  const renderSongItem = ({ item: song, getIndex, drag, isActive }: RenderItemParams<SetlistSong>) => {
          const index = getIndex();
          if (index === undefined) return null;
          
          const displayKey = song.customKey || block.blockKey || song.metadata?.key;
          const originalKey = song.metadata?.key;
          const isKeyChanged = displayKey && originalKey && displayKey !== originalKey;
          const hasCustomKey = song.customKey !== null && song.customKey !== undefined;

          return (
            <TouchableOpacity onLongPress={drag} disabled={isActive} activeOpacity={1}>
              <View style={[styles.songCard, { backgroundColor: theme.background.card }, isActive && styles.songCardDragging]}>
                <View style={styles.songCardHeader}>
                <TouchableOpacity 
                  onPress={() => onOpenSongKeySelector(block.type, index)}
                  style={[
                    styles.keyButton,
                    { backgroundColor: theme.background.primary, borderColor: theme.background.card },
                    hasCustomKey && { backgroundColor: block.color + '15', borderColor: block.color }
                  ]}
                >
                  <Ionicons 
                    name={hasCustomKey ? "musical-notes" : "musical-note-outline"} 
                    size={hasCustomKey ? 18 : 16} 
                    color={hasCustomKey ? block.color : theme.text.secondary} 
                  />
                  {song.customKey && (
                    <Text style={[styles.keyButtonText, { color: block.color }]}>
                      {getDisplayKey(song.customKey)}
                    </Text>
                  )}
                </TouchableOpacity>
                <View style={styles.songCardInfo}>
                  <Text style={[styles.songCardTitle, { color: theme.text.primary }]} numberOfLines={1}>
                    {song.metadata?.title || 'Sin título'}
                  </Text>
                  <Text style={[styles.songCardArtist, { color: theme.text.secondary }]} numberOfLines={1}>
                    {song.metadata?.artist || 'Artista desconocido'}
                  </Text>
                  {song.individualReason && block.useIndividualReasons && (
                    <View style={[styles.individualReasonBadge, { backgroundColor: block.color + '20', borderColor: block.color }]}>
                      <Ionicons name="star" size={11} color={block.color} />
                      <Text style={[styles.individualReasonText, { color: block.color }]} numberOfLines={1}>
                        {song.individualReason}
                      </Text>
                    </View>
                  )}
                </View>
                <TouchableOpacity
                  style={styles.removeSongButton}
                  onPress={() => onRemoveSong(block.type, index)}
                >
                  <Ionicons name="close-circle" size={22} color={theme.text.disabled} />
                </TouchableOpacity>
              </View>

              <View style={styles.songMetadata}>
                {displayKey && (
                  <View style={[
                    styles.metadataBadge,
                    { backgroundColor: theme.background.primary },
                    isKeyChanged && { backgroundColor: block.color, opacity: 0.2 }
                  ]}>
                    <Text style={[
                      styles.metadataText,
                      { color: theme.text.secondary },
                      isKeyChanged && { color: block.color, fontWeight: '700' }
                    ]}>
                      {getDisplayKey(displayKey)}
                    </Text>
                  </View>
                )}

                {isKeyChanged && originalKey && (
                  <View style={[styles.metadataBadge, { backgroundColor: theme.background.primary }]}>
                    <Text style={[styles.metadataText, { color: theme.text.secondary }]}>Original: {originalKey}</Text>
                  </View>
                )}

                {song.metadata?.bpm && (
                  <View style={[styles.metadataBadge, { backgroundColor: theme.background.primary }]}>
                    <Text style={[styles.metadataText, { color: theme.text.secondary }]}>{song.metadata.bpm} BPM</Text>
                  </View>
                )}
              </View>
            </View>
            </TouchableOpacity>
          );
        };

  return (
    <View style={[styles.blockContainer, { borderColor: theme.background.card }]}>
      <View style={[styles.blockHeader, { backgroundColor: block.color }]}>
        {onDrag && (
          <TouchableOpacity 
            onLongPress={onDrag}
            style={styles.dragHandle}
            delayLongPress={100}
          >
            <Ionicons name="reorder-three" size={24} color="#fff" />
          </TouchableOpacity>
        )}
        <Text style={styles.blockTitle}>{block.title}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          {block.blockKey && (
            <View style={styles.blockKeyBadge}>
              <Text style={styles.blockKeyText}>{getDisplayKey(block.blockKey)}</Text>
            </View>
          )}
          <TouchableOpacity onPress={() => onOpenBlockKeySelector(block.type)}>
            <Ionicons name="musical-notes" size={18} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.blockCount}>
            {block.songs.length}/{block.maxSongs}
          </Text>
        </View>
      </View>

      <View style={[styles.blockContent, { backgroundColor: theme.background.secondary }]}>
        {block.songs.length > 0 && (
          <DraggableFlatList
            data={block.songs}
            onDragEnd={({ data }) => onReorderSongs(block.type, data)}
            keyExtractor={(item, index) => `${item.id}-${index}`}
            renderItem={renderSongItem}
            containerStyle={{ flex: 0 }}
          />
        )}

        {/* Show prompt to assign block key when songs are added but no block key */}
        {block.songs.length > 0 && !block.blockKey && (
          <TouchableOpacity 
            style={[styles.assignKeyPrompt, { backgroundColor: theme.background.card, borderColor: block.color }]}
            onPress={() => onOpenBlockKeySelector(block.type)}
          >
            <Ionicons name="musical-notes-outline" size={20} color={block.color} />
            <Text style={[styles.assignKeyText, { color: block.color }]}>
              Asignar tono principal a este bloque
            </Text>
          </TouchableOpacity>
        )}

        {block.songs.length < block.maxSongs && (
          <TouchableOpacity
            style={[styles.addSongButton, { borderColor: block.color }]}
            onPress={() => onAddSong(block)}
          >
            <Ionicons name="add-circle" size={28} color={block.color} />
            <Text style={[styles.addSongText, { color: block.color }]}>
              Agregar Canción
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  blockContainer: {
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: QuadrangularTheme.background.card,
  },
  blockHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
  },
  dragHandle: {
    marginRight: 8,
    padding: 4,
  },
  blockTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#fff',
    letterSpacing: 0.5,
    flex: 1,
  },
  blockCount: {
    fontSize: 13,
    fontWeight: '600',
    color: '#fff',
  },
  blockKeyBadge: {
    backgroundColor: 'rgba(255,255,255,0.25)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
  blockKeyText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#fff',
  },
  blockContent: {
    backgroundColor: QuadrangularTheme.background.secondary,
    padding: 8,
    gap: 8,
  },
  songCard: {
    backgroundColor: QuadrangularTheme.background.card,
    borderRadius: 8,
    padding: 10,
  },
  songCardDragging: {
    opacity: 0.7,
    elevation: 5,
  },
  songCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  keyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: QuadrangularTheme.background.primary,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: QuadrangularTheme.background.card,
    gap: 4,
  },
  keyButtonText: {
    fontSize: 11,
    fontWeight: '700',
  },
  songCardInfo: {
    flex: 1,
    marginLeft: 10,
  },
  songCardTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: QuadrangularTheme.text.primary,
    marginBottom: 2,
  },
  songCardArtist: {
    fontSize: 12,
    color: QuadrangularTheme.text.secondary,
  },
  individualReasonBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  individualReasonText: {
    fontSize: 11,
    fontWeight: '700',
  },
  removeSongButton: {
    padding: 4,
  },
  songMetadata: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  metadataBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: QuadrangularTheme.background.primary,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    gap: 3,
  },
  metadataText: {
    fontSize: 10,
    color: QuadrangularTheme.text.secondary,
    fontWeight: '500',
  },
  assignKeyPrompt: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: QuadrangularTheme.background.card,
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderStyle: 'dashed',
    gap: 8,
  },
  assignKeyText: {
    fontSize: 13,
    fontWeight: '600',
  },
  addSongButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    gap: 6,
  },
  addSongText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
