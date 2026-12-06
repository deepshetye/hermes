export type ProductCardVehicleType = "car" | "bike";

export type MediumProductCardItem = {
  title: string;
  imageUrls: string[];
  specsLine: string;
  rating: number;
  reviewCount: number;
  distanceKm: number;
  price: number;
  priceSuffix?: string;
  trustPills?: string[];
};

export type XsProductCardItem = {
  title: string;
  imageUrl: string;
  specsLine: string;
  price: number;
  priceSuffix?: string;
  rating?: number;
};
