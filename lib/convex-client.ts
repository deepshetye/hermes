import { ConvexReactClient } from "convex/react";

const convexUrl = process.env.EXPO_PUBLIC_CONVEX_URL;

if (!convexUrl) {
  // Keep this explicit so local misconfiguration fails fast.
  throw new Error("Missing EXPO_PUBLIC_CONVEX_URL environment variable.");
}

export const convex = new ConvexReactClient(convexUrl, {
  unsavedChangesWarning: false,
});
