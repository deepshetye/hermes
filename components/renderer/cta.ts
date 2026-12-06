import type { ComponentNode } from "./types";

/** A CTA handler navigates somewhere using the node's data for params. */
export type CtaHandler = (node: ComponentNode) => void;

/**
 * Maps a `ctaId` (carried by each item) → a navigation handler. Register these
 * as destination screens exist, e.g.:
 *
 *   ctaRegistry["supplier-detail"] = (node) =>
 *     router.push({ pathname: "/supplier/[id]", params: { id: node.data.id } });
 */
export const ctaRegistry: Record<string, CtaHandler> = {
  // CTA handlers are registered here as destination screens are built.
};

/** Runs the handler for `ctaId`, or no-ops (with a dev warning) if unmapped. */
export function runCta(ctaId: string | undefined, node: ComponentNode<any>): void {
  if (!ctaId) return;
  const handler = ctaRegistry[ctaId];
  if (handler) {
    handler(node);
    return;
  }
  if (__DEV__) {
    console.warn(`[renderer] no CTA registered for "${ctaId}"`);
  }
}
