import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { router, useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Banner, type BannerData, type ComponentNode } from "@/components/renderer";
import { FontFamily } from "@/constants/fonts";
import { searchScreen as C } from "@/constants/theme";

import { CurveTabs, type CurveTab } from "./curve-tabs";

const TABS: CurveTab[] = [
  { id: "info", label: "Info" },
  { id: "products", label: "Products" },
  { id: "services", label: "Services" },
];

export function BusinessDetailScreen() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ name?: string; location?: string }>();
  const [activeTab, setActiveTab] = useState("info");

  const businessName = params.name || "Produx Traders";
  const businessLocation = params.location || "Andheri West, Mumbai";

  // Reuse the SDUI Banner for the images carousel.
  const imagesNode = useMemo<ComponentNode<BannerData>>(
    () => ({
      type: "banner",
      id: "business-images",
      data: {
        aspectRatio: 1.5,
        pagination: true,
        paginationType: "dots",
        items: Array.from({ length: 4 }, (_, i) => ({
          type: "image",
          id: `bi-${i}`,
          data: { uri: `https://picsum.photos/seed/bizdetail${i}/1200/800` },
        })),
      },
    }),
    [],
  );

  const openMaps = () => {
    const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      businessLocation,
    )}`;
    void Linking.openURL(url).catch(() => {});
  };

  const activeLabel = TABS.find((t) => t.id === activeTab)?.label ?? "";

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.topBar}>
        <Pressable
          style={styles.backBtn}
          onPress={() => router.back()}
          hitSlop={8}
        >
          <MaterialIcons name="chevron-left" size={28} color={C.textMain} />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
        showsVerticalScrollIndicator={false}
      >
        <Banner node={imagesNode} />

        <View style={styles.header}>
          <Text style={styles.name} numberOfLines={2}>
            {businessName}
          </Text>
          <Pressable style={styles.locationRow} onPress={openMaps} hitSlop={6}>
            <MaterialIcons name="location-on" size={16} color={C.link} />
            <Text style={styles.location} numberOfLines={1}>
              {businessLocation}
            </Text>
            <MaterialIcons name="open-in-new" size={13} color={C.link} />
          </Pressable>
        </View>

        <View style={styles.tabsBar}>
          <CurveTabs
            tabs={TABS}
            selectedId={activeTab}
            onSelect={(t) => setActiveTab(t.id)}
          />
        </View>

        <View style={styles.tabContent}>
          <Text style={styles.comingSoon}>{activeLabel} coming soon</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.canvas },
  topBar: { paddingHorizontal: 8, paddingVertical: 4 },
  backBtn: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  header: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 12, gap: 4 },
  name: { fontFamily: FontFamily.bold, fontSize: 24, color: C.textMain },
  locationRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  location: {
    flexShrink: 1,
    fontFamily: FontFamily.medium,
    fontSize: 14,
    color: C.link,
    textDecorationLine: "underline",
  },
  tabsBar: {
    marginTop: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: C.cardBorder,
  },
  tabContent: { padding: 32, alignItems: "center" },
  comingSoon: {
    fontFamily: FontFamily.medium,
    fontSize: 15,
    color: C.textSubtle,
  },
});
