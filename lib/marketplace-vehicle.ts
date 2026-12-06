import type { StoredBookingOffer } from "@/components/business-owner/booking-config";
import {
  BIKE_VEHICLE_TYPE_OPTIONS,
  CAR_BODY_TYPE_OPTIONS,
} from "@/constants/vehicle-taxonomy";

export type MarketplaceSlabPackage = {
  hours: number;
  price: number;
  weekendPrice?: number;
  includedKm?: number;
};

/** Public marketplace listing — sourced from `hostVehicles` + owner profile. */
export type MarketplaceVehicle = {
  id: string;
  title: string;
  imageUrls: string[];
  category: "Bike" | "Scooty" | "Car";
  type:
    | "Bike"
    | "Scooty"
    | "Hatchback"
    | "SUV"
    | "Compact SUV"
    | "Coupe"
    | "Sedan"
    | "MUV"
    | "Compact Sedan";
  fuel: "Petrol" | "Diesel" | "Electric" | "CNG";
  transmission: "Manual" | "Automatic";
  seats: number;
  engineCc?: number;
  ownerName: string;
  ownerVerified: boolean;
  ownerTripsCompleted: number;
  acceptanceRate: number;
  avgResponseMinutes: number;
  cancellationRate: number;
  rating: number;
  reviewCount: number;
  distanceKm: number;
  locationLabel: string;
  pricePerDay: number;
  securityDeposit: number;
  freeKmPerDay: number;
  extraKmRate: number;
  bookingOffers?: StoredBookingOffer[];
  slabPackages?: MarketplaceSlabPackage[];
  year: number;
  fastagIncluded: boolean;
  deliveryAvailable: boolean;
  deliveryChargePerKm?: number;
  features: string[];
  ownerUserId: string;
};

export type HostVehicleDoc = {
  _id: string;
  title: string;
  registration: string;
  status: "available" | "rented" | "repair";
  ownerUserId: string;
  details?: HostVehicleDetails | null;
  createdAt: number;
  updatedAt: number;
};

export type HostVehicleDetails = {
  vehicleKind?: "bike" | "car";
  bikeFuelType?: "petrol" | "electric";
  bikeTransmission?: "geared" | "non_geared";
  bikeVehicleType?: "scooty" | "bike";
  carFuelType?: "petrol" | "diesel" | "cng" | "electric";
  carTransmission?: "manual" | "automatic";
  carBodyType?: string;
  seatingCapacity?: number;
  modelVariant?: string;
  year?: number;
  engineCc?: number;
  dailyRate?: number;
  extraKmRate?: number;
  dailyLimitKm?: number;
  branchLabel?: string;
  branchAddress?: string;
  branchLatitude?: number;
  branchLongitude?: number;
  availableForBooking?: boolean;
  bookingOffers?: StoredBookingOffer[];
  slabPackages?: MarketplaceSlabPackage[];
  imageUrls?: string[];
  imageStorageIds?: string[];
  fastagIncluded?: boolean;
  deliveryAvailable?: boolean;
  deliveryChargePerKm?: number;
  securityDeposit?: number;
  features?: string[];
};

export type OwnerProfile = {
  firstName: string;
  lastName: string;
};

export type HostStats = {
  tripsCompleted: number;
  acceptanceRate: number;
  avgResponseMinutes: number;
  cancellationRate: number;
};

function labelFromId<T extends string>(
  options: readonly { id: T; label: string }[],
  id: string | undefined,
): string | undefined {
  if (!id) return undefined;
  return options.find((o) => o.id === id)?.label;
}

function titleCaseFuel(id: string | undefined): MarketplaceVehicle["fuel"] {
  if (!id) return "Petrol";
  const map: Record<string, MarketplaceVehicle["fuel"]> = {
    petrol: "Petrol",
    diesel: "Diesel",
    electric: "Electric",
    cng: "CNG",
  };
  return map[id] ?? "Petrol";
}

function mapTransmission(
  details: HostVehicleDetails | null | undefined,
): MarketplaceVehicle["transmission"] {
  if (details?.vehicleKind === "bike") {
    return details.bikeTransmission === "non_geared" ? "Automatic" : "Manual";
  }
  return details?.carTransmission === "automatic" ? "Automatic" : "Manual";
}

function mapCategory(
  details: HostVehicleDetails | null | undefined,
): MarketplaceVehicle["category"] {
  if (details?.vehicleKind === "car") return "Car";
  if (details?.bikeVehicleType === "scooty") return "Scooty";
  return "Bike";
}

