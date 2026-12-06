import { ComponentFrame } from "./component-frame";
import { componentRegistry } from "./registry";
import type { ComponentNode } from "./types";

/**
 * Renders one node: look up its `type` in the registry, run the data guard
 * (middleware), then render — otherwise omit it. Exported so container
 * components (carousels, grids) can render their child nodes the same way.
 */
export function RenderNode({ node }: { node: ComponentNode }) {
  const definition = componentRegistry[node.type];

  if (!definition) {
    if (__DEV__) {
      console.warn(`[renderer] no component registered for type "${node.type}"`);
    }
    return null;
  }

  if (definition.validate && !definition.validate(node)) {
    if (__DEV__) {
      console.warn(`[renderer] required data missing for "${node.type}", omitting`);
    }
    return null;
  }

  const Component = definition.component;
  return (
    <ComponentFrame style={node.style}>
      <Component node={node} />
    </ComponentFrame>
  );
}

/**
 * Renders a slot that holds either a single component or a list of them — the
 * shape every container's child slot (`items`, a tab's `items`, …) now uses.
 * Order is preserved (unlike `ComponentRenderer`, which sorts top-level nodes
 * by rank). Wrap in a `LayoutContext.Provider` to size the children.
 */
export function RenderSlot({
  slot,
}: {
  slot?: ComponentNode | ComponentNode[] | null;
}) {
  if (!slot) return null;
  const nodes = Array.isArray(slot) ? slot : [slot];
  return (
    <>
      {nodes.map((node, i) => (
        <RenderNode key={node.id ?? `${node.type}-${i}`} node={node} />
      ))}
    </>
  );
}

/**
 * Loops an array of server-driven nodes and renders each via the registry.
 * Adds no spacing of its own — every component owns its padding/margin — so a
 * screen can drop this straight into a padding-free scroll area.
 */
export function ComponentRenderer({ nodes }: { nodes: ComponentNode[] }) {
  const ordered = [...nodes].sort((a, b) => (a.rank ?? 0) - (b.rank ?? 0));
  return (
    <>
      {ordered.map((node, index) => (
        <RenderNode key={node.id ?? `${node.type}-${index}`} node={node} />
      ))}
    </>
  );
}
