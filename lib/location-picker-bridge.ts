import { router } from "expo-router";

import type { PickedLocation, PlaceSearchHit } from "@/lib/picked-location";
import { placeHitToPicked } from "@/lib/picked-location";

type Resolve = (value: PickedLocation | null) => void;

let pending: Resolve | null = null;

/** Opens `/(app)/location-selector` and resolves with the chosen place, or `null` if dismissed. */
export function pickLocation(): Promise<PickedLocation | null> {
  return new Promise((resolve) => {
    pending = resolve;
    router.push("/(app)/location-selector");
  });
}

export function submitLocationPick(hit: PlaceSearchHit) {
  const r = pending;
  pending = null;
  r?.(placeHitToPicked(hit));
  if (router.canGoBack()) {
    router.back();
  }
}

/** If the picker is still waiting, finish with null (user went back). */
export function cancelLocationPickIfPending() {
  const r = pending;
  pending = null;
  r?.(null);
}
