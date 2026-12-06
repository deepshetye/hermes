import {
  BOOKING_TYPE_CATALOG,
  type BookingTypeId,
  type StoredBookingOffer,
} from "@/components/business-owner/booking-config";
import type {
  MarketplaceSlabPackage,
  MarketplaceVehicle,
} from "@/lib/marketplace-vehicle";

export type PricingTierDisplay = {
  id: string;
  icon: (typeof BOOKING_TYPE_CATALOG)[number]["icon"];
  label: string;
  price: string;
  priceUnit: string;
  durationHint: string;
  kmPolicy: string;
  note?: string;
};

export type SlabPackageDisplay = {
  id: string;
  durationLabel: string;
  price: string;
  kmPolicy?: string;
  weekendNote?: string;
};

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

function metaFor(type: BookingTypeId) {
  return BOOKING_TYPE_CATALOG.find((m) => m.id === type)!;
}

function kmUnitSuffix(unitShort: string): string {
  if (unitShort === "hr") return "/hr";
  if (unitShort === "day") return "/day";
  if (unitShort === "wk") return "/week";
  return "/month";
}

function formatKmPolicy(
  offer: StoredBookingOffer,
  unitShort: string,
): string {
  if (offer.unlimitedKm) return "Unlimited km";
  const parts: string[] = [];
  if (offer.includedKm != null && offer.includedKm > 0) {
    parts.push(
      `${offer.includedKm.toLocaleString("en-IN")} km${kmUnitSuffix(unitShort)} included`,
    );
  }
  if (offer.extraKmRate != null) {
    parts.push(`${formatInr(offer.extraKmRate)}/extra km`);
  }
  return parts.length > 0 ? parts.join(" · ") : "Km limits apply";
}

function formatDurationHint(
  offer: StoredBookingOffer,
  unitLabel: string,
): string {
  if (offer.min != null && offer.max != null) {
    if (offer.min === offer.max) {
      return `Book ${offer.min} ${unitLabel}`;
    }
    return `Book ${offer.min}–${offer.max} ${unitLabel}`;
  }
  if (offer.min != null) return `From ${offer.min} ${unitLabel}`;
  return `Flexible ${unitLabel}`;
}

export function resolveBookingOffers(
  car: MarketplaceVehicle,
): StoredBookingOffer[] {
  if (car.bookingOffers?.length) return car.bookingOffers;
  return [
    {
      type: "daily",
      min: 1,
      max: 30,
      unitPrice: car.pricePerDay,
      unlimitedKm: false,
      includedKm: car.freeKmPerDay,
      extraKmRate: car.extraKmRate,
    },
  ];
}

export function buildPricingTiers(car: MarketplaceVehicle): PricingTierDisplay[] {
  const order: BookingTypeId[] = ["daily", "hourly", "weekly", "monthly"];

  return resolveBookingOffers(car)
    .slice()
    .sort(
      (a, b) => order.indexOf(a.type) - order.indexOf(b.type),
    )
    .filter((offer) => offer.unitPrice != null && offer.unitPrice > 0)
    .map((offer) => {
      const meta = metaFor(offer.type);
      const unitPrice = offer.unitPrice!;

      return {
        id: offer.type,
        icon: meta.icon,
        label: meta.label,
        price: formatInr(unitPrice),
        priceUnit: `/${meta.unitShort}`,
        durationHint: formatDurationHint(offer, meta.unitLabel),
        kmPolicy: formatKmPolicy(offer, meta.unitShort),
        note:
          offer.type === "daily" &&
          offer.weekendUnitPrice != null &&
          offer.weekendUnitPrice > 0
            ? `Weekends ${formatInr(offer.weekendUnitPrice)}/day`
            : undefined,
      };
    });
}

export function buildSlabPackageRows(
  packages: MarketplaceSlabPackage[] | undefined,
): SlabPackageDisplay[] {
  if (!packages?.length) return [];

  return [...packages]
    .sort((a, b) => a.hours - b.hours)
    .map((pkg) => ({
      id: `${pkg.hours}h`,
      durationLabel: `${pkg.hours} hour${pkg.hours === 1 ? "" : "s"}`,
      price: formatInr(pkg.price),
      kmPolicy:
        pkg.includedKm != null && pkg.includedKm > 0
          ? `${pkg.includedKm.toLocaleString("en-IN")} km included`
          : undefined,
      weekendNote:
        pkg.weekendPrice != null && pkg.weekendPrice > 0
          ? `Weekends ${formatInr(pkg.weekendPrice)}`
          : undefined,
    }));
}
