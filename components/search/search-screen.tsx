import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { useCallback, useMemo, useState, type ComponentProps } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ComponentRenderer, type ComponentNode } from "@/components/renderer";
import { SearchBar } from "@/components/search/search-bar";
import { FontFamily } from "@/constants/fonts";
import { searchScreen as C } from "@/constants/theme";
import { useModal } from "@/providers/modal-provider";

type IconName = ComponentProps<typeof MaterialIcons>["name"];

const QUICK_FILTERS: { id: string; label: string; icon: IconName }[] = [
  { id: "gst", label: "GST-verified", icon: "verified-user" },
  { id: "ratings", label: "Ratings", icon: "star" },
  { id: "certifications", label: "Certifications", icon: "workspace-premium" },
  { id: "verified", label: "Verified", icon: "verified" },
  { id: "product", label: "Product", icon: "inventory-2" },
  { id: "service", label: "Service", icon: "miscellaneous-services" },
];

/**
 * Dummy ranked results: a mix of businesses, products, services and requirements
 * ordered by confidence (closest match first). No tabs — all kinds share one
 * list and the renderer lays them out full-width. Wire to a search API later.
 */
function searchResults(): ComponentNode[] {
  const row = (
    type: string,
    id: string,
    data: Record<string, unknown>,
  ): ComponentNode => ({ type, id, data: { variant: "row", ...data } });

  const req = (
    id: string,
    title: string,
    description: string,
    tags: string[],
    meta: string,
  ): ComponentNode => ({
    type: "requirement-card",
    id,
    data: { title, description, tags, meta },
  });

  const pool: { confidence: number; node: ComponentNode }[] = [
    {
      confidence: 0.98,
      node: req(
        "req-0",
        "Need 500 kg basmati rice, monthly supply",
        "Looking for a reliable wholesaler for premium basmati rice, delivered monthly to our Delhi warehouse. GST invoice mandatory. Samples required before first order. Long-term contract preferred for consistent quality and pricing.",
        ["Bulk", "Food grains", "Monthly", "GST invoice"],
        "Qty 500kg · Budget ₹40k · Delhi",
      ),
    },
    {
      confidence: 0.95,
      node: row("business-card", "biz-0", {
        imageUri: "https://picsum.photos/seed/sr-biz0/400/400",
        title: "Sharma Rice Traders",
        subtitle: "Rice & grains · Delhi",
        badge: "GST ✓",
        rating: 4.6,
        ctaId: "biz",
      }),
    },
    {
      confidence: 0.91,
      node: row("product-card", "prod-0", {
        imageUri: "https://picsum.photos/seed/sr-prod0/400/400",
        title: "Premium Basmati Rice 25kg",
        subtitle: "FreshBrand",
        price: "₹1,499",
        mrp: "₹1,899",
        rating: 4.4,
        ctaId: "prod",
      }),
    },
    {
      confidence: 0.86,
      node: req(
        "req-1",
        "Packaging boxes for 10kg rice bags",
        "Need food-grade corrugated boxes to pack 10kg rice bags. Recurring order, roughly 2000 boxes a month. Printing of our logo required.",
        ["Packaging", "Recurring", "Custom print"],
        "Qty 2000/mo · Mumbai",
      ),
    },
    {
      confidence: 0.8,
      node: row("service-card", "svc-0", {
        imageUri: "https://picsum.photos/seed/sr-svc0/400/400",
        title: "Cold storage & warehousing",
        subtitle: "By StoreWell Logistics",
        price: "From ₹8/kg",
        rating: 4.2,
        ctaId: "svc",
      }),
    },
    {
      confidence: 0.74,
      node: row("business-card", "biz-1", {
        imageUri: "https://picsum.photos/seed/sr-biz1/400/400",
        title: "Agro Exports Pvt Ltd",
        subtitle: "Grains & pulses · Pune",
        badge: "Verified",
        rating: 4.1,
        ctaId: "biz",
      }),
    },
    {
      confidence: 0.68,
      node: row("product-card", "prod-1", {
        imageUri: "https://picsum.photos/seed/sr-prod1/400/400",
        title: "Jute Rice Bags (pack of 100)",
        subtitle: "PackPro",
        price: "₹899",
        rating: 3.9,
        ctaId: "prod",
      }),
    },
  ];

  return pool.sort((a, b) => b.confidence - a.confidence).map((p) => p.node);
}

