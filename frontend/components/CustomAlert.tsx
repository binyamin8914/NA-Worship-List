import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal, useColorScheme } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { QuadrangularTheme, getTheme } from '../constants/theme';

export interface CustomAlertButton {
  text: string;
  onPress?: () => void;
  style?: 'default' | 'cancel' | 'destructive';
}

export interface CustomAlertProps {
  visible: boolean;
  title: string;
  message: string;
  buttons?: CustomAlertButton[];
  icon?: string;
  onDismiss: () => void;
}

export const CustomAlert: React.FC<CustomAlertProps> = ({
  visible,
  title,
  message,
  buttons = [{ text: 'OK' }],
  icon,
  onDismiss,
}) => {
  const colorScheme = useColorScheme();
  const theme = getTheme(colorScheme === 'dark');

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent
      onRequestClose={onDismiss}
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.customAlertContent, { backgroundColor: theme.background.secondary }]}>
          {icon && (
            <Ionicons name={icon as any} size={48} color={QuadrangularTheme.purple} />
          )}
          <Text style={[styles.customAlertTitle, { color: theme.text.primary }]}>{title}</Text>
          <Text style={[styles.customAlertMessage, { color: theme.text.secondary }]}>{message}</Text>
          <View style={styles.customAlertButtons}>
            {buttons.map((button, index) => (
              <TouchableOpacity
                key={index}
                style={[
                  styles.customAlertButton,
                  button.style === 'cancel' && [styles.customAlertButtonCancel, { borderColor: theme.text.disabled }],
                  button.style === 'destructive' && styles.customAlertButtonDestructive,
                ]}
                onPress={() => {
                  onDismiss();
                  button.onPress?.();
                }}
              >
                <Text
                  style={[
                    styles.customAlertButtonText,
                    button.style === 'cancel' && [styles.customAlertButtonTextCancel, { color: theme.text.secondary }],
                  ]}
                >
                  {button.text}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  customAlertContent: {
    backgroundColor: QuadrangularTheme.background.card,
    borderRadius: 16,
    padding: 24,
    width: '85%',
    maxWidth: 400,
    alignItems: 'center',
    gap: 16,
  },
  customAlertTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: QuadrangularTheme.text.primary,
    textAlign: 'center',
  },
  customAlertMessage: {
    fontSize: 15,
    color: QuadrangularTheme.text.secondary,
    textAlign: 'center',
    lineHeight: 22,
  },
  customAlertButtons: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
    marginTop: 8,
  },
  customAlertButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: QuadrangularTheme.purple,
    alignItems: 'center',
  },
  customAlertButtonCancel: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: QuadrangularTheme.text.secondary,
  },
  customAlertButtonDestructive: {
    backgroundColor: '#E53E3E',
  },
  customAlertButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  customAlertButtonTextCancel: {
    color: QuadrangularTheme.text.secondary,
  },
});

// Hook personalizado para usar alertas fácilmente
export const useCustomAlert = () => {
  const [alertState, setAlertState] = React.useState<{
    visible: boolean;
    title: string;
    message: string;
    buttons: CustomAlertButton[];
    icon?: string;
  }>({
    visible: false,
    title: '',
    message: '',
    buttons: [],
  });

  const showAlert = (
    title: string,
    message: string,
    buttons: CustomAlertButton[] = [{ text: 'OK' }],
    icon?: string
  ) => {
    setAlertState({ visible: true, title, message, buttons, icon });
  };

  const hideAlert = () => {
    setAlertState((prev) => ({ ...prev, visible: false }));
  };

  return {
    alertState,
    showAlert,
    hideAlert,
  };
};
