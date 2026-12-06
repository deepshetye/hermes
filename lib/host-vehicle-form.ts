import {
  createEmptyVehiclePhotos,
  MAX_VEHICLE_PHOTOS,
} from "@/components/business-owner/vehicle-photo-slots";
import {
  createInitialBookingOffers,
  hydrateBookingOffersFromDetails,
  type BookingOffersState,
  type StoredBookingOffer,
} from "@/components/business-owner/booking-config";
import type { VehicleAdditionalSettings } from "@/components/business-owner/vehicle-additional-settings-step";
import type { BranchLocationValue } from "@/components/business-owner/branch-location-map-picker";
import type {
  BikeVehicleTypeId,
  CarBodyTypeId,
} from "@/constants/vehicle-taxonomy";

type VehicleKind = "bike" | "car";

export type HostVehicleEditRecord = {
  _id: string;
  title: string;
  registration: string;
  status: "pending" | "available" | "rented" | "repair";
  details?: HostVehicleEditDetails | null;
};

export type HostVehicleEditDetails = {
  vehicleKind?: VehicleKind;
  bikeVehicleType?: BikeVehicleTypeId;
  bikeFuelType?: "petrol" | "electric";
  bikeTransmission?: "geared" | "non_geared";
  carBodyType?: CarBodyTypeId;
  carFuelType?: "petrol" | "diesel" | "cng" | "electric";
  carTransmission?: "manual" | "automatic";
  seatingCapacity?: number;
  modelVariant?: string;
  year?: number;
  engineCc?: number;
  branchAddress?: string;
  branchLatitude?: number;
  branchLongitude?: number;
  maintenanceEnabled?: boolean;
  maintenanceIntervalKm?: number;
  currentOdometerKm?: number;
  imageUrls?: string[];
  imageStorageIds?: string[];
  rcStorageId?: string;
  insuranceStorageId?: string;
  availableForBooking?: boolean;
  fastagIncluded?: boolean;
  deliveryAvailable?: boolean;
  deliveryChargePerKm?: number;
  securityDeposit?: number;
  draftStepIndex?: number;
  draftStepId?: string;
  bookingOffers?: StoredBookingOffer[];
  dailyRate?: number;
  hourlyRate?: number;
  weeklyRate?: number;
  monthlyRate?: number;
  dailyLimitKm?: number;
  hourlyLimitKm?: number;
  weeklyLimitKm?: number;
  monthlyLimitKm?: number;
  extraKmRate?: number;
  hourlyBookingsEnabled?: boolean;
  weekendRateDay?: number;
  weeklyMonthlyDeals?: boolean;
};

export type HydratedVehicleFormState = {
  vehicleId: string;
  stepIndex: number;
  vehicleKind: VehicleKind | null;
  bikeName: string;
  modelVariant: string;
  registration: string;
  year: string;
  engineCc: string;
  bikeVehicleType: BikeVehicleTypeId | null;
  bikeFuelType: "petrol" | "electric" | null;
  bikeTransmission: "geared" | "non_geared" | null;
  carBodyType: CarBodyTypeId | null;
  carFuelType: "petrol" | "diesel" | "cng" | "electric" | null;
  carTransmission: "manual" | "automatic" | null;
  seatingCapacity: string;
  bookingOffers: BookingOffersState;
  vehiclePhotos: (string | null)[];
  imageStorageIds: (string | null)[];
  additionalSettings: VehicleAdditionalSettings;
  branchLocation: BranchLocationValue | null;
  maintenanceEnabled: boolean;
  maintenanceIntervalKm: string;
  currentOdometerKm: string;
};

function hydratePhotoSlots(imageUrls: string[] | undefined): {
  photos: (string | null)[];
  storageIds: (string | null)[];
} {
  const photos = createEmptyVehiclePhotos();
  const storageIds = createEmptyVehiclePhotos();
  const urls = imageUrls ?? [];
  for (let i = 0; i < Math.min(urls.length, MAX_VEHICLE_PHOTOS); i++) {
    photos[i] = urls[i] ?? null;
  }
  return { photos, storageIds };
}

function str(n: number | undefined): string {
  return n != null ? String(n) : "";
}

export function hydrateVehicleForm(
  record: HostVehicleEditRecord,
): HydratedVehicleFormState {
  const d = record.details ?? {};
  const { photos, storageIds } = hydratePhotoSlots(d.imageUrls);
  const ids = d.imageStorageIds ?? [];
  for (let i = 0; i < Math.min(ids.length, MAX_VEHICLE_PHOTOS); i++) {
    storageIds[i] = ids[i] ?? null;
  }

  const registration =
    record.registration === "DRAFT" ? "" : record.registration;
  const title =
    record.title === "Untitled vehicle" ? "" : record.title;

  return {
    vehicleId: record._id,
    stepIndex: d.draftStepIndex ?? 0,
    vehicleKind: d.vehicleKind ?? null,
    bikeName: title,
    modelVariant: d.modelVariant ?? "",
    registration,
    year: str(d.year),
    engineCc: str(d.engineCc),
    bikeVehicleType: d.bikeVehicleType ?? null,
    bikeFuelType: d.bikeFuelType ?? null,
    bikeTransmission: d.bikeTransmission ?? null,
    carBodyType: (d.carBodyType as CarBodyTypeId | undefined) ?? null,
    carFuelType: d.carFuelType ?? null,
    carTransmission: d.carTransmission ?? null,
    seatingCapacity: str(d.seatingCapacity),
    bookingOffers: hydrateBookingOffersFromDetails(d),
    vehiclePhotos: photos,
    imageStorageIds: storageIds,
    additionalSettings: {
      fastagIncluded: d.fastagIncluded ?? false,
      doorstepDeliveryEnabled: d.deliveryAvailable ?? false,
      deliveryChargePerKm: str(d.deliveryChargePerKm),
      securityDeposit: str(d.securityDeposit),
    },
    branchLocation:
      d.branchLatitude != null &&
      d.branchLongitude != null &&
      d.branchAddress
        ? {
            latitude: d.branchLatitude,
            longitude: d.branchLongitude,
            address: d.branchAddress,
          }
        : null,
    maintenanceEnabled: d.maintenanceEnabled ?? false,
    maintenanceIntervalKm: str(d.maintenanceIntervalKm),
    currentOdometerKm: str(d.currentOdometerKm),
  };
}
