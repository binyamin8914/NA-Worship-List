import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Modal, Animated, Easing, ScrollView, TouchableOpacity, useColorScheme } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { QuadrangularTheme, getTheme } from '../constants/theme';

interface ImportProgressModalProps {
  visible: boolean;
  current: number;
  total: number;
  message?: string;
  currentSongTitle?: string;  // Canción actual procesándose
  processedSongs?: string[];  // Lista de canciones ya procesadas
  isComplete?: boolean;       // ¿Proceso totalmente terminado?
  onComplete?: () => void;    // Callback para cerrar modal
}

export const ImportProgressModal: React.FC<ImportProgressModalProps> = ({
  visible,
  current,
  total,
  message = 'Analizando canciones...',
  currentSongTitle = '',
  processedSongs = [],
  isComplete = false,
  onComplete,
}) => {
  const spinValue = useRef(new Animated.Value(0)).current;
  const scaleValue = useRef(new Animated.Value(0)).current;
  const colorScheme = useColorScheme();
  const theme = getTheme(colorScheme === 'dark');

  useEffect(() => {
    if (visible) {
      // Escala de entrada
      Animated.spring(scaleValue, {
        toValue: 1,
        tension: 50,
        friction: 7,
        useNativeDriver: true,
      }).start();

      // Rotación continua
      Animated.loop(
        Animated.timing(spinValue, {
          toValue: 1,
          duration: 2000,
          easing: Easing.linear,
          useNativeDriver: true,
        })
      ).start();
    } else {
      scaleValue.setValue(0);
      spinValue.setValue(0);
    }
  }, [visible]);

  const spin = spinValue.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const progress = total > 0 ? (current / total) * 100 : 0;

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.overlay}>
        <Animated.View
          style={[
            styles.content,
            { backgroundColor: theme.background.secondary },
            {
              transform: [{ scale: scaleValue }],
            },
          ]}
        >
          {/* Círculo de progreso */}
          <View style={styles.progressContainer}>
            <Animated.View
              style={[
                styles.spinnerOuter,
                { borderColor: theme.background.card, borderTopColor: QuadrangularTheme.purple, borderRightColor: QuadrangularTheme.purple },
                {
                  transform: [{ rotate: spin }],
                },
              ]}
            >
              <View style={[styles.spinnerInner, { backgroundColor: theme.background.secondary }]} />
            </Animated.View>
            
            {/* Contador central */}
            <View style={styles.counterContainer}>
              <Text style={[styles.counterText, { color: theme.text.primary }]}>
                {current}/{total}
              </Text>
              <Text style={styles.progressPercentage}>
                {Math.round(progress)}%
              </Text>
            </View>
          </View>

          {/* Mensaje */}
          <View style={styles.messageContainer}>
            <Ionicons 
              name={isComplete ? "checkmark-circle" : "musical-notes"} 
              size={24} 
              color={isComplete ? QuadrangularTheme.success : QuadrangularTheme.purple} 
            />
            <Text style={[styles.message, { color: theme.text.primary }]}>{message}</Text>
          </View>

          {/* Canción actual procesándose */}
          {currentSongTitle && !isComplete && (
            <View style={styles.currentSongContainer}>
              <Ionicons name="disc" size={16} color={QuadrangularTheme.purple} />
              <Text style={[styles.currentSongText, { color: theme.text.primary }]} numberOfLines={2}>
                {currentSongTitle}
              </Text>
            </View>
          )}

          {/* Barra de progreso */}
          <View style={[styles.progressBarContainer, { backgroundColor: theme.background.card }]}>
            <View
              style={[
                styles.progressBar,
                {
                  width: `${progress}%`,
                  backgroundColor: isComplete ? QuadrangularTheme.success : QuadrangularTheme.purple,
                },
              ]}
            />
          </View>

          <Text style={[styles.subtitle, { color: theme.text.secondary }]}>
            {isComplete
              ? '¡Todas las canciones han sido procesadas!'
              : current < total
              ? 'Procesando y analizando con IA...'
              : 'Finalizando proceso...'}
          </Text>

          {/* Lista de canciones procesadas */}
          {processedSongs.length > 0 && (
            <View style={[styles.processedContainer, { backgroundColor: theme.background.card }]}>
              <Text style={[styles.processedTitle, { color: theme.text.secondary }]}>
                Últimas procesadas:
              </Text>
              <ScrollView style={styles.processedList} nestedScrollEnabled>
                {processedSongs.slice(-5).reverse().map((song, index) => (
                  <View key={index} style={styles.processedItem}>
                    <Ionicons name="checkmark-circle" size={14} color={QuadrangularTheme.success} />
                    <Text style={[styles.processedSongText, { color: theme.text.secondary }]} numberOfLines={1}>
                      {song}
                    </Text>
                  </View>
                ))}
              </ScrollView>
            </View>
          )}

          {/* Botón "Listo" cuando termina */}
          {isComplete && onComplete && (
            <TouchableOpacity 
              style={styles.doneButton}
              onPress={onComplete}
            >
              <Text style={styles.doneButtonText}>Listo</Text>
              <Ionicons name="arrow-forward" size={20} color="#fff" />
            </TouchableOpacity>
          )}
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    backgroundColor: QuadrangularTheme.background.card,
    borderRadius: 20,
    padding: 32,
    width: '85%',
    maxWidth: 400,
    alignItems: 'center',
    gap: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  progressContainer: {
    width: 120,
    height: 120,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  spinnerOuter: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 4,
    borderColor: QuadrangularTheme.background.secondary,
    borderTopColor: QuadrangularTheme.purple,
    borderRightColor: QuadrangularTheme.purple,
  },
  spinnerInner: {
    width: 110,
    height: 110,
    borderRadius: 55,
    margin: 5,
    backgroundColor: QuadrangularTheme.background.card,
  },
  counterContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  counterText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: QuadrangularTheme.text.primary,
  },
  progressPercentage: {
    fontSize: 14,
    fontWeight: '600',
    color: QuadrangularTheme.purple,
    marginTop: 4,
  },
  messageContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  message: {
    fontSize: 18,
    fontWeight: '600',
    color: QuadrangularTheme.text.primary,
  },
  progressBarContainer: {
    width: '100%',
    height: 8,
    backgroundColor: QuadrangularTheme.background.secondary,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    backgroundColor: QuadrangularTheme.purple,
    borderRadius: 4,
  },
  subtitle: {
    fontSize: 14,
    color: QuadrangularTheme.text.secondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  currentSongContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: QuadrangularTheme.purple + '15',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    width: '100%',
  },
  currentSongText: {
    fontSize: 14,
    color: QuadrangularTheme.text.primary,
    fontWeight: '500',
    flex: 1,
  },
  processedContainer: {
    width: '100%',
    maxHeight: 120,
    backgroundColor: QuadrangularTheme.background.secondary,
    borderRadius: 12,
    padding: 12,
    marginTop: 8,
  },
  processedTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: QuadrangularTheme.text.secondary,
    marginBottom: 8,
  },
  processedList: {
    maxHeight: 80,
  },
  processedItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 4,
  },
  processedSongText: {
    fontSize: 12,
    color: QuadrangularTheme.text.secondary,
    flex: 1,
  },
  doneButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: QuadrangularTheme.purple,
    paddingVertical: 14,
    paddingHorizontal: 32,
    borderRadius: 12,
    width: '100%',
    marginTop: 12,
  },
  doneButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
});
