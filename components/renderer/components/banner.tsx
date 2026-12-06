import { useMemo, useState } from "react";
import {
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { FontFamily } from "@/constants/fonts";

import { RenderNode } from "../component-renderer";
import { LayoutContext, type LayoutBox } from "../layout-context";
import type { ComponentNode, RenderableProps } from "../types";

type PaginationType = "dots" | "number";

export interface BannerData {
  /** Full width; height = width ÷ aspectRatio. Defaults to 2. */
  aspectRatio?: number;
  /** One or more slides, each an `image` or `video` item (with its own ctaId). */
  items: ComponentNode[];
  /** Show the pager indicator at the bottom. */
  pagination?: boolean;
  /** "dots" or "number" (2/5). Defaults to "dots". */
  paginationType?: PaginationType;
}

function Pagination({
  type,
  count,
  index,
}: {
  type: PaginationType;
  count: number;
  index: number;
}) {
  if (type === "number") {
    return (
      <View style={styles.numberPill}>
        <Text style={styles.numberText}>
          {index + 1}/{count}
        </Text>
      </View>
    );
  }
  return (
    <View style={styles.dots}>
      {Array.from({ length: count }, (_, i) => (
        <View key={i} style={[styles.dot, i === index && styles.dotActive]} />
      ))}
    </View>
  );
}

export function Banner({ node }: RenderableProps<BannerData>) {
  const d = node.data;
  const aspectRatio = d.aspectRatio ?? 2;
  const items = d.items ?? [];
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState(0);
  const multiple = items.length > 1;

  // Slides fill the banner width; height comes from the banner's aspect ratio.
  const itemBox = useMemo<LayoutBox>(
    () => () => ({ width: "100%", aspectRatio }),
    [aspectRatio],
  );

  const onMomentumEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (width > 0) setIndex(Math.round(e.nativeEvent.contentOffset.x / width));
  };

  if (items.length === 0) return null;

  return (
    <View style={styles.root} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {width > 0 ? (
        <LayoutContext.Provider value={itemBox}>
          {multiple ? (
            <>
              <ScrollView
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                onMomentumScrollEnd={onMomentumEnd}
                scrollEventThrottle={16}
              >
                {items.map((item, i) => (
                  <View key={item.id ?? `${item.type}-${i}`} style={{ width }}>
                    <RenderNode node={item} />
                  </View>
                ))}
              </ScrollView>
              {d.pagination ? (
                <View style={styles.paginationWrap} pointerEvents="none">
                  <Pagination
                    type={d.paginationType ?? "dots"}
                    count={items.length}
                    index={index}
                  />
                </View>
              ) : null}
            </>
          ) : (
            <View style={{ width }}>
              <RenderNode node={items[0]} />
            </View>
          )}
        </LayoutContext.Provider>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { width: "100%" },
  paginationWrap: {
    position: "absolute",
    bottom: 10,
    left: 0,
    right: 0,
    alignItems: "center",
  },
  dots: { flexDirection: "row", gap: 6 },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "rgba(255,255,255,0.55)",
  },
  dotActive: { width: 18, backgroundColor: "#FFFFFF" },
  numberPill: {
    backgroundColor: "rgba(0,0,0,0.55)",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  numberText: { color: "#FFFFFF", fontFamily: FontFamily.semiBold, fontSize: 12 },
});
