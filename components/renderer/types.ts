import type { ComponentType } from "react";

/**
 * A single server-driven UI node. The API returns an array of these; `type`
 * selects the component from the registry and `data` is the full payload that
 * component needs to render (aspect ratio, asset links, nested items, …).
 *
 * Nested layouts (e.g. a carousel) carry their children inside `data` as more
 * `ComponentNode`s and render them with the same `RenderNode`, so any type can
 * be composed inside any container.
 */
/**
 * Layout config for the common frame that wraps every component. Sent by the
 * API as plain JSON; every value defaults to 0 when omitted.
 */
export interface ComponentStyle {
  marginTop?: number;
  marginBottom?: number;
  marginLeft?: number;
  marginRight?: number;
  paddingTop?: number;
  paddingBottom?: number;
  paddingLeft?: number;
  paddingRight?: number;
  borderTopLeftRadius?: number;
  borderTopRightRadius?: number;
  borderBottomLeftRadius?: number;
  borderBottomRightRadius?: number;
}

export interface ComponentNode<T = Record<string, unknown>> {
  type: string;
  /** Stable id from the API, used as the list key (falls back to type+index). */
  id?: string;
  /** Render order — lower ranks first. Falls back to array order when omitted. */
  rank?: number;
  /** Layout of the common wrapper frame (margins, paddings, corner radii). */
  style?: ComponentStyle;
  /** Everything the component needs to render. */
  data: T;
}

/** Props every registered component receives: the whole node. */
export interface RenderableProps<T = Record<string, unknown>> {
  node: ComponentNode<T>;
}

/**
 * A registry entry: the component plus an optional data guard (middleware).
 * `validate` returns true when the node carries the data this component needs;
 * when it returns false the node is omitted from rendering.
 */
export interface ComponentDefinition<T = any> {
  component: ComponentType<RenderableProps<T>>;
  validate?: (node: ComponentNode<T>) => boolean;
}

/** Map of API `type` → component definition. */
export type ComponentRegistry = Record<string, ComponentDefinition>;
