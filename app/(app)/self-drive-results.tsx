import { useLocalSearchParams } from "expo-router";
import { useMemo } from "react";

import {
  SelfDriveResultsScreen,
  type SelfDriveSearchCriteria,
} from "@/components/self-drive/self-drive-results-screen";

export default function SelfDriveResultsRoute() {
  const params = useLocalSearchParams<{
    location?: string;
    startAt?: string;
    endAt?: string;
    doorstep?: string;
    vehicleKind?: string;
  }>();

  const initial = useMemo((): SelfDriveSearchCriteria => {
    const location = typeof params.location === "string" ? params.location : "";
    const startAtRaw = typeof params.startAt === "string" ? params.startAt : "";
    const endAtRaw = typeof params.endAt === "string" ? params.endAt : "";
    const startAt = new Date(startAtRaw);
    const endAt = new Date(endAtRaw);
    const safeStartAt = Number.isNaN(startAt.getTime()) ? new Date() : startAt;
    const safeEndAt = Number.isNaN(endAt.getTime())
      ? new Date(safeStartAt.getTime() + 86400000)
      : endAt;
    const doorstep = params.doorstep === "1";
    const vehicleKind =
      params.vehicleKind === "bike" || params.vehicleKind === "car"
        ? params.vehicleKind
        : undefined;
    return {
      location,
      startAt: safeStartAt,
      endAt: safeEndAt,
      doorstep,
      vehicleKind,
    };
  }, [
    params.doorstep,
    params.endAt,
    params.location,
    params.startAt,
    params.vehicleKind,
  ]);

  return <SelfDriveResultsScreen initial={initial} />;
}
