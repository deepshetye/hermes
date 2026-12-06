import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useState } from "react";

/**
 * Local-first listings store. Backs the business "Listings" tab with
 * AsyncStorage + an in-memory cache and a tiny pub/sub so the list and the
 * editor stay in sync. Swap the read/write helpers for Supabase later — the
 * `Listing` shape and the hook stay the same.
 */

export type ListingType = "product" | "service";
export type PricingType = "fixed" | "startsAt" | "range" | "approx";
export type DiscountUnit = "rupee" | "percent";
export type TimeUnit = "days" | "hours" | "minutes";
export type GstSlab =
  | "G0"
  | "G0_1"
  | "G0_25"
  | "G3"
  | "G5"
  | "G12"
  | "G18"
  | "G14_12"
  | "G28"
  | "G28_12";

export interface Listing {
  id: string;
  type: ListingType;
  name: string;
  categoryId: string | null;
  description: string;
  keywords: string[];
  photos: string[]; // local uris for now; become remote URLs once uploads land
  price: number;
  pricingType: PricingType;
  gstSlab: GstSlab;
  taxCode: string; // HSN (product) / SAC (service)
  visible: boolean;
  // product-only
  discount?: number;
  discountUnit?: DiscountUnit;
  unitType?: string; // the "per" unit
  inStock?: boolean;
  // service-only
  estimateTime?: number;
  estimateUnit?: TimeUnit;
  createdAt: number;
  updatedAt: number;
}

export type ListingInput = Omit<Listing, "id" | "createdAt" | "updatedAt">;

// ---- option sets (ported from the old admin) --------------------------------

export const PRICING_TYPES: { value: PricingType; label: string }[] = [
  { value: "fixed", label: "Fixed" },
  { value: "startsAt", label: "Starts at" },
  { value: "range", label: "Range" },
  { value: "approx", label: "Approx" },
];

export const GST_SLABS: { value: GstSlab; label: string }[] = [
  { value: "G0", label: "GST Exempted" },
  { value: "G0_1", label: "0.1%" },
  { value: "G0_25", label: "0.25%" },
  { value: "G3", label: "3%" },
  { value: "G5", label: "5%" },
  { value: "G12", label: "12%" },
  { value: "G18", label: "18%" },
  { value: "G14_12", label: "14% + 12% Cess" },
  { value: "G28", label: "28%" },
  { value: "G28_12", label: "28% + 12% Cess" },
];

export const DISCOUNT_UNITS: { value: DiscountUnit; label: string }[] = [
  { value: "rupee", label: "₹" },
  { value: "percent", label: "%" },
];

export const TIME_UNITS: { value: TimeUnit; label: string }[] = [
  { value: "days", label: "Days" },
  { value: "hours", label: "Hours" },
  { value: "minutes", label: "Minutes" },
];

// Short codes from the old admin's unitTypes list (label = code for now).
const UNIT_CODES = [
  "PCS", "NOS", "SET", "PRS", "DOZ", "BOX", "CTN", "PAC", "BAG", "BDL",
  "BTL", "CAN", "DRM", "ROL", "TUB", "KGS", "GMS", "QTL", "TON", "LTR",
  "MLS", "MTR", "CMS", "KME", "SQF", "SQM", "SQY", "CBM", "UNT", "OTH",
];
export const UNIT_TYPES = UNIT_CODES.map((c) => ({ value: c, label: c }));

// Flat mock categories — replace with the Supabase category tree later.
export const MOCK_CATEGORIES: { value: string; label: string }[] = [
  { value: "electronics", label: "Electronics" },
  { value: "apparel", label: "Apparel & Textiles" },
  { value: "food-beverages", label: "Food & Beverages" },
  { value: "construction", label: "Construction & Hardware" },
  { value: "furniture", label: "Furniture & Decor" },
  { value: "industrial", label: "Industrial Supplies" },
  { value: "beauty", label: "Beauty & Personal Care" },
  { value: "automotive", label: "Automotive" },
  { value: "agriculture", label: "Agriculture" },
  { value: "packaging", label: "Packaging" },
  { value: "stationery", label: "Stationery & Office" },
  { value: "medical", label: "Medical & Healthcare" },
  { value: "repair", label: "Repair & Maintenance" },
  { value: "cleaning", label: "Cleaning Services" },
  { value: "consulting", label: "Consulting & Professional" },
];

export function categoryLabel(id: string | null): string {
  if (!id) return "";
  return MOCK_CATEGORIES.find((c) => c.value === id)?.label ?? id;
}

// ---- store ------------------------------------------------------------------

const KEY = "produx_listings";
let cache: Listing[] | null = null;
const subscribers = new Set<() => void>();

function emit() {
  for (const fn of subscribers) fn();
}

async function ensureLoaded(): Promise<Listing[]> {
  if (cache) return cache;
  try {
    const raw = await AsyncStorage.getItem(KEY);
    cache = raw ? (JSON.parse(raw) as Listing[]) : [];
  } catch {
    cache = [];
  }
  return cache;
}

async function persist() {
  await AsyncStorage.setItem(KEY, JSON.stringify(cache ?? []));
  emit();
}

function uid() {
  return `${Date.now().toString(36)}-${Math.round(Math.random() * 1e9).toString(36)}`;
}

export async function createListing(input: ListingInput): Promise<Listing> {
  await ensureLoaded();
  const now = Date.now();
  const listing: Listing = { ...input, id: uid(), createdAt: now, updatedAt: now };
  cache = [listing, ...(cache ?? [])];
  await persist();
  return listing;
}

export async function updateListing(
  id: string,
  patch: Partial<ListingInput>,
): Promise<void> {
  await ensureLoaded();
  cache = (cache ?? []).map((l) =>
    l.id === id ? { ...l, ...patch, updatedAt: Date.now() } : l,
  );
  await persist();
}

export async function deleteListing(id: string): Promise<void> {
  await ensureLoaded();
  cache = (cache ?? []).filter((l) => l.id !== id);
  await persist();
}

export function getCachedListing(id: string): Listing | undefined {
  return (cache ?? []).find((l) => l.id === id);
}

/** Subscribe a component to the listings store. */
export function useListings() {
  const [listings, setListings] = useState<Listing[]>(cache ?? []);
  const [loading, setLoading] = useState(cache == null);

  useEffect(() => {
    let active = true;
    const sync = () => {
      if (active) setListings([...(cache ?? [])]);
    };
    subscribers.add(sync);
    void ensureLoaded().then(() => {
      if (!active) return;
      setLoading(false);
      sync();
    });
    return () => {
      active = false;
      subscribers.delete(sync);
    };
  }, []);

  return { listings, loading };
}
