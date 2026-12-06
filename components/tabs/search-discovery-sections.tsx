import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import { router } from "expo-router";
import { memo, useCallback, useMemo } from "react";
import {
  FlatList,
  ListRenderItem,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import Animated, {
  useAnimatedStyle,
  useFrameCallback,
  useSharedValue,
} from "react-native-reanimated";

import { FontFamily } from "@/constants/fonts";
import {
  HOST_PERK_BANNERS,
  TRUST_STRIP_ITEMS,
  WHY_PRODUX_ITEMS,
  type DiscoveryIcon,
} from "@/constants/search-discovery";
import { lightColors as c, searchScreen as C } from "@/constants/theme";
import { useMarketplaceListings } from "@/hooks/use-marketplace-listings";
import type { MarketplaceVehicle } from "@/lib/marketplace-vehicle";

const VEHICLE_CARD_WIDTH = 268;
const VEHICLE_CARD_GAP = 12;
const HOST_BANNER_WIDTH = 300;
const HOST_BANNER_GAP = 12;
const HORIZONTAL_INSET = 0;

type VehicleSection = {
  id: string;
  title: string;
  subtitle?: string;
  cars: MarketplaceVehicle[];
};

function SectionHeader({
  title,
  subtitle,
  actionLabel,
  onAction,
}: {
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <View style={styles.sectionHeader}>
      <View style={styles.sectionHeaderText}>
        <Text style={styles.sectionTitle}>{title}</Text>
      </View>
      {actionLabel && onAction ? (
        <Pressable
          onPress={() => {
            void Haptics.selectionAsync();
            onAction();
          }}
          hitSlop={8}
          style={styles.sectionAction}
        >
          <Text style={styles.sectionActionLabel}>{actionLabel}</Text>
          <MaterialIcons name="chevron-right" size={18} color={C.link} />
        </Pressable>
      ) : null}
    </View>
  );
}

/** Matches `search-screen` `scrollContent.paddingHorizontal`. */
const SEARCH_SCREEN_PADDING_X = 20;
const TRUST_PILL_GAP = 6;

/** Trust strip marquee speed in logical pixels per second. */
const TRUST_SCROLL_SPEED_PX_PER_SEC = 42;

function TrustPill({ label, icon }: { label: string; icon: DiscoveryIcon }) {
  return (
    <View style={styles.trustItem}>
      <View style={styles.trustIconWrap}>
        <MaterialIcons name={icon} size={13} color={C.tabActive} />
      </View>
      <Text style={styles.trustLabel}>{label}</Text>
    </View>
  );
}

function TrustStrip() {
  const segmentWidth = useSharedValue(0);
  const scrollOffset = useSharedValue(0);

  useFrameCallback((frame) => {
    "worklet";
    const width = segmentWidth.value;
    if (width <= 0) return;

    const dt = Math.min((frame.timeSincePreviousFrame ?? 16) / 1000, 0.032);
    scrollOffset.value =
      (scrollOffset.value + TRUST_SCROLL_SPEED_PX_PER_SEC * dt) % width;
  });

  const trackStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: -Math.floor(scrollOffset.value) }],
  }));

  const onSegmentLayout = (segmentContentWidth: number) => {
    if (segmentContentWidth <= 0) return;
    // One loop = pills in a segment + gap before the duplicate segment.
    const loopWidth = segmentContentWidth + TRUST_PILL_GAP;
    const prev = segmentWidth.value;
    if (Math.abs(loopWidth - prev) < 0.5) return;

    if (prev > 0) {
      scrollOffset.value = scrollOffset.value % loopWidth;
    }
    segmentWidth.value = loopWidth;
  };

  return (
    <View
      style={styles.trustStripWrap}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Animated.View style={[styles.trustStripTrack, trackStyle]}>
        <View
          style={styles.trustStripSegment}
          onLayout={(e) => onSegmentLayout(e.nativeEvent.layout.width)}
        >
          {TRUST_STRIP_ITEMS.map((item) => (
            <TrustPill key={item.id} label={item.label} icon={item.icon} />
          ))}
        </View>
        <View style={styles.trustStripSegment}>
          {TRUST_STRIP_ITEMS.map((item) => (
            <TrustPill
              key={`dup-${item.id}`}
              label={item.label}
              icon={item.icon}
            />
          ))}
        </View>
      </Animated.View>
    </View>
  );
}

