import AsyncStorage from "@react-native-async-storage/async-storage";
import { Vibration } from "react-native";

const VIBRATION_KEY = "preferences:vibration-enabled";

let vibrationEnabled = true;

export async function loadVibrationPreference(): Promise<boolean> {
  try {
    const saved = await AsyncStorage.getItem(VIBRATION_KEY);
    if (saved === null) {
      return vibrationEnabled;
    }

    vibrationEnabled = saved === "1";
    return vibrationEnabled;
  } catch {
    return vibrationEnabled;
  }
}

export async function setVibrationPreference(enabled: boolean): Promise<void> {
  vibrationEnabled = enabled;

  try {
    await AsyncStorage.setItem(VIBRATION_KEY, enabled ? "1" : "0");
  } catch {
    // Ignore storage failures and keep runtime fallback.
  }
}

export function isVibrationPreferenceEnabled(): boolean {
  return vibrationEnabled;
}

export function vibrateSelection(duration = 12): void {
  if (!vibrationEnabled) {
    return;
  }

  Vibration.vibrate(duration);
}
