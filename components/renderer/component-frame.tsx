import type { ReactNode } from "react";
import { View, type ViewStyle } from "react-native";

import type { ComponentStyle } from "./types";

/**
 * The common first layer wrapping every rendered component. Applies the
 * API-supplied margins, paddings and corner radii (each defaulting to 0), then
 * renders the component inside. When any corner is rounded it clips the content
 * so images/videos follow the radius.
 */
export function ComponentFrame({
  style,
  children,
}: {
  style?: ComponentStyle;
  children: ReactNode;
}) {
  const s = style ?? {};

  const topLeft = s.borderTopLeftRadius ?? 0;
  const topRight = s.borderTopRightRadius ?? 0;
  const bottomLeft = s.borderBottomLeftRadius ?? 0;
  const bottomRight = s.borderBottomRightRadius ?? 0;
  const hasRadius = topLeft > 0 || topRight > 0 || bottomLeft > 0 || bottomRight > 0;

  const frameStyle: ViewStyle = {
    marginTop: s.marginTop ?? 0,
    marginBottom: s.marginBottom ?? 0,
    marginLeft: s.marginLeft ?? 0,
    marginRight: s.marginRight ?? 0,
    paddingTop: s.paddingTop ?? 0,
    paddingBottom: s.paddingBottom ?? 0,
    paddingLeft: s.paddingLeft ?? 0,
    paddingRight: s.paddingRight ?? 0,
    borderTopLeftRadius: topLeft,
    borderTopRightRadius: topRight,
    borderBottomLeftRadius: bottomLeft,
    borderBottomRightRadius: bottomRight,
    ...(hasRadius ? { overflow: "hidden" } : null),
  };

  return <View style={frameStyle}>{children}</View>;
}