export function SearchScreen() {
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const { open } = useModal();

  const openFilter = useCallback(
    () => open("filter", { selected, onApply: setSelected }),
    [open, selected],
  );

  const toggleFilter = useCallback((id: string) => {
    void Haptics.selectionAsync();
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const hasQuery = query.trim().length > 0;
  const resultsNode = useMemo<ComponentNode>(
    () => ({
      type: "grid",
      id: "search-results",
      data: { columns: 1, gap: 12, items: searchResults() },
    }),
    [],
  );

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.topRow}>
        <Pressable
          style={styles.backBtn}
          onPress={() => router.back()}
          hitSlop={8}
        >
          <MaterialIcons name="arrow-back" size={24} color={C.textMain} />
        </Pressable>
        <View style={styles.searchFill}>
          <SearchBar
            mode="input"
            value={query}
            onChangeText={setQuery}
            autoFocus
          />
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.pillsScroll}
        contentContainerStyle={styles.pillsRow}
        keyboardShouldPersistTaps="handled"
      >
        <Pressable style={styles.filterPill} onPress={openFilter}>
          <MaterialIcons name="tune" size={16} color={C.textMain} />
          <Text style={styles.filterPillText}>Filter</Text>
          {selected.size > 0 ? (
            <View style={styles.filterBadge}>
              <Text style={styles.filterBadgeText}>{selected.size}</Text>
            </View>
          ) : null}
        </Pressable>

        {QUICK_FILTERS.map((f) => {
          const active = selected.has(f.id);
          return (
            <Pressable
              key={f.id}
              style={[styles.pill, active && styles.pillActive]}
              onPress={() => toggleFilter(f.id)}
            >
              <MaterialIcons
                name={f.icon}
                size={14}
                color={active ? C.buttonText : C.textSecondary}
              />
              <Text style={[styles.pillText, active && styles.pillTextActive]}>
                {f.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <ScrollView
        style={styles.resultsScroll}
        contentContainerStyle={[
          styles.results,
          { paddingBottom: insets.bottom + 24 },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {hasQuery ? (
          <ComponentRenderer nodes={[resultsNode]} />
        ) : (
          <View style={styles.empty}>
            <Text style={styles.emptyText}>
              Search businesses, products, services & requirements
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.canvas },
  topRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 6,
    paddingHorizontal: 12,
    paddingTop: 4,
    paddingBottom: 8,
  },
  backBtn: {
    width: 36,
    height: 54,
    alignItems: "center",
    justifyContent: "center",
  },
  searchFill: { flex: 1 },
  pillsScroll: { flexGrow: 0, flexShrink: 0 },
  pillsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  filterPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: C.bg,
    borderWidth: 1,
    borderColor: C.textMain,
    borderRadius: 999,
    paddingHorizontal: 14,
    height: 36,
  },
  filterPillText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 13,
    color: C.textMain,
  },
  filterBadge: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 5,
    backgroundColor: C.buttonSurface,
    alignItems: "center",
    justifyContent: "center",
  },
  filterBadgeText: {
    fontFamily: FontFamily.bold,
    fontSize: 11,
    color: C.buttonText,
  },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: C.uiSubtle,
    borderRadius: 999,
    paddingHorizontal: 12,
    height: 36,
  },
  pillActive: { backgroundColor: C.buttonSurface },
  pillText: {
    fontFamily: FontFamily.medium,
    fontSize: 13,
    color: C.textSecondary,
  },
  pillTextActive: { color: C.buttonText },
  resultsScroll: { flex: 1 },
  results: { paddingTop: 4 },
  empty: { padding: 40, alignItems: "center" },
  emptyText: {
    fontFamily: FontFamily.medium,
    fontSize: 14,
    color: C.textSubtle,
    textAlign: "center",
  },
});
