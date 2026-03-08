import React from 'react';
import { 
  Modal, 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  TextInput, 
  ActivityIndicator,
  useColorScheme
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { QuadrangularTheme, getTheme } from '../../constants/theme';

interface SaveModalProps {
  visible: boolean;
  onClose: () => void;
  onSave: (name: string) => void;
  saving: boolean;
  listName: string;
  onChangeListName: (name: string) => void;
}

export const SaveModal: React.FC<SaveModalProps> = ({
  visible,
  onClose,
  onSave,
  saving,
  listName,
  onChangeListName,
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
      <View style={styles.saveModalOverlay}>
        <View style={[styles.saveModalContent, { backgroundColor: theme.background.secondary }]}>
          <Ionicons name="save" size={48} color={QuadrangularTheme.purple} />
          <Text style={[styles.saveModalTitle, { color: theme.text.primary }]}>Guardar Lista</Text>
          <Text style={[styles.saveModalSubtitle, { color: theme.text.secondary }]}>
            Dale un nombre a tu lista de adoración
          </Text>
          
          <TextInput
            style={[styles.saveModalInput, { backgroundColor: theme.background.card, borderColor: theme.background.card, color: theme.text.primary }]}
            placeholder="Ej: Culto Domingo 16 Feb"
            placeholderTextColor={theme.text.disabled}
            value={listName}
            onChangeText={onChangeListName}
            autoFocus
          />
          
          <View style={styles.saveModalButtons}>
            <TouchableOpacity
              style={[styles.saveModalButton, styles.saveModalButtonCancel, { backgroundColor: theme.background.card }]}
              onPress={onClose}
            >
              <Text style={[styles.saveModalButtonTextCancel, { color: theme.text.primary }]}>Cancelar</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.saveModalButton, styles.saveModalButtonConfirm]}
              onPress={() => onSave(listName)}
              disabled={saving}
            >
              {saving ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <Text style={styles.saveModalButtonText}>Guardar</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  saveModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  saveModalContent: {
    backgroundColor: QuadrangularTheme.background.secondary,
    borderRadius: 16,
    padding: 24,
    width: '100%',
    maxWidth: 400,
    alignItems: 'center',
  },
  saveModalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: QuadrangularTheme.text.primary,
    marginTop: 16,
    textAlign: 'center',
  },
  saveModalSubtitle: {
    fontSize: 14,
    color: QuadrangularTheme.text.secondary,
    marginTop: 8,
    textAlign: 'center',
  },
  saveModalInput: {
    width: '100%',
    height: 52,
    backgroundColor: QuadrangularTheme.background.card,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: QuadrangularTheme.background.card,
    paddingHorizontal: 16,
    marginTop: 20,
    color: QuadrangularTheme.text.primary,
    fontSize: 16,
  },
  saveModalButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
    width: '100%',
  },
  saveModalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  saveModalButtonCancel: {
    backgroundColor: QuadrangularTheme.background.card,
  },
  saveModalButtonConfirm: {
    backgroundColor: QuadrangularTheme.purple,
  },
  saveModalButtonTextCancel: {
    fontSize: 15,
    fontWeight: '600',
    color: QuadrangularTheme.text.primary,
  },
  saveModalButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#fff',
  },
});
