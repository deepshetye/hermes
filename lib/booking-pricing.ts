import type { StoredBookingOffer } from "@/components/business-owner/booking-config";

const HOUR_MS = 3_600_000;
const HOURS_PER_DAY = 24;
const DAYS_PER_WEEK = 7;
const DAYS_PER_MONTH = 30;

export type PricingRates = {
  hourly?: { price: number; min?: number; max?: number };
  daily?: { price: number; weekendPrice?: number; min?: number; max?: number };
  weekly?: { price: number; min?: number; max?: number };
  monthly?: { price: number; min?: number; max?: number };
};

export type PriceLineItem = {
  label: string;
  amount: number;
  /** Rate was derived from another slab (e.g. hourly = daily ÷ 24). */
  derived?: boolean;
};

export type BookingQuote = {
  total: number;
  lineItems: PriceLineItem[];
  durationLabel: string;
  totalHours: number;
};

type LegacyRates = {
  dailyRate?: number;
  hourlyRate?: number;
  weeklyRate?: number;
  monthlyRate?: number;
  weekendRateDay?: number;
};

/** Builds pricing rates from stored booking offers, with legacy flat-rate fallbacks. */
export function buildPricingRates(
  offers: StoredBookingOffer[] | undefined,
  legacy?: LegacyRates,
): PricingRates {
  const rates: PricingRates = {};

  for (const offer of offers ?? []) {
    if (offer.unitPrice == null || offer.unitPrice <= 0) continue;
    if (offer.type === "hourly") {
      rates.hourly = { price: offer.unitPrice, min: offer.min, max: offer.max };
    } else if (offer.type === "daily") {
      rates.daily = {
        price: offer.unitPrice,
        weekendPrice: offer.weekendUnitPrice,
        min: offer.min,
        max: offer.max,
      };
    } else if (offer.type === "weekly") {
      rates.weekly = { price: offer.unitPrice, min: offer.min, max: offer.max };
    } else if (offer.type === "monthly") {
      rates.monthly = { price: offer.unitPrice, min: offer.min, max: offer.max };
    }
  }

  if (!rates.daily && legacy?.dailyRate != null && legacy.dailyRate > 0) {
    rates.daily = { price: legacy.dailyRate, weekendPrice: legacy.weekendRateDay };
  }
  if (!rates.hourly && legacy?.hourlyRate != null && legacy.hourlyRate > 0) {
    rates.hourly = { price: legacy.hourlyRate };
  }
  if (!rates.weekly && legacy?.weeklyRate != null && legacy.weeklyRate > 0) {
    rates.weekly = { price: legacy.weeklyRate };
  }
  if (!rates.monthly && legacy?.monthlyRate != null && legacy.monthlyRate > 0) {
    rates.monthly = { price: legacy.monthlyRate };
  }

  return rates;
}

/** Daily rate, deriving from larger slabs when not set explicitly. */
function effectiveDaily(rates: PricingRates): { price: number; derived: boolean } | null {
  if (rates.daily) return { price: rates.daily.price, derived: false };
  if (rates.weekly) {
    return { price: rates.weekly.price / DAYS_PER_WEEK, derived: true };
  }
  if (rates.monthly) {
    return { price: rates.monthly.price / DAYS_PER_MONTH, derived: true };
  }
  if (rates.hourly) {
    return { price: rates.hourly.price * HOURS_PER_DAY, derived: true };
  }
  return null;
}

/** Hourly rate, deriving from daily (price ÷ 24) and larger slabs when missing. */
function effectiveHourly(rates: PricingRates): { price: number; derived: boolean } | null {
  if (rates.hourly) return { price: rates.hourly.price, derived: false };
  const daily = effectiveDaily(rates);
  if (daily) return { price: daily.price / HOURS_PER_DAY, derived: true };
  return null;
}

function inr(n: number): string {
  return `₹${Math.round(n).toLocaleString("en-IN")}`;
}

function plural(n: number, unit: string): string {
  return `${n} ${unit}${n === 1 ? "" : "s"}`;
}

export function formatBookingDuration(totalHours: number): string {
  const days = Math.floor(totalHours / HOURS_PER_DAY);
  const hours = totalHours % HOURS_PER_DAY;
  const parts: string[] = [];
  if (days > 0) parts.push(plural(days, "day"));
  if (hours > 0) parts.push(plural(hours, "hour"));
  return parts.length > 0 ? parts.join(" ") : "1 hour";
}

