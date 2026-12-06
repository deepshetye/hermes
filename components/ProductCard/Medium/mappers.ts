import type { MediumProductCardItem, ProductCardVehicleType } from "@/components/ProductCard/types";
import type { MarketplaceVehicle } from "@/lib/marketplace-vehicle";

function productCardTypeFromCar(car: MarketplaceVehicle): ProductCardVehicleType {
  return car.category === "Car" ? "car" : "bike";
}

function buildSpecsLine(
  type: ProductCardVehicleType,
  car: MarketplaceVehicle,
): string {
  const parts: string[] = [car.type, car.fuel, car.transmission];
  if (type === "car") {
    parts.push(`${car.seats} seater`);
  } else if (car.engineCc != null && car.engineCc > 0) {
    parts.push(`${car.engineCc} cc`);
  }
  return parts.join(" · ");
}

export function selfDriveCarToMediumProductCard(car: MarketplaceVehicle): {
  type: ProductCardVehicleType;
  item: MediumProductCardItem;
} {
  const type = productCardTypeFromCar(car);
  return {
    type,
    item: {
      title: car.title,
      imageUrls: car.imageUrls,
      specsLine: buildSpecsLine(type, car),
      rating: car.rating,
      reviewCount: car.reviewCount,
      distanceKm: car.distanceKm,
      price: car.pricePerDay,
      priceSuffix: "/ day",
      trustPills: [
        `${car.acceptanceRate}% acceptance`,
        `${car.avgResponseMinutes}m avg response`,
        `${car.ownerTripsCompleted}+ trips`,
      ],
    },
  };
}
