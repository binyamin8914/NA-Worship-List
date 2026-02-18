import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
  Share,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { QuadrangularTheme, BlockColors } from '../../constants/theme';
import { useAuth } from '../../contexts/AuthContext';
import { apiClient } from '../../lib/api';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

// Musical keys for display
const MUSICAL_KEYS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const KEY_DISPLAY = ['Do', 'Do#', 'Re', 'Re#', 'Mi', 'Fa', 'Fa#', 'Sol', 'Sol#', 'La', 'La#', 'Si'];

const getDisplayKey = (key: string): string => {
  const index = MUSICAL_KEYS.indexOf(key);
  if (index !== -1) {
    return `${KEY_DISPLAY[index]}/${key}`;
  }
  return key;
};

interface SongMetadata {
  title: string;
  artist?: string;
  bpm?: number;
  key?: string;
  theme?: string;
  mood?: string;
}

interface Song {
  id: string;
  metadata: SongMetadata;
  customKey?: string | null;
}

interface SetlistBlock {
  type: string;
  blockKey?: string | null;
  songs: Song[];
}

interface SetlistDetail {
  id: string;
  name: string;
  theme: string;
  created_at: string;
  blocks_with_songs: SetlistBlock[];
}

const blockLabels: { [key: string]: string } = {
  rapidas: 'Canciones Rápidas',
  lentas: 'Canciones Lentas',
  ofrenda: 'Ofrenda',
  final: 'Canto Final',
};

