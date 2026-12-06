---
name: produx-sdui
description: >-
  Guide for building and extending Produx's server-driven UI (SDUI) home
  renderer — the system that renders the home/search feed from an API array of
  typed component nodes. Use when adding or editing home-feed components
  (carousel, banner, grid), item types (image, video, cards), card variants, CTA
  routing, or detail pages, or when touching anything under components/renderer/.
  Covers the registry pattern, the ComponentNode schema, the common frame,
  LayoutBox sizing, rank ordering, dummy data, and the business/consumer mode split.
---

# produx-sdui

Produx (an Expo / React Native app, SDK 58, RN 0.88) renders its home feed with a
**server-driven UI (SDUI)** system: the API returns an array of typed
`ComponentNode`s; a registry maps each `type` to a component; a renderer loops
them. Everything lives under `components/renderer/`. This skill is the map and the
recipes for extending it.

Always verify changes with **both**:
- `node_modules/.bin/tsc --noEmit` (type check)
- `npx expo export --platform ios --output-dir "$TMPDIR/x" && rm -rf "$TMPDIR/x"` (bundles + regenerates typed routes if you added a route). There is no local `tsc` via `npx` — use `node_modules/.bin/tsc`.

## Where it renders

Two screens both drive the SDUI renderer:

1. **Home tab** — `app/(app)/(tabs)/home.tsx` → `components/tabs/search-screen.tsx` (the collapsing-search header + feed):
   ```tsx
   const homeComponents = useHomeComponents(profileMode); // "business" | "consumer"
   <ComponentRenderer nodes={homeComponents} />           // inside a padding-free Animated.ScrollView
   ```
   Tapping its search box routes to the Search page (`router.push("/(app)/search")`).

2. **Search page** — `app/(app)/search.tsx` → `components/search/search-screen.tsx`: back + `SearchBar` (input) + a filter pill row (opens the `filter` modal) + **ranked mixed results** rendered as a single `grid` node with `columns: 1`. Results are a confidence-sorted mix of `row`-variant cards (business/product/service) and `requirement-card`s — **no tabs**; all kinds share one list. Sort the items array by confidence before building the node (grid renders items in array order; `rank` is for top-level nodes only).

> Two different `SearchScreen` exports: `components/tabs/search-screen.tsx` = Home feed, `components/search/search-screen.tsx` = Search page. Don't confuse them.

The scroll areas have **no padding**. Every component owns its own spacing via its node's `style` (the common frame) and its internal layout.

## File map (`components/renderer/`)

```
types.ts               ComponentNode, ComponentStyle, ComponentDefinition, RenderableProps, ComponentRegistry
registry.ts            componentRegistry: ONE table, `type` → {component, validate} — containers AND leaves
component-renderer.tsx ComponentRenderer (top-level, sorts by rank) + RenderNode (one node) + RenderSlot (node | node[])
component-frame.tsx    ComponentFrame — the common wrapper (margins/paddings/corner radii from node.style)
cta.ts                 ctaRegistry (ctaId → handler) + runCta(ctaId, node)
register-ctas.ts       side-effect module populating ctaRegistry (imported once from app/(app)/_layout.tsx)
use-home-components.ts DUMMY_BUSINESS / DUMMY_CONSUMER arrays + useHomeComponents(mode)  ← swap for API later
layout-context.ts      LayoutContext + useLayoutBox(aspectRatio) — the sizing abstraction
index.ts               barrel
components/   (ONE folder — containers and leaves together)
  carousel.tsx  banner.tsx  grid.tsx    ← containers (arrange + size children)
  image.tsx  video.tsx                  ← leaves
  card.tsx                              field-driven Card → product-card / business-card / service-card
  requirement-card.tsx                  RequirementCard (RFQ → opens the `requirement` modal on tap)
```

