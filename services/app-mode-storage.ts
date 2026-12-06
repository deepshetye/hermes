import AsyncStorage from "@react-native-async-storage/async-storage";

export type AppMode = "rider" | "business";

const APP_MODE_KEY = "produx_app_mode";

export function appModeHomeHref(mode: AppMode) {
  return mode === "business"
    ? "/(business)/(tabs)/dashboard"
    : "/(app)/(tabs)/home";
}

export async function readAppMode(): Promise<AppMode> {
  const stored = await AsyncStorage.getItem(APP_MODE_KEY);
  // "host" is the legacy value from before the business-owner-mode rename.
  return stored === "business" || stored === "host" ? "business" : "rider";
}

export async function saveAppMode(mode: AppMode) {
  await AsyncStorage.setItem(APP_MODE_KEY, mode);
}

export async function clearAppMode() {
  await AsyncStorage.removeItem(APP_MODE_KEY);
}
