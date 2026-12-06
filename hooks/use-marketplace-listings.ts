import { useQuery } from "convex/react";
import { anyApi } from "convex/server";
import { useMemo } from "react";

import type { MarketplaceVehicle } from "@/lib/marketplace-vehicle";

type ListArgs = {
  vehicleKind?: "bike" | "car";
  userLatitude?: number;
  userLongitude?: number;
};

export function useMarketplaceListings(args: ListArgs = {}) {
  const listings = useQuery(anyApi.marketplace.listAvailable, {
    vehicleKind: args.vehicleKind,
    userLatitude: args.userLatitude,
    userLongitude: args.userLongitude,
  });

  const vehicles = useMemo(
    () => (listings ?? []) as MarketplaceVehicle[],
    [listings],
  );

  return {
    vehicles,
    isLoading: listings === undefined,
  };
}

/** @deprecated Use `useMarketplaceListings` */
export function useSelfDriveListings(args: ListArgs = {}) {
  const { vehicles, isLoading } = useMarketplaceListings(args);
  return { cars: vehicles, isLoading, source: "convex" as const };
}
