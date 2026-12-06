import { useEffect } from "react";

import { LocationSelectorScreen } from "@/components/locations/location-selector-screen";
import {
  cancelLocationPickIfPending,
  submitLocationPick,
} from "@/lib/location-picker-bridge";

export default function LocationSelectorRoute() {
  useEffect(() => {
    return () => cancelLocationPickIfPending();
  }, []);

  return (
    <LocationSelectorScreen
      onPick={(hit) => {
        submitLocationPick(hit);
      }}
    />
  );
}
