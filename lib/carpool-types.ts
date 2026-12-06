export type CarpoolTripOffer = {
  id: string;
  driverName: string;
  initials: string;
  rating: number;
  reviewCount: number;
  verified: boolean;
  departureAt: string;
  arrivalAt: string;
  journeyMinutes: number;
  distanceKm: number;
  pickupLabel: string;
  dropLabel: string;
  seatsOffered: number;
  seatsBooked: number;
  pricePerSeat: number;
  currency: string;
  vehicleModel: string;
  vehicleColor: string;
  plateMasked: string;
};

export const CARPOOL_FILTER_IDS = ["verified", "best_price", "morning"] as const;
export type CarpoolFilterId = (typeof CARPOOL_FILTER_IDS)[number];

export const CARPOOL_FILTER_LABELS: Record<CarpoolFilterId, string> = {
  verified: "Verified",
  best_price: "Under ₹500",
  morning: "Before 9 AM",
};

export function filterCarpoolTrips(
  trips: CarpoolTripOffer[],
  active: Set<CarpoolFilterId>,
): CarpoolTripOffer[] {
  return trips.filter((t) => {
    if (active.has("verified") && !t.verified) return false;
    if (active.has("best_price") && t.pricePerSeat >= 500) return false;
    if (active.has("morning")) {
      const h = new Date(t.departureAt).getHours();
      if (h >= 9) return false;
    }
    return true;
  });
}

function driverInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0].slice(0, 1)}${parts[1].slice(0, 1)}`.toUpperCase();
}

export function mapCarpoolRowFromConvex(row: {
  id: string;
  from: string;
  to: string;
  departureAt: string;
  arrivalAt: string;
  seatsAvailable: number;
  seatsTotal: number;
  pricePerSeat: number;
  vehicleLabel: string;
  hostName: string;
  hostRating: number;
  hostTripsCompleted: number;
  verified: boolean;
}): CarpoolTripOffer {
  const dep = new Date(row.departureAt);
  const arr = new Date(row.arrivalAt);
  const journeyMinutes = Math.max(
    0,
    Math.round((arr.getTime() - dep.getTime()) / 60_000),
  );

  return {
    id: row.id,
    driverName: row.hostName,
    initials: driverInitials(row.hostName),
    rating: row.hostRating,
    reviewCount: row.hostTripsCompleted,
    verified: row.verified,
    departureAt: row.departureAt,
    arrivalAt: row.arrivalAt,
    journeyMinutes,
    distanceKm: 0,
    pickupLabel: row.from,
    dropLabel: row.to,
    seatsOffered: row.seatsTotal,
    seatsBooked: row.seatsTotal - row.seatsAvailable,
    pricePerSeat: row.pricePerSeat,
    currency: "₹",
    vehicleModel: row.vehicleLabel,
    vehicleColor: "",
    plateMasked: "",
  };
}
