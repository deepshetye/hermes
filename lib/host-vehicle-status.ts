import { lightColors as c } from '@/constants/theme';

export type VehicleListStatus = "pending" | "available" | "rented" | "repair";

export type CardAvailabilityStatus =
  | "pending"
  | "available"
  | "unavailable"
  | "ongoing";

export type VehicleFilterKey =
  | "all"
  | "pending"
  | "available"
  | "ongoing"
  | "unavailable";

export const VEHICLE_FILTER_OPTIONS: { key: VehicleFilterKey; label: string }[] =
  [
    { key: "all", label: "All" },
    { key: "pending", label: "Pending" },
    { key: "available", label: "Available" },
    { key: "ongoing", label: "Ongoing" },
    { key: "unavailable", label: "Unavailable" },
  ];

export const AVAILABILITY_BADGE: Record<
  CardAvailabilityStatus,
  { label: string; bg: string; text: string }
> = {
  pending: {
    label: "Setup incomplete",
    bg: c.status.warningBg,
    text: c.status.warningText,
  },
  available: {
    label: "Available",
    bg: c.status.successBg,
    text: c.status.successText,
  },
  unavailable: {
    label: "Unavailable",
    bg: c.status.errorBg,
    text: c.status.errorText,
  },
  ongoing: {
    label: "Ongoing ride",
    bg: c.brand.accentLight,
    text: c.brand.accentDark,
  },
};

export function getCardAvailabilityStatus(
  item: {
    status: VehicleListStatus;
    availableForBooking?: boolean;
  },
  hasOngoingBooking: boolean,
): CardAvailabilityStatus {
  if (item.status === "pending") return "pending";
  if (hasOngoingBooking) return "ongoing";
  if (item.status === "available" && item.availableForBooking !== false) {
    return "available";
  }
  return "unavailable";
}

export function matchesVehicleFilter(
  item: {
    status: VehicleListStatus;
    availableForBooking?: boolean;
  },
  hasOngoingBooking: boolean,
  filter: VehicleFilterKey,
): boolean {
  if (filter === "all") return true;
  const status = getCardAvailabilityStatus(item, hasOngoingBooking);
  if (filter === "pending") return status === "pending";
  if (filter === "available") return status === "available";
  if (filter === "ongoing") return status === "ongoing";
  if (filter === "unavailable") return status === "unavailable";
  return true;
}
