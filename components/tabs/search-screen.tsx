import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Animated,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ComponentRenderer, useHomeComponents } from "@/components/renderer";
import { RollingHint } from "@/components/search/rolling-hint";
import { type DiscoveryMode } from "@/components/tabs/search-discovery-sections";
import { FontFamily } from "@/constants/fonts";
import { searchScreen as C } from "@/constants/theme";
import { getCurrentLocationLabel } from "@/lib/current-location";
import { pickLocation } from "@/lib/location-picker-bridge";

/** Scroll offset (px) over which the search box collapses from 3 lines to 1. */
const COLLAPSE_RANGE = 64;

/** Mode-tinted wash behind the header + search, so business/consumer reads at a glance. */
const BUSINESS_GRADIENT = ["#7DB2F7", "#EAF3FE"] as const; // cool blue — professional / B2B
const CONSUMER_GRADIENT = ["#FFC480", "#FFF3E4"] as const; // warm amber — approachable / retail

/** Expanded hint: example natural-language queries that roll vertically. */
const EXAMPLE_QUERIES = [
  "50 kg rice at ₹5/kg",
  "Mujhe mere business ke liye plastic cup chahiye",
  "Steel almirah suppliers in Delhi",
  "500 cotton t-shirts, bulk order",
  "Office chairs under ₹2000 each",
];

/** Collapsed hint: what you can search for, rolling one at a time. */
const SEARCH_TARGETS = [
  "Search for products",
  "Search for services",
  "Search for businesses",
  "Search for requirements",
  "Search for jobs",
];

const PROFILE_MODES = [
  { mode: "business", icon: "storefront", label: "Business profile" },
  { mode: "consumer", icon: "person", label: "Consumer" },
] as const;

/** Segmented view toggle: swaps the listings shown on the page (no navigation). */
function ProfileModeToggle({
  value,
  onChange,
}: {
  value: DiscoveryMode;
  onChange: (mode: DiscoveryMode) => void;
}) {
  return (
    <View style={styles.toggle}>
      {PROFILE_MODES.map(({ mode, icon, label }) => {
        const active = value === mode;
        return (
          <Pressable
            key={mode}
            style={[styles.toggleSeg, active && styles.toggleSegActive]}
            onPress={() => {
              if (active) return;
              void Haptics.selectionAsync();
              onChange(mode);
            }}
            hitSlop={4}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            accessibilityLabel={label}
          >
            <MaterialIcons
              name={icon}
              size={18}
              color={active ? "#fff" : C.textSecondary}
            />
          </Pressable>
        );
      })}
    </View>
  );
}

