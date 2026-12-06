import { createContext, useContext } from "react";
import type { ViewStyle } from "react-native";

/**
 * Produces the outer box style for a component from its aspect ratio when it is
 * rendered inside a container. The host decides the constraining dimension and
 * the aspect ratio fills the other:
 *  - carousel → fixed height, width = height × aspectRatio
 *  - banner   → full width, height = width ÷ aspectRatio
 *  - grid     → computed column width, height derived
 *
 * The default (no container) is full width — so a size-dependent component
 * (image/video/card) dropped straight into a feed still renders sensibly.
 */
export type LayoutBox = (aspectRatio: number) => ViewStyle;

const DEFAULT_BOX: LayoutBox = (aspectRatio) => ({ width: "100%", aspectRatio });

export const LayoutContext = createContext<LayoutBox>(DEFAULT_BOX);

export function useLayoutBox(aspectRatio: number): ViewStyle {
  return useContext(LayoutContext)(aspectRatio);
}