export default function SetlistDetailScreen() {
  const params = useLocalSearchParams();
  const router = useRouter();
  const { getIdToken } = useAuth();
  
  const [setlist, setSetlist] = useState<SetlistDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    if (params.id) {
      loadSetlistDetail();
    }
  }, [params.id]);

  const loadSetlistDetail = async () => {
    try {
      const token = await getIdToken();
      if (token) {
        apiClient.setToken(token);
        const response = await apiClient.getSetlistDetail(params.id as string);
        setSetlist(response.setlist);
      }
    } catch (error: any) {
      console.error('Error loading setlist:', error);
      Alert.alert('Error', 'No se pudo cargar la lista');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('es-ES', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });
    } catch {
      return dateString;
    }
  };

  const generatePDFContent = () => {
    if (!setlist) return '';

    const blockColors: { [key: string]: string } = {
      rapidas: '#E53E3E',
      lentas: '#3182CE',
      ofrenda: '#F6AD55',
      final: '#6B46C1',
    };

    let songsHTML = '';
    
    setlist.blocks_with_songs.forEach((block) => {
      if (block.songs.length === 0) return;
      
      const color = blockColors[block.type] || '#6B46C1';
      const blockKey = block.blockKey;
      
      songsHTML += `
        <div style="margin-bottom: 24px; page-break-inside: avoid;">
          <div style="background-color: ${color}; color: white; padding: 12px 16px; border-radius: 8px 8px 0 0; display: flex; justify-content: space-between; align-items: center;">
            <span style="font-weight: bold; font-size: 15px;">${blockLabels[block.type] || block.type}</span>
            ${blockKey ? `<span style="background: rgba(255,255,255,0.25); padding: 4px 10px; border-radius: 12px; font-size: 12px;">Tono: ${getDisplayKey(blockKey)}</span>` : ''}
          </div>
          <div style="border: 2px solid ${color}; border-top: none; border-radius: 0 0 8px 8px;">
      `;
      
      block.songs.forEach((song, index) => {
        const originalKey = song.metadata?.key;
        const customKey = song.customKey;
        const effectiveKey = customKey || block.blockKey || originalKey;
        const isCustom = customKey && customKey !== originalKey;
        const hasKeyMismatch = customKey && block.blockKey && customKey !== block.blockKey;
        
        songsHTML += `
          <div style="padding: 14px 16px; border-bottom: ${index < block.songs.length - 1 ? '1px solid #eee' : 'none'}; display: flex; align-items: flex-start;">
            <div style="min-width: 28px; height: 28px; background: ${color}; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: white; font-weight: bold; font-size: 12px; margin-right: 12px;">${index + 1}</div>
            <div style="flex: 1;">
              ${hasKeyMismatch ? `
                <div style="background: #FFF3E0; border-left: 4px solid #FF6B35; padding: 6px 10px; margin-bottom: 8px; font-size: 11px; color: #FF6B35; font-weight: 600;">
                  ⚠️ TONO DIFERENTE AL BLOQUE: ${getDisplayKey(customKey)}
                </div>
              ` : ''}
              <div style="font-weight: 600; font-size: 14px; margin-bottom: 2px;">${song.metadata?.title || 'Sin título'}</div>
              <div style="color: #666; font-size: 12px; margin-bottom: 6px;">${song.metadata?.artist || 'Artista desconocido'}</div>
              <div style="display: flex; gap: 8px; flex-wrap: wrap;">
                ${effectiveKey ? `
                  <span style="background: ${hasKeyMismatch ? '#FF6B35' : (isCustom ? '#6B46C1' : color)}; color: white; padding: 3px 8px; border-radius: 4px; font-size: 11px; font-weight: 600;">
                    ${(hasKeyMismatch || isCustom) ? '🎵 ' : ''}${getDisplayKey(effectiveKey)}
                  </span>
                ` : ''}
                ${isCustom && originalKey ? `<span style="background: #eee; color: #666; padding: 3px 8px; border-radius: 4px; font-size: 10px;">Original: ${originalKey}</span>` : ''}
                ${song.metadata?.bpm ? `<span style="background: #eee; color: #666; padding: 3px 8px; border-radius: 4px; font-size: 11px;">${song.metadata.bpm} BPM</span>` : ''}
              </div>
            </div>
          </div>
        `;
      });
      
      songsHTML += `</div></div>`;
    });

    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <style>
            @page { margin: 20px; }
            body {
              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
              padding: 16px;
              color: #333;
              background: #fff;
            }
            .header {
              text-align: center;
              margin-bottom: 30px;
              padding-bottom: 20px;
              border-bottom: 3px solid #6B46C1;
            }
            .title {
              font-size: 26px;
              font-weight: bold;
              color: #6B46C1;
              margin-bottom: 8px;
            }
            .theme {
              font-size: 16px;
              color: #666;
              font-style: italic;
            }
            .date {
              font-size: 12px;
              color: #999;
              margin-top: 10px;
            }
            .legend {
              background: #f8f8f8;
              padding: 12px 16px;
              border-radius: 8px;
              margin-bottom: 24px;
              font-size: 11px;
              color: #666;
            }
            .legend-title {
              font-weight: bold;
              margin-bottom: 6px;
              color: #333;
            }
            .footer {
              text-align: center;
              margin-top: 30px;
              padding-top: 20px;
              border-top: 1px solid #eee;
              font-size: 11px;
              color: #999;
            }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="title">${setlist.name}</div>
            ${setlist.theme ? `<div class="theme">Tema: ${setlist.theme}</div>` : ''}
            <div class="date">${formatDate(setlist.created_at)}</div>
          </div>
          
          <div class="legend">
            <div class="legend-title">Leyenda de Tonos:</div>
            🎵 = Tono personalizado | Sin emoji = Tono del bloque o original
          </div>
          
          ${songsHTML}
          
          <div class="footer">
            Generado con Worship List • Iglesia Cuadrangular
          </div>
        </body>
      </html>
    `;
  };

  const handleExportPDF = async () => {
    if (!setlist) return;
    
    setExporting(true);
    try {
      const html = generatePDFContent();
      
      const { uri } = await Print.printToFileAsync({
        html,
        base64: false,
      });
      
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, {
          mimeType: 'application/pdf',
          dialogTitle: `${setlist.name}.pdf`,
          UTI: 'com.adobe.pdf',
        });
      } else {
        Alert.alert('Éxito', 'PDF generado correctamente');
      }
    } catch (error: any) {
      console.error('Export error:', error);
      Alert.alert('Error', 'No se pudo exportar el PDF');
    } finally {
      setExporting(false);
    }
  };

  const handleShare = async () => {
    if (!setlist) return;
    
    let shareText = `🎵 ${setlist.name}\n`;
    if (setlist.theme) shareText += `📖 Tema: ${setlist.theme}\n\n`;
    
    setlist.blocks_with_songs.forEach((block) => {
      if (block.songs.length === 0) return;
      shareText += `\n${blockLabels[block.type]}`;
      if (block.blockKey) shareText += ` (${getDisplayKey(block.blockKey)})`;
      shareText += ':\n';
      
      block.songs.forEach((song, index) => {
        const effectiveKey = song.customKey || block.blockKey || song.metadata?.key;
        shareText += `${index + 1}. ${song.metadata?.title || 'Sin título'}`;
        if (effectiveKey) shareText += ` - ${getDisplayKey(effectiveKey)}`;
        shareText += '\n';
      });
    });
    
    shareText += '\n— Worship List';
    
    try {
      await Share.share({
        message: shareText,
        title: setlist.name,
      });
    } catch (error) {
      console.error('Share error:', error);
    }
  };

  const getTotalSongs = () => {
    if (!setlist) return 0;
    return setlist.blocks_with_songs.reduce((total, block) => total + block.songs.length, 0);
  };

  const renderBlock = (block: SetlistBlock) => {
    if (block.songs.length === 0) return null;
    
    const color = BlockColors[block.type as keyof typeof BlockColors] || QuadrangularTheme.purple;
    
    return (
      <View key={block.type} style={styles.block}>
        <View style={[styles.blockHeader, { backgroundColor: color }]}>
          <Text style={styles.blockTitle}>{blockLabels[block.type] || block.type}</Text>
          <View style={styles.blockHeaderRight}>
            {block.blockKey && (
              <View style={styles.blockKeyBadge}>
                <Ionicons name="musical-note" size={12} color="#fff" />
                <Text style={styles.blockKeyText}>{getDisplayKey(block.blockKey)}</Text>
              </View>
            )}
            <Text style={styles.blockCount}>{block.songs.length}</Text>
          </View>
        </View>
        
        {block.songs.map((song, index) => {
          const originalKey = song.metadata?.key;
          const customKey = song.customKey;
          const effectiveKey = customKey || block.blockKey || originalKey;
          const isCustom = customKey && customKey !== originalKey;
          // Alert when song has custom key different from block key
          const hasKeyMismatch = customKey && block.blockKey && customKey !== block.blockKey;
          
          return (
            <View key={index} style={styles.songItem}>
              <View style={[styles.songNumber, { backgroundColor: color }]}>
                <Text style={styles.songNumberText}>{index + 1}</Text>
              </View>
              <View style={styles.songInfo}>
                {hasKeyMismatch && (
                  <View style={styles.keyMismatchAlert}>
                    <Ionicons name="warning" size={16} color="#FF6B35" />
                    <Text style={styles.keyMismatchText}>
                      ⚠️ Tono diferente al bloque: {getDisplayKey(customKey)}
                    </Text>
                  </View>
                )}
                <Text style={styles.songTitle} numberOfLines={1}>
                  {song.metadata?.title || 'Sin título'}
                </Text>
                <Text style={styles.songArtist} numberOfLines={1}>
                  {song.metadata?.artist || 'Artista desconocido'}
                </Text>
                <View style={styles.songMeta}>
                  {effectiveKey && (
                    <View style={[styles.metaBadge, { 
                      backgroundColor: hasKeyMismatch ? '#FF6B35' : (isCustom ? QuadrangularTheme.purple : color) 
                    }]}>
                      <Text style={styles.metaBadgeText}>
                        {(hasKeyMismatch || isCustom) ? '🎵 ' : ''}{getDisplayKey(effectiveKey)}
                      </Text>
                    </View>
                  )}
                  {isCustom && originalKey && (
                    <View style={[styles.metaBadge, { backgroundColor: QuadrangularTheme.background.card }]}>
                      <Text style={[styles.metaBadgeText, { color: QuadrangularTheme.text.secondary }]}>
                        Original: {originalKey}
                      </Text>
                    </View>
                  )}
                  {song.metadata?.bpm && (
                    <View style={[styles.metaBadge, { backgroundColor: QuadrangularTheme.background.card }]}>
                      <Text style={[styles.metaBadgeText, { color: QuadrangularTheme.text.secondary }]}>
                        {song.metadata.bpm} BPM
                      </Text>
                    </View>
                  )}
                </View>
              </View>
            </View>
          );
        })}
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={QuadrangularTheme.purple} />
      </View>
    );
  }

  if (!setlist) {
    return (
      <View style={styles.centerContainer}>
        <Ionicons name="alert-circle" size={48} color={QuadrangularTheme.error} />
        <Text style={styles.errorText}>Lista no encontrada</Text>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Text style={styles.backBtnText}>Volver</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={QuadrangularTheme.text.primary} />
        </TouchableOpacity>
        <View style={styles.headerInfo}>
          <Text style={styles.headerTitle} numberOfLines={1}>{setlist.name}</Text>
          <Text style={styles.headerSubtitle} numberOfLines={1}>
            {setlist.theme || `${getTotalSongs()} canciones`}
          </Text>
        </View>
        <TouchableOpacity onPress={handleShare} style={styles.headerBtn}>
          <Ionicons name="share-outline" size={22} color={QuadrangularTheme.text.primary} />
        </TouchableOpacity>
      </View>

      {/* Content */}
      <ScrollView contentContainerStyle={styles.content}>
        {/* Date */}
        <Text style={styles.date}>{formatDate(setlist.created_at)}</Text>
        
        {/* Blocks */}
        {setlist.blocks_with_songs.map((block) => renderBlock(block))}
        
        {/* Export Button */}
        <TouchableOpacity
          style={styles.exportButton}
          onPress={handleExportPDF}
          disabled={exporting}
        >
          {exporting ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <>
              <Ionicons name="document-text" size={20} color="#fff" />
              <Text style={styles.exportButtonText}>Exportar a PDF</Text>
            </>
          )}
        </TouchableOpacity>
      </ScrollView>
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
    backgroundColor: QuadrangularTheme.background.primary,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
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
    marginRight: 12,
  },
  headerInfo: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: QuadrangularTheme.text.primary,
  },
  headerSubtitle: {
    fontSize: 13,
    color: QuadrangularTheme.text.secondary,
    marginTop: 2,
  },
  headerBtn: {
    padding: 8,
  },
  content: {
    padding: 16,
  },
  date: {
    fontSize: 13,
    color: QuadrangularTheme.text.secondary,
    marginBottom: 16,
    textAlign: 'center',
  },
  block: {
    marginBottom: 16,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: QuadrangularTheme.background.secondary,
  },
  blockHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
  },
  blockTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#fff',
  },
  blockHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  blockKeyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  blockKeyText: {
    fontSize: 11,
    color: '#fff',
    fontWeight: '600',
  },
  blockCount: {
    fontSize: 13,
    fontWeight: '600',
    color: '#fff',
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  songItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: QuadrangularTheme.background.card,
  },
  songNumber: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  songNumberText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  songInfo: {
    flex: 1,
  },
  songTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: QuadrangularTheme.text.primary,
    marginBottom: 2,
  },
  songArtist: {
    fontSize: 12,
    color: QuadrangularTheme.text.secondary,
    marginBottom: 6,
  },
  songMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  metaBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
  metaBadgeText: {
    fontSize: 10,
    color: '#fff',
    fontWeight: '600',
  },
  keyMismatchAlert: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF3E0',
    padding: 8,
    borderRadius: 6,
    marginBottom: 6,
    gap: 6,
  },
  keyMismatchText: {
    fontSize: 11,
    color: '#FF6B35',
    fontWeight: '600',
    flex: 1,
  },
  exportButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: QuadrangularTheme.purple,
    marginTop: 16,
    padding: 16,
    borderRadius: 12,
    gap: 8,
  },
  exportButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  errorText: {
    fontSize: 16,
    color: QuadrangularTheme.text.secondary,
    marginTop: 12,
  },
  backBtn: {
    marginTop: 16,
    paddingHorizontal: 24,
    paddingVertical: 12,
    backgroundColor: QuadrangularTheme.purple,
    borderRadius: 8,
  },
  backBtnText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
});
