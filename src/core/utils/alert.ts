import { Platform, Alert } from 'react-native';

export interface AlertButton {
  text?: string;
  onPress?: () => void;
  style?: 'default' | 'cancel' | 'destructive';
}

export const showAlert = (title: string, message?: string, buttons?: AlertButton[]) => {
  if (Platform.OS === 'web') {
    if (buttons && buttons.length > 0) {
      if (buttons.length === 1) {
        window.alert(`${title}\n\n${message || ''}`);
        if (buttons[0].onPress) {
          buttons[0].onPress();
        }
      } else {
        // Find cancel and confirm/default button
        const cancelBtn = buttons.find(b => b.style === 'cancel');
        const confirmBtn = buttons.find(b => b.style !== 'cancel') || buttons[0];
        
        const result = window.confirm(`${title}\n\n${message || ''}`);
        if (result) {
          if (confirmBtn && confirmBtn.onPress) {
            confirmBtn.onPress();
          }
        } else {
          if (cancelBtn && cancelBtn.onPress) {
            cancelBtn.onPress();
          }
        }
      }
    } else {
      window.alert(`${title}\n\n${message || ''}`);
    }
  } else {
    Alert.alert(title, message, buttons);
  }
};
