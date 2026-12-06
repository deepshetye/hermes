import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import {
  useCallback,
  useMemo,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react";
import {
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  XsProductCard,
  selfDriveCarToXsProductCard,
} from "@/components/ProductCard/XS";
import { PricingPolicySection } from "@/components/self-drive/pricing-policy-section";
import { FontFamily } from "@/constants/fonts";
import { lightColors as c, searchScreen as C } from "@/constants/theme";
import { useSession } from "@/contexts/session-context";
import type { Id } from "@/convex/_generated/dataModel";
import { useQuery } from "convex/react";
import { anyApi } from "convex/server";

import {
  marketplaceVehicleSubtitle,
  type MarketplaceVehicle,
} from "@/lib/marketplace-vehicle";

type IconName = ComponentProps<typeof MaterialIcons>["name"];

function HeroCarousel({
  imageUrls,
  topInset,
}: {
  imageUrls: string[];
  topInset: number;
}) {
  const { width } = useWindowDimensions();
  const [index, setIndex] = useState(0);
  const heroHeight = Math.round(width * 0.58);

  const onScrollEnd = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (!width) return;
      const next = Math.round(e.nativeEvent.contentOffset.x / width);
      setIndex(Math.max(0, Math.min(next, imageUrls.length - 1)));
    },
    [imageUrls.length, width],
  );

  return (
    <View
      style={[
        styles.heroWrap,
        { height: heroHeight + topInset, paddingTop: topInset },
      ]}
    >
      <ScrollView
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={onScrollEnd}
        scrollEventThrottle={16}
      >
        {imageUrls.map((uri, i) => (
          <Image
            key={`${uri}-${i}`}
            source={{ uri }}
            style={{ width, height: heroHeight }}
            contentFit="cover"
            transition={200}
          />
        ))}
      </ScrollView>
      <LinearGradient
        colors={[c.ui.scrimDark, "transparent", c.background.overlay]}
        locations={[0, 0.35, 1]}
        style={styles.heroGradient}
        pointerEvents="none"
      />
      {imageUrls.length > 1 ? (
        <View style={styles.heroDots}>
          {imageUrls.map((_, i) => (
            <View
              key={i}
              style={[styles.heroDot, index === i && styles.heroDotActive]}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}

function SectionCard({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <View style={styles.sectionCard}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.sectionBody}>{children}</View>
    </View>
  );
}

function InfoRow({
  icon,
  label,
  value,
  last,
}: {
  icon: IconName;
  label: string;
  value: string;
  last?: boolean;
}) {
  return (
    <View style={[styles.infoRow, !last && styles.infoRowBorder]}>
      <View style={styles.infoIconWrap}>
        <MaterialIcons name={icon} size={18} color={C.textMain} />
      </View>
      <View style={styles.infoText}>
        <Text style={styles.infoLabel}>{label}</Text>
        <Text style={styles.infoValue}>{value}</Text>
      </View>
    </View>
  );
}

function MetricCell({
  value,
  label,
  last,
}: {
  value: string;
  label: string;
  last?: boolean;
}) {
  return (
    <View style={[styles.metricCell, !last && styles.metricCellBorder]}>
      <Text style={styles.metricValue}>{value}</Text>
      <Text style={styles.metricLabel}>{label}</Text>
    </View>
  );
}

function FeatureRow({ label, last }: { label: string; last?: boolean }) {
  return (
    <View style={[styles.featureRow, !last && styles.infoRowBorder]}>
      <MaterialIcons name="check-circle" size={18} color={C.tabActive} />
      <Text style={styles.featureLabel}>{label}</Text>
    </View>
  );
}

function TagChip({
  label,
  tone = "neutral",
}: {
  label: string;
  tone?: "neutral" | "lime";
}) {
  return (
    <View style={[styles.tagChip, tone === "lime" && styles.tagChipLime]}>
      <Text
        style={[
          styles.tagChipLabel,
          tone === "lime" && styles.tagChipLabelLime,
        ]}
      >
        {label}
      </Text>
    </View>
  );
}

function InclusionPill({ icon, label }: { icon: IconName; label: string }) {
  return (
    <View style={styles.inclusionPill}>
      <MaterialIcons name={icon} size={14} color={C.textMain} />
      <Text style={styles.inclusionLabel}>{label}</Text>
    </View>
  );
}

/* ─── Review data ────────────────────────────────────────────────────────── */

/* ─── FAQ data ───────────────────────────────────────────────────────────── */

type FaqItem = { q: string; a: string };

const STATIC_FAQS: FaqItem[] = [
  {
    q: "How do I pick up the vehicle?",
    a: "After your booking is confirmed, the host will share the exact pickup location and key handover instructions via in-app chat. Bring your driving licence and government-issued ID.",
  },
  {
    q: "What happens if I exceed the included kilometres?",
    a: "Extra kilometres are charged at the rate shown on this listing (₹/km). This is billed automatically after your trip ends based on odometer readings at pickup and return.",
  },
  {
    q: "Is the security deposit refundable?",
    a: "Yes — the deposit is fully refundable within 5–7 business days after the trip ends, provided there are no damages or policy violations.",
  },
  {
    q: "Can I extend my booking mid-trip?",
    a: "Yes, you can request an extension through the app. The host needs to approve it, and availability must exist for those hours/days.",
  },
  {
    q: "What if the car breaks down?",
    a: "Produx provides 24/7 roadside assistance for all insured trips. Open the app and tap 'Support' on your active trip for immediate help.",
  },
];

/* ─── Reusable sub-components ────────────────────────────────────────────── */

function StarRow({ count, size = 14 }: { count: number; size?: number }) {
  return (
    <View style={styles.starRow}>
      {[1, 2, 3, 4, 5].map((s) => (
        <MaterialIcons
          key={s}
          name={
            s <= count ? "star" : s - 0.5 <= count ? "star-half" : "star-border"
          }
          size={size}
          color={c.ui.ratingStar}
        />
      ))}
    </View>
  );
}

function ReviewsSection({ car }: { car: MarketplaceVehicle }) {
  if (car.reviewCount <= 0) {
    return (
      <SectionCard title="Ratings & reviews">
        <Text style={styles.reviewEmptyText}>
          No reviews yet. Be the first to book this vehicle.
        </Text>
      </SectionCard>
    );
  }

  return (
    <SectionCard title={`Ratings & reviews (${car.reviewCount})`}>
      <View style={styles.reviewAggRow}>
        <View style={styles.reviewBigScore}>
          <Text style={styles.reviewBigNumber}>{car.rating.toFixed(1)}</Text>
          <StarRow count={car.rating} size={16} />
          <Text style={styles.reviewBigSub}>{car.reviewCount} reviews</Text>
        </View>
      </View>
    </SectionCard>
  );
}

function FaqAccordion() {
  const [open, setOpen] = useState<number | null>(null);

  return (
    <SectionCard title="FAQs">
      {STATIC_FAQS.map((item, i) => {
        const isOpen = open === i;
        const isLast = i === STATIC_FAQS.length - 1;
        return (
          <View
            key={i}
            style={[styles.faqItem, !isLast && styles.faqItemBorder]}
          >
            <Pressable
              style={styles.faqQuestion}
              onPress={() => {
                void Haptics.selectionAsync();
                setOpen(isOpen ? null : i);
              }}
            >
              <Text style={styles.faqQuestionText}>{item.q}</Text>
              <MaterialIcons
                name={isOpen ? "expand-less" : "expand-more"}
                size={20}
                color={C.textSecondary}
              />
            </Pressable>
            {isOpen ? <Text style={styles.faqAnswer}>{item.a}</Text> : null}
          </View>
        );
      })}
    </SectionCard>
  );
}

function ownerInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "H";
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
  return `${parts[0].slice(0, 1)}${parts[1].slice(0, 1)}`.toUpperCase();
}

export function SelfDriveCarDetailScreen({
  car,
  searchStartAt,
  searchEndAt,
}: {
  car: MarketplaceVehicle;
  /** ISO date strings carried over from the search criteria, if any. */
  searchStartAt?: string;
  searchEndAt?: string;
}) {
  const insets = useSafeAreaInsets();
  const { user } = useSession();
  const isOwnVehicle = user?._id === car.ownerUserId;
  const similarRows = useQuery(anyApi.marketplace.listSimilar, {
    vehicleId: car.id as Id<"hostVehicles">,
    limit: 6,
  });
  const similarCars = useMemo(
    () => (similarRows ?? []) as MarketplaceVehicle[],
    [similarRows],
  );

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/(app)/self-drive-results");
  };

  return (
    <View style={styles.root}>
      <HeroCarousel imageUrls={car.imageUrls} topInset={insets.top} />

      <Pressable
        style={[styles.backBtn, { top: insets.top + 8 }]}
        onPress={goBack}
        hitSlop={8}
      >
        <MaterialIcons name="chevron-left" size={26} color={c.text.onPrimary} />
      </Pressable>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{
          paddingBottom: insets.bottom + 100,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.sheet}>
          <View style={styles.headBlock}>
            <Text style={styles.title}>{car.title}</Text>
            <Text style={styles.subtitle}>{marketplaceVehicleSubtitle(car)}</Text>

            <View style={styles.ratingRow}>
              <View style={styles.ratingPill}>
                <MaterialIcons name="star" size={14} color={c.ui.ratingStar} />
                <Text style={styles.ratingText}>
                  {car.rating.toFixed(1)} ({car.reviewCount})
                </Text>
              </View>
              <Text style={styles.ratingDot}>·</Text>
              <Text style={styles.distanceText}>
                {car.distanceKm.toFixed(1)} km away
              </Text>
            </View>

            <View style={styles.locationRow}>
              <MaterialIcons name="place" size={16} color={C.textSecondary} />
              <Text style={styles.locationText} numberOfLines={2}>
                {car.locationLabel}
              </Text>
            </View>

            <View style={styles.priceRow}>
              <Text style={styles.price}>
                ₹{car.pricePerDay.toLocaleString("en-IN")}
              </Text>
              <Text style={styles.priceSub}> / day</Text>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.inclusionRow}
            >
              <InclusionPill icon="verified-user" label="Verified host" />
              <InclusionPill
                icon="local-shipping"
                label={
                  car.deliveryAvailable ? "Doorstep delivery" : "Self pickup"
                }
              />
              <InclusionPill icon="security" label="Protection available" />
            </ScrollView>
          </View>

          <View style={styles.metricGrid}>
            <MetricCell value={`${car.acceptanceRate}%`} label="Acceptance" />
            <MetricCell
              value={`${car.avgResponseMinutes}m`}
              label="Avg response"
            />
            <MetricCell
              value={`${car.cancellationRate}%`}
              label="Cancellation"
              last
            />
          </View>

          <PricingPolicySection car={car} />

          <SectionCard title="Car features & details">
            <InfoRow
              icon="toll"
              label="FASTag"
              value={car.fastagIncluded ? "Included" : "Not included"}
            />
            <InfoRow
              icon="local-shipping"
              label="Delivery"
              value={
                car.deliveryAvailable
                  ? "Doorstep delivery available"
                  : "Self pickup only"
              }
              last={car.features.length === 0}
            />
            {car.features.map((feature, i) => (
              <FeatureRow
                key={feature}
                label={feature}
                last={i === car.features.length - 1}
              />
            ))}
          </SectionCard>

          <SectionCard title="Host">
            <View style={styles.ownerRow}>
              <View style={styles.ownerAvatar}>
                <Text style={styles.ownerAvatarText}>
                  {ownerInitials(car.ownerName)}
                </Text>
              </View>
              <View style={styles.ownerMeta}>
                <View style={styles.ownerNameRow}>
                  <Text style={styles.ownerName}>{car.ownerName}</Text>
                  {car.ownerVerified ? (
                    <View style={styles.verifiedBadge}>
                      <MaterialIcons
                        name="verified"
                        size={14}
                        color={c.ui.verifiedBadge}
                      />
                      <Text style={styles.verifiedText}>Verified</Text>
                    </View>
                  ) : null}
                </View>
                <Text style={styles.ownerSub}>
                  {car.ownerTripsCompleted}+ trips completed
                </Text>
                <Text style={styles.ownerSub}>Insurance details on request</Text>
                <View style={styles.hostTrustRow}>
                  <TagChip label={`${car.ownerTripsCompleted}+ trips`} />
                  <TagChip label={`${car.avgResponseMinutes}m response`} />
                  <TagChip label={`${car.acceptanceRate}% acceptance`} />
                </View>
              </View>
            </View>
          </SectionCard>

          <ReviewsSection car={car} />

          <SectionCard title="Cancellation policy">
            <InfoRow
              icon="event-busy"
              label="Free cancellation"
              value="Cancel up to 24 hours before pickup."
            />
            <InfoRow
              icon="payments"
              label="Refund timeline"
              value="Refunds are processed within 5-7 business days."
              last
            />
            <Pressable
              style={styles.policyLinkBtn}
              onPress={() => {
                void Haptics.selectionAsync();
              }}
            >
              <Text style={styles.policyLinkLabel}>View full policy</Text>
              <MaterialIcons name="chevron-right" size={18} color={C.link} />
            </Pressable>
          </SectionCard>

          <FaqAccordion />

          {similarCars.length > 0 ? (
            <SectionCard title="You might also like">
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.similarRow}
              >
                {similarCars.map((item) => {
                  const { type, item: cardItem } =
                    selfDriveCarToXsProductCard(item);
                  return (
                    <XsProductCard
                      key={item.id}
                      type={type}
                      item={cardItem}
                      onPress={() => {
                        router.push({
                          pathname: "/(app)/self-drive-car",
                          params: { carId: item.id },
                        });
                      }}
                    />
                  );
                })}
              </ScrollView>
            </SectionCard>
          ) : null}
        </View>
      </ScrollView>

      <View
        style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 12) }]}
      >
        <View style={styles.footerPrice}>
          <Text style={styles.footerPriceLabel}>Total from</Text>
          <Text style={styles.footerPriceValue}>
            ₹{car.pricePerDay.toLocaleString("en-IN")}
            <Text style={styles.footerPriceUnit}> /day</Text>
          </Text>
        </View>
        <Pressable
          style={({ pressed }) => [styles.cta, pressed && styles.ctaPressed]}
          onPress={() => {
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            if (isOwnVehicle) {
              router.push({
                pathname: "/(rentalhost)/vehicle/[vehicleId]",
                params: { vehicleId: car.id },
              });
              return;
            }
            router.push({
              pathname: "/(app)/booking-request",
              params: {
                carId: car.id,
                ...(searchStartAt ? { startAt: searchStartAt } : null),
                ...(searchEndAt ? { endAt: searchEndAt } : null),
              },
            });
          }}
        >
          <Text style={styles.ctaLabel}>
            {isOwnVehicle ? "Manage listing" : "Request booking"}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: C.bg,
  },
  heroWrap: {
    width: "100%",
    backgroundColor: C.uiSubtle,
  },
  heroGradient: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  heroDots: {
    position: "absolute",
    bottom: 28,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "center",
    gap: 6,
  },
  heroDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: c.ui.glassSurface,
  },
  heroDotActive: {
    width: 18,
    borderRadius: 4,
    backgroundColor: c.text.onPrimary,
  },
  backBtn: {
    position: "absolute",
    left: 16,
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: c.ui.scrimDark,
  },
  scroll: {
    flex: 1,
  },
  sheet: {
    marginTop: -10,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    backgroundColor: C.bg,
    paddingTop: 28,
    paddingHorizontal: 16,
    gap: 10,
  },
  headBlock: {
    gap: 6,
  },
  tagChip: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: C.uiSubtle,
    borderWidth: 1,
    borderColor: C.cardBorder,
  },
  tagChipLime: {
    backgroundColor: C.tabSlime,
    borderColor: c.border.strong,
  },
  tagChipLabel: {
    fontFamily: FontFamily.medium,
    fontSize: 11,
    lineHeight: 14,
    color: C.textMain,
  },
  tagChipLabelLime: {
    fontFamily: FontFamily.semiBold,
  },
  title: {
    fontFamily: FontFamily.bold,
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: -0.3,
    color: C.textMain,
  },
  subtitle: {
    fontFamily: FontFamily.regular,
    fontSize: 13,
    lineHeight: 18,
    color: C.textSecondary,
  },
  ratingRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 2,
  },
  ratingPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  ratingText: {
    fontFamily: FontFamily.medium,
    fontSize: 13,
    lineHeight: 18,
    color: C.textMain,
  },
  ratingDot: {
    fontFamily: FontFamily.regular,
    fontSize: 13,
    color: C.textSubtle,
  },
  distanceText: {
    fontFamily: FontFamily.regular,
    fontSize: 13,
    lineHeight: 18,
    color: C.textSecondary,
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 6,
    marginTop: 2,
  },
  locationText: {
    flex: 1,
    fontFamily: FontFamily.regular,
    fontSize: 13,
    lineHeight: 18,
    color: C.textSecondary,
  },
  priceRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    marginTop: 4,
  },
  price: {
    fontFamily: FontFamily.bold,
    fontSize: 26,
    lineHeight: 30,
    color: C.textMain,
  },
  priceSub: {
    fontFamily: FontFamily.medium,
    fontSize: 14,
    lineHeight: 22,
    color: C.textSecondary,
  },
  inclusionRow: {
    gap: 8,
    paddingTop: 2,
  },
  inclusionPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: C.cardBorder,
    backgroundColor: C.uiSubtle,
  },
  inclusionLabel: {
    fontFamily: FontFamily.medium,
    fontSize: 11,
    lineHeight: 14,
    color: C.textMain,
  },
  metricGrid: {
    flexDirection: "row",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.cardBorder,
    backgroundColor: C.bg,
    overflow: "hidden",
  },
  metricCell: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 4,
  },
  metricCellBorder: {
    borderRightWidth: StyleSheet.hairlineWidth,
    borderRightColor: C.cardBorder,
  },
  metricValue: {
    fontFamily: FontFamily.bold,
    fontSize: 20,
    lineHeight: 24,
    color: C.textMain,
  },
  metricLabel: {
    marginTop: 2,
    fontFamily: FontFamily.regular,
    fontSize: 11,
    lineHeight: 14,
    color: C.textSecondary,
    textAlign: "center",
  },
  sectionCard: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.cardBorder,
    backgroundColor: C.bg,
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 4,
  },
  sectionTitle: {
    fontFamily: FontFamily.semiBold,
    fontSize: 15,
    lineHeight: 20,
    color: C.textMain,
    marginBottom: 4,
  },
  sectionBody: {
    gap: 0,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 11,
  },
  infoRowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: C.cardBorder,
  },
  infoIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: C.uiSubtle,
    alignItems: "center",
    justifyContent: "center",
  },
  infoText: {
    flex: 1,
    gap: 1,
  },
  infoLabel: {
    fontFamily: FontFamily.regular,
    fontSize: 12,
    lineHeight: 16,
    color: C.textSubtle,
  },
  infoValue: {
    fontFamily: FontFamily.medium,
    fontSize: 14,
    lineHeight: 19,
    color: C.textMain,
  },
  featureRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 11,
  },
  featureLabel: {
    flex: 1,
    fontFamily: FontFamily.regular,
    fontSize: 14,
    lineHeight: 19,
    color: C.textMain,
  },
  ownerRow: {
    flexDirection: "row",
    gap: 12,
    paddingVertical: 8,
    paddingBottom: 12,
  },
  ownerAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: C.tabSlime,
    alignItems: "center",
    justifyContent: "center",
  },
  ownerAvatarText: {
    fontFamily: FontFamily.bold,
    fontSize: 16,
    color: C.textMain,
  },
  ownerMeta: {
    flex: 1,
    gap: 3,
  },
  ownerNameRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
  },
  ownerName: {
    fontFamily: FontFamily.semiBold,
    fontSize: 15,
    lineHeight: 20,
    color: C.textMain,
  },
  verifiedBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: c.status.successBg,
  },
  verifiedText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 10,
    lineHeight: 12,
    color: c.ui.verifiedBadge,
  },
  ownerSub: {
    fontFamily: FontFamily.regular,
    fontSize: 13,
    lineHeight: 18,
    color: C.textSecondary,
  },
  hostTrustRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 6,
  },
  policyLinkBtn: {
    marginTop: 8,
    marginBottom: 8,
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 2,
  },
  policyLinkLabel: {
    fontFamily: FontFamily.semiBold,
    fontSize: 13,
    lineHeight: 18,
    color: C.link,
  },
  similarRow: {
    gap: 10,
    paddingTop: 6,
    paddingBottom: 10,
  },
  footer: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 10,
    backgroundColor: C.bg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: C.cardBorder,
  },
  footerPrice: {
    flex: 1,
    gap: 1,
  },
  footerPriceLabel: {
    fontFamily: FontFamily.regular,
    fontSize: 11,
    lineHeight: 14,
    color: C.textSubtle,
    textTransform: "uppercase",
    letterSpacing: 0.3,
  },
  footerPriceValue: {
    fontFamily: FontFamily.bold,
    fontSize: 18,
    lineHeight: 22,
    color: C.textMain,
  },
  footerPriceUnit: {
    fontFamily: FontFamily.medium,
    fontSize: 13,
    color: C.textSecondary,
  },
  cta: {
    minHeight: 48,
    paddingHorizontal: 22,
    borderRadius: 14,
    backgroundColor: C.buttonSurface,
    alignItems: "center",
    justifyContent: "center",
  },
  ctaPressed: {
    opacity: 0.92,
  },
  ctaLabel: {
    fontFamily: FontFamily.semiBold,
    fontSize: 15,
    lineHeight: 20,
    color: C.buttonText,
  },
  /* ── Reviews ── */
  starRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 1,
  },
  reviewAggRow: {
    flexDirection: "row",
    gap: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: C.cardBorder,
  },
  reviewBigScore: {
    alignItems: "center",
    gap: 4,
    minWidth: 72,
  },
  reviewBigNumber: {
    fontFamily: FontFamily.bold,
    fontSize: 36,
    lineHeight: 40,
    color: C.textMain,
  },
  reviewBigSub: {
    fontFamily: FontFamily.regular,
    fontSize: 11,
    lineHeight: 14,
    color: C.textSecondary,
  },
  reviewEmptyText: {
    fontFamily: FontFamily.regular,
    fontSize: 14,
    lineHeight: 20,
    color: C.textSecondary,
  },
  reviewBars: {
    flex: 1,
    justifyContent: "center",
    gap: 4,
  },
  reviewBarRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  reviewBarStarLabel: {
    fontFamily: FontFamily.regular,
    fontSize: 11,
    lineHeight: 14,
    color: C.textSecondary,
    width: 10,
    textAlign: "right",
  },
  reviewBarTrack: {
    flex: 1,
    height: 5,
    borderRadius: 3,
    backgroundColor: C.uiSubtle,
    overflow: "hidden",
  },
  reviewBarFill: {
    height: "100%",
    borderRadius: 3,
    backgroundColor: c.ui.ratingStar,
  },
  reviewBarPct: {
    fontFamily: FontFamily.regular,
    fontSize: 11,
    lineHeight: 14,
    color: C.textSubtle,
    width: 26,
  },
  reviewCardsWrap: {
    gap: 0,
  },
  reviewCard: {
    paddingVertical: 14,
    gap: 8,
  },
  reviewCardBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: C.cardBorder,
  },
  reviewCardTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  reviewAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: C.tabSlime,
    alignItems: "center",
    justifyContent: "center",
  },
  reviewAvatarText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 13,
    color: C.textMain,
  },
  reviewCardMeta: {
    flex: 1,
    gap: 1,
  },
  reviewAuthor: {
    fontFamily: FontFamily.semiBold,
    fontSize: 14,
    lineHeight: 18,
    color: C.textMain,
  },
  reviewDate: {
    fontFamily: FontFamily.regular,
    fontSize: 11,
    lineHeight: 14,
    color: C.textSubtle,
  },
  reviewText: {
    fontFamily: FontFamily.regular,
    fontSize: 13,
    lineHeight: 20,
    color: C.textSecondary,
  },
  /* ── FAQ ── */
  faqItem: {
    paddingVertical: 4,
  },
  faqItemBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: C.cardBorder,
  },
  faqQuestion: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingVertical: 10,
  },
  faqQuestionText: {
    flex: 1,
    fontFamily: FontFamily.medium,
    fontSize: 14,
    lineHeight: 20,
    color: C.textMain,
  },
  faqAnswer: {
    fontFamily: FontFamily.regular,
    fontSize: 13,
    lineHeight: 20,
    color: C.textSecondary,
    paddingBottom: 12,
  },
});
