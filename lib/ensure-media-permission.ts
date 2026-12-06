import * as ImagePicker from "expo-image-picker";
import { Alert, Linking, Platform } from "react-native";

function showDeniedAlert(kind: "camera" | "library") {
  const isCamera = kind === "camera";
  const title = isCamera ? "Camera access needed" : "Photo library access needed";
  const message = Platform.select({
    ios: isCamera
      ? "Enable Camera for this app in Settings → Privacy & Security → Camera."
      : "Enable Photos for this app in Settings → Privacy & Security → Photos.",
    android: isCamera
      ? "Enable Camera permission for Produx in App info → Permissions."
      : "Enable Photos permission for Produx in App info → Permissions.",
    default: "Enable the permission in your device settings to continue.",
  });

  Alert.alert(title, message, [
    { text: "Not now", style: "cancel" },
    { text: "Open Settings", onPress: () => void Linking.openSettings() },
  ]);
}

async function ensurePermission(
  get: () => Promise<ImagePicker.PermissionResponse>,
  request: () => Promise<ImagePicker.PermissionResponse>,
  kind: "camera" | "library",
): Promise<boolean> {
  let permission = await get();
  if (permission.granted) return true;

  if (permission.canAskAgain) {
    permission = await request();
    if (permission.granted) return true;
  }

  showDeniedAlert(kind);
  return false;
}

export function ensureCameraPermission() {
  return ensurePermission(
    ImagePicker.getCameraPermissionsAsync,
    ImagePicker.requestCameraPermissionsAsync,
    "camera",
  );
}

export function ensureMediaLibraryPermission() {
  return ensurePermission(
    ImagePicker.getMediaLibraryPermissionsAsync,
    ImagePicker.requestMediaLibraryPermissionsAsync,
    "library",
  );
}
