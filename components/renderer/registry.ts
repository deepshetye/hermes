import { Banner } from "./components/banner";
import { Card } from "./components/card";
import { Carousel } from "./components/carousel";
import { Grid } from "./components/grid";
import { ImageItem } from "./components/image";
import { RequirementCard } from "./components/requirement-card";
import { VideoItem } from "./components/video";
import type { ComponentNode, ComponentRegistry } from "./types";

/* One registry for everything. There is no longer a separate "item" concept —
   image / video / cards are first-class components that happen to be rendered
   inside a container (carousel / banner / grid), which supplies their layout
   box via LayoutContext. Any component can be nested inside any container's
   `items` slot; the renderer stays permissive and omits nodes that fail their
   data guard. */

/** A carousel is worth rendering only if it has items (plain or in some tab). */
function hasCarouselItems(node: ComponentNode): boolean {
  const d = node.data as { tabbed?: boolean; tabs?: unknown[]; items?: unknown[] };
  if (d.tabbed) return Array.isArray(d.tabs) && d.tabs.length > 0;
  return Array.isArray(d.items) && d.items.length > 0;
}

/** Banner / grid need at least one child. */
function hasItems(node: ComponentNode): boolean {
  const items = (node.data as { items?: unknown[] }).items;
  return Array.isArray(items) && items.length > 0;
}

/** An image / video needs a non-empty uri. */
function hasUri(node: ComponentNode): boolean {
  return typeof node.data.uri === "string" && node.data.uri.length > 0;
}

/** A card needs at least a title or an image. */
function hasCardData(node: ComponentNode): boolean {
  return (
    typeof node.data.title === "string" || typeof node.data.imageUri === "string"
  );
}

/** A requirement needs a title. */
function hasTitle(node: ComponentNode): boolean {
  return typeof node.data.title === "string";
}

/**
 * Maps the API's component `type` → component + data guard. The renderer
 * ignores any `type` not found here (logging it in dev), so partial rollouts
 * are safe. Containers and leaves live in the same table.
 */
export const componentRegistry: ComponentRegistry = {
  // Containers — arrange + size their children.
  carousel: { component: Carousel, validate: hasCarouselItems },
  banner: { component: Banner, validate: hasItems },
  grid: { component: Grid, validate: hasItems },

  // Leaves — formerly "items", now first-class components.
  image: { component: ImageItem, validate: hasUri },
  video: { component: VideoItem, validate: hasUri },
  "product-card": { component: Card, validate: hasCardData },
  "business-card": { component: Card, validate: hasCardData },
  "service-card": { component: Card, validate: hasCardData },
  "requirement-card": { component: RequirementCard, validate: hasTitle },
};
