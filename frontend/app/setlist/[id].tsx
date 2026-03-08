import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Share,
  Platform,
  SafeAreaView,
  useColorScheme,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { QuadrangularTheme, BlockColors, getTheme } from '../../constants/theme';
import { useAuth } from '../../contexts/AuthContext';
import { apiClient } from '../../lib/api';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { CustomAlert, useCustomAlert } from '../../components/CustomAlert';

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
  youtube_url?: string;
  bpm?: number;
  key?: string;
  theme?: string;
  mood?: string;
}

interface Song {
  id: string;
  metadata: SongMetadata;
  customKey?: string | null;
  individualReason?: string | null;  // Motivo individual para canciones especiales
}

interface SetlistBlock {
  type: string;
  title?: string;  // Título personalizado del bloque (ej: "Bautismos")
  color?: string;  // Color asignado (camaleónico o estático)
  blockKey?: string | null;
  useIndividualReasons?: boolean;  // Si usa motivos individuales para cada canción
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
  postPreaching: 'Post Predicación',
  ofrenda: 'Ofrenda',
  final: 'Canto Final',
  others: 'Especial',
};

export default function SetlistDetailScreen() {
  const params = useLocalSearchParams();
  const router = useRouter();
  const { getIdToken } = useAuth();
  const { alertState, showAlert, hideAlert } = useCustomAlert();
  const colorScheme = useColorScheme();
  const theme = getTheme(colorScheme === 'dark');
  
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
      showAlert('Error', 'No se pudo cargar la lista', [{ text: 'OK' }], 'alert-circle');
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
    if (!setlist || !setlist.blocks_with_songs) return '';

    // Colores por defecto (fallback si el bloque no tiene color guardado)
    const defaultBlockColors: { [key: string]: string } = {
      rapidas: '#E53E3E',        // Rojo
      lentas: '#3182CE',         // Azul
      postPreaching: '#3182CE',  // Azul (igual que lentas)
      ofrenda: '#F6AD55',        // Amarillo
      final: '#6B46C1',          // Morado
      others: '#F6AD55',         // Amarillo (camaleónico, default)
    };

    const blockLabels: { [key: string]: string } = {
      rapidas: 'Canciones Rápidas',
      lentas: 'Canciones Lentas',
      postPreaching: 'Post Predicación',
      ofrenda: 'Ofrenda',
      final: 'Canto Final',
      others: 'Especial',
    };

    // Calcular total de canciones para ajustar tamaños dinámicamente
    const totalSongs = setlist.blocks_with_songs.reduce((sum, block) => sum + block.songs.length, 0);
    const blocksWithSongs = setlist.blocks_with_songs.filter(b => b.songs.length > 0).length;
    
    // Ajustes dinámicos basados en cantidad de contenido
    const isCompactMode = totalSongs > 15 || blocksWithSongs > 4;
    const isUltraCompactMode = totalSongs > 20 || blocksWithSongs > 5;
    
    // Tamaños responsivos
    const blockHeaderPadding = isUltraCompactMode ? '8px 12px' : isCompactMode ? '10px 14px' : '12px 16px';
    const blockHeaderFontSize = isUltraCompactMode ? '13px' : isCompactMode ? '14px' : '15px';
    const blockMargin = isUltraCompactMode ? '12px' : isCompactMode ? '16px' : '20px';
    const cellPadding = isUltraCompactMode ? '6px 8px' : isCompactMode ? '8px 10px' : '10px 12px';
    const titleFontSize = isUltraCompactMode ? '12px' : isCompactMode ? '13px' : '14px';
    const artistFontSize = isUltraCompactMode ? '10px' : isCompactMode ? '11px' : '12px';

    let songsHTML = '';
    
    setlist.blocks_with_songs.forEach((block) => {
      if (block.songs.length === 0) return;
      
      // Usar el color guardado del bloque o el color por defecto según tipo
      const color = block.color || defaultBlockColors[block.type] || '#6B46C1';
      const blockKey = block.blockKey;
      
      const displayTitle = block.title || blockLabels[block.type] || block.type;
      
      songsHTML += `
        <div style="margin-bottom: ${blockMargin}; page-break-inside: avoid;">
          <div style="background-color: ${color}; color: white; padding: ${blockHeaderPadding}; border-radius: 3px; display: flex; justify-content: space-between; align-items: center;">
            <span style="font-weight: bold; font-size: ${blockHeaderFontSize}; text-transform: uppercase; letter-spacing: 0.3px;">${displayTitle}</span>
            ${blockKey ? `<span style="background: rgba(255,255,255,0.3); padding: 4px 10px; border-radius: 3px; font-size: 11px; font-weight: 600;">Tono: ${getDisplayKey(blockKey)}</span>` : ''}
          </div>
          <table style="width: 100%; border-collapse: collapse; border: 2px solid ${color}; background: white;">
            <thead>
              <tr style="background: #f8f9fa; border-bottom: 2px solid ${color};">
                <th style="padding: ${cellPadding}; text-align: left; width: 30px; font-size: 10px; color: #666; font-weight: 600;">#</th>
                <th style="padding: ${cellPadding}; text-align: left; font-size: 10px; color: #666; font-weight: 600;">CANCIÓN</th>
                <th style="padding: ${cellPadding}; text-align: center; width: 60px; font-size: 10px; color: #666; font-weight: 600;">TONO</th>
                <th style="padding: ${cellPadding}; text-align: center; width: 55px; font-size: 10px; color: #666; font-weight: 600;">BPM</th>
              </tr>
            </thead>
            <tbody>
      `;
      
      block.songs.forEach((song, index) => {
        const originalKey = song.metadata?.key;
        const customKey = song.customKey;
        const effectiveKey = customKey || block.blockKey || originalKey;
        const hasKeyMismatch = customKey && block.blockKey && customKey !== block.blockKey;
        const keyNote = hasKeyMismatch ? ' *' : '';
        
        songsHTML += `
          <tr style="border-bottom: 1px solid #e9ecef;">
            <td style="padding: ${cellPadding}; text-align: center; font-weight: bold; color: ${color}; font-size: 12px;">${index + 1}</td>
            <td style="padding: ${cellPadding};">
              <div style="font-weight: 600; font-size: ${titleFontSize}; margin-bottom: 2px; color: #212529;">
                ${song.metadata?.title || 'Sin título'}
                ${song.metadata?.youtube_url ? `<a href="${song.metadata.youtube_url}" style="margin-left: 6px; color: ${color}; font-size: 10px; text-decoration: none; font-weight: 500;" target="_blank">ver video</a>` : ''}
              </div>
              <div style="color: #6c757d; font-size: ${artistFontSize};">${song.metadata?.artist || 'Artista desconocido'}</div>
              ${song.individualReason ? `<div style="display: inline-block; background: ${color}20; border: 1px solid ${color}; color: ${color}; font-size: 9px; font-weight: 700; padding: 2px 6px; border-radius: 4px; margin-top: 3px;">★ ${song.individualReason}</div>` : ''}
              ${hasKeyMismatch ? `<div style="color: ${color}; font-size: 9px; font-weight: 600; margin-top: 2px;">* Tono modificado</div>` : ''}
            </td>
            <td style="padding: ${cellPadding}; text-align: center;">
              ${effectiveKey ? `
                <span style="font-weight: 700; font-size: 12px; color: ${hasKeyMismatch ? color : '#212529'};">${getDisplayKey(effectiveKey)}${keyNote}</span>
              ` : '<span style="color: #adb5bd; font-size: 11px;">-</span>'}
            </td>
            <td style="padding: ${cellPadding}; text-align: center; font-size: 12px; color: #495057;">
              ${song.metadata?.bpm || '<span style="color: #adb5bd;">-</span>'}
            </td>
          </tr>
        `;
      });
      
      songsHTML += `
            </tbody>
          </table>
        </div>
      `;
    });

    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <style>
            @page { 
              margin: 10mm;
              size: letter portrait;
            }
            * {
              box-sizing: border-box;
            }
            body {
              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
              padding: 0;
              margin: 0;
              color: #333;
              background: #fff;
              font-size: 11px;
              line-height: 1.3;
            }
            .header {
              text-align: center;
              margin-bottom: ${isUltraCompactMode ? '10px' : isCompactMode ? '14px' : '18px'};
              padding-bottom: ${isUltraCompactMode ? '6px' : isCompactMode ? '8px' : '10px'};
              border-bottom: 2px solid #6B46C1;
            }
            .title {
              font-size: ${isUltraCompactMode ? '18px' : isCompactMode ? '20px' : '22px'};
              font-weight: bold;
              color: #212529;
              margin-bottom: 4px;
              line-height: 1.2;
            }
            .theme {
              font-size: ${isUltraCompactMode ? '11px' : isCompactMode ? '12px' : '13px'};
              color: #6c757d;
              margin-bottom: 3px;
            }
            .date {
              font-size: 9px;
              color: #adb5bd;
              margin-top: 4px;
              text-transform: uppercase;
              letter-spacing: 0.3px;
            }
            .instructions {
              background: #f8f9fa;
              border-left: 3px solid #6B46C1;
              padding: ${isUltraCompactMode ? '6px 10px' : isCompactMode ? '8px 12px' : '10px 14px'};
              margin-bottom: ${isUltraCompactMode ? '12px' : isCompactMode ? '16px' : '20px'};
              font-size: 9px;
              line-height: 1.4;
            }
            .instructions-title {
              font-weight: 700;
              margin-bottom: 3px;
              color: #212529;
              font-size: 10px;
            }
            .instructions ul {
              margin: 4px 0 0 0;
              padding-left: 16px;
              color: #495057;
            }
            .instructions li {
              margin-bottom: 2px;
            }
            .footer {
              text-align: center;
              margin-top: ${isUltraCompactMode ? '12px' : isCompactMode ? '16px' : '20px'};
              padding-top: ${isUltraCompactMode ? '8px' : isCompactMode ? '10px' : '12px'};
              border-top: 1px solid #dee2e6;
              font-size: 8px;
              color: #adb5bd;
              line-height: 1.4;
            }
            .verse {
              font-size: 9px;
              color: #495057;
              margin-bottom: 6px;
              line-height: 1.4;
              text-align: center;
            }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="title">${setlist.name}</div>
            ${setlist.theme ? `<div class="theme">Tema: ${setlist.theme}</div>` : ''}
            <div class="date">${formatDate(setlist.created_at)}</div>
          </div>
          
          <div class="instructions">
            <div class="instructions-title">INDICACIONES:</div>
            <ul>
              <li>Tonos indicados son los que se deben tocar/cantar</li>
              <li>(*) = Tono modificado del bloque • BPM = Tempo</li>
              <li>Seguir el orden establecido</li>
            </ul>
          </div>
          
          ${songsHTML}
          
          <div class="verse">
            Cantad Alegres a Dios, Habitantes de toda la Tierra - Salmos 100:1
          </div>
          
          <div class="footer">
            Generado con Worship List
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
      
      // Web platform: Open in new window and use browser's print dialog
      if (Platform.OS === 'web') {
        const printWindow = window.open('', '_blank');
        if (printWindow) {
          printWindow.document.write(html);
          printWindow.document.close();
          
          // Wait for content to load, then trigger print dialog
          printWindow.onload = () => {
            setTimeout(() => {
              printWindow.print();
            }, 250);
          };
          
          showAlert('Éxito', 'Usa "Guardar como PDF" en el diálogo de impresión', [{ text: 'OK' }], 'checkmark-circle');
        } else {
          showAlert('Error', 'No se pudo abrir la ventana de impresión. Verifica que los pop-ups estén permitidos.', [{ text: 'OK' }], 'alert-circle');
        }
      } 
      // Mobile platform: Use expo-print
      else {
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
          showAlert('Éxito', 'PDF generado correctamente', [{ text: 'OK' }], 'checkmark-circle');
        }
      }
    } catch (error: any) {
      console.error('Export error:', error);
      showAlert('Error', 'No se pudo exportar el PDF', [{ text: 'OK' }], 'alert-circle');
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
        if (song.individualReason && block.useIndividualReasons) {
          shareText += ` ⭐ ${song.individualReason}`;
        }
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
    
    // Usar el color guardado del bloque o el color por defecto según tipo
    const color = block.color || BlockColors[block.type as keyof typeof BlockColors] || QuadrangularTheme.purple;
    
    return (
      <View key={block.type} style={[styles.block, { backgroundColor: theme.background.secondary }]}>
        <View style={[styles.blockHeader, { backgroundColor: color }]}>
          <Text style={styles.blockTitle}>{block.title || blockLabels[block.type] || block.type}</Text>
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
            <View key={index} style={[styles.songItem, { borderBottomColor: theme.background.card }]}>
              <View style={[styles.songNumber, { backgroundColor: color }]}>
                <Text style={styles.songNumberText}>{index + 1}</Text>
              </View>
              <View style={styles.songInfo}>
                {hasKeyMismatch && (
                  <View style={styles.keyMismatchAlert}>
                    <Ionicons name="musical-note" size={16} color="#2196F3" />
                    <Text style={styles.keyMismatchText}>
                      🎵 Tono personalizado: {getDisplayKey(customKey)}
                    </Text>
                  </View>
                )}
                <Text style={[styles.songTitle, { color: theme.text.primary }]} numberOfLines={1}>
                  {song.metadata?.title || 'Sin título'}
                </Text>
                <Text style={[styles.songArtist, { color: theme.text.secondary }]} numberOfLines={1}>
                  {song.metadata?.artist || 'Artista desconocido'}
                </Text>
                {song.individualReason && block.useIndividualReasons && (
                  <View style={[styles.individualReasonBadge, { backgroundColor: color + '20', borderColor: color }]}>
                    <Ionicons name="star" size={12} color={color} />
                    <Text style={[styles.individualReasonLabel, { color: color }]} numberOfLines={1}>
                      {song.individualReason}
                    </Text>
                  </View>
                )}
                <View style={styles.songMeta}>
                  {effectiveKey && (
                    <View style={[styles.metaBadge, { 
                      backgroundColor: hasKeyMismatch ? '#2196F3' : (isCustom ? QuadrangularTheme.purple : color) 
                    }]}>
                      <Text style={styles.metaBadgeText}>
                        {(hasKeyMismatch || isCustom) ? '🎵 ' : ''}{getDisplayKey(effectiveKey)}
                      </Text>
                    </View>
                  )}
                  {isCustom && originalKey && (
                    <View style={[styles.metaBadge, { backgroundColor: theme.background.card }]}>
                      <Text style={[styles.metaBadgeText, { color: theme.text.secondary }]}>
                        Original: {originalKey}
                      </Text>
                    </View>
                  )}
                  {song.metadata?.bpm && (
                    <View style={[styles.metaBadge, { backgroundColor: theme.background.card }]}>
                      <Text style={[styles.metaBadgeText, { color: theme.text.secondary }]}>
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
      <SafeAreaView style={[styles.centerContainer, { backgroundColor: theme.background.primary }]}>
        <ActivityIndicator size="large" color={QuadrangularTheme.purple} />
      </SafeAreaView>
    );
  }

  if (!setlist) {
    return (
      <SafeAreaView style={[styles.centerContainer, { backgroundColor: theme.background.primary }]}>
        <Ionicons name="alert-circle" size={48} color={QuadrangularTheme.error} />
        <Text style={[styles.errorText, { color: theme.text.secondary }]}>Lista no encontrada</Text>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Text style={styles.backBtnText}>Volver</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background.primary }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: theme.background.primary, borderBottomColor: theme.background.card }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={theme.text.primary} />
        </TouchableOpacity>
        <View style={styles.headerInfo}>
          <Text style={[styles.headerTitle, { color: theme.text.primary }]} numberOfLines={1}>{setlist.name}</Text>
          <Text style={[styles.headerSubtitle, { color: theme.text.secondary }]} numberOfLines={1}>
            {setlist.theme || `${getTotalSongs()} canciones`}
          </Text>
        </View>
        <TouchableOpacity onPress={handleShare} style={styles.headerBtn}>
          <Ionicons name="share-outline" size={22} color={theme.text.primary} />
        </TouchableOpacity>
      </View>

      {/* Content */}
      <ScrollView contentContainerStyle={styles.content}>
        {/* Date */}
        <Text style={[styles.date, { color: theme.text.secondary }]}>{formatDate(setlist.created_at)}</Text>
        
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

      <CustomAlert
        visible={alertState.visible}
        title={alertState.title}
        message={alertState.message}
        buttons={alertState.buttons}
        icon={alertState.icon}
        onDismiss={hideAlert}
      />
    </SafeAreaView>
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
    backgroundColor: '#E3F2FD',
    padding: 8,
    borderRadius: 6,
    marginBottom: 6,
    gap: 6,
  },
  keyMismatchText: {
    fontSize: 11,
    color: '#1976D2',
    fontWeight: '600',
    flex: 1,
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
  individualReasonLabel: {
    fontSize: 11,
    fontWeight: '700',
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
