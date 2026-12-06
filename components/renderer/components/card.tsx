import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { Image } from "expo-image";
import {
  type DimensionValue,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { FontFamily } from "@/constants/fonts";
import { searchScreen as C } from "@/constants/theme";

import { runCta } from "../cta";
import { useLayoutBox } from "../layout-context";
import type { RenderableProps } from "../types";

export type CardVariant = "large" | "medium" | "small" | "horizontal" | "row";

/**
 * Shared data for the three card kinds (business / product / service). Fields
 * are optional and only shown when present, so each kind supplies what it has.
 * These will split into dedicated components once per-kind info is finalised.
 */
export interface CardData {
  variant?: CardVariant;
  /** Fill the parent width instead of using the variant's fixed width. */
  flex?: boolean;
  imageUri?: string;
  /** Background image for the horizontal variant (falls back to imageUri). */
  bgUri?: string;
  title?: string;
  subtitle?: string;
  price?: string;
  mrp?: string;
  rating?: number;
  badge?: string;
  ctaId?: string;
}

const FIXED_WIDTH: Record<CardVariant, number> = {
  large: 240,
  medium: 170,
  small: 132,
  horizontal: 300,
  row: 320,
};

const SCALE: Record<CardVariant, { title: number; sub: number; price: number; pad: number }> = {
  large: { title: 16, sub: 12, price: 16, pad: 12 },
  medium: { title: 14, sub: 11, price: 15, pad: 10 },
  small: { title: 13, sub: 10, price: 14, pad: 8 },
  horizontal: { title: 14, sub: 11, price: 15, pad: 8 },
  row: { title: 15, sub: 12, price: 15, pad: 12 },
};

function Rating({ value }: { value: number }) {
  return (
    <View style={styles.ratingRow}>
      <MaterialIcons name="star" size={12} color="#FFB020" />
      <Text style={styles.ratingText}>{value.toFixed(1)}</Text>
    </View>
  );
}

function PriceRow({ price, mrp }: { price?: string; mrp?: string; size?: number }) {
  if (!price && !mrp) return null;
  return (
    <View style={styles.priceRow}>
      {price ? <Text style={styles.price}>{price}</Text> : null}
      {mrp ? <Text style={styles.mrp}>{mrp}</Text> : null}
    </View>
  );
}

function Badge({ label }: { label: string }) {
  return (
    <View style={styles.badge}>
      <Text style={styles.badgeText}>{label}</Text>
    </View>
  );
}

export function Card({ node }: RenderableProps<CardData>) {
  const d = node.data;
  const variant = d.variant ?? "medium";
  const s = SCALE[variant];

  const box = useLayoutBox(1);
  const width: DimensionValue =
    typeof box.width === "number"
      ? box.width
      : d.flex
        ? "100%"
        : FIXED_WIDTH[variant];

  const onPress = () => runCta(d.ctaId, node);

  if (variant === "row") {
    return (
      <Pressable style={[styles.rowCard, { width }]} onPress={onPress}>
        <View style={styles.rowThumbWrap}>
          <Image source={{ uri: d.imageUri }} style={styles.rowThumb} contentFit="cover" />
          {d.badge ? (
            <View style={styles.badgeOnImage}>
              <Badge label={d.badge} />
            </View>
          ) : null}
        </View>
        <View style={styles.rowBody}>
          {d.subtitle ? (
            <Text style={[styles.subtitle, { fontSize: s.sub }]} numberOfLines={1}>
              {d.subtitle}
            </Text>
          ) : null}
          {d.title ? (
            <Text style={[styles.title, { fontSize: s.title }]} numberOfLines={2}>
              {d.title}
            </Text>
          ) : null}
          <View style={styles.rowMeta}>
            {d.rating != null ? <Rating value={d.rating} /> : null}
            <PriceRow price={d.price} mrp={d.mrp} size={s.price} />
          </View>
        </View>
      </Pressable>
    );
  }

  if (variant === "horizontal") {
    return (
      <Pressable style={[styles.hCard, { width, aspectRatio: 0.78 }]} onPress={onPress}>
        <Image
          source={{ uri: d.bgUri ?? d.imageUri }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
        />
        <View style={styles.hBottom}>
          <View style={styles.hThumbWrap}>
            <Image source={{ uri: d.imageUri }} style={styles.hThumb} contentFit="cover" />
          </View>
          <View style={styles.hTexts}>
            <View>
              {d.subtitle ? (
                <Text style={styles.subtitle} numberOfLines={1}>
                  {d.subtitle}
                </Text>
              ) : null}
              {d.title ? (
                <Text style={styles.title} numberOfLines={2}>
                  {d.title}
                </Text>
              ) : null}
            </View>
            <View style={styles.hMetaRow}>
              <PriceRow price={d.price} mrp={d.mrp} />
              {d.rating != null ? <Rating value={d.rating} /> : null}
              {d.badge ? <Badge label={d.badge} /> : null}
            </View>
          </View>
        </View>
      </Pressable>
    );
  }

  return (
    <Pressable style={[styles.card, { width }]} onPress={onPress}>
      <View style={styles.imageWrap}>
        <Image source={{ uri: d.imageUri }} style={styles.image} contentFit="cover" />
        {d.badge ? (
          <View style={styles.badgeOnImage}>
            <Badge label={d.badge} />
          </View>
        ) : null}
      </View>
      <View style={[styles.body, { padding: s.pad }]}>
        {d.subtitle ? (
          <Text style={[styles.subtitle, { fontSize: s.sub }]} numberOfLines={1}>
            {d.subtitle}
          </Text>
        ) : null}
        {d.title ? (
          <Text style={[styles.title, { fontSize: s.title }]} numberOfLines={2}>
            {d.title}
          </Text>
        ) : null}
        {d.rating != null ? <Rating value={d.rating} /> : null}
        <PriceRow price={d.price} mrp={d.mrp} size={s.price} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: C.bg,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: C.cardBorder,
    overflow: "hidden",
  },
  imageWrap: { width: "100%", aspectRatio: 1, backgroundColor: C.uiSubtle },
  image: { flex: 1 },
  badgeOnImage: { position: "absolute", top: 8, left: 8 },
  body: { gap: 3 },
  subtitle: { fontFamily: FontFamily.regular, color: C.textSubtle },
  title: { fontFamily: FontFamily.semiBold, color: C.textMain, lineHeight: 19 },
  ratingRow: { flexDirection: "row", alignItems: "center", gap: 2 },
  ratingText: {
    fontFamily: FontFamily.medium,
    fontSize: 12,
    color: C.textSecondary,
  },
  priceRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  price: { fontFamily: FontFamily.bold, fontSize: 14, color: C.textMain },
  mrp: {
    fontFamily: FontFamily.medium,
    fontSize: 12,
    color: C.textSubtle,
    textDecorationLine: "line-through",
  },
  badge: {
    backgroundColor: "#0E9A60",
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  badgeText: { fontFamily: FontFamily.bold, fontSize: 10, color: "#FFFFFF" },

  // Row (search-result) variant — image left, info right, full width.
  rowCard: {
    flexDirection: "row",
    gap: 12,
    padding: 10,
    backgroundColor: C.bg,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: C.cardBorder,
  },
  rowThumbWrap: {
    width: 96,
    height: 96,
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: C.uiSubtle,
  },
  rowThumb: { flex: 1 },
  rowBody: { flex: 1, justifyContent: "center", gap: 4 },
  rowMeta: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 2 },

  // Horizontal (bg-image) variant
  hCard: { borderRadius: 16, overflow: "hidden", backgroundColor: C.uiSubtle },
  hBottom: {
    position: "absolute",
    left: 10,
    right: 10,
    bottom: 10,
    backgroundColor: C.bg,
    borderRadius: 12,
    padding: 8,
    flexDirection: "row",
    gap: 10,
  },
  hThumbWrap: {
    borderRadius: 10,
    overflow: "hidden",
    backgroundColor: C.uiSubtle,
  },
  hThumb: { width: 84, aspectRatio: 1 },
  hTexts: { flex: 1, justifyContent: "space-between" },
  hMetaRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 6 },
});
