import { StatusBar } from "expo-status-bar";

import { HostVehiclesScreen } from "@/components/rentalhost/host-vehicles-screen";

export default function HostVehiclesRoute() {
  return (
    <>
      <StatusBar style="dark" />
      <HostVehiclesScreen />
    </>
  );
}
