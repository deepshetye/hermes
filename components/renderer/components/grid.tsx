import { useMemo, useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { FontFamily } from "@/constants/fonts";
import { searchScreen as C } from "@/constants/theme";

import { RenderNode } from "../component-renderer";
import { LayoutContext, type LayoutBox } from "../layout-context";
import type { ComponentNode, RenderableProps } from "../types";

export interface GridData {
  title?: string;
  description?: string;
  /** Number of columns. Defaults to 2. */
  columns?: number;
  /** Gap between items (row & column). Defaults to 8. */
  gap?: number;
  /** Same aspect ratio for every item; height = itemWidth ÷ aspectRatio. Default 1. */
  aspectRatio?: number;
  /** Grid items — each an `image` or `video` item (with its own ctaId). */
  items: ComponentNode[];
}

export function Grid({ node }: RenderableProps<GridData>) {
  const d = node.data;
  const columns = Math.max(1, d.columns ?? 2);
  const gap = d.gap ?? 8;
  const aspectRatio = d.aspectRatio ?? 1;
  const items = d.items ?? [];

  const [width, setWidth] = useState(0);
  const itemWidth =
    width > 0 ? Math.floor((width - gap * (columns - 1)) / columns) : 0;

  const itemBox = useMemo<LayoutBox>(
    () => () => ({ width: itemWidth, aspectRatio }),
    [itemWidth, aspectRatio],
  );

  if (items.length === 0) return null;

  return (
    <View>
      {d.title || d.description ? (
        <View style={styles.header}>
          {d.title ? (
            <Text style={styles.title} numberOfLines={1}>
              {d.title}
            </Text>
          ) : null}
          {d.description ? (
            <Text style={styles.description} numberOfLines={2}>
              {d.description}
            </Text>
          ) : null}
        </View>
      ) : null}

      <View
        style={styles.gridWrap}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      >
        {itemWidth > 0 ? (
          <LayoutContext.Provider value={itemBox}>
            <View style={[styles.grid, { gap }]}>
              {items.map((item, i) => (
                <RenderNode key={item.id ?? `${item.type}-${i}`} node={item} />
              ))}
            </View>
          </LayoutContext.Provider>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 16, gap: 2, marginBottom: 12 },
  title: { fontFamily: FontFamily.semiBold, fontSize: 18, color: C.textMain },
  description: {
    fontFamily: FontFamily.regular,
    fontSize: 13,
    color: C.textSecondary,
  },
  gridWrap: { marginHorizontal: 16 },
  grid: { flexDirection: "row", flexWrap: "wrap" },
});
