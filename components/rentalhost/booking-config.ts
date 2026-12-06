import type { MaterialIcons } from "@expo/vector-icons";

/** Canonical booking methods a host can enable (multi-select). */
export type BookingTypeId = "daily" | "hourly" | "weekly" | "monthly";

export type BookingTypeMeta = {
  id: BookingTypeId;
  label: string;
  subtitle: string;
  icon: keyof typeof MaterialIcons.glyphMap;
  unitLabel: string;
  unitShort: string;
  defaultMin: number;
  defaultMax: number;
  minLimit: number;
  maxLimit: number;
  priceLabel: string;
  pricePlaceholder: string;
  includedKmLabel: string;
  includedKmPlaceholder: string;
  defaultIncludedKm: string;
};

export const BOOKING_TYPE_CATALOG: BookingTypeMeta[] = [
  {
    id: "daily",
    label: "Daily rental",
    subtitle: "Customers pay per calendar day",
    icon: "today",
    unitLabel: "days",
    unitShort: "day",
    defaultMin: 1,
    defaultMax: 30,
    minLimit: 1,
    maxLimit: 90,
    priceLabel: "Price per day (₹)",
    pricePlaceholder: "e.g. 800",
    includedKmLabel: "Included km per day",
    includedKmPlaceholder: "e.g. 100",
    defaultIncludedKm: "100",
  },
  {
    id: "hourly",
    label: "Hourly rental",
    subtitle: "Short trips billed by the hour",
    icon: "schedule",
    unitLabel: "hours",
    unitShort: "hr",
    defaultMin: 1,
    defaultMax: 12,
    minLimit: 1,
    maxLimit: 24,
    priceLabel: "Price per hour (₹)",
    pricePlaceholder: "e.g. 120",
    includedKmLabel: "Included km per hour",
    includedKmPlaceholder: "e.g. 20",
    defaultIncludedKm: "20",
  },
  {
    id: "weekly",
    label: "Weekly rental",
    subtitle: "Discounted rate for week-long bookings",
    icon: "date-range",
    unitLabel: "weeks",
    unitShort: "wk",
    defaultMin: 1,
    defaultMax: 4,
    minLimit: 1,
    maxLimit: 12,
    priceLabel: "Price per week (₹)",
    pricePlaceholder: "e.g. 4200",
    includedKmLabel: "Included km per week",
    includedKmPlaceholder: "e.g. 600",
    defaultIncludedKm: "600",
  },
  {
    id: "monthly",
    label: "Monthly rental",
    subtitle: "Long-stay monthly pricing",
    icon: "calendar-month",
    unitLabel: "months",
    unitShort: "mo",
    defaultMin: 1,
    defaultMax: 6,
    minLimit: 1,
    maxLimit: 24,
    priceLabel: "Price per month (₹)",
    pricePlaceholder: "e.g. 16000",
    includedKmLabel: "Included km per month",
    includedKmPlaceholder: "e.g. 2000",
    defaultIncludedKm: "2000",
  },
];

export type BookingOfferDraft = {
  enabled: boolean;
  min: string;
  max: string;
  unitPrice: string;
  weekendUnitPrice: string;
  unlimitedKm: boolean;
  includedKm: string;
  extraKmPrice: string;
};

export type BookingOffersState = Record<BookingTypeId, BookingOfferDraft>;

export function createDefaultOffer(type: BookingTypeId): BookingOfferDraft {
  const meta = BOOKING_TYPE_CATALOG.find((m) => m.id === type)!;
  return {
    enabled: false,
    min: String(meta.defaultMin),
    max: String(meta.defaultMax),
    unitPrice: "",
    weekendUnitPrice: "",
    unlimitedKm: false,
    includedKm: meta.defaultIncludedKm,
    extraKmPrice: "",
  };
}

export function createInitialBookingOffers(): BookingOffersState {
  return Object.fromEntries(
    BOOKING_TYPE_CATALOG.map((m) => [m.id, createDefaultOffer(m.id)]),
  ) as BookingOffersState;
}

