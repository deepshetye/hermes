import { router } from "expo-router";

import {
  appModeHomeHref,
  saveAppMode,
  type AppMode,
} from "@/services/app-mode-storage";

export async function switchAppMode(mode: AppMode) {
  await saveAppMode(mode);
  router.replace(appModeHomeHref(mode));
}