const VehicleCarouselCard = memo(function VehicleCarouselCard({
  car,
  onPress,
}: {
  car: MarketplaceVehicle;
  onPress: (car: MarketplaceVehicle) => void;
}) {
  return (
    <Pressable
      style={({ pressed }) => [
        styles.vehicleCard,
        pressed && styles.vehicleCardPressed,
      ]}
      onPress={() => {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress(car);
      }}
    >
      <Image
        source={{ uri: car.imageUrls[0] }}
        style={styles.vehicleImage}
        contentFit="cover"
        transition={200}
      />
      <View style={styles.vehicleBody}>
        <View style={styles.vehicleTopRow}>
          <Text style={styles.vehicleTitle} numberOfLines={1}>
            {car.title}
          </Text>
          <View style={styles.vehicleRating}>
            <MaterialIcons name="star" size={12} color={c.ui.ratingStar} />
            <Text style={styles.vehicleRatingText}>
              {car.rating.toFixed(1)}
            </Text>
          </View>
        </View>
        <Text style={styles.vehicleMeta} numberOfLines={1}>
          {car.type} · {car.transmission} · {car.seats} seats
        </Text>
        <View style={styles.vehicleBottomRow}>
          <Text style={styles.vehicleDistance}>
            {car.distanceKm.toFixed(1)} km · {car.locationLabel}
          </Text>
          <View style={styles.vehiclePriceWrap}>
            <Text style={styles.vehiclePrice}>₹{car.pricePerDay}</Text>
            <Text style={styles.vehiclePriceSub}>/day</Text>
          </View>
        </View>
      </View>
    </Pressable>
  );
});

function VehicleCarousel({
  section,
  onCarPress,
}: {
  section: VehicleSection;
  onCarPress: (car: MarketplaceVehicle) => void;
}) {
  const renderItem: ListRenderItem<MarketplaceVehicle> = useCallback(
    ({ item }) => <VehicleCarouselCard car={item} onPress={onCarPress} />,
    [onCarPress],
  );

  const keyExtractor = useCallback((item: MarketplaceVehicle) => item.id, []);

  const getItemLayout = useCallback(
    (_: ArrayLike<MarketplaceVehicle> | null | undefined, index: number) => ({
      length: VEHICLE_CARD_WIDTH + VEHICLE_CARD_GAP,
      offset: (VEHICLE_CARD_WIDTH + VEHICLE_CARD_GAP) * index,
      index,
    }),
    [],
  );

  return (
    <View style={styles.sectionBlock}>
      <SectionHeader
        title={section.title}
        subtitle={section.subtitle}
        actionLabel="See all"
        onAction={() => {
          router.push({
            pathname: "/(app)/self-drive-results",
            params: {
              location: "",
              startAt: new Date().toISOString(),
              endAt: new Date(Date.now() + 4 * 3600000).toISOString(),
              doorstep: "0",
            },
          });
        }}
      />
      <FlatList
        data={section.cars}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        horizontal
        showsHorizontalScrollIndicator={false}
        nestedScrollEnabled
        decelerationRate="fast"
        snapToInterval={VEHICLE_CARD_WIDTH + VEHICLE_CARD_GAP}
        snapToAlignment="start"
        contentContainerStyle={styles.vehicleListContent}
        getItemLayout={getItemLayout}
      />
    </View>
  );
}

function HostPerkBanner({
  title,
  subtitle,
  icon,
  accent,
  width,
  onPress,
}: {
  title: string;
  subtitle: string;
  icon: DiscoveryIcon;
  accent: string;
  width: number;
  onPress: () => void;
}) {
  return (
    <Pressable
      style={({ pressed }) => [
        styles.hostBanner,
        { backgroundColor: accent, width },
        pressed && styles.hostBannerPressed,
      ]}
      onPress={() => {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress();
      }}
    >
      <View style={styles.hostBannerIconWrap}>
        <MaterialIcons name={icon} size={22} color={C.tabActive} />
      </View>
      <Text style={styles.hostBannerTitle}>{title}</Text>
      <Text style={styles.hostBannerSubtitle}>{subtitle}</Text>
      <View style={styles.hostBannerLink}>
        <Text style={styles.hostBannerLinkLabel}>Start hosting</Text>
        <MaterialIcons name="arrow-forward" size={14} color={C.link} />
      </View>
    </Pressable>
  );
}