function numToStr(n: number | undefined): string {
  return n != null ? String(n) : "";
}

/** Restores booking step UI state from stored Convex vehicle details. */
export function hydrateBookingOffersFromDetails(
  details:
    | {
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
      }
    | null
    | undefined,
): BookingOffersState {
  const state = createInitialBookingOffers();
  if (!details) return state;

  if (details.bookingOffers?.length) {
    for (const offer of details.bookingOffers) {
      const slot = state[offer.type];
      slot.enabled = true;
      slot.min = numToStr(offer.min);
      slot.max = numToStr(offer.max);
      slot.unitPrice = numToStr(offer.unitPrice);
      slot.weekendUnitPrice = numToStr(offer.weekendUnitPrice);
      slot.unlimitedKm = offer.unlimitedKm ?? false;
      slot.includedKm = numToStr(offer.includedKm);
      slot.extraKmPrice = numToStr(offer.extraKmRate);
    }
    return state;
  }

  if (details.dailyRate != null) {
    state.daily.enabled = true;
    state.daily.unitPrice = String(details.dailyRate);
    if (details.dailyLimitKm != null) {
      state.daily.includedKm = String(details.dailyLimitKm);
    }
    if (details.weekendRateDay != null) {
      state.daily.weekendUnitPrice = String(details.weekendRateDay);
    }
    if (details.extraKmRate != null) {
      state.daily.extraKmPrice = String(details.extraKmRate);
    }
  }
  if (details.hourlyBookingsEnabled || details.hourlyRate != null) {
    state.hourly.enabled = true;
    if (details.hourlyRate != null) {
      state.hourly.unitPrice = String(details.hourlyRate);
    }
    if (details.hourlyLimitKm != null) {
      state.hourly.includedKm = String(details.hourlyLimitKm);
    }
  }
  if (details.weeklyMonthlyDeals || details.weeklyRate != null) {
    state.weekly.enabled = true;
    if (details.weeklyRate != null) {
      state.weekly.unitPrice = String(details.weeklyRate);
    }
    if (details.weeklyLimitKm != null) {
      state.weekly.includedKm = String(details.weeklyLimitKm);
    }
  }
  if (details.monthlyRate != null) {
    state.monthly.enabled = true;
    state.monthly.unitPrice = String(details.monthlyRate);
    if (details.monthlyLimitKm != null) {
      state.monthly.includedKm = String(details.monthlyLimitKm);
    }
  }

  return state;
}

function parseNum(s: string): number | undefined {
  const t = s.trim();
  if (!t) return undefined;
  const n = Number(t);
  return Number.isFinite(n) ? n : undefined;
}

export function enabledTypes(state: BookingOffersState): BookingTypeId[] {
  return BOOKING_TYPE_CATALOG.filter((m) => state[m.id].enabled).map(
    (m) => m.id,
  );
}

function validateKmForOffer(
  o: BookingOfferDraft,
  meta: BookingTypeMeta,
): BookingValidationResult | null {
  if (!o.unlimitedKm) {
    const inc = parseNum(o.includedKm);
    if (inc == null || inc <= 0) {
      return {
        ok: false,
        title: meta.label,
        message: `Enter ${meta.includedKmLabel.toLowerCase()}, or turn on unlimited km.`,
      };
    }
    const extra = parseNum(o.extraKmPrice);
    if (extra == null || extra < 0) {
      return {
        ok: false,
        title: meta.label,
        message: "Enter extra charge per km (use 0 if none).",
      };
    }
  }
  return null;
}

export type BookingValidationResult =
  | { ok: true }
  | { ok: false; title: string; message: string };

