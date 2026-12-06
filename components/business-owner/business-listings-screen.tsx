import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { router } from "expo-router";
import { useState } from "react";
import { FlatList, Image, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { FontFamily } from "@/constants/fonts";
import { lightColors as c } from "@/constants/theme";
import {
  categoryLabel,
  updateListing,
  useListings,
  type Listing,
} from "@/lib/listings";

type Segment = "products" | "services";

function openEditor(listingId: string) {
  router.push({
    pathname: "/(business)/listing/[listingId]",
    params: { listingId },
  });
}

function ListingCard({ item }: { item: Listing }) {
  const isProduct = item.type === "product";
  const priceLine = isProduct
    ? `₹${item.price}${item.unitType ? ` / ${item.unitType}` : ""}`
    : `₹${item.price}`;
  const meta = [categoryLabel(item.categoryId), priceLine]
    .filter(Boolean)
    .join(" · ");

  return (
    <Pressable style={styles.card} onPress={() => openEditor(item.id)}>
      <View style={styles.thumb}>
        {item.photos[0] ? (
          <Image source={{ uri: item.photos[0] }} style={styles.thumbImg} />
        ) : (
          <MaterialIcons
            name={isProduct ? "inventory-2" : "home-repair-service"}
            size={24}
            color={c.text.tertiary}
          />
        )}
      </View>

      <View style={styles.cardMain}>
        <Text style={styles.cardTitle} numberOfLines={1}>
          {item.name}
        </Text>
        <Text style={styles.cardMeta} numberOfLines={1}>
          {meta}
        </Text>
        <View style={styles.badges}>
          {!item.visible ? (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>Hidden</Text>
            </View>
          ) : null}
          {isProduct && item.inStock === false ? (
            <View style={[styles.badge, styles.badgeWarn]}>
              <Text style={[styles.badgeText, styles.badgeTextWarn]}>
                Out of stock
              </Text>
            </View>
          ) : null}
        </View>
      </View>

      <Pressable
        style={styles.eyeBtn}
        hitSlop={8}
        onPress={() => void updateListing(item.id, { visible: !item.visible })}
      >
        <MaterialIcons
          name={item.visible ? "visibility" : "visibility-off"}
          size={20}
          color={item.visible ? c.brand.primary : c.text.tertiary}
        />
      </Pressable>
    </Pressable>
  );
}

export function BusinessListingsScreen() {
  const insets = useSafeAreaInsets();
  const [segment, setSegment] = useState<Segment>("products");
  const { listings, loading } = useListings();
  const noun = segment === "products" ? "product" : "service";
  const type = segment === "products" ? "product" : "service";
  const data = listings.filter((l) => l.type === type);

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.pageTitle}>Listings</Text>
        <Pressable
          style={styles.headerAction}
          onPress={() => openEditor("new")}
        >
          <MaterialIcons name="add" size={18} color={c.text.inverse} />
          <Text style={styles.headerActionText}>Add</Text>
        </Pressable>
      </View>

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

      {data.length === 0 ? (
        <View style={styles.body}>
          <View style={styles.iconWrap}>
            <MaterialIcons
              name={segment === "products" ? "inventory-2" : "home-repair-service"}
              size={28}
              color={c.text.tertiary}
            />
          </View>
          <Text style={styles.emptyTitle}>
            {loading ? "Loading…" : `No ${noun}s yet`}
          </Text>
          {!loading ? (
            <>
              <Text style={styles.emptyDesc}>
                Add your first {noun} so customers can discover and order it.
              </Text>
              <Pressable style={styles.primaryBtn} onPress={() => openEditor("new")}>
                <Text style={styles.primaryBtnText}>Add {noun}</Text>
              </Pressable>
            </>
          ) : null}
        </View>
      ) : (
        <FlatList
          data={data}
          keyExtractor={(l) => l.id}
          renderItem={({ item }) => <ListingCard item={item} />}
          contentContainerStyle={{ paddingVertical: 12, paddingBottom: insets.bottom + 24 }}
          showsVerticalScrollIndicator={false}
        />
      )}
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
  segmentText: { fontFamily: FontFamily.medium, fontSize: 14, color: c.text.secondary },
  segmentTextOn: { color: c.text.primary, fontFamily: FontFamily.semiBold },

  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: c.border.default,
  },
  thumb: {
    width: 56,
    height: 56,
    borderRadius: 12,
    backgroundColor: c.background.input,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  thumbImg: { width: "100%", height: "100%" },
  cardMain: { flex: 1, minWidth: 0, gap: 2 },
  cardTitle: { fontFamily: FontFamily.semiBold, fontSize: 15, color: c.text.primary },
  cardMeta: { fontFamily: FontFamily.medium, fontSize: 13, color: c.text.secondary },
  badges: { flexDirection: "row", gap: 6, marginTop: 2 },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: c.background.input,
  },
  badgeText: { fontFamily: FontFamily.medium, fontSize: 11, color: c.text.secondary },
  badgeWarn: { backgroundColor: c.status.warningBg },
  badgeTextWarn: { color: c.status.warningText },
  eyeBtn: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },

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
  emptyTitle: { fontFamily: FontFamily.semiBold, fontSize: 18, color: c.text.primary },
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
  primaryBtnText: { fontFamily: FontFamily.semiBold, fontSize: 15, color: c.text.inverse },
});