function HostPerksCarousel({ onStartHosting }: { onStartHosting: () => void }) {
  const { width } = useWindowDimensions();
  const cardWidth = Math.min(HOST_BANNER_WIDTH, width - 40);

  return (
    <View style={styles.sectionBlock}>
      <SectionHeader
        title="Earn with Produx"
        subtitle="Turn your vehicle into income — host on your schedule."
      />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        nestedScrollEnabled
        decelerationRate="fast"
        snapToInterval={cardWidth + HOST_BANNER_GAP}
        contentContainerStyle={styles.hostListContent}
      >
        {HOST_PERK_BANNERS.map((banner) => (
          <HostPerkBanner
            key={banner.id}
            width={cardWidth}
            title={banner.title}
            subtitle={banner.subtitle}
            icon={banner.icon}
            accent={banner.accent}
            onPress={onStartHosting}
          />
        ))}
      </ScrollView>
    </View>
  );
}

function WhyProduxGrid() {
  return (
    <View style={styles.sectionBlock}>
      <SectionHeader title="Why choose Produx" />
      <View style={styles.whyGrid}>
        {WHY_PRODUX_ITEMS.map((item) => (
          <View key={item.id} style={styles.whyCard}>
            <View style={styles.whyIconWrap}>
              <MaterialIcons name={item.icon} size={20} color={C.tabActive} />
            </View>
            <Text style={styles.whyTitle}>{item.title}</Text>
            <Text style={styles.whyDescription}>{item.description}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function buildVehicleSections(vehicles: MarketplaceVehicle[]): VehicleSection[] {
  if (vehicles.length === 0) return [];

  const nearby = [...vehicles]
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, 8);

  const recommendations = [...vehicles]
    .filter((v) => v.deliveryAvailable || v.rating >= 4.6)
    .sort((a, b) => b.rating - a.rating)
    .slice(0, 8);

  return [
    {
      id: "recommendations",
      title: "Recommended near you",
      subtitle: "Cars and bikes available for booking.",
      cars: recommendations.length > 0 ? recommendations : nearby,
    },
  ];
}

export type DiscoveryMode = "consumer" | "business";

export function SearchDiscoveryFeed({
  mode = "consumer",
}: {
  mode?: DiscoveryMode;
}) {
  const { vehicles } = useMarketplaceListings();
  const vehicleSections = useMemo(
    () => buildVehicleSections(vehicles),
    [vehicles],
  );

  const handleCarPress = useCallback((car: MarketplaceVehicle) => {
    router.push({
      pathname: "/(app)/self-drive-car",
      params: { carId: car.id },
    });
  }, []);

  const handleStartHosting = useCallback(() => {
    router.push("/(app)/(tabs)/profile");
  }, []);

  const listings = vehicleSections.filter((section) => section.cars.length > 0);
  const isBusiness = mode === "business";

  return (
    <View style={styles.feed}>
      {/* Business profile leads with supplier/selling prompts; consumer browses listings. */}
      {isBusiness ? (
        <HostPerksCarousel onStartHosting={handleStartHosting} />
      ) : null}

      {listings.map((section) => (
        <VehicleCarousel
          key={section.id}
          section={section}
          onCarPress={handleCarPress}
        />
      ))}

      {isBusiness ? null : (
        <>
          <WhyProduxGrid />
          <HostPerksCarousel onStartHosting={handleStartHosting} />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  feed: {
    gap: 20,
  },
  sectionBlock: {
    gap: 10,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12,
  },
  sectionHeaderText: {
    flex: 1,
    gap: 2,
  },
  sectionTitle: {
    fontFamily: FontFamily.semiBold,
    fontSize: 16,
    lineHeight: 22,
    color: C.textMain,
  },
  sectionSubtitle: {
    fontFamily: FontFamily.regular,
    fontSize: 13,
    lineHeight: 18,
    color: C.textSecondary,
  },
  sectionAction: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: 2,
  },
  sectionActionLabel: {
    fontFamily: FontFamily.semiBold,
    fontSize: 13,
    lineHeight: 18,
    color: C.link,
  },
  trustStripWrap: {
    marginHorizontal: -SEARCH_SCREEN_PADDING_X,
    overflow: "hidden",
    paddingVertical: 2,
  },
  trustStripTrack: {
    flexDirection: "row",
    alignItems: "center",
    gap: TRUST_PILL_GAP,
  },
  trustStripSegment: {
    flexDirection: "row",
    alignItems: "center",
    gap: TRUST_PILL_GAP,
  },
  trustItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: TRUST_PILL_GAP,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: C.uiSubtle,
    borderWidth: 1,
    borderColor: C.cardBorder,
  },
  trustIconWrap: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: C.bg,
  },
  trustLabel: {
    fontFamily: FontFamily.medium,
    fontSize: 11,
    lineHeight: 14,
    color: C.textMain,
  },
  vehicleListContent: {
    gap: VEHICLE_CARD_GAP,
    paddingRight: HORIZONTAL_INSET,
  },
  vehicleCard: {
    width: VEHICLE_CARD_WIDTH,
    borderRadius: 16,
    backgroundColor: C.bg,
    borderWidth: 1,
    borderColor: C.cardBorder,
    overflow: "hidden",
  },
  vehicleCardPressed: {
    opacity: 0.94,
  },
  vehicleImage: {
    width: "100%",
    height: 148,
    backgroundColor: C.uiSubtle,
  },
  vehicleBody: {
    padding: 12,
    gap: 4,
  },
  vehicleTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  vehicleTitle: {
    flex: 1,
    fontFamily: FontFamily.semiBold,
    fontSize: 14,
    lineHeight: 18,
    color: C.textMain,
  },
  vehicleRating: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  vehicleRatingText: {
    fontFamily: FontFamily.medium,
    fontSize: 12,
    lineHeight: 16,
    color: C.textSecondary,
  },
  vehicleMeta: {
    fontFamily: FontFamily.regular,
    fontSize: 12,
    lineHeight: 16,
    color: C.textSecondary,
  },
  vehicleBottomRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: 8,
    marginTop: 4,
  },
  vehicleDistance: {
    flex: 1,
    fontFamily: FontFamily.regular,
    fontSize: 11,
    lineHeight: 15,
    color: C.textSubtle,
  },
  vehiclePriceWrap: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 2,
  },
  vehiclePrice: {
    fontFamily: FontFamily.bold,
    fontSize: 16,
    lineHeight: 20,
    color: C.textMain,
  },
  vehiclePriceSub: {
    fontFamily: FontFamily.regular,
    fontSize: 11,
    lineHeight: 14,
    color: C.textSubtle,
  },
  hostListContent: {
    gap: HOST_BANNER_GAP,
    paddingRight: HORIZONTAL_INSET,
  },
  hostBanner: {
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: c.ui.glassBorder,
    gap: 8,
  },
  hostBannerPressed: {
    opacity: 0.94,
  },
  hostBannerIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: c.ui.glassSurface,
  },
  hostBannerTitle: {
    fontFamily: FontFamily.semiBold,
    fontSize: 16,
    lineHeight: 22,
    color: C.textMain,
  },
  hostBannerSubtitle: {
    fontFamily: FontFamily.regular,
    fontSize: 13,
    lineHeight: 19,
    color: C.textSecondary,
  },
  hostBannerLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    marginTop: 4,
  },
  hostBannerLinkLabel: {
    fontFamily: FontFamily.semiBold,
    fontSize: 13,
    lineHeight: 18,
    color: C.link,
  },
  whyGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  whyCard: {
    width: "48%",
    flexGrow: 1,
    minWidth: 148,
    borderRadius: 16,
    padding: 14,
    backgroundColor: C.bg,
    borderWidth: 1,
    borderColor: C.cardBorder,
    gap: 6,
  },
  whyIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: C.uiSubtle,
  },
  whyTitle: {
    fontFamily: FontFamily.semiBold,
    fontSize: 14,
    lineHeight: 20,
    color: C.textMain,
  },
  whyDescription: {
    fontFamily: FontFamily.regular,
    fontSize: 12,
    lineHeight: 17,
    color: C.textSecondary,
  },
});