export function validateBookingOffers(
  state: BookingOffersState,
): BookingValidationResult {
  const types = enabledTypes(state);
  if (types.length === 0) {
    return {
      ok: false,
      title: "Booking options",
      message: "Turn on at least one way customers can book this vehicle.",
    };
  }

  for (const type of types) {
    const meta = BOOKING_TYPE_CATALOG.find((m) => m.id === type)!;
    const o = state[type];

    const min = parseNum(o.min);
    const max = parseNum(o.max);
    const price = parseNum(o.unitPrice);
    if (min == null || min < meta.minLimit) {
      return {
        ok: false,
        title: meta.label,
        message: `Set a minimum booking length (at least ${meta.minLimit} ${meta.unitLabel}).`,
      };
    }
    if (max == null || max < min) {
      return {
        ok: false,
        title: meta.label,
        message: "Maximum must be greater than or equal to minimum.",
      };
    }
    if (price == null || price <= 0) {
      return {
        ok: false,
        title: meta.label,
        message: meta.priceLabel,
      };
    }

    const kmErr = validateKmForOffer(o, meta);
    if (kmErr) return kmErr;
  }

  return { ok: true };
}

export type StoredBookingOffer = {
  type: BookingTypeId;
  min?: number;
  max?: number;
  unitPrice?: number;
  weekendUnitPrice?: number;
  unlimitedKm?: boolean;
  includedKm?: number;
  extraKmRate?: number;
};

function legacyExtraKmRate(state: BookingOffersState): number | undefined {
  for (const type of BOOKING_TYPE_CATALOG) {
    if (!state[type.id].enabled) continue;
    const extra = parseNum(state[type.id].extraKmPrice);
    if (extra != null) return extra;
  }
  return undefined;
}

/** Maps flexible booking config into Convex details (new + legacy fields). */
export function bookingOffersToDetails(
  state: BookingOffersState,
  engineCc: string | undefined,
) {
  const types = enabledTypes(state);
  const offers: StoredBookingOffer[] = types.map((type) => {
    const o = state[type];
    return {
      type,
      min: parseNum(o.min),
      max: parseNum(o.max),
      unitPrice: parseNum(o.unitPrice),
      weekendUnitPrice:
        type === "daily" ? parseNum(o.weekendUnitPrice) : undefined,
      unlimitedKm: o.unlimitedKm,
      includedKm: o.unlimitedKm ? undefined : parseNum(o.includedKm),
      extraKmRate: o.unlimitedKm ? undefined : parseNum(o.extraKmPrice),
    };
  });

  const daily = state.daily.enabled ? state.daily : null;
  const hourly = state.hourly.enabled ? state.hourly : null;
  const weekly = state.weekly.enabled ? state.weekly : null;
  const monthly = state.monthly.enabled ? state.monthly : null;

  return {
    bookingOffers: offers,
    pricingMode: types.includes("daily") ? ("flat" as const) : undefined,
    engineCc: parseNum(engineCc ?? ""),
    dailyRate: daily ? parseNum(daily.unitPrice) : undefined,
    weeklyMonthlyDeals:
      state.weekly.enabled || state.monthly.enabled ? true : undefined,
    weeklyRate: weekly ? parseNum(weekly.unitPrice) : undefined,
    monthlyRate: monthly ? parseNum(monthly.unitPrice) : undefined,
    dailyKmLimitEnabled:
      daily?.enabled && (daily.unlimitedKm || parseNum(daily.includedKm) != null)
        ? true
        : undefined,
    hourlyLimitKm:
      hourly && !hourly.unlimitedKm ? parseNum(hourly.includedKm) : undefined,
    dailyLimitKm:
      daily && !daily.unlimitedKm ? parseNum(daily.includedKm) : undefined,
    weeklyLimitKm:
      weekly && !weekly.unlimitedKm ? parseNum(weekly.includedKm) : undefined,
    monthlyLimitKm:
      monthly && !monthly.unlimitedKm
        ? parseNum(monthly.includedKm)
        : undefined,
    extraKmRate: legacyExtraKmRate(state),
    hourlyBookingsEnabled: state.hourly.enabled ? true : undefined,
    hourlyRate: hourly ? parseNum(hourly.unitPrice) : undefined,
    weekendRateDay: daily?.enabled
      ? parseNum(daily.weekendUnitPrice)
      : undefined,
  };
}
