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
}

interface SetlistBlock {
  type: string;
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
      
      songsHTML += `
        <div style="margin-bottom: 20px;">
          <div style="background-color: ${color}; color: white; padding: 10px 15px; border-radius: 8px 8px 0 0; font-weight: bold;">
            ${blockLabels[block.type] || block.type}
          </div>
          <div style="border: 1px solid ${color}; border-top: none; border-radius: 0 0 8px 8px; padding: 10px;">
      `;
      
      block.songs.forEach((song, index) => {
        songsHTML += `
          <div style="padding: 10px; border-bottom: ${index < block.songs.length - 1 ? '1px solid #eee' : 'none'};">
            <div style="font-weight: 600; font-size: 14px;">${song.metadata?.title || 'Sin título'}</div>
            <div style="color: #666; font-size: 12px; margin-top: 2px;">${song.metadata?.artist || 'Artista desconocido'}</div>
            <div style="display: flex; gap: 10px; margin-top: 5px; font-size: 11px; color: #888;">
              ${song.metadata?.key ? `<span>🎵 ${song.metadata.key}</span>` : ''}
              ${song.metadata?.bpm ? `<span>⏱ ${song.metadata.bpm} BPM</span>` : ''}
              ${song.metadata?.theme ? `<span>📖 ${song.metadata.theme}</span>` : ''}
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
            body {
              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
              padding: 20px;
              color: #333;
            }
            .header {
              text-align: center;
              margin-bottom: 30px;
              padding-bottom: 20px;
              border-bottom: 2px solid #6B46C1;
            }
            .title {
              font-size: 24px;
              font-weight: bold;
              color: #6B46C1;
              margin-bottom: 5px;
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
      shareText += `\n${blockLabels[block.type]}:\n`;
      block.songs.forEach((song, index) => {
        shareText += `${index + 1}. ${song.metadata?.title || 'Sin título'}`;
        if (song.metadata?.key) shareText += ` (${song.metadata.key})`;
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
          <Text style={styles.blockCount}>{block.songs.length}</Text>
        </View>
        
        {block.songs.map((song, index) => (
          <View key={index} style={styles.songItem}>
            <View style={[styles.songNumber, { backgroundColor: color }]}>
              <Text style={styles.songNumberText}>{index + 1}</Text>
            </View>
            <View style={styles.songInfo}>
              <Text style={styles.songTitle} numberOfLines={1}>
                {song.metadata?.title || 'Sin título'}
              </Text>
              <Text style={styles.songArtist} numberOfLines={1}>
                {song.metadata?.artist || 'Artista desconocido'}
              </Text>
              <View style={styles.songMeta}>
                {song.metadata?.key && (
                  <View style={[styles.metaBadge, { backgroundColor: color }]}>
                    <Text style={styles.metaBadgeText}>{song.metadata.key}</Text>
                  </View>
                )}
                {song.metadata?.bpm && (
                  <View style={styles.metaBadge}>
                    <Text style={styles.metaBadgeText}>{song.metadata.bpm} BPM</Text>
                  </View>
                )}
              </View>
            </View>
          </View>
        ))}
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
    alignItems: 'center',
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
    marginBottom: 4,
  },
  songMeta: {
    flexDirection: 'row',
    gap: 6,
  },
  metaBadge: {
    backgroundColor: QuadrangularTheme.background.card,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  metaBadgeText: {
    fontSize: 10,
    color: '#fff',
    fontWeight: '600',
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
