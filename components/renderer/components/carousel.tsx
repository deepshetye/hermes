import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useVideoPlayer, VideoView } from "expo-video";
import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { FontFamily } from "@/constants/fonts";
import { searchScreen as C } from "@/constants/theme";

import { RenderNode } from "../component-renderer";
import { LayoutContext, type LayoutBox } from "../layout-context";
import type { ComponentNode, RenderableProps } from "../types";

/** Background that fills the whole carousel view. */
type Background =
  | { kind: "color"; color: string }
  | { kind: "gradient"; colors: string[] } // rendered top → bottom
  | { kind: "image"; uri: string }
  | { kind: "video"; uri: string };

/** One tab: a label and its own items (items array inside the array of tabs). */
type CarouselTab = { label: string; items: ComponentNode[] };

export interface CarouselData {
  background?: Background;
  title?: string;
  description?: string;
  /** Text colour for title/description over the background. Defaults to dark. */
  textColor?: string;
  tabbed?: boolean;
  /** Shared height for every item; widths adjust to the item's aspect ratio. */
  itemHeight?: number;
  /** Items for a plain carousel. */
  items?: ComponentNode[];
  /** Tabs for a tabbed carousel (each tab carries its own items array). */
  tabs?: CarouselTab[];
}

function gradientTuple(
  colors: string[] | undefined,
): readonly [string, string, ...string[]] {
  const c = colors && colors.length >= 2 ? colors : ["#00000000", "#00000000"];
  return c as [string, string, ...string[]];
}

function VideoBackground({ uri }: { uri: string }) {
  const player = useVideoPlayer(uri, (p) => {
    p.loop = true;
    p.muted = true;
    p.play();
  });
  return (
    <VideoView
      style={StyleSheet.absoluteFill}
      player={player}
      contentFit="cover"
      nativeControls={false}
    />
  );
}

function CarouselBackground({ background }: { background?: Background }) {
  if (!background) return null;
  switch (background.kind) {
    case "color":
      return (
        <View
          style={[StyleSheet.absoluteFill, { backgroundColor: background.color }]}
        />
      );
    case "gradient":
      return (
        <LinearGradient
          colors={gradientTuple(background.colors)}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      );
    case "image":
      return (
        <Image
          source={{ uri: background.uri }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
        />
      );
    case "video":
      return <VideoBackground uri={background.uri} />;
    default:
      return null;
  }
}

export function Carousel({ node }: RenderableProps<CarouselData>) {
  const d = node.data;
  const itemHeight = d.itemHeight ?? 160;
  const textColor = d.textColor ?? C.textMain;
  const tabbed = !!d.tabbed && !!d.tabs && d.tabs.length > 0;

  const [activeTab, setActiveTab] = useState(0);
  const items = tabbed
    ? (d.tabs?.[activeTab]?.items ?? [])
    : (d.items ?? []);

  const itemBox = useMemo<LayoutBox>(
    () => (aspectRatio) => ({ height: itemHeight, aspectRatio }),
    [itemHeight],
  );

  return (
    <View style={styles.root}>
      <CarouselBackground background={d.background} />

      <View style={styles.content}>
        {d.title || d.description ? (
          <View style={styles.header}>
            {d.title ? (
              <Text style={[styles.title, { color: textColor }]} numberOfLines={1}>
                {d.title}
              </Text>
            ) : null}
            {d.description ? (
              <Text
                style={[styles.description, { color: textColor }]}
                numberOfLines={2}
              >
                {d.description}
              </Text>
            ) : null}
          </View>
        ) : null}

        {tabbed ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.tabsRow}
          >
            {d.tabs?.map((tab, i) => {
              const active = i === activeTab;
              return (
                <Pressable
                  key={`${tab.label}-${i}`}
                  onPress={() => setActiveTab(i)}
                  style={[styles.tab, active && styles.tabActive]}
                >
                  <Text
                    style={[
                      styles.tabLabel,
                      { color: textColor },
                      active ? styles.tabLabelActive : styles.tabLabelIdle,
                    ]}
                  >
                    {tab.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        ) : null}

        <LayoutContext.Provider value={itemBox}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.itemsRow}
          >
            {items.map((item, i) => (
              <RenderNode key={item.id ?? `${item.type}-${i}`} node={item} />
            ))}
          </ScrollView>
        </LayoutContext.Provider>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { position: "relative", overflow: "hidden" },
  content: { paddingVertical: 16, gap: 12 },
  header: { paddingHorizontal: 16, gap: 2 },
  title: { fontFamily: FontFamily.bold, fontSize: 18 },
  description: { fontFamily: FontFamily.regular, fontSize: 13, opacity: 0.85 },
  tabsRow: { flexDirection: "row", gap: 8, paddingHorizontal: 16 },
  tab: {
    paddingBottom: 6,
    borderBottomWidth: 2,
    borderBottomColor: "transparent",
  },
  tabActive: { borderBottomColor: C.buttonSurface },
  tabLabel: { fontFamily: FontFamily.semiBold, fontSize: 14 },
  tabLabelActive: { opacity: 1 },
  tabLabelIdle: { opacity: 0.55 },
  itemsRow: { flexDirection: "row", gap: 12, paddingHorizontal: 16 },
});
