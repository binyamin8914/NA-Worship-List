/**
 * Custom Alert Modal Component
 */
import React from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet, useColorScheme } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { QuadrangularTheme, getTheme } from '../../constants/theme';

interface AlertButton {
  text: string;
  onPress?: () => void;
  style?: 'default' | 'cancel' | 'destructive';
}

interface CustomAlertModalProps {
  visible: boolean;
  title: string;
  message: string;
  buttons: AlertButton[];
  icon?: string;
  onClose: () => void;
}

export function CustomAlertModal({
  visible,
  title,
  message,
  buttons,
  icon,
  onClose,
}: CustomAlertModalProps) {
  const colorScheme = useColorScheme();
  const theme = getTheme(colorScheme === 'dark');

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.alertOverlay}>
        <View style={[styles.alertContainer, { backgroundColor: theme.background.secondary }]}>
          {icon && (
            <View style={styles.alertIconContainer}>
              <Ionicons name={icon as any} size={48} color={QuadrangularTheme.purple} />
            </View>
          )}
          <Text style={[styles.alertTitle, { color: theme.text.primary }]}>{title}</Text>
          <Text style={[styles.alertMessage, { color: theme.text.secondary }]}>{message}</Text>
          <View style={styles.alertButtonsContainer}>
            {buttons.map((button, index) => (
              <TouchableOpacity
                key={index}
                style={[
                  styles.alertButton,
                  button.style === 'destructive' && styles.alertButtonDestructive,
                  button.style === 'cancel' && [styles.alertButtonCancel, { backgroundColor: theme.background.card }],
                ]}
                onPress={() => {
                  if (button.onPress) {
                    button.onPress();
                  }
                  onClose();
                }}
              >
                <Text
                  style={[
                    styles.alertButtonText,
                    button.style === 'destructive' && styles.alertButtonTextDestructive,
                    button.style === 'cancel' && [styles.alertButtonTextCancel, { color: theme.text.primary }],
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
}

const styles = StyleSheet.create({
  alertOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  alertContainer: {
    backgroundColor: QuadrangularTheme.background.card,
    borderRadius: 12,
    padding: 24,
    width: '85%',
    maxWidth: 400,
  },
  alertIconContainer: {
    alignItems: 'center',
    marginBottom: 16,
  },
  alertTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: QuadrangularTheme.text.primary,
    textAlign: 'center',
    marginBottom: 12,
  },
  alertMessage: {
    fontSize: 16,
    color: QuadrangularTheme.text.secondary,
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 22,
  },
  alertButtonsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    gap: 12,
  },
  alertButton: {
    flex: 1,
    backgroundColor: QuadrangularTheme.purple,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  alertButtonCancel: {
    backgroundColor: QuadrangularTheme.background.secondary,
  },
  alertButtonDestructive: {
    backgroundColor: QuadrangularTheme.red,
  },
  alertButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  alertButtonTextCancel: {
    color: QuadrangularTheme.text.primary,
  },
  alertButtonTextDestructive: {
    color: '#fff',
  },
});
