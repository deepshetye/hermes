import type { ProductCardVehicleType, XsProductCardItem } from "@/components/ProductCard/types";
import { selfDriveCarToMediumProductCard } from "@/components/ProductCard/Medium/mappers";
import type { MarketplaceVehicle } from "@/lib/marketplace-vehicle";

export function selfDriveCarToXsProductCard(car: MarketplaceVehicle): {
  type: ProductCardVehicleType;
  item: XsProductCardItem;
} {
  const { type, item } = selfDriveCarToMediumProductCard(car);
  return {
    type,
    item: {
      title: item.title,
      imageUrl: item.imageUrls[0] ?? "",
      specsLine: item.specsLine,
      price: item.price,
      priceSuffix: item.priceSuffix,
      rating: item.rating,
    },
  };
}
