import type { ComponentNode, ComponentStyle } from "./types";

const ROUNDED: ComponentStyle = {
  borderTopLeftRadius: 12,
  borderTopRightRadius: 12,
  borderBottomLeftRadius: 12,
  borderBottomRightRadius: 12,
};

function imageItems(
  count: number,
  aspectRatio: number,
  ctaId: string,
): ComponentNode[] {
  return Array.from({ length: count }, (_, i) => ({
    type: "image",
    id: `img-${ctaId}-${i}`,
    style: ROUNDED,
    data: {
      uri: `https://picsum.photos/seed/${ctaId}${i}/600/600`,
      aspectRatio,
      ctaId,
    },
  }));
}

const SAMPLE_VIDEOS = [
  "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
  "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4",
  "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
];

function videoItems(aspectRatio: number, ctaId: string): ComponentNode[] {
  return SAMPLE_VIDEOS.map((uri, i) => ({
    type: "video",
    id: `vid-${ctaId}-${i}`,
    style: ROUNDED,
    data: { uri, aspectRatio, ctaId },
  }));
}

/** Full-bleed banner slides (no corner radius) — sizing is banner-controlled. */
function bannerImages(count: number, ctaId: string): ComponentNode[] {
  return Array.from({ length: count }, (_, i) => ({
    type: "image",
    id: `banner-${ctaId}-${i}`,
    data: { uri: `https://picsum.photos/seed/${ctaId}${i}/1200/600`, ctaId },
  }));
}

const CARD_FIELDS: Record<
  string,
  {
    title: string;
    subtitle: string;
    price?: string;
    mrp?: string;
    badge?: string;
  }
> = {
  "product-card": {
    title: "Product",
    subtitle: "FreshBrand",
    price: "₹499",
    mrp: "₹799",
  },
  "business-card": {
    title: "Supplier Co",
    subtitle: "Electronics · Mumbai",
    badge: "GST ✓",
  },
  "service-card": {
    title: "Service",
    subtitle: "By ProsHub",
    price: "From ₹299",
  },
};

function cards(
  type: string,
  variant: string,
  count: number,
  ctaId: string,
): ComponentNode[] {
  const f = CARD_FIELDS[type] ?? { title: "Item", subtitle: "" };
  return Array.from({ length: count }, (_, i) => ({
    type,
    id: `${type}-${variant}-${ctaId}-${i}`,
    data: {
      variant,
      imageUri: `https://picsum.photos/seed/${ctaId}${i}/400/400`,
      bgUri: `https://picsum.photos/seed/${ctaId}bg${i}/600/800`,
      title: `${f.title} ${i + 1}`,
      subtitle: f.subtitle,
      price: f.price,
      mrp: f.mrp,
      badge: f.badge,
      rating: 4 + (i % 5) / 10,
      ctaId,
    },
  }));
}

