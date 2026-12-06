/** Two-wheeler category for host listings and self-drive filters. */
export const BIKE_VEHICLE_TYPE_OPTIONS = [
  { id: "scooty", label: "Scooty" },
  { id: "bike", label: "Bike" },
] as const;

export type BikeVehicleTypeId =
  (typeof BIKE_VEHICLE_TYPE_OPTIONS)[number]["id"];

/** Car body styles — aligned with self-drive search filters. */
export const CAR_BODY_TYPE_OPTIONS = [
  { id: "hatchback", label: "Hatchback" },
  { id: "suv", label: "SUV" },
  { id: "compact_suv", label: "Compact SUV" },
  { id: "coupe", label: "Coupe" },
  { id: "sedan", label: "Sedan" },
  { id: "muv", label: "MUV" },
  { id: "compact_sedan", label: "Compact Sedan" },
] as const;

export type CarBodyTypeId = (typeof CAR_BODY_TYPE_OPTIONS)[number]["id"];

/** Top-level rental search: two-wheelers vs four-wheelers. */
export const RENTAL_VEHICLE_KIND_OPTIONS = [
  { id: "bike", label: "Bike", icon: "two-wheeler" as const },
  { id: "car", label: "Car", icon: "directions-car" as const },
] as const;

export type RentalVehicleKind =
  (typeof RENTAL_VEHICLE_KIND_OPTIONS)[number]["id"];

/** Labels for self-drive filter chips (title case). */
export type CarBodyTypeLabel =
  (typeof CAR_BODY_TYPE_OPTIONS)[number]["label"];

export const CAR_BODY_TYPE_LABELS: CarBodyTypeLabel[] =
  CAR_BODY_TYPE_OPTIONS.map((o) => o.label);