> **Unified model (no "items" concept).** Everything is a component in one
> `componentRegistry`; `RenderNode` renders any node and containers render their
> children with `RenderNode` too (there is no `RenderItem`/`itemRegistry`, and no
> `items/` folder). A child slot may be a single node or a list — `RenderSlot`
> handles both. Leaves and containers all live in `components/`; the sizing
> abstraction is `layout-context.ts`. Trade-off: nesting is unconstrained (any
> component in any container); constrain it per-slot via allowed-types in the
> zeus schema when it matters.

## Core model

**ComponentNode** (`types.ts`) — one feed item:
```ts
{ type: string; id?: string; rank?: number; style?: ComponentStyle; data: T }
```
- `type` selects the component from the registry. Unknown types are **omitted** (dev warning).
- `rank` sets render order (ComponentRenderer sorts ascending, stable).
- `style` = `ComponentStyle`: margin{Top,Bottom,Left,Right}, padding{…}, border{TopLeft,TopRight,BottomLeft,BottomRight}Radius — all optional, **default 0**. Applied by `ComponentFrame`, which also sets `overflow:hidden` when any radius > 0.
- `data` = everything the component needs.

**Registry + validate (middleware).** Each entry is `{ component, validate? }`. `validate(node)` returns false → the node is **omitted** (dev warning). This is how required-data guards work. Same shape for top-level components and for items.

**RenderNode** wraps every component in `<ComponentFrame style={node.style}>` and is exactly how containers render their children (no separate item path). **RenderSlot** renders a child slot that is a single node *or* a list, preserving array order.

## Layout-box sizing (important)

Leaf components (image/video/cards) don't size themselves — the **host** (carousel/banner/grid) supplies a `LayoutBox` via `LayoutContext`, and the leaf calls `useLayoutBox(aspectRatio)` to get its outer box style. The host decides the constraining dimension; aspect ratio fills the other:
- **carousel** → `{ height: itemHeight, aspectRatio }` (fixed height, width derived)
- **banner**   → `{ width: "100%", aspectRatio }` (full width, height derived)
- **grid**     → `{ width: itemWidth, aspectRatio }` (computed column width, height derived)

Cards additionally read `box.width`: present → use it ("flex"); absent (carousel) → a variant **fixed width**.

## CTA routing

Each item carries `data.ctaId`. On tap the item calls `runCta(ctaId, node)` which looks up `ctaRegistry[ctaId]` (a `(node) => void` handler) or no-ops with a dev warning. Register handlers in `register-ctas.ts` (imported once from `app/(app)/_layout.tsx`):
```ts
ctaRegistry["supplier-detail"] = (node) =>
  router.push({ pathname: "/(app)/business-detail", params: { id: String(node.id) } });
```

## Modals

Same registry pattern as the renderer, for bottom-sheet modals. `providers/modal-registry.ts` maps an id → `{ component, validate? }`; open with the `useModal()` hook (`open(id, params, options?)`) or the `modalController` singleton from non-React code (e.g. a CTA handler). `validate(params)` false → the open is ignored (dev warning), mirroring the renderer middleware. Registered: `filter` (search filters), `requirement` (full RFQ view). Add one: build the component in `components/modals/`, take `{ params, close }: ModalRenderProps<P>`, register it in `modal-registry.ts`.

## Catalog

**Components** (`componentRegistry`):
- `carousel` — background (color | gradient[top→bottom] | image | video), optional title/description/textColor, optional `tabbed` with `tabs:[{label, items}]` else `items:[]`, `itemHeight` (shared, items derive width). Horizontal item scroller.
- `banner` — full width, `aspectRatio` (default 2) → dynamic height; `items:[]` of image/video (1 = single, >1 = paging); `pagination?` + `paginationType: "dots" | "number"`.
- `grid` — title/description, `columns` (2), `gap` (8), `aspectRatio` (shared, item width from available width), `items:[]`.

