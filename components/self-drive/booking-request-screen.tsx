import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { useMutation, useQuery } from "convex/react";
import { anyApi } from "convex/server";
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import { router } from "expo-router";
import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  HourDateTimeSheet,
  HourFieldRow,
  nextFullHour,
  snapToHour,
} from "@/components/ui/hour-date-time-sheet";
import { FontFamily } from "@/constants/fonts";
import { lightColors as c, searchScreen as C } from "@/constants/theme";
import { useSession } from "@/contexts/session-context";
import type { Id } from "@/convex/_generated/dataModel";
import { bookingErrorCopy } from "@/lib/booking-errors";
import {
  buildPricingRates,
  quoteBooking,
  type BookingQuote,
} from "@/lib/booking-pricing";
import {
  marketplaceVehicleSubtitle,
  type MarketplaceVehicle,
} from "@/lib/marketplace-vehicle";

const HOUR_MS = 3_600_000;
const DAY_MS = 86_400_000;

function OwnVehicleBanner() {
  return (
    <View style={[styles.banner, styles.bannerWarn]}>
      <MaterialIcons name="info-outline" size={18} color={c.status.warningText} />
      <Text style={[styles.bannerText, { color: c.status.warningText }]}>
        This is your listing — you can&apos;t send a booking request to yourself.
        Manage it from the host dashboard.
      </Text>
    </View>
  );
}

function AvailabilityBanner({
  state,
}: {
  state: "checking" | "available" | "unavailable" | "invalid";
}) {
  if (state === "invalid") {
    return (
      <View style={[styles.banner, styles.bannerWarn]}>
        <MaterialIcons name="error-outline" size={18} color={c.status.warningText} />
        <Text style={[styles.bannerText, { color: c.status.warningText }]}>
          End time must be after start time.
        </Text>
      </View>
    );
  }
  if (state === "checking") {
    return (
      <View style={[styles.banner, styles.bannerNeutral]}>
        <ActivityIndicator size="small" color={C.textSecondary} />
        <Text style={[styles.bannerText, { color: C.textSecondary }]}>
          Checking availability…
        </Text>
      </View>
    );
  }
  if (state === "available") {
    return (
      <View style={[styles.banner, styles.bannerOk]}>
        <MaterialIcons name="check-circle" size={18} color={c.status.successText} />
        <Text style={[styles.bannerText, { color: c.status.successText }]}>
          Available for these dates
        </Text>
      </View>
    );
  }
  return (
    <View style={[styles.banner, styles.bannerBad]}>
      <MaterialIcons name="event-busy" size={18} color={c.status.errorText} />
      <Text style={[styles.bannerText, { color: c.status.errorText }]}>
        Not available for this period — try different dates or times.
      </Text>
    </View>
  );
}

function PriceBreakdownCard({ quote }: { quote: BookingQuote }) {
  const hasDerived = quote.lineItems.some((li) => li.derived);
  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Price breakdown</Text>
      <Text style={styles.durationLine}>Duration: {quote.durationLabel}</Text>
      <View style={styles.breakdownBox}>
        {quote.lineItems.map((li, i) => (
          <View key={`${li.label}-${i}`} style={styles.lineRow}>
            <Text style={styles.lineLabel}>{li.label}</Text>
            <Text style={styles.lineAmount}>
              ₹{li.amount.toLocaleString("en-IN")}
            </Text>
          </View>
        ))}
        <View style={styles.totalDivider} />
        <View style={styles.lineRow}>
          <Text style={styles.totalLabel}>Total</Text>
          <Text style={styles.totalAmount}>
            ₹{quote.total.toLocaleString("en-IN")}
          </Text>
        </View>
      </View>
      {hasDerived ? (
        <Text style={styles.derivedNote}>
          Some rates are derived from this vehicle&apos;s day pricing.
        </Text>
      ) : null}
    </View>
  );
}

