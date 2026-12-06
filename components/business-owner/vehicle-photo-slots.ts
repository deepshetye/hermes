export const MAX_VEHICLE_PHOTOS = 5;

export type VehiclePhotoSlot = {
  id: string;
  label: string;
  hint: string;
  icon: "photo-camera" | "arrow-upward" | "arrow-downward" | "arrow-back" | "arrow-forward";
  required?: boolean;
};

export const VEHICLE_PHOTO_SLOTS: VehiclePhotoSlot[] = [
  {
    id: "cover",
    label: "Cover photo",
    hint: "Shown first to customers — pick your best angle",
    icon: "photo-camera",
    required: true,
  },
  {
    id: "front",
    label: "Front",
    hint: "Straight-on front view",
    icon: "arrow-upward",
  },
  {
    id: "back",
    label: "Back",
    hint: "Straight-on rear view",
    icon: "arrow-downward",
  },
  {
    id: "left",
    label: "Left side",
    hint: "Full left profile",
    icon: "arrow-back",
  },
  {
    id: "right",
    label: "Right side",
    hint: "Full right profile",
    icon: "arrow-forward",
  },
];

export function createEmptyVehiclePhotos(): (string | null)[] {
  return Array.from({ length: MAX_VEHICLE_PHOTOS }, () => null);
}
