import { StatusBar } from "expo-status-bar";

import { BusinessListingsScreen } from "@/components/business-owner/business-listings-screen";

export default function BusinessListingsRoute() {
  return (
    <>
      <StatusBar style="dark" />
      <BusinessListingsScreen />
    </>
  );
}