export function BookingRequestScreen({
  car,
  initialStartAt,
  initialEndAt,
}: {
  car: MarketplaceVehicle;
  /** Dates carried over from the rider's search, if any. */
  initialStartAt?: Date;
  initialEndAt?: Date;
}) {
  const insets = useSafeAreaInsets();
  const { sessionToken, user } = useSession();
  const requestBooking = useMutation(anyApi.bookingRequests.requestBooking);
  const isOwnVehicle = user?._id === car.ownerUserId;

  const [startAt, setStartAt] = useState(() => {
    const earliest = nextFullHour(1);
    if (!initialStartAt) return earliest;
    const snapped = snapToHour(initialStartAt);
    return snapped.getTime() < earliest.getTime() ? earliest : snapped;
  });
  const [endAt, setEndAt] = useState(() => {
    const start = (() => {
      const earliest = nextFullHour(1);
      if (!initialStartAt) return earliest;
      const snapped = snapToHour(initialStartAt);
      return snapped.getTime() < earliest.getTime() ? earliest : snapped;
    })();
    if (initialEndAt) {
      const snapped = snapToHour(initialEndAt);
      if (snapped.getTime() > start.getTime()) return snapped;
    }
    return new Date(start.getTime() + DAY_MS);
  });
  const [pickerOpen, setPickerOpen] = useState<"start" | "end" | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const minStartAt = useMemo(() => nextFullHour(1), []);
  const minEndAt = useMemo(
    () => new Date(startAt.getTime() + HOUR_MS),
    [startAt],
  );

  const validRange = endAt.getTime() > startAt.getTime();

  const availability = useQuery(
    anyApi.bookingRequests.checkAvailability,
    validRange
      ? {
          vehicleId: car.id as Id<"hostVehicles">,
          startAt: startAt.getTime(),
          endAt: endAt.getTime(),
        }
      : "skip",
  ) as { available: boolean } | undefined;

  const bannerState = !validRange
    ? "invalid"
    : availability === undefined
      ? "checking"
      : availability.available
        ? "available"
        : "unavailable";

  const quote = useMemo(() => {
    if (!validRange) return null;
    const rates = buildPricingRates(car.bookingOffers, {
      dailyRate: car.pricePerDay,
    });
    return quoteBooking(rates, startAt.getTime(), endAt.getTime());
  }, [car.bookingOffers, car.pricePerDay, endAt, startAt, validRange]);

  const canSubmit =
    !isOwnVehicle &&
    validRange &&
    availability?.available === true &&
    quote != null &&
    !submitting;

  const submit = async () => {
    if (!sessionToken) {
      Alert.alert("Sign in required", "Please sign in again to book.");
      return;
    }
    if (!canSubmit) return;
    try {
      setSubmitting(true);
      await requestBooking({
        token: sessionToken,
        vehicleId: car.id as Id<"hostVehicles">,
        startAt: startAt.getTime(),
        endAt: endAt.getTime(),
      });
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert(
        "Request sent",
        "The host will accept or decline your request. Track it in Trips.",
        [
          {
            text: "View trips",
            onPress: () => router.replace("/(app)/(tabs)/requirements"),
          },
        ],
      );
    } catch (e) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      const { title, message } = bookingErrorCopy(e);
      Alert.alert(title, message);
    } finally {
      setSubmitting(false);
    }
  };

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/(app)/(tabs)/home");
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.topBar}>
        <Pressable style={styles.backBtn} onPress={goBack} hitSlop={8}>
          <MaterialIcons name="chevron-left" size={28} color={C.textMain} />
        </Pressable>
        <Text style={styles.topTitle}>Confirm request</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + 120 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.vehicleCard}>
          <Image
            source={{ uri: car.imageUrls[0] }}
            style={styles.vehicleImage}
            contentFit="cover"
            transition={150}
          />
          <View style={styles.vehicleMeta}>
            <Text style={styles.vehicleTitle} numberOfLines={1}>
              {car.title}
            </Text>
            <Text style={styles.vehicleSub} numberOfLines={1}>
              {marketplaceVehicleSubtitle(car)}
            </Text>
            <Text style={styles.vehicleLocation} numberOfLines={1}>
              {car.locationLabel}
            </Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Trip dates</Text>
          <HourFieldRow
            label="Start date & time"
            value={startAt}
            onPress={() => setPickerOpen("start")}
          />
          <View style={styles.fieldDivider} />
          <HourFieldRow
            label="End date & time"
            value={endAt}
            onPress={() => setPickerOpen("end")}
          />
        </View>

        {isOwnVehicle ? <OwnVehicleBanner /> : null}

        {!isOwnVehicle ? <AvailabilityBanner state={bannerState} /> : null}

        {quote ? (
          <PriceBreakdownCard quote={quote} />
        ) : validRange && !isOwnVehicle ? (
          <View style={[styles.banner, styles.bannerWarn]}>
            <MaterialIcons name="error-outline" size={18} color={c.status.warningText} />
            <Text style={[styles.bannerText, { color: c.status.warningText }]}>
              No pricing configured for this duration.
            </Text>
          </View>
        ) : null}

        {!isOwnVehicle ? (
          <View style={styles.noteRow}>
            <MaterialIcons name="info-outline" size={16} color={C.textSubtle} />
            <Text style={styles.noteText}>
              You won&apos;t be charged yet. The host reviews your request and
              accepts or declines it — you&apos;ll see the status in Trips.
            </Text>
          </View>
        ) : null}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        <View style={styles.footerPrice}>
          <Text style={styles.footerPriceLabel}>Total</Text>
          <Text style={styles.footerPriceValue}>
            {quote ? `₹${quote.total.toLocaleString("en-IN")}` : "—"}
          </Text>
        </View>
        <Pressable
          style={({ pressed }) => [
            styles.cta,
            !isOwnVehicle && !canSubmit && styles.ctaDim,
            pressed && styles.ctaDim,
          ]}
          disabled={!isOwnVehicle && !canSubmit}
          onPress={() => {
            if (isOwnVehicle) {
              router.push({
                pathname: "/(rentalhost)/vehicle/[vehicleId]",
                params: { vehicleId: car.id },
              });
              return;
            }
            void submit();
          }}
        >
          {submitting ? (
            <ActivityIndicator color={C.buttonText} />
          ) : (
            <Text style={styles.ctaLabel}>
              {isOwnVehicle ? "Manage listing" : "Post request"}
            </Text>
          )}
        </Pressable>
      </View>

      <HourDateTimeSheet
        visible={pickerOpen === "start"}
        title="Start date & time"
        value={startAt}
        minAt={minStartAt}
        onClose={() => setPickerOpen(null)}
        onConfirm={(next) => {
          const duration = Math.max(endAt.getTime() - startAt.getTime(), HOUR_MS);
          setStartAt(next);
          setEndAt(new Date(next.getTime() + duration));
        }}
      />
      <HourDateTimeSheet
        visible={pickerOpen === "end"}
        title="End date & time"
        value={endAt}
        minAt={minEndAt}
        onClose={() => setPickerOpen(null)}
        onConfirm={setEndAt}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.canvas },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingBottom: 8,
  },
  backBtn: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  topTitle: {
    flex: 1,
    textAlign: "center",
    fontFamily: FontFamily.bold,
    fontSize: 17,
    color: C.textMain,
  },
  scrollContent: { paddingHorizontal: 20, paddingTop: 8, gap: 14 },
  vehicleCard: {
    flexDirection: "row",
    gap: 12,
    backgroundColor: C.bg,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.cardBorder,
    padding: 10,
    alignItems: "center",
  },
  vehicleImage: {
    width: 92,
    height: 64,
    borderRadius: 10,
    backgroundColor: C.uiSubtle,
  },
  vehicleMeta: { flex: 1, minWidth: 0 },
  vehicleTitle: {
    fontFamily: FontFamily.semiBold,
    fontSize: 15,
    color: C.textMain,
  },
  vehicleSub: {
    marginTop: 2,
    fontFamily: FontFamily.medium,
    fontSize: 12,
    color: C.textSecondary,
  },
  vehicleLocation: {
    marginTop: 2,
    fontFamily: FontFamily.medium,
    fontSize: 12,
    color: C.textSubtle,
  },
  card: {
    backgroundColor: C.bg,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.cardBorder,
    padding: 14,
  },
  cardTitle: {
    fontFamily: FontFamily.bold,
    fontSize: 15,
    color: C.textMain,
    marginBottom: 6,
  },
  fieldDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: C.cardBorder,
  },
  banner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  bannerOk: { backgroundColor: c.status.successBg },
  bannerBad: { backgroundColor: c.status.errorBg },
  bannerWarn: { backgroundColor: c.status.warningBg },
  bannerNeutral: { backgroundColor: C.uiSubtle },
  bannerText: {
    flex: 1,
    fontFamily: FontFamily.semiBold,
    fontSize: 13,
    lineHeight: 18,
  },
  durationLine: {
    fontFamily: FontFamily.medium,
    fontSize: 13,
    color: C.textSecondary,
    marginBottom: 10,
  },
  breakdownBox: {
    borderRadius: 12,
    backgroundColor: C.uiSubtle,
    padding: 12,
    gap: 8,
  },
  lineRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  lineLabel: {
    flex: 1,
    fontFamily: FontFamily.medium,
    fontSize: 13,
    color: C.textSecondary,
  },
  lineAmount: {
    fontFamily: FontFamily.semiBold,
    fontSize: 13,
    color: C.textMain,
  },
  totalDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: C.tabBorder,
    marginVertical: 2,
  },
  totalLabel: {
    fontFamily: FontFamily.bold,
    fontSize: 14,
    color: C.textMain,
  },
  totalAmount: {
    fontFamily: FontFamily.bold,
    fontSize: 16,
    color: C.textMain,
  },
  derivedNote: {
    marginTop: 8,
    fontFamily: FontFamily.medium,
    fontSize: 12,
    lineHeight: 17,
    color: C.textSubtle,
  },
  noteRow: {
    flexDirection: "row",
    gap: 8,
    paddingHorizontal: 4,
    alignItems: "flex-start",
  },
  noteText: {
    flex: 1,
    fontFamily: FontFamily.medium,
    fontSize: 12,
    lineHeight: 17,
    color: C.textSubtle,
  },
  footer: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingHorizontal: 20,
    paddingTop: 12,
    backgroundColor: C.bg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: C.cardBorder,
  },
  footerPrice: { minWidth: 90 },
  footerPriceLabel: {
    fontFamily: FontFamily.medium,
    fontSize: 11,
    letterSpacing: 0.4,
    textTransform: "uppercase",
    color: C.textSubtle,
  },
  footerPriceValue: {
    marginTop: 2,
    fontFamily: FontFamily.bold,
    fontSize: 20,
    color: C.textMain,
  },
  cta: {
    flex: 1,
    height: 52,
    borderRadius: 999,
    backgroundColor: C.buttonSurface,
    alignItems: "center",
    justifyContent: "center",
  },
  ctaDim: { opacity: 0.55 },
  ctaLabel: {
    fontFamily: FontFamily.bold,
    fontSize: 16,
    color: C.buttonText,
  },
});
