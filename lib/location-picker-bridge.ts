import { router } from "expo-router";

import type { PickedLocation, PlaceSearchHit } from "@/lib/picked-location";
import { placeHitToPicked } from "@/lib/picked-location";

type Resolve = (value: PickedLocation | null) => void;

let pending: Resolve | null = null;

/**
 * Placeholder after the Convex removal — the location-selector screen used a
 * Convex geocoding action and was removed. Resolves null (no location picked);
 * wire this to a keyless geocoder (e.g. Photon) when the picker is rebuilt.
 */
export function pickLocation(): Promise<PickedLocation | null> {
  return Promise.resolve(null);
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
