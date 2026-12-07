import { useCallback, useEffect, useState } from "react";

import { supabase } from "./supabase";

export type BusinessStatus = "draft" | "active";

export interface WorkingDay {
  day: string; // DAYS key, e.g. "MN"
  open: boolean;
  start: string; // "HH:MM" 24h
  end: string;
}

export interface Business {
  id: string;
  name: string;
  description: string;
  category_id: string | null;
  category_ids: string[];
  contact_number: string;
  whatsapp_number: string;
  whatsapp_same_contact: boolean;
  email: string;
  website: string;
  insta_username: string;
  keywords: string[];
  gst_no: string;
  pan_no: string;
  home_delivery: boolean;
  delivery_charges: number | null;
  free_delivery_above: number | null;
  address: string;
  flat_no: string;
  landmark: string;
  city: string;
  pincode: string;
  account_holder_name: string;
  account_number: string;
  upi_id: string;
  ifsc_code: string;
  bank_name: string;
  bank_address: string;
  working_hours: WorkingDay[];
  working_hours_same: boolean;
  logo_url: string | null;
  status: BusinessStatus;
  setup_step: number;
  created_by: string | null;
}

/** Editable business fields (everything the setup flow / profile settings touch). */
export type BusinessPatch = Partial<Omit<Business, "id" | "created_by">>;

const COLS = "*";

async function currentUserId(): Promise<string | null> {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session?.user?.id ?? null;
}

/**
 * The signed-in user's primary business via membership. Prefers an active
 * business, else the most recent draft, else null (not connected to any).
 */
export async function fetchMyBusiness(): Promise<Business | null> {
  if (!supabase) return null;
  const uid = await currentUserId();
  if (!uid) return null;

  const { data: mems, error: memErr } = await supabase
    .from("business_members")
    .select("business_id, created_at")
    .eq("user_id", uid)
    .order("created_at", { ascending: false });
  if (memErr) throw memErr;

  const ids = (mems ?? []).map((m) => m.business_id as string);
  if (!ids.length) return null;

  const { data: rows, error } = await supabase
    .from("businesses")
    .select(COLS)
    .in("id", ids);
  if (error) throw error;

  const list = (rows ?? []) as Business[];
  return list.find((b) => b.status === "active") ?? list[0] ?? null;
}

export async function createBusinessDraft(patch: BusinessPatch): Promise<Business> {
  if (!supabase) throw new Error("Supabase is not configured.");
  const uid = await currentUserId();
  if (!uid) throw new Error("You need to be signed in.");

  const { data: biz, error } = await supabase
    .from("businesses")
    .insert({ ...patch, status: "draft", created_by: uid })
    .select(COLS)
    .single();
  if (error) throw error;

  const { error: memErr } = await supabase
    .from("business_members")
    .insert({ business_id: (biz as Business).id, user_id: uid, role: "owner" });
  if (memErr) throw memErr;

  return biz as Business;
}

export async function updateBusiness(id: string, patch: BusinessPatch): Promise<void> {
  if (!supabase) throw new Error("Supabase is not configured.");
  const { error } = await supabase.from("businesses").update(patch).eq("id", id);
  if (error) throw error;
}

export interface CategoryOption {
  value: string;
  label: string;
}

export async function fetchCategoryOptions(): Promise<CategoryOption[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("categories")
    .select("id,name")
    .order("name");
  if (error) throw error;
  return (data ?? []).map((c) => ({
    value: c.id as string,
    label: c.name as string,
  }));
}

export interface CategoryNode {
  id: string;
  name: string;
  parent_id: string | null;
}

/** All categories with their parent link — for the nested category picker. */
export async function fetchCategoryTree(): Promise<CategoryNode[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("categories")
    .select("id,name,parent_id")
    .order("name");
  if (error) throw error;
  return (data ?? []) as CategoryNode[];
}

export function useMyBusiness() {
  const [business, setBusiness] = useState<Business | null>(null);
  const [loading, setLoading] = useState(true);

  const refetch = useCallback(async () => {
    setLoading(true);
    try {
      setBusiness(await fetchMyBusiness());
    } catch {
      setBusiness(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refetch();
  }, [refetch]);

  return { business, loading, refetch };
}

// ---- working hours ----------------------------------------------------------

export const DAYS: { key: string; label: string }[] = [
  { key: "MN", label: "Mon" },
  { key: "TU", label: "Tue" },
  { key: "WD", label: "Wed" },
  { key: "TH", label: "Thu" },
  { key: "FR", label: "Fri" },
  { key: "SA", label: "Sat" },
  { key: "SU", label: "Sun" },
];

export function defaultWorkingHours(): WorkingDay[] {
  return DAYS.map((d, i) => ({
    day: d.key,
    open: i < 5, // Mon–Fri open by default
    start: "09:00",
    end: "18:00",
  }));
}

/** 30-min slots across the day, e.g. { value: "09:30", label: "9:30 AM" }. */
export const TIME_OPTIONS: { value: string; label: string }[] = Array.from(
  { length: 48 },
  (_, i) => {
    const mins = i * 30;
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    const value = `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
    const h12 = h % 12 === 0 ? 12 : h % 12;
    const ampm = h < 12 ? "AM" : "PM";
    return { value, label: `${h12}:${String(m).padStart(2, "0")} ${ampm}` };
  },
);

export function timeLabel(value: string): string {
  return TIME_OPTIONS.find((t) => t.value === value)?.label ?? value;
}
