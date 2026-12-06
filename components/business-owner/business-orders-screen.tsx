import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { FontFamily } from "@/constants/fonts";
import { lightColors as c } from "@/constants/theme";

const FILTERS = ["All", "Unpaid", "Partial", "Paid"] as const;
type Filter = (typeof FILTERS)[number];

export function BusinessOrdersScreen() {
  const insets = useSafeAreaInsets();
  const [filter, setFilter] = useState<Filter>("All");

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.pageTitle}>Orders</Text>
        <Pressable
          style={styles.headerAction}
          onPress={() =>
            router.push({
              pathname: "/(business)/order/[orderId]",
              params: { orderId: "new" },
            })
          }
        >
          <MaterialIcons name="add" size={18} color={c.text.inverse} />
          <Text style={styles.headerActionText}>New invoice</Text>
        </Pressable>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterBar}
        contentContainerStyle={styles.filterScroll}
      >
        {FILTERS.map((f) => {
          const active = filter === f;
          return (
            <Pressable
              key={f}
              onPress={() => setFilter(f)}
              style={[styles.chip, active && styles.chipOn]}
            >
              <Text style={[styles.chipText, active && styles.chipTextOn]}>{f}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={styles.body}>
        <View style={styles.iconWrap}>
          <MaterialIcons name="receipt-long" size={28} color={c.text.tertiary} />
        </View>
        <Text style={styles.emptyTitle}>No orders yet</Text>
        <Text style={styles.emptyDesc}>
          Create and send invoices to customers — they’ll appear here with their
          payment status.
        </Text>
        <Pressable
          style={styles.primaryBtn}
          onPress={() =>
            router.push({
              pathname: "/(business)/order/[orderId]",
              params: { orderId: "new" },
            })
          }
        >
          <Text style={styles.primaryBtnText}>New invoice</Text>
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

  filterBar: { flexGrow: 0, flexShrink: 0, marginTop: 6 },
  filterScroll: { gap: 8, paddingVertical: 8, paddingRight: 20 },
  chip: {
    paddingHorizontal: 16,
    height: 34,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: c.border.default,
    alignItems: "center",
    justifyContent: "center",
  },
  chipOn: { backgroundColor: c.text.primary, borderColor: c.text.primary },
  chipText: {
    fontFamily: FontFamily.medium,
    fontSize: 14,
    color: c.text.secondary,
  },
  chipTextOn: { color: c.text.inverse, fontFamily: FontFamily.semiBold },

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
