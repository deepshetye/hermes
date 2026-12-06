import { useMutation, useQuery } from "convex/react";
import { anyApi } from "convex/server";
import type { ComponentProps } from "react";
import { useMemo } from "react";
import { Image } from "expo-image";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { FontFamily } from "@/constants/fonts";
import { lightColors as c, searchScreen as C } from "@/constants/theme";
import { useSession } from "@/contexts/session-context";
import {
  featuredBookingStatusColors,
  formatFeaturedDuration,
  formatTripDateTime,
  formatTripPrice,
  mapTripsFeedFromConvex,
  pastTripMetaLine,
  type FeaturedBookingStatus,
  type FeaturedTripRecord,
  type PastTripRecord,
} from "@/lib/trips-display";

import SelfDriveIcon from "@/assets/images/icons/selfdrive.svg";

function RebookButton({
  onPress,
}: {
  onPress: () => void;
}) {
  return (
    <Pressable
      style={({ pressed }) => [
        styles.rebookBtn,
        pressed && styles.rebookBtnPressed,
      ]}
      onPress={() => {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress();
      }}
    >
      <MaterialIcons name="refresh" size={14} color={C.textMain} />
      <Text style={styles.rebookLabel}>Rebook</Text>
    </Pressable>
  );
}

function TripActionButton({
  label,
  icon,
  variant = "secondary",
  showDivider,
  onPress,
}: {
  label: string;
  icon: ComponentProps<typeof MaterialIcons>["name"];
  variant?: "secondary" | "danger";
  showDivider?: boolean;
  onPress: () => void;
}) {
  const iconColor = variant === "danger" ? c.status.errorText : C.textMain;

  return (
    <Pressable
      style={({ pressed }) => [
        styles.actionBtn,
        variant === "danger" && styles.actionBtnDanger,
        showDivider && styles.actionBtnDivider,
        pressed && styles.actionBtnPressed,
      ]}
      onPress={() => {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress();
      }}
    >
      <MaterialIcons name={icon} size={16} color={iconColor} />
      <Text
        style={[
          styles.actionBtnLabel,
          variant === "danger" && styles.actionBtnLabelDanger,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

function BookingStatusPill({ status }: { status: FeaturedBookingStatus }) {
  const colors = featuredBookingStatusColors(status);

  return (
    <View style={[styles.statusPill, { backgroundColor: colors.background }]}>
      <Text style={[styles.statusPillText, { color: colors.text }]}>
        {status}
      </Text>
    </View>
  );
}

function FeaturedPriceStatusRow({ trip }: { trip: FeaturedTripRecord }) {
  return (
    <View style={styles.featuredPriceRow}>
      <Text style={styles.featuredPrice}>{formatTripPrice(trip.priceInr)}</Text>
      <BookingStatusPill status={trip.bookingStatus} />
    </View>
  );
}

function VehicleHero({ trip }: { trip: FeaturedTripRecord }) {
  const kindLabel = trip.vehicleKind === "car" ? "Car" : "Bike";

  return (
    <View style={styles.vehicleHero}>
      <Image
        source={{ uri: trip.imageUrl }}
        style={styles.vehicleHeroImage}
        contentFit="cover"
        transition={200}
      />
      <View style={styles.vehicleHeroKindBadge}>
        <MaterialIcons name={trip.vehicleIcon} size={14} color={C.textMain} />
        <Text style={styles.vehicleHeroKind}>{kindLabel}</Text>
      </View>
    </View>
  );
}

function FeaturedTripActions({
  status,
  onCancel,
}: {
  status: FeaturedBookingStatus;
  onCancel: () => void;
}) {
  const stub = (action: string) => {
    Alert.alert(action, "This will be wired to messaging and support soon.");
  };

  if (status === "REQUESTED" || status === "CONFIRMED") {
    return (
      <View style={styles.featuredActions}>
        <TripActionButton
          label={status === "REQUESTED" ? "Cancel request" : "Cancel"}
          icon="close"
          variant="danger"
          showDivider
          onPress={onCancel}
        />
        <TripActionButton
          label="Support"
          icon="headset-mic"
          onPress={() => stub("Support")}
        />
      </View>
    );
  }

  return (
    <View style={styles.featuredActions}>
      <TripActionButton
        label="Contact owner"
        icon="chat"
        showDivider
        onPress={() => stub("Contact owner")}
      />
      <TripActionButton
        label="Support"
        icon="headset-mic"
        onPress={() => stub("Support")}
      />
    </View>
  );
}

function FeaturedTripCard({
  trip,
  onCancel,
}: {
  trip: FeaturedTripRecord;
  onCancel: () => void;
}) {
  return (
    <View style={styles.featuredCard}>
      <VehicleHero trip={trip} />
      <View style={styles.featuredBody}>
        <Text style={styles.featuredTitle} numberOfLines={2}>
          {trip.vehicleName}
        </Text>
        <Text style={styles.featuredLocation} numberOfLines={2}>
          {trip.locationLabel}
        </Text>
        <Text style={styles.featuredMeta}>
          {formatFeaturedDuration(trip.startAt, trip.endAt)}
        </Text>
        <FeaturedPriceStatusRow trip={trip} />
      </View>
      <FeaturedTripActions status={trip.bookingStatus} onCancel={onCancel} />
    </View>
  );
}

function PastTripRow({
  trip,
  isLast,
  onRebook,
}: {
  trip: PastTripRecord;
  isLast: boolean;
  onRebook: () => void;
}) {
  return (
    <View style={[styles.pastRow, !isLast && styles.pastRowBorder]}>
      <View style={styles.pastIconWrap}>
        <MaterialIcons name={trip.vehicleIcon} size={22} color={C.textMain} />
      </View>
      <View style={styles.pastContent}>
        <Text style={styles.pastTitle} numberOfLines={2}>
          {trip.title}
        </Text>
        <Text style={styles.pastMeta}>{formatTripDateTime(trip.date)}</Text>
        <Text style={styles.pastMeta}>{pastTripMetaLine(trip)}</Text>
      </View>
      <RebookButton onPress={onRebook} />
    </View>
  );
}

function TripsEmptyState({ onFindRide }: { onFindRide: () => void }) {
  return (
    <View style={styles.emptyState}>
      <View style={styles.emptyIllustrationWrap}>
        <View style={styles.emptyIllustrationOrb} />
        <SelfDriveIcon width={180} height={100} />
      </View>
      <Text style={styles.emptyHookTitle}>Book your first trip</Text>
      <Text style={styles.emptyBody}>
        Rent a car, join a carpool, or schedule a ride — your upcoming and past
        journeys will live here.
      </Text>
      <Pressable
        style={({ pressed }) => [
          styles.emptyCta,
          pressed && styles.emptyCtaPressed,
        ]}
        onPress={() => {
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          onFindRide();
        }}
      >
        <Text style={styles.emptyCtaLabel}>Find a ride</Text>
        <MaterialIcons name="arrow-forward" size={16} color={C.buttonText} />
      </Pressable>
    </View>
  );
}

export function TripsScreen() {
  const insets = useSafeAreaInsets();
  const { sessionToken } = useSession();
  const feedRaw = useQuery(
    anyApi.riderTrips.listFeed,
    sessionToken ? { token: sessionToken } : "skip",
  );
  const cancelRequest = useMutation(anyApi.bookingRequests.cancelRequest);
  const { featured, past } = useMemo(
    () =>
      feedRaw
        ? mapTripsFeedFromConvex(feedRaw)
        : { featured: null, past: [] },
    [feedRaw],
  );
  const isLoading = sessionToken != null && feedRaw === undefined;
  const isEmpty = !isLoading && !featured && past.length === 0;

  const goSearch = () => {
    router.push("/(app)/(tabs)/home");
  };

  const onCancelTrip = (trip: FeaturedTripRecord) => {
    if (!sessionToken) return;
    const isRequest = trip.bookingStatus === "REQUESTED";
    Alert.alert(
      isRequest ? "Cancel request?" : "Cancel booking?",
      isRequest
        ? "The host won't see this request anymore."
        : "This will free up the vehicle for other riders.",
      [
        { text: "Keep", style: "cancel" },
        {
          text: "Yes, cancel",
          style: "destructive",
          onPress: () => {
            void (async () => {
              try {
                await cancelRequest({
                  token: sessionToken,
                  tripId: trip.id,
                });
                void Haptics.notificationAsync(
                  Haptics.NotificationFeedbackType.Success,
                );
              } catch (e) {
                Alert.alert(
                  "Could not cancel",
                  e instanceof Error ? e.message : "Try again.",
                );
              }
            })();
          },
        },
      ],
    );
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.pageTitle}>Trips</Text>
      </View>

      <ScrollView
        style={styles.scroll}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          isEmpty && styles.scrollContentCentered,
          { paddingBottom: insets.bottom + 24 },
        ]}
      >
        {featured ? (
          <FeaturedTripCard
            trip={featured}
            onCancel={() => onCancelTrip(featured)}
          />
        ) : null}

        {past.length > 0 ? (
          <View style={styles.pastSection}>
            {past.map((trip, index) => (
              <PastTripRow
                key={trip.id}
                trip={trip}
                isLast={index === past.length - 1}
                onRebook={goSearch}
              />
            ))}
          </View>
        ) : null}

        {isEmpty ? <TripsEmptyState onFindRide={goSearch} /> : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: C.bg,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 4,
    paddingBottom: 8,
  },
  pageTitle: {
    fontFamily: FontFamily.bold,
    fontSize: 28,
    lineHeight: 34,
    color: C.textMain,
    letterSpacing: -0.4,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 4,
    gap: 12,
  },
  scrollContentCentered: {
    flexGrow: 1,
    justifyContent: "center",
  },
  featuredCard: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.cardBorder,
    backgroundColor: C.bg,
    overflow: "hidden",
  },
  vehicleHero: {
    position: "relative",
    height: 176,
    backgroundColor: C.uiSubtle,
  },
  vehicleHeroImage: {
    width: "100%",
    height: "100%",
  },
  vehicleHeroKindBadge: {
    position: "absolute",
    top: 10,
    left: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: c.ui.scrimLight,
    borderWidth: 1,
    borderColor: c.ui.glassBorder,
  },
  vehicleHeroKind: {
    fontFamily: FontFamily.semiBold,
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 0.4,
    textTransform: "uppercase",
    color: C.textMain,
  },
  featuredBody: {
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 10,
    gap: 2,
  },
  featuredTitle: {
    fontFamily: FontFamily.semiBold,
    fontSize: 15,
    lineHeight: 20,
    color: C.textMain,
  },
  featuredLocation: {
    fontFamily: FontFamily.regular,
    fontSize: 13,
    lineHeight: 18,
    color: C.textSecondary,
  },
  featuredMeta: {
    fontFamily: FontFamily.regular,
    fontSize: 13,
    lineHeight: 18,
    color: C.textSecondary,
  },
  featuredPriceRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 2,
  },
  featuredPrice: {
    fontFamily: FontFamily.semiBold,
    fontSize: 14,
    lineHeight: 18,
    color: C.textMain,
  },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  statusPillText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 0.2,
  },
  featuredActions: {
    flexDirection: "row",
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: C.cardBorder,
  },
  actionBtn: {
    flex: 1,
    flexDirection: "row",
    gap: 6,
    minHeight: 44,
    borderRadius: 0,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 10,
    backgroundColor: C.bg,
  },
  actionBtnDivider: {
    borderRightWidth: StyleSheet.hairlineWidth,
    borderRightColor: C.cardBorder,
  },
  actionBtnDanger: {
    backgroundColor: C.bg,
  },
  actionBtnPressed: {
    opacity: 0.9,
  },
  actionBtnLabel: {
    fontFamily: FontFamily.semiBold,
    fontSize: 13,
    lineHeight: 17,
    color: C.textMain,
  },
  actionBtnLabelDanger: {
    color: c.status.errorText,
  },
  rebookBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: C.uiSubtle,
    borderWidth: 1,
    borderColor: C.cardBorder,
  },
  rebookBtnPressed: {
    opacity: 0.88,
  },
  rebookLabel: {
    fontFamily: FontFamily.semiBold,
    fontSize: 12,
    lineHeight: 16,
    color: C.textMain,
  },
  pastSection: {
    marginTop: 4,
  },
  pastRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 11,
  },
  pastRowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: C.cardBorder,
  },
  pastIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: C.uiSubtle,
    borderWidth: 1,
    borderColor: C.cardBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  pastContent: {
    flex: 1,
    gap: 1,
    paddingRight: 4,
  },
  pastTitle: {
    fontFamily: FontFamily.semiBold,
    fontSize: 14,
    lineHeight: 19,
    color: C.textMain,
  },
  pastMeta: {
    fontFamily: FontFamily.regular,
    fontSize: 12,
    lineHeight: 16,
    color: C.textSecondary,
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
    paddingVertical: 24,
  },
  emptyIllustrationWrap: {
    width: 220,
    height: 140,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },
  emptyIllustrationOrb: {
    position: "absolute",
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: C.orbMint,
  },
  emptyHookTitle: {
    fontFamily: FontFamily.semiBold,
    fontSize: 20,
    lineHeight: 26,
    letterSpacing: -0.3,
    color: C.textMain,
    textAlign: "center",
  },
  emptyBody: {
    marginTop: 8,
    fontFamily: FontFamily.regular,
    fontSize: 14,
    lineHeight: 20,
    color: C.textSecondary,
    textAlign: "center",
    maxWidth: 300,
  },
  emptyCta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 24,
    minHeight: 48,
    paddingHorizontal: 22,
    borderRadius: 14,
    backgroundColor: C.buttonSurface,
  },
  emptyCtaPressed: {
    opacity: 0.92,
  },
  emptyCtaLabel: {
    fontFamily: FontFamily.semiBold,
    fontSize: 14,
    lineHeight: 18,
    color: C.buttonText,
  },
});
