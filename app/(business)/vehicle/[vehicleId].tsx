import { useLocalSearchParams } from "expo-router";

import { HostVehicleDetailScreen } from "@/components/business-owner/host-vehicle-detail-screen";

export default function HostVehicleDetailRoute() {
  const params = useLocalSearchParams<{ vehicleId?: string }>();
  const vehicleId = typeof params.vehicleId === "string" ? params.vehicleId : "";

  if (!vehicleId) return null;

  return <HostVehicleDetailScreen vehicleId={vehicleId} />;
}
