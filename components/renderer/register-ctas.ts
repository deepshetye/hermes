import { router } from "expo-router";

import { ctaRegistry } from "./cta";
import type { ComponentNode } from "./types";

/**
 * Side-effect module: maps `ctaId`s to navigation. Import it once at app start
 * (e.g. from the app group layout) so taps on items route correctly.
 */
function openBusiness(node: ComponentNode) {
  router.push({
    pathname: "/(app)/business-detail",
    params: {
      id: String(node.id ?? ""),
      name: String(node.data.title ?? ""),
      location: String(node.data.subtitle ?? ""),
    },
  });
}

for (const id of ["biz", "bizh", "business"]) {
  ctaRegistry[id] = openBusiness;
}
