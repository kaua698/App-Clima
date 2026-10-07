import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

// Vibração leve nos toques (não existe na versão web)
export function tapFeedback() {
  if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}

export function selectionFeedback() {
  if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
}
