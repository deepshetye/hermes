import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import { memo, useCallback, useState } from "react";
import {
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";

import type {
  MediumProductCardItem,
  ProductCardVehicleType,
} from "@/components/ProductCard/types";
import { FontFamily } from "@/constants/fonts";
import { lightColors as c } from "@/constants/theme";

const IMAGE_ASPECT_RATIO = 16 / 9;

const C = {
  card: c.background.card,
  border: c.border.default,
  textMain: c.text.primary,
  textSecondary: c.text.secondary,
  textSubtle: c.text.tertiary,
  star: c.ui.ratingStar,
};

type Props = {
  type: ProductCardVehicleType;
  item: MediumProductCardItem;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  hapticOnPress?: boolean;
};

function TrustPill({ label }: { label: string }) {
  return (
    <View style={styles.trustPill}>
      <Text style={styles.trustPillText}>{label}</Text>
    </View>
  );
}

function ProductImageCarousel({ imageUrls }: { imageUrls: string[] }) {
  const [index, setIndex] = useState(0);
  const [imageWidth, setImageWidth] = useState(0);
  const imageHeight =
    imageWidth > 0 ? Math.round(imageWidth / IMAGE_ASPECT_RATIO) : 0;

  const onScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (!imageWidth) return;
    const next = Math.round(e.nativeEvent.contentOffset.x / imageWidth);
    setIndex(Math.max(0, Math.min(next, imageUrls.length - 1)));
  };

  return (
    <View
      style={styles.carouselWrap}
      onLayout={(e) => {
        const w = Math.floor(e.nativeEvent.layout.width);
        if (w > 0 && w !== imageWidth) setImageWidth(w);
      }}
    >
      <ScrollView
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        scrollEnabled={imageUrls.length > 1 && imageWidth > 0}
        snapToInterval={imageWidth || undefined}
        decelerationRate="fast"
        nestedScrollEnabled
        onMomentumScrollEnd={onScrollEnd}
      >
        {imageWidth > 0
          ? imageUrls.map((uri, i) => (
              <Image
                key={`${uri}-${i}`}
                source={{ uri }}
                style={{ width: imageWidth, height: imageHeight }}
                contentFit="cover"
                transition={200}
                recyclingKey={uri}
              />
            ))
          : null}
      </ScrollView>
      {imageUrls.length > 1 ? (
        <View style={styles.dotsRow}>
          {imageUrls.map((_, i) => (
            <View
              key={i}
              style={[styles.dotItem, i === index && styles.dotItemActive]}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}

export const MediumProductCard = memo(function MediumProductCard({
  type,
  item,
  onPress,
  style,
  hapticOnPress = true,
}: Props) {
  const handlePress = useCallback(() => {
    if (hapticOnPress) {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    onPress?.();
  }, [hapticOnPress, onPress]);

  const trustPills = item.trustPills ?? [];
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
      <ProductImageCarousel imageUrls={item.imageUrls} />
      <View style={styles.cardContent}>
        <View style={styles.cardTop}>
          <View style={styles.cardMain}>
            <Text style={styles.title} numberOfLines={1}>
              {item.title}
            </Text>
            <Text style={styles.specs} numberOfLines={1}>
              {item.specsLine}
            </Text>
            <View style={styles.ratingRow}>
              <View style={styles.ratingPill}>
                <MaterialIcons name="star" size={12} color={C.star} />
                <Text style={styles.ratingPillText}>
                  {item.rating.toFixed(1)} ({item.reviewCount})
                </Text>
              </View>
              <Text style={styles.dot}>·</Text>
              <Text style={styles.nearbyText}>
                {item.distanceKm.toFixed(1)} km away
              </Text>
            </View>
          </View>
          <View style={styles.priceCol}>
            <Text style={styles.price}>₹{item.price}</Text>
            <Text style={styles.priceSub}>{priceSuffix}</Text>
          </View>
        </View>

        {trustPills.length > 0 ? (
          <View style={styles.trustRow}>
            {trustPills.map((label) => (
              <TrustPill key={label} label={label} />
            ))}
          </View>
        ) : null}
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  card: {
    backgroundColor: C.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.border,
    padding: 0,
    marginBottom: 12,
    overflow: "hidden",
  },
  cardPressed: { opacity: 0.94 },
  cardContent: {
    padding: 12,
  },
  carouselWrap: {
    width: "100%",
    aspectRatio: IMAGE_ASPECT_RATIO,
    overflow: "hidden",
    backgroundColor: c.ui.imagePlaceholder,
  },
  dotsRow: {
    position: "absolute",
    bottom: 8,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "center",
    gap: 6,
  },
  dotItem: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: c.ui.glassSurface,
  },
  dotItemActive: {
    width: 14,
    borderRadius: 4,
    backgroundColor: c.background.card,
  },
  cardTop: { flexDirection: "row", alignItems: "center" },
  cardMain: { flex: 1, minWidth: 0 },
  title: { fontFamily: FontFamily.bold, fontSize: 15, color: C.textMain },
  specs: {
    marginTop: 2,
    fontFamily: FontFamily.medium,
    fontSize: 12,
    color: C.textSecondary,
  },
  ratingRow: {
    marginTop: 4,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  ratingPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: c.background.input,
    borderWidth: 1,
    borderColor: C.border,
  },
  ratingPillText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 12,
    color: C.textMain,
  },
  dot: { fontFamily: FontFamily.medium, color: C.textSubtle },
  nearbyText: {
    fontFamily: FontFamily.medium,
    fontSize: 12,
    color: C.textSecondary,
  },
  priceCol: { alignItems: "flex-end" },
  price: { fontFamily: FontFamily.bold, fontSize: 18, color: C.textMain },
  priceSub: {
    fontFamily: FontFamily.medium,
    fontSize: 11,
    color: C.textSubtle,
  },
  trustRow: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 10 },
  trustPill: {
    backgroundColor: c.background.input,
    borderColor: C.border,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  trustPillText: {
    fontFamily: FontFamily.medium,
    fontSize: 11,
    color: C.textSecondary,
  },
});
