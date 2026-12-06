import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import { memo, useCallback } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";

import type {
  ProductCardVehicleType,
  XsProductCardItem,
} from "@/components/ProductCard/types";
import { FontFamily } from "@/constants/fonts";
import { lightColors as c } from "@/constants/theme";

const CARD_WIDTH = 168;
const IMAGE_ASPECT_RATIO = 16 / 9;

const C = {
  card: c.background.card,
  border: c.border.default,
  textMain: c.text.primary,
  textSecondary: c.text.secondary,
  textSubtle: c.text.tertiary,
  star: c.ui.ratingStar,
  imageBg: c.ui.imagePlaceholder,
};

type Props = {
  type: ProductCardVehicleType;
  item: XsProductCardItem;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  hapticOnPress?: boolean;
};

export const XsProductCard = memo(function XsProductCard({
  type,
  item,
  onPress,
  style,
  hapticOnPress = true,
}: Props) {
  void type;

  const handlePress = useCallback(() => {
    if (hapticOnPress) {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    onPress?.();
  }, [hapticOnPress, onPress]);

  const priceSuffix = item.priceSuffix ?? "/ day";

  return (
    <Pressable
      style={({ pressed }) => [
        styles.card,
        pressed && onPress && styles.cardPressed,
        style,
      ]}
      onPress={onPress ? handlePress : undefined}
      disabled={!onPress}
    >
      <Image
        source={{ uri: item.imageUrl }}
        style={styles.image}
        contentFit="cover"
        transition={150}
      />
      <View style={styles.body}>
        <Text style={styles.title} numberOfLines={1}>
          {item.title}
        </Text>
        <Text style={styles.specs} numberOfLines={1}>
          {item.specsLine}
        </Text>
        <View style={styles.footerRow}>
          <Text style={styles.price}>
            ₹{item.price.toLocaleString("en-IN")}
            <Text style={styles.priceUnit}>{priceSuffix}</Text>
          </Text>
          {item.rating != null ? (
            <View style={styles.ratingPill}>
              <MaterialIcons name="star" size={10} color={C.star} />
              <Text style={styles.ratingText}>{item.rating.toFixed(1)}</Text>
            </View>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  card: {
    width: CARD_WIDTH,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.card,
    overflow: "hidden",
  },
  cardPressed: {
    opacity: 0.9,
  },
  image: {
    width: "100%",
    aspectRatio: IMAGE_ASPECT_RATIO,
    backgroundColor: C.imageBg,
  },
  body: {
    padding: 10,
    gap: 2,
  },
  title: {
    fontFamily: FontFamily.semiBold,
    fontSize: 13,
    lineHeight: 17,
    color: C.textMain,
  },
  specs: {
    fontFamily: FontFamily.regular,
    fontSize: 11,
    lineHeight: 14,
    color: C.textSecondary,
  },
  footerRow: {
    marginTop: 2,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 6,
  },
  price: {
    flex: 1,
    fontFamily: FontFamily.semiBold,
    fontSize: 13,
    lineHeight: 18,
    color: C.textMain,
  },
  priceUnit: {
    fontFamily: FontFamily.regular,
    fontSize: 11,
    color: C.textSecondary,
  },
  ratingPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: c.background.input,
    borderWidth: 1,
    borderColor: C.border,
  },
  ratingText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 10,
    color: C.textMain,
  },
});
