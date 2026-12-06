import {
  BIKE_VEHICLE_TYPE_OPTIONS,
  CAR_BODY_TYPE_OPTIONS,
} from "@/constants/vehicle-taxonomy";

export type VehicleListDetails = {
  vehicleKind?: "bike" | "car";
  modelVariant?: string;
  branchAddress?: string;
  branchLabel?: string;
  availableForBooking?: boolean;
  bikeVehicleType?: "scooty" | "bike";
  bikeFuelType?: "petrol" | "electric";
  bikeTransmission?: "geared" | "non_geared";
  engineCc?: number;
  carBodyType?: string;
  carFuelType?: "petrol" | "diesel" | "cng" | "electric";
  carTransmission?: "manual" | "automatic";
  seatingCapacity?: number;
  dailyRate?: number;
  hourlyRate?: number;
  weeklyRate?: number;
  monthlyRate?: number;
};

function labelFromId<T extends string>(
  options: readonly { id: T; label: string }[],
  id: string | undefined,
): string | undefined {
  if (!id) return undefined;
  return options.find((o) => o.id === id)?.label;
}

function titleCaseFuel(id: string | undefined) {
  if (!id) return undefined;
  return id.charAt(0).toUpperCase() + id.slice(1);
}

function transmissionLabel(
  kind: "bike" | "car" | undefined,
  t: string | undefined,
) {
  if (!t) return undefined;
  if (kind === "bike") {
    return t === "geared" ? "Geared" : "Non geared";
  }
  return t === "manual" ? "Manual" : "Automatic";
}

export function vehicleSpecChips(d: VehicleListDetails): string[] {
  const chips: string[] = [];
  const kind = d.vehicleKind;

  if (kind === "bike") {
    const type = labelFromId(BIKE_VEHICLE_TYPE_OPTIONS, d.bikeVehicleType);
    if (type) chips.push(type);
    const fuel = titleCaseFuel(d.bikeFuelType);
    if (fuel) chips.push(fuel);
    const tx = transmissionLabel("bike", d.bikeTransmission);
    if (tx) chips.push(tx);
    if (d.engineCc) chips.push(`${d.engineCc} cc`);
  } else if (kind === "car") {
    const body = labelFromId(CAR_BODY_TYPE_OPTIONS, d.carBodyType);
    if (body) chips.push(body);
    const fuel = titleCaseFuel(d.carFuelType);
    if (fuel) chips.push(fuel);
    const tx = transmissionLabel("car", d.carTransmission);
    if (tx) chips.push(tx);
    if (d.seatingCapacity) chips.push(`${d.seatingCapacity} seats`);
  }

  return chips;
}

/** Single muted line — Airbnb-style listing metadata. */
export function vehicleSpecLine(d: VehicleListDetails): string | undefined {
  const chips = vehicleSpecChips(d);
  return chips.length > 0 ? chips.join(" · ") : undefined;
}

export function primaryRateLabel(d: VehicleListDetails): string | undefined {
  if (d.dailyRate != null && d.dailyRate > 0) {
    return `₹${d.dailyRate.toLocaleString("en-IN")}/day`;
  }
  if (d.hourlyRate != null && d.hourlyRate > 0) {
    return `₹${d.hourlyRate.toLocaleString("en-IN")}/hr`;
  }
  if (d.weeklyRate != null && d.weeklyRate > 0) {
    return `₹${d.weeklyRate.toLocaleString("en-IN")}/wk`;
  }
  if (d.monthlyRate != null && d.monthlyRate > 0) {
    return `₹${d.monthlyRate.toLocaleString("en-IN")}/mo`;
  }
  return undefined;
}

export function locationLine(d: VehicleListDetails): string | undefined {
  const addr = d.branchAddress?.trim() || d.branchLabel?.trim();
  return addr || undefined;
}

/** Short pickup label for list cards — avoids full address truncation noise. */
export function shortLocationLine(d: VehicleListDetails): string | undefined {
  const label = d.branchLabel?.trim();
  if (label) return label;
  const addr = d.branchAddress?.trim();
  if (!addr) return undefined;
  const first = addr.split(",")[0]?.trim();
  return first || addr;
}