/** Dummy BUSINESS feed used until the API is wired. */
const DUMMY_BUSINESS: ComponentNode[] = [
  {
    type: "banner",
    id: "b-hero",
    rank: 0,
    style: {
      marginTop: 0,
    },
    data: {
      aspectRatio: 2.2,
      pagination: true,
      paginationType: "dots",
      items: bannerImages(3, "hero"),
    },
  },
  {
    type: "carousel",
    id: "c-suppliers",
    rank: 1,
    style: { marginBottom: 16 },
    data: {
      background: { kind: "gradient", colors: ["#02277C", "#3F4C6A"] },
      title: "Top verified suppliers",
      description: "GST-verified businesses near you",
      textColor: "#FFFFFF",
      tabbed: true,
      itemHeight: 170,
      tabs: [
        { label: "Trending", items: imageItems(5, 0.72, "supplier") },
        { label: "New", items: cards("business-card", "medium", 4, "biz") },
        { label: "Nearby", items: imageItems(6, 0.72, "supplier") },
      ],
    },
  },
  {
    type: "carousel",
    id: "c-products",
    rank: 2,
    style: { marginBottom: 16 },
    data: {
      background: { kind: "color", color: "#F4F4F6" },
      title: "Featured products",
      itemHeight: 150,
      items: cards("product-card", "medium", 6, "prod"),
    },
  },
  {
    type: "carousel",
    id: "c-deals",
    rank: 3,
    style: {
      marginBottom: 16,
      marginLeft: 12,
      marginRight: 12,
      borderTopLeftRadius: 0,
      borderTopRightRadius: 0,
      borderBottomLeftRadius: 0,
      borderBottomRightRadius: 0,
    },
    data: {
      background: {
        kind: "color",
        color: "red",
      },
      title: "Deals of the day",
      description: "Limited-time offers",
      textColor: "#FFFFFF",
      itemHeight: 120,
      items: imageItems(5, 1.4, "deal"),
    },
  },
  {
    type: "carousel",
    id: "c-spotlight",
    rank: 4,
    style: { marginBottom: 16 },
    data: {
      background: {
        kind: "video",
        uri: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
      },
      title: "Spotlight",
      textColor: "#000000",
      itemHeight: 130,
      items: imageItems(5, 1, "spotlight"),
    },
  },
  {
    type: "carousel",
    id: "c-reels",
    rank: 5,
    style: { marginBottom: 24 },
    data: {
      background: { kind: "gradient", colors: ["#1A1A1A", "#394052"] },
      title: "Watch & buy",
      textColor: "#FFFFFF",
      itemHeight: 220,
      items: videoItems(0.56, "reel"),
    },
  },
  {
    type: "banner",
    id: "b-single",
    rank: 6,
    style: { marginBottom: 24 },
    data: {
      aspectRatio: 1.6,
      items: [
        {
          type: "video",
          id: "bv-0",
          data: { uri: SAMPLE_VIDEOS[0], ctaId: "promo-video" },
        },
      ],
    },
  },
  {
    type: "grid",
    id: "g-categories",
    rank: 7,
    style: { marginBottom: 24 },
    data: {
      title: "Browse categories",
      description: "Find suppliers by category",
      columns: 3,
      gap: 12,
      aspectRatio: 1,
      items: cards("product-card", "large", 9, "catp"),
    },
  },
  {
    type: "carousel",
    id: "c-services",
    rank: 8,
    style: { marginBottom: 16 },
    data: {
      background: { kind: "color", color: "#FFFFFF" },
      title: "Trusted services",
      itemHeight: 150,
      items: cards("service-card", "medium", 6, "svc"),
    },
  },
  {
    type: "carousel",
    id: "c-spotlight-shops",
    rank: 9,
    style: { marginBottom: 24 },
    data: {
      background: { kind: "color", color: "#F4F4F6" },
      title: "Spotlight shops",
      description: "Horizontal card variant",
      itemHeight: 240,
      items: cards("business-card", "horizontal", 5, "bizh"),
    },
  },
];

/** Dummy CONSUMER feed — warmer, retail-focused, and clearly different. */
const DUMMY_CONSUMER: ComponentNode[] = [
  {
    type: "banner",
    id: "b-hero",
    rank: 0,
    style: { marginBottom: 16 },
    data: {
      aspectRatio: 2,
      pagination: true,
      paginationType: "number",
      items: bannerImages(4, "promo"),
    },
  },
  {
    type: "carousel",
    id: "c-foryou",
    rank: 1,
    style: { marginBottom: 16 },
    data: {
      background: { kind: "gradient", colors: ["#FF8A3D", "#FFC480"] },
      title: "Handpicked for you",
      description: "Based on what you love",
      textColor: "#FFFFFF",
      itemHeight: 160,
      items: imageItems(6, 0.8, "foryou"),
    },
  },
  {
    type: "carousel",
    id: "c-categories",
    rank: 2,
    style: { marginBottom: 16 },
    data: {
      background: { kind: "color", color: "#FFF3E4" },
      title: "Shop by category",
      textColor: "#1A1A1A",
      itemHeight: 120,
      items: cards("product-card", "small", 8, "prodc"),
    },
  },
  {
    type: "carousel",
    id: "c-trending",
    rank: 3,
    style: { marginBottom: 16 },
    data: {
      background: { kind: "gradient", colors: ["#F97316", "#FDBA74"] },
      title: "Trending near you",
      description: "Popular picks this week",
      textColor: "#FFFFFF",
      tabbed: true,
      itemHeight: 150,
      tabs: [
        { label: "Nearby", items: imageItems(5, 1, "trending") },
        { label: "Popular", items: imageItems(6, 1, "trending") },
      ],
    },
  },
  {
    type: "carousel",
    id: "c-shop-reels",
    rank: 4,
    style: { marginBottom: 24 },
    data: {
      background: { kind: "gradient", colors: ["#1A1A1A", "#6D5BD0"] },
      title: "Reels to shop",
      textColor: "#FFFFFF",
      itemHeight: 240,
      items: videoItems(0.56, "shop-reel"),
    },
  },
  {
    type: "grid",
    id: "g-shop",
    rank: 5,
    style: { marginBottom: 24 },
    data: {
      title: "Shop the look",
      columns: 2,
      gap: 12,
      aspectRatio: 0.8,
      items: cards("product-card", "medium", 6, "look"),
    },
  },
];

/**
 * Source of the home feed's server-driven components. Swap these dummy arrays
 * for a Convex query / API call that returns `ComponentNode[]` for the mode.
 */
export function useHomeComponents(mode: string): ComponentNode[] {
  // TODO: fetch from API, keyed by `mode`.
  return mode === "business" ? DUMMY_BUSINESS : DUMMY_CONSUMER;
}