function mapBodyType(
  details: HostVehicleDetails | null | undefined,
): MarketplaceVehicle["type"] {
  if (details?.vehicleKind === "bike") {
    return details.bikeVehicleType === "scooty" ? "Scooty" : "Bike";
  }
  const label = labelFromId(CAR_BODY_TYPE_OPTIONS, details?.carBodyType);
  return (label ?? "Sedan") as MarketplaceVehicle["type"];
}

function dailyOffer(
  details: HostVehicleDetails | null | undefined,
): StoredBookingOffer | undefined {
  return details?.bookingOffers?.find((o) => o.type === "daily");
}

function resolvePricePerDay(details: HostVehicleDetails | null | undefined): number {
  const offer = dailyOffer(details);
  if (offer?.unitPrice != null && offer.unitPrice > 0) return offer.unitPrice;
  if (details?.dailyRate != null && details.dailyRate > 0) return details.dailyRate;
  const hourly = details?.bookingOffers?.find((o) => o.type === "hourly");
  if (hourly?.unitPrice != null && hourly.unitPrice > 0) {
    return hourly.unitPrice * 8;
  }
  return 0;
}

function resolveFreeKm(details: HostVehicleDetails | null | undefined): number {
  const offer = dailyOffer(details);
  if (offer?.unlimitedKm) return 9999;
  if (offer?.includedKm != null) return offer.includedKm;
  return details?.dailyLimitKm ?? 0;
}

function resolveExtraKmRate(details: HostVehicleDetails | null | undefined): number {
  const offer = dailyOffer(details);
  if (offer?.extraKmRate != null) return offer.extraKmRate;
  return details?.extraKmRate ?? 0;
}

export function haversineKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function hostVehicleToMarketplaceVehicle(
  vehicle: HostVehicleDoc,
  owner: OwnerProfile,
  stats: HostStats,
  options?: { userLatitude?: number; userLongitude?: number },
): MarketplaceVehicle | null {
  const d = vehicle.details;
  if (vehicle.status !== "available") return null;
  if (d?.availableForBooking === false) return null;

  const pricePerDay = resolvePricePerDay(d);
  if (pricePerDay <= 0) return null;
  if (!d?.imageUrls?.length) return null;

  const title = [vehicle.title, d.modelVariant?.trim()]
    .filter(Boolean)
    .join(" ");

  let distanceKm = 0;
  if (
    options?.userLatitude != null &&
    options?.userLongitude != null &&
    d.branchLatitude != null &&
    d.branchLongitude != null
  ) {
    distanceKm = haversineKm(
      options.userLatitude,
      options.userLongitude,
      d.branchLatitude,
      d.branchLongitude,
    );
  }

  return {
    id: vehicle._id,
    title,
    imageUrls: d.imageUrls,
    category: mapCategory(d),
    type: mapBodyType(d),
    fuel: titleCaseFuel(d.vehicleKind === "car" ? d.carFuelType : d.bikeFuelType),
    transmission: mapTransmission(d),
    seats: d.seatingCapacity ?? (d.vehicleKind === "car" ? 5 : 2),
    engineCc: d.engineCc,
    ownerName: `${owner.firstName} ${owner.lastName}`.trim() || "Host",
    ownerVerified: false,
    ownerTripsCompleted: stats.tripsCompleted,
    acceptanceRate: stats.acceptanceRate,
    avgResponseMinutes: stats.avgResponseMinutes,
    cancellationRate: stats.cancellationRate,
    rating: 0,
    reviewCount: 0,
    distanceKm: Math.round(distanceKm * 10) / 10,
    locationLabel: d.branchAddress?.trim() || d.branchLabel?.trim() || "Pickup location",
    pricePerDay,
    securityDeposit: d.securityDeposit ?? 0,
    freeKmPerDay: resolveFreeKm(d),
    extraKmRate: resolveExtraKmRate(d),
    bookingOffers: d.bookingOffers,
    slabPackages: d.slabPackages,
    year: d.year ?? new Date().getFullYear(),
    fastagIncluded: d.fastagIncluded ?? false,
    deliveryAvailable: d.deliveryAvailable ?? false,
    deliveryChargePerKm: d.deliveryChargePerKm,
    features: d.features ?? [],
    ownerUserId: vehicle.ownerUserId,
  };
}

export function marketplaceVehicleSubtitle(vehicle: MarketplaceVehicle): string {
  const parts = [String(vehicle.year), vehicle.type, vehicle.fuel, vehicle.transmission];
  if (vehicle.category === "Car") {
    parts.push(`${vehicle.seats} seater`);
  } else if (vehicle.engineCc != null && vehicle.engineCc > 0) {
    parts.push(`${vehicle.engineCc} cc`);
  }
  return parts.join(" · ");
}