**Leaves** (same `componentRegistry` — rendered inside a container, sized via its `LayoutBox`):
- `image` / `video` — `{ uri, aspectRatio?, ctaId? }`. Video autoplays muted+looping.
- `product-card` / `business-card` / `service-card` — all → one field-driven `Card` (`cards/card.tsx`). `data`: `{ variant, flex?, imageUri, bgUri?, title?, subtitle?, price?, mrp?, rating?, badge?, ctaId? }`. **Variants**: `large | medium | small` (vertical: image → subtitle/title/rating/price), `horizontal` (bg image + white bottom info row), and `row` (full-width search-result row: 96px image left, info right). Fields render only when present. Will split into dedicated components when per-card info is finalized.
- `requirement-card` (`cards/requirement-card.tsx`) — a buyer RFQ. `data`: `{ title, description, tags?, meta? }`. Shows a "Requirement" badge + meta, title (2 lines) and description (3 lines) truncated, tag chips; tapping opens the `requirement` modal with the full text via `useModal().open("requirement", data)`.

## Recipes

**Add a top-level component** (e.g. `list`):
1. `components/renderer/components/list.tsx` — `export function List({ node }: RenderableProps<ListData>) {…}`.
2. Register in `registry.ts`: `list: { component: List, validate: (n) => Array.isArray(n.data.items) }`.
3. Add a node to the dummy arrays in `use-home-components.ts` to test.

**Add a leaf component** (e.g. `lottie`):
1. `components/renderer/components/lottie.tsx` — read `useLayoutBox(aspectRatio)` for the box, call `runCta(data.ctaId, node)` on press.
2. Register it in `registry.ts` (same `componentRegistry` as carousel/banner/grid).

**Split the cards** when real per-card info arrives: create `ProductCard` / `BusinessCard` / `ServiceCard` in `components/`, keep the `useLayoutBox` width logic from `card.tsx`, and point each registry key at its own component.

**Add a detail page** (see `components/business/`):
- Screen in `components/<feature>/…-screen.tsx`; route file `app/(app)/<name>.tsx`; register `<Stack.Screen name="<name>" options={{ headerShown:false }} />` in `app/(app)/_layout.tsx`; wire the CTA in `register-ctas.ts`.
- Reuse the SDUI `Banner` for image carousels: `<Banner node={{ type:"banner", id, data:{ aspectRatio, pagination, items:[…image nodes] } }} />`.
- Reuse `components/business/curve-tabs.tsx` (`CurveTabs` — animated SVG ink-curve tab bar copied from the uxion MerchL0Tabs design) for tabbed detail pages.

## Dummy data & modes

`use-home-components.ts` holds `DUMMY_BUSINESS` and `DUMMY_CONSUMER` (visibly different — business = blue/supplier-led, consumer = warm/retail). `useHomeComponents(mode)` returns one based on `profileMode`. The Search header has a business/consumer toggle (`ProfileModeToggle`) that also drives a mode-tinted gradient. Replace the arrays with a Convex/API call returning `ComponentNode[]` per mode.

## Conventions & gotchas

- **Theme**: import `{ searchScreen as C }` (flat palette: `C.textMain/textSecondary/textSubtle/bg/canvas/cardBorder/uiSubtle/buttonSurface/buttonText/link`) and `{ FontFamily }` from `@/constants/fonts`. Global brand palette is `palette` in `constants/theme/tokens.ts` (blue brand, amber consumer accent). Status colors (green/amber/red) stay semantic.
- **RN 0.88 gotchas** (SDK 58): use `StyleSheet.absoluteFill` (NOT `absoluteFillObject`, removed); `InteractionManager`/`ViewToken` dropped from generated types; `ScrollView`/`TextInput` refs need `React.ComponentRef<typeof X>`; expo-video uses `fullscreenOptions` (no `allowsFullscreen`); `expo-router` `<Tabs>`/`<Stack>` no longer accept `initialRouteName`. LinearGradient `colors` needs a readonly tuple (`as const` or cast).
- **Sizing**: never hardcode leaf widths/heights — go through `useLayoutBox`. Hosts measure their own width via `onLayout` (respects frame margins).
- **No page padding**: the renderer adds none; components self-space via `node.style` + internal padding.
- After adding a **route**, run `expo export` once to regenerate `.expo/types` so typed `router.push` paths type-check.