export function SearchScreen() {
  const insets = useSafeAreaInsets();
  const [address, setAddress] = useState<string | null>(null);
  const [profileMode, setProfileMode] = useState<DiscoveryMode>("business");
  const [collapsed, setCollapsed] = useState(false);

  const scrollY = useRef(new Animated.Value(0)).current;
  const hintHeight = useRef(
    scrollY.interpolate({
      inputRange: [0, COLLAPSE_RANGE],
      outputRange: [60, 22],
      extrapolate: "clamp",
    }),
  ).current;
  const boxRadius = useRef(
    scrollY.interpolate({
      inputRange: [0, COLLAPSE_RANGE],
      outputRange: [16, 22],
      extrapolate: "clamp",
    }),
  ).current;

  const onScroll = Animated.event(
    [{ nativeEvent: { contentOffset: { y: scrollY } } }],
    {
      useNativeDriver: false,
      listener: (e: NativeSyntheticEvent<NativeScrollEvent>) => {
        const next = e.nativeEvent.contentOffset.y > COLLAPSE_RANGE * 0.6;
        setCollapsed((prev) => (prev === next ? prev : next));
      },
    },
  );

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const label = await getCurrentLocationLabel();
      if (!cancelled && label) setAddress(label);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const openAddressPicker = useCallback(async () => {
    const v = await pickLocation();
    if (v) setAddress(v.label);
  }, []);

  const homeComponents = useHomeComponents(profileMode);

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={profileMode === "business" ? BUSINESS_GRADIENT : CONSUMER_GRADIENT}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={{ paddingTop: insets.top }}
      >
        <View style={styles.header}>
          <View style={styles.topBar}>
            <Pressable
              style={styles.brandBlock}
              onPress={openAddressPicker}
              hitSlop={6}
            >
              <Text style={styles.brand}>PRODUX</Text>
              <View style={styles.addressRow}>
                <MaterialIcons name="location-on" size={14} color={C.link} />
                <Text style={styles.address} numberOfLines={1}>
                  {address ?? "Set your location"}
                </Text>
                <MaterialIcons
                  name="keyboard-arrow-down"
                  size={16}
                  color={C.textSubtle}
                />
              </View>
            </Pressable>
            <ProfileModeToggle value={profileMode} onChange={setProfileMode} />
          </View>
        </View>

        <View style={styles.stickySearch}>
          <Pressable
            onPress={() => router.push("/(app)/search")}
            accessibilityRole="search"
            accessibilityLabel="Search"
          >
            <Animated.View style={[styles.searchBox, { borderRadius: boxRadius }]}>
              <MaterialIcons
                name="auto-awesome"
                size={20}
                color="#6D5BD0"
                style={styles.searchIcon}
              />
              <Animated.View style={[styles.hintArea, { height: hintHeight }]}>
                <RollingHint
                  phrases={collapsed ? SEARCH_TARGETS : EXAMPLE_QUERIES}
                  numberOfLines={collapsed ? 1 : 3}
                  textStyle={styles.hintText}
                />
              </Animated.View>
            </Animated.View>
          </Pressable>
        </View>
      </LinearGradient>

      <Animated.ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.feedContent}
        showsVerticalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
      >
        <ComponentRenderer nodes={homeComponents} />

        <View style={styles.footer}>
          <Text style={styles.footerMade}>Made With ❤️</Text>
          <Text style={styles.footerBrand}>produx</Text>
        </View>
      </Animated.ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  header: { paddingTop: 4 },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 10,
  },
  brandBlock: { flex: 1, marginRight: 12 },
  brand: {
    fontFamily: FontFamily.bold,
    fontSize: 20,
    letterSpacing: 1,
    color: C.textMain,
  },
  addressRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    marginTop: 2,
  },
  address: {
    flexShrink: 1,
    fontFamily: FontFamily.regular,
    fontSize: 13,
    color: C.textSecondary,
  },
  toggle: {
    flexDirection: "row",
    backgroundColor: C.uiSubtle,
    borderRadius: 999,
    padding: 3,
    gap: 2,
  },
  toggleSeg: {
    width: 38,
    height: 32,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
  },
  toggleSegActive: { backgroundColor: C.buttonSurface },
  scroll: { flex: 1 },
  stickySearch: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: C.cardBorder,
  },
  searchBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    backgroundColor: C.bg,
    borderWidth: 1,
    borderColor: C.cardBorder,
    paddingHorizontal: 14,
    paddingVertical: 10,
    overflow: "hidden",
  },
  searchIcon: { marginTop: 1 },
  hintArea: { flex: 1, overflow: "hidden" },
  hintText: {
    fontFamily: FontFamily.regular,
    fontSize: 15,
    lineHeight: 20,
    color: C.textSecondary,
  },
  feedContent: { paddingBottom: 60 },
  footer: { paddingTop: 20 },
  footerMade: {
    fontFamily: FontFamily.medium,
    fontSize: 12,
    lineHeight: 16,
    color: C.textSecondary,
    textAlign: "center",
  },
  footerBrand: {
    fontFamily: FontFamily.bold,
    marginTop: 2,
    fontSize: 24,
    lineHeight: 28,
    color: C.textSecondary,
    textAlign: "center",
  },
});
