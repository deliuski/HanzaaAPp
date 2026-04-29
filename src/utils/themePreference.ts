import AsyncStorage from "@react-native-async-storage/async-storage";

const THEME_KEY = "preferences:theme";

export type AppThemePreference = "light" | "dark";

let themePreference: AppThemePreference = "light";

export async function loadThemePreference(): Promise<AppThemePreference> {
  try {
    const saved = await AsyncStorage.getItem(THEME_KEY);
    if (saved === "light" || saved === "dark") {
      themePreference = saved;
    }

    return themePreference;
  } catch {
    return themePreference;
  }
}

export async function setThemePreference(
  preference: AppThemePreference,
): Promise<void> {
  themePreference = preference;

  try {
    await AsyncStorage.setItem(THEME_KEY, preference);
  } catch {
    // Keep runtime fallback if persistence fails.
  }
}
