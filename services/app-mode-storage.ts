import AsyncStorage from "@react-native-async-storage/async-storage";

export type AppMode = "rider" | "host";

const APP_MODE_KEY = "produx_app_mode";

export function appModeHomeHref(mode: AppMode) {
  return mode === "host"
    ? "/(rentalhost)/(tabs)/dashboard"
    : "/(app)/(tabs)/home";
}

export async function readAppMode(): Promise<AppMode> {
  const stored = await AsyncStorage.getItem(APP_MODE_KEY);
  return stored === "host" ? "host" : "rider";
}

export async function saveAppMode(mode: AppMode) {
  await AsyncStorage.setItem(APP_MODE_KEY, mode);
}

export async function clearAppMode() {
  await AsyncStorage.removeItem(APP_MODE_KEY);
}
