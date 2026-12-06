import * as Haptics from "expo-haptics";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedProps,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import Svg, { Defs, LinearGradient, Path, Stop } from "react-native-svg";

import { FontFamily } from "@/constants/fonts";

import {
  TAB_CURVE_STROKE,
  TAB_ROW_PADDING,
  tabCentre,
  tabCurvePath,
} from "./tab-curve";

const AnimatedPath = Animated.createAnimatedComponent(Path);

const ROW_HEIGHT = 46;
const MIN_TAB_WIDTH = 80;
const CURVE_TIMING = { duration: 380, easing: Easing.bezier(0.3, 0, 0, 1) };

export type CurveTab = { id: string; label: string };

/**
 * Horizontal tab bar with the morphing ink curve from the Merch L0 design:
 * a baseline that rises over the selected tab, with the label fading between
 * weights/colours. Stripped of coachmarks / impression tracking.
 */
export function CurveTabs({
  tabs,
  selectedId,
  onSelect,
  ink = "#1A1A1A",
  idle = "#9AA0A6",
}: {
  tabs: CurveTab[];
  selectedId: string;
  onSelect: (tab: CurveTab) => void;
  ink?: string;
  idle?: string;
}) {
  const [width, setWidth] = useState(0);

  const count = tabs.length;
  const tabWidth =
    count && width
      ? Math.max(MIN_TAB_WIDTH, (width - TAB_ROW_PADDING * 2) / count)
      : 0;
  const rowWidth = tabWidth * count + TAB_ROW_PADDING * 2;
  const selectedIndex = tabs.findIndex((t) => t.id === selectedId);
  const centreX = selectedIndex >= 0 ? tabCentre(selectedIndex, tabWidth) : 0;
  const baseY = ROW_HEIGHT - TAB_CURVE_STROKE / 2;

  const centre = useSharedValue(0);
  useEffect(() => {
    if (tabWidth > 0 && selectedIndex >= 0) {
      centre.value = withTiming(centreX, CURVE_TIMING);
    }
  }, [centre, centreX, tabWidth, selectedIndex]);

  const curveProps = useAnimatedProps(
    () => ({ d: tabCurvePath(centre.value, tabWidth, rowWidth, baseY) }),
    [tabWidth, rowWidth, baseY],
  );

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      scrollEnabled={rowWidth > width}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
    >
      <View style={[styles.row, { width: rowWidth || width || undefined }]}>
        {tabWidth > 0 && selectedIndex >= 0 ? (
          <Svg
            pointerEvents="none"
            width={rowWidth}
            height={ROW_HEIGHT}
            style={StyleSheet.absoluteFill}
          >
            <Defs>
              <LinearGradient
                id="curveTabsInk"
                x1="0"
                y1="0"
                x2={rowWidth}
                y2="0"
                gradientUnits="userSpaceOnUse"
              >
                <Stop offset="0" stopColor={ink} stopOpacity={0} />
                <Stop
                  offset={centreX / rowWidth}
                  stopColor={ink}
                  stopOpacity={1}
                />
                <Stop offset="1" stopColor={ink} stopOpacity={0} />
              </LinearGradient>
            </Defs>
            <AnimatedPath
              animatedProps={curveProps}
              fill="none"
              stroke="url(#curveTabsInk)"
              strokeWidth={TAB_CURVE_STROKE}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </Svg>
        ) : null}

        <View style={styles.tabs}>
          {tabs.map((tab, i) => {
            const active = i === selectedIndex;
            return (
              <Pressable
                key={tab.id}
                style={[styles.tab, { width: tabWidth }]}
                onPress={() => {
                  if (!active) {
                    void Haptics.impactAsync(
                      Haptics.ImpactFeedbackStyle.Rigid,
                    ).catch(() => {});
                  }
                  onSelect(tab);
                }}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
              >
                <Text
                  allowFontScaling={false}
                  numberOfLines={1}
                  style={[
                    styles.label,
                    {
                      color: active ? ink : idle,
                      fontFamily: active ? FontFamily.semiBold : FontFamily.medium,
                    },
                  ]}
                >
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { height: ROW_HEIGHT },
  tabs: {
    height: ROW_HEIGHT,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: TAB_ROW_PADDING,
  },
  tab: {
    height: ROW_HEIGHT,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  label: { fontSize: 14, lineHeight: 20 },
});
