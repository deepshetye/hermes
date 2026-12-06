import { lightColors as c } from '@/constants/theme';
import type MaterialIcons from "@expo/vector-icons/MaterialIcons";
import type { ComponentProps } from "react";

export type TripKind = "rental" | "carpool" | "taxi" | "bike";

export type PastTripStatus = "completed" | "cancelled";

export type FeaturedBookingStatus = "ONGOING" | "CONFIRMED" | "REQUESTED";

export type FeaturedTripRecord = {
  id: string;
  vehicleName: string;
  vehicleKind: "car" | "bike";
  imageUrl: string;
  locationLabel: string;
  startAt: Date;
  endAt: Date;
  priceInr: number;
  bookingStatus: FeaturedBookingStatus;
  vehicleIcon: ComponentProps<typeof MaterialIcons>["name"];
};

export type PastTripRecord = {
  id: string;
  kind: TripKind;
  title: string;
  date: Date;
  priceInr: number;
  status: PastTripStatus;
  vehicleIcon: ComponentProps<typeof MaterialIcons>["name"];
};

export type TripsFeed = {
  featured: FeaturedTripRecord | null;
  past: PastTripRecord[];
};

export function formatTripDateTime(date: Date) {
  const day = date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
  });
  const time = date.toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  return `${day} • ${time}`;
}

function formatTripDateTimeFull(date: Date) {
  const day = date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
  });
  const time = date.toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  return `${day}, ${time}`;
}

export function formatFeaturedDuration(startAt: Date, endAt: Date) {
  return `${formatTripDateTimeFull(startAt)} – ${formatTripDateTimeFull(endAt)}`;
}

export function formatTripPrice(amount: number) {
  return `₹${amount.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export type FeaturedStatusColors = {
  text: string;
  background: string;
};

export function featuredBookingStatusColors(
  status: FeaturedBookingStatus,
): FeaturedStatusColors {
  switch (status) {
    case "ONGOING":
      return {
        text: c.brand.primaryDark,
        background: c.status.successBg,
      };
    case "CONFIRMED":
      return {
        text: c.trip.confirmed.text,
        background: c.trip.confirmed.bg,
      };
    case "REQUESTED":
      return {
        text: c.trip.requested.text,
        background: c.trip.requested.bg,
      };
  }
}

export function pastTripStatusLabel(status: PastTripStatus) {
  switch (status) {
    case "completed":
      return "Completed";
    case "cancelled":
      return "Cancelled";
  }
}

export function pastTripMetaLine(trip: PastTripRecord) {
  const price = formatTripPrice(trip.priceInr);
  if (trip.status === "completed") {
    return price;
  }
  return `${price} • ${pastTripStatusLabel(trip.status)}`;
}

export function mapTripsFeedFromConvex(raw: {
  featured: {
    id: string;
    vehicleName: string;
    vehicleKind: "car" | "bike";
    imageUrl: string;
    locationLabel: string;
    startAt: number;
    endAt: number;
    priceInr: number;
    bookingStatus: FeaturedBookingStatus;
    vehicleIcon: ComponentProps<typeof MaterialIcons>["name"];
  } | null;
  past: Array<{
    id: string;
    kind: TripKind;
    title: string;
    date: number;
    priceInr: number;
    status: PastTripStatus;
    vehicleIcon: ComponentProps<typeof MaterialIcons>["name"];
  }>;
}): TripsFeed {
  return {
    featured: raw.featured
      ? {
          ...raw.featured,
          startAt: new Date(raw.featured.startAt),
          endAt: new Date(raw.featured.endAt),
        }
      : null,
    past: raw.past.map((trip) => ({
      ...trip,
      date: new Date(trip.date),
    })),
  };
}
