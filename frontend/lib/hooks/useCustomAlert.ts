/**
 * Custom Alert Hook - Manage custom alert dialogs
 */
import { useState } from 'react';

interface AlertButton {
  text: string;
  onPress?: () => void;
  style?: 'default' | 'cancel' | 'destructive';
}

interface CustomAlertState {
  visible: boolean;
  title: string;
  message: string;
  buttons: AlertButton[];
  icon?: string;
}

export function useCustomAlert() {
  const [customAlert, setCustomAlert] = useState<CustomAlertState>({
    visible: false,
    title: '',
    message: '',
    buttons: [],
  });

  const showAlert = (
    title: string,
    message: string,
    buttons: AlertButton[] = [{ text: 'OK' }],
    icon?: string
  ) => {
    setCustomAlert({ visible: true, title, message, buttons, icon });
  };

  const hideAlert = () => {
    setCustomAlert((prev) => ({ ...prev, visible: false }));
  };

  return {
    customAlert,
    showAlert,
    hideAlert,
  };
}
