import React from 'react';
import { Modal, View, Text, StyleSheet, TouchableOpacity, useColorScheme } from 'react-native';
import { QuadrangularTheme, getTheme } from '../../constants/theme';
import { MUSICAL_KEYS, KEY_DISPLAY } from './types';

interface KeySelectorModalProps {
  visible: boolean;
  onClose: () => void;
  onSelectKey: (key: string | null) => void;
  selectionTarget: {
    type: 'block' | 'song';
    blockType: string;
    songIndex?: number;
  } | null;
}

export const KeySelectorModal: React.FC<KeySelectorModalProps> = ({
  visible,
  onClose,
  onSelectKey,
  selectionTarget,
}) => {
  const colorScheme = useColorScheme();
  const theme = getTheme(colorScheme === 'dark');

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.keySelectorOverlay}>
        <View style={[styles.keySelectorContent, { backgroundColor: theme.background.secondary }]}>
          <Text style={[styles.keySelectorTitle, { color: theme.text.primary }]}>
            {selectionTarget?.type === 'block' ? 'Tonalidad del Bloque' : 'Tonalidad de la Canción'}
          </Text>
          
          <View style={styles.keySelectorGrid}>
            {MUSICAL_KEYS.map((key, index) => (
              <TouchableOpacity
                key={key}
                style={[styles.keyOption, { backgroundColor: theme.background.card, borderColor: theme.background.card }]}
                onPress={() => onSelectKey(key)}
              >
                <Text style={[styles.keyOptionText, { color: theme.text.primary }]}>{KEY_DISPLAY[index]}</Text>
                <Text style={[styles.keyOptionSubtext, { color: theme.text.secondary }]}>{key}</Text>
              </TouchableOpacity>
            ))}
          </View>
          
          <View style={styles.keySelectorActions}>
            <TouchableOpacity
              style={[styles.keySelectorCancel, { backgroundColor: theme.background.card }]}
              onPress={onClose}
            >
              <Text style={[styles.keySelectorCancelText, { color: theme.text.primary }]}>Cancelar</Text>
            </TouchableOpacity>
            {selectionTarget?.type === 'song' && (
              <TouchableOpacity
                style={styles.keySelectorReset}
                onPress={() => onSelectKey(null)}
              >
                <Text style={styles.keySelectorResetText}>Usar del Bloque</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  keySelectorOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  keySelectorContent: {
    backgroundColor: QuadrangularTheme.background.secondary,
    borderRadius: 16,
    padding: 24,
    width: '100%',
    maxWidth: 400,
  },
  keySelectorTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: QuadrangularTheme.text.primary,
    marginBottom: 20,
    textAlign: 'center',
  },
  keySelectorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    justifyContent: 'center',
  },
  keyOption: {
    width: 70,
    height: 70,
    backgroundColor: QuadrangularTheme.background.card,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: QuadrangularTheme.background.card,
  },
  keyOptionText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: QuadrangularTheme.text.primary,
  },
  keyOptionSubtext: {
    fontSize: 11,
    color: QuadrangularTheme.text.secondary,
    marginTop: 2,
  },
  keySelectorActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
  },
  keySelectorCancel: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: QuadrangularTheme.background.card,
    alignItems: 'center',
  },
  keySelectorCancelText: {
    fontSize: 15,
    fontWeight: '600',
    color: QuadrangularTheme.text.primary,
  },
  keySelectorReset: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: QuadrangularTheme.purple,
    alignItems: 'center',
  },
  keySelectorResetText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#fff',
  },
});
