import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { FontFamily } from "@/constants/fonts";
import { lightColors as c } from "@/constants/theme";

type Segment = "products" | "services";

export function BusinessListingsScreen() {
  const insets = useSafeAreaInsets();
  const [segment, setSegment] = useState<Segment>("products");
  const noun = segment === "products" ? "product" : "service";

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.pageTitle}>Listings</Text>
        <Pressable
          style={styles.headerAction}
          onPress={() =>
            router.push({
              pathname: "/(business)/listing/[listingId]",
              params: { listingId: "new" },
            })
          }
        >
          <MaterialIcons name="add" size={18} color={c.text.inverse} />
          <Text style={styles.headerActionText}>Add</Text>
        </Pressable>
      </View>

      {/* Products | Services segment */}
      <View style={styles.segment}>
        {(["products", "services"] as Segment[]).map((s) => {
          const active = segment === s;
          return (
            <Pressable
              key={s}
              onPress={() => setSegment(s)}
              style={[styles.segmentBtn, active && styles.segmentBtnOn]}
            >
              <Text style={[styles.segmentText, active && styles.segmentTextOn]}>
                {s === "products" ? "Products" : "Services"}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.body}>
        <View style={styles.iconWrap}>
          <MaterialIcons
            name={segment === "products" ? "inventory-2" : "home-repair-service"}
            size={28}
            color={c.text.tertiary}
          />
        </View>
        <Text style={styles.emptyTitle}>No {noun}s yet</Text>
        <Text style={styles.emptyDesc}>
          Add your first {noun} so customers can discover and order it.
        </Text>
        <Pressable
          style={styles.primaryBtn}
          onPress={() =>
            router.push({
              pathname: "/(business)/listing/[listingId]",
              params: { listingId: "new" },
            })
          }
        >
          <Text style={styles.primaryBtnText}>Add {noun}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: c.background.card, paddingHorizontal: 20 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 4,
    paddingBottom: 8,
  },
  pageTitle: {
    fontFamily: FontFamily.bold,
    fontSize: 28,
    lineHeight: 34,
    color: c.text.primary,
    letterSpacing: -0.4,
  },
  headerAction: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingLeft: 10,
    paddingRight: 14,
    height: 36,
    borderRadius: 999,
    backgroundColor: c.brand.primary,
  },
  headerActionText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 14,
    color: c.text.inverse,
  },

  segment: {
    flexDirection: "row",
    gap: 4,
    marginTop: 8,
    padding: 4,
    borderRadius: 14,
    backgroundColor: c.background.input,
  },
  segmentBtn: {
    flex: 1,
    height: 38,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  segmentBtnOn: { backgroundColor: c.background.card },
  segmentText: {
    fontFamily: FontFamily.medium,
    fontSize: 14,
    color: c.text.secondary,
  },
  segmentTextOn: { color: c.text.primary, fontFamily: FontFamily.semiBold },

  body: { flex: 1, alignItems: "center", justifyContent: "center", gap: 10 },
  iconWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: c.background.input,
    marginBottom: 2,
  },
  emptyTitle: {
    fontFamily: FontFamily.semiBold,
    fontSize: 18,
    color: c.text.primary,
  },
  emptyDesc: {
    fontFamily: FontFamily.medium,
    fontSize: 14,
    lineHeight: 20,
    color: c.text.secondary,
    textAlign: "center",
    maxWidth: 300,
  },
  primaryBtn: {
    marginTop: 8,
    paddingHorizontal: 22,
    height: 44,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: c.brand.primary,
  },
  primaryBtnText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 15,
    color: c.text.inverse,
  },
});