function isWeekend(d: Date): boolean {
  const day = d.getDay();
  return day === 0 || day === 6;
}

/**
 * Splits the daily-charged portion into weekday/weekend day counts by walking
 * calendar days from the start of the daily window.
 */
function countWeekendDays(startAt: number, dayCount: number): number {
  let weekend = 0;
  const cursor = new Date(startAt);
  for (let i = 0; i < dayCount; i++) {
    if (isWeekend(cursor)) weekend++;
    cursor.setDate(cursor.getDate() + 1);
  }
  return weekend;
}

/**
 * Computes a booking quote by cascading through slabs:
 * months (30d) → weeks (7d) → days → hours. Larger slabs apply only when the
 * host has an explicit rate for them; the hour remainder derives from the day
 * rate (÷ 24) when hourly pricing isn't offered, and is capped at one day's
 * charge so a long remainder never costs more than a full extra day.
 */
export function quoteBooking(
  rates: PricingRates,
  startAt: number,
  endAt: number,
): BookingQuote | null {
  const ms = endAt - startAt;
  if (ms <= 0) return null;

  const totalHours = Math.max(1, Math.ceil(ms / HOUR_MS));
  const lineItems: PriceLineItem[] = [];

  let remainingDays = Math.floor(totalHours / HOURS_PER_DAY);
  const remainderHours = totalHours % HOURS_PER_DAY;
  let dailyPortionStart = startAt;

  if (rates.monthly && remainingDays >= DAYS_PER_MONTH) {
    const months = Math.floor(remainingDays / DAYS_PER_MONTH);
    lineItems.push({
      label: `${plural(months, "month")} × ${inr(rates.monthly.price)}`,
      amount: Math.round(months * rates.monthly.price),
    });
    remainingDays -= months * DAYS_PER_MONTH;
    dailyPortionStart += months * DAYS_PER_MONTH * HOURS_PER_DAY * HOUR_MS;
  }

  if (rates.weekly && remainingDays >= DAYS_PER_WEEK) {
    const weeks = Math.floor(remainingDays / DAYS_PER_WEEK);
    lineItems.push({
      label: `${plural(weeks, "week")} × ${inr(rates.weekly.price)}`,
      amount: Math.round(weeks * rates.weekly.price),
    });
    remainingDays -= weeks * DAYS_PER_WEEK;
    dailyPortionStart += weeks * DAYS_PER_WEEK * HOURS_PER_DAY * HOUR_MS;
  }

  const daily = effectiveDaily(rates);

  if (remainingDays > 0) {
    if (!daily) return null;

    const weekendPrice = rates.daily?.weekendPrice;
    if (
      !daily.derived &&
      weekendPrice != null &&
      weekendPrice > 0 &&
      weekendPrice !== daily.price
    ) {
      const weekendDays = countWeekendDays(dailyPortionStart, remainingDays);
      const weekdayDays = remainingDays - weekendDays;
      if (weekdayDays > 0) {
        lineItems.push({
          label: `${plural(weekdayDays, "weekday")} × ${inr(daily.price)}`,
          amount: Math.round(weekdayDays * daily.price),
        });
      }
      if (weekendDays > 0) {
        lineItems.push({
          label: `${plural(weekendDays, "weekend day")} × ${inr(weekendPrice)}`,
          amount: Math.round(weekendDays * weekendPrice),
        });
      }
    } else {
      lineItems.push({
        label: `${plural(remainingDays, "day")} × ${inr(daily.price)}`,
        amount: Math.round(remainingDays * daily.price),
        derived: daily.derived,
      });
    }
  }

  if (remainderHours > 0) {
    const hourly = effectiveHourly(rates);
    if (!hourly) return null;

    const hoursCost = remainderHours * hourly.price;
    if (daily && hoursCost >= daily.price) {
      lineItems.push({
        label: `${plural(remainderHours, "hour")} (capped at day rate)`,
        amount: Math.round(daily.price),
      });
    } else {
      lineItems.push({
        label: `${plural(remainderHours, "hour")} × ${inr(hourly.price)}${
          hourly.derived ? " (day rate ÷ 24)" : ""
        }`,
        amount: Math.round(hoursCost),
        derived: hourly.derived,
      });
    }
  }

  if (lineItems.length === 0) return null;

  const total = lineItems.reduce((sum, li) => sum + li.amount, 0);
  return {
    total,
    lineItems,
    durationLabel: formatBookingDuration(totalHours),
    totalHours,
  };
}
