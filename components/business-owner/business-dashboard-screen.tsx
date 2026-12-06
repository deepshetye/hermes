import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { router } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  getBusinessDashboardPreviewData,
  type BusinessDashboardAlert,
  type BusinessDashboardPendingRequest,
  type BusinessDashboardTrip,
} from "@/components/business-owner/business-dashboard.mock";
import { FontFamily } from "@/constants/fonts";
import { lightColors as c } from "@/constants/theme";
import { useSession } from "@/contexts/session-context";

const A = {
  bg: c.background.card,
  text: c.text.primary,
  textSecondary: c.text.secondary,
  textTertiary: c.text.tertiary,
  border: c.border.default,
  surface: c.background.input,
};

function formatInr(amount: number) {
  return `₹${amount.toLocaleString("en-IN")}`;
}

function formatTripRange(startAt: number, endAt: number) {
  const fmt = (ms: number) =>
    new Date(ms).toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      hour: "numeric",
      minute: "2-digit",
    });
  return `${fmt(startAt)} – ${fmt(endAt)}`;
}

function greetingForHour(hour: number) {
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function tripStatusLabel(status: BusinessDashboardTrip["status"]) {
  switch (status) {
    case "ongoing":
      return "Ongoing";
    case "pickup":
      return "Pickup today";
    case "return":
      return "Return due";
  }
}

function tripStatusColors(status: BusinessDashboardTrip["status"]) {
  switch (status) {
    case "ongoing":
      return { bg: c.brand.primaryLight, text: c.brand.primaryDark };
    case "pickup":
      return { bg: c.status.infoBg, text: c.status.infoText };
    case "return":
      return { bg: c.brand.accentLight, text: c.brand.accentDark };
  }
}

function alertIcon(name: BusinessDashboardAlert["icon"]) {
  switch (name) {
    case "warning":
      return "warning-amber" as const;
    case "info":
      return "info-outline" as const;
    case "assignment":
      return "assignment" as const;
  }
}

function StatTile({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <View style={[styles.statTile, accent && styles.statTileAccent]}>
      <Text style={[styles.statValue, accent && styles.statValueAccent]}>
        {value}
      </Text>
      <Text style={[styles.statLabel, accent && styles.statLabelAccent]}>
        {label}
      </Text>
    </View>
  );
}

function QuickAction({
  label,
  icon,
  onPress,
}: {
  label: string;
  icon: keyof typeof MaterialIcons.glyphMap;
  onPress: () => void;
}) {
  return (
    <Pressable
      style={({ pressed }) => [styles.quickAction, pressed && styles.pressed]}
      onPress={onPress}
    >
      <View style={styles.quickActionIcon}>
        <MaterialIcons name={icon} size={20} color={c.brand.primary} />
      </View>
      <Text style={styles.quickActionLabel}>{label}</Text>
    </Pressable>
  );
}

function PendingRequestRow({ item }: { item: BusinessDashboardPendingRequest }) {
  return (
    <View style={styles.listRow}>
      <View style={styles.listRowIcon}>
        <MaterialIcons name="notifications-active" size={18} color={c.brand.accent} />
      </View>
      <View style={styles.listRowBody}>
        <Text style={styles.listRowTitle} numberOfLines={1}>
          {item.vehicleTitle}
        </Text>
        <Text style={styles.listRowMeta} numberOfLines={1}>
          {item.riderName} · {formatTripRange(item.startAt, item.endAt)}
        </Text>
      </View>
      <Text style={styles.listRowValue}>{formatInr(item.priceInr)}</Text>
    </View>
  );
}

function TodayTripRow({ item }: { item: BusinessDashboardTrip }) {
  const colors = tripStatusColors(item.status);
  return (
    <View style={styles.listRow}>
      <View style={styles.listRowIcon}>
        <MaterialIcons name="directions-car" size={18} color={c.text.secondary} />
      </View>
      <View style={styles.listRowBody}>
        <View style={styles.listRowTitleLine}>
          <Text style={styles.listRowTitle} numberOfLines={1}>
            {item.vehicleTitle}
          </Text>
          <View style={[styles.tripPill, { backgroundColor: colors.bg }]}>
            <Text style={[styles.tripPillText, { color: colors.text }]}>
              {tripStatusLabel(item.status)}
            </Text>
          </View>
        </View>
        <Text style={styles.listRowMeta} numberOfLines={1}>
          {item.customerName} · {formatTripRange(item.startAt, item.endAt)}
        </Text>
      </View>
    </View>
  );
}

export function BusinessDashboardScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useSession();

  // Preview data — replace with API when deleting host-dashboard.mock.ts
  const data = getBusinessDashboardPreviewData();
  const { stats, alerts, pendingRequests, todayTrips } = data;

  const firstName = user?.firstName?.trim() || "Host";
  const greeting = greetingForHour(new Date().getHours());
  const todayLabel = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "short",
  });

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
      >
        <View style={styles.header}>
          <Text style={styles.greeting}>{greeting}, {firstName}</Text>
          <Text style={styles.dateLabel}>{todayLabel}</Text>
        </View>

        <View style={styles.earningsCard}>
          <View style={styles.earningsMain}>
            <Text style={styles.earningsLabel}>Today's earnings</Text>
            <Text style={styles.earningsValue}>
              {formatInr(stats.todayEarningsInr)}
            </Text>
          </View>
          <View style={styles.earningsDivider} />
          <View style={styles.earningsSide}>
            <Text style={styles.earningsSideLabel}>This week</Text>
            <Text style={styles.earningsSideValue}>
              {formatInr(stats.weekEarningsInr)}
            </Text>
          </View>
        </View>

        <View style={styles.statGrid}>
          <StatTile
            label="Active listings"
            value={String(stats.activeListings)}
          />
          <StatTile
            label="Pending requests"
            value={String(stats.pendingRequests)}
            accent={stats.pendingRequests > 0}
          />
          <StatTile label="Ongoing trips" value={String(stats.ongoingTrips)} />
          <StatTile label="Occupancy" value={`${stats.occupancyPct}%`} />
        </View>

        <View style={styles.quickActions}>
          <QuickAction
            label="Orders"
            icon="receipt-long"
            onPress={() => router.push("/(business)/(tabs)/orders")}
          />
          <QuickAction
            label="Listings"
            icon="inventory-2"
            onPress={() => router.push("/(business)/(tabs)/listings")}
          />
          <QuickAction
            label="Add listing"
            icon="add-circle-outline"
            onPress={() => router.push("/(business)/(tabs)/listings")}
          />
        </View>

        {alerts.length > 0 ? (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, styles.sectionTitleSpaced]}>
              Needs attention
            </Text>
            <View style={styles.card}>
              {alerts.map((alert, index) => (
                <View
                  key={alert.id}
                  style={[
                    styles.alertRow,
                    index < alerts.length - 1 && styles.listRowBorder,
                  ]}
                >
                  <MaterialIcons
                    name={alertIcon(alert.icon)}
                    size={18}
                    color={c.status.warningText}
                  />
                  <Text style={styles.alertText}>{alert.message}</Text>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        {pendingRequests.length > 0 ? (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Booking requests</Text>
              <Pressable
                onPress={() => router.push("/(business)/(tabs)/orders")}
              >
                <Text style={styles.sectionLink}>View all</Text>
              </Pressable>
            </View>
            <View style={styles.card}>
              {pendingRequests.map((item, index) => (
                <View
                  key={item.id}
                  style={index < pendingRequests.length - 1 && styles.listRowBorder}
                >
                  <PendingRequestRow item={item} />
                </View>
              ))}
            </View>
          </View>
        ) : null}

        {todayTrips.length > 0 ? (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, styles.sectionTitleSpaced]}>
              Today's schedule
            </Text>
            <View style={styles.card}>
              {todayTrips.map((item, index) => (
                <View
                  key={item.id}
                  style={index < todayTrips.length - 1 && styles.listRowBorder}
                >
                  <TodayTripRow item={item} />
                </View>
              ))}
            </View>
          </View>
        ) : null}

        <View style={styles.fleetSummary}>
          <MaterialIcons name="garage" size={18} color={A.textTertiary} />
          <Text style={styles.fleetSummaryText}>
            {stats.activeListings} of {stats.totalVehicles} vehicles listed and
            accepting bookings
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: A.bg },
  header: { paddingHorizontal: 20, paddingTop: 4, paddingBottom: 16 },
  greeting: {
    fontFamily: FontFamily.bold,
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.4,
    color: A.text,
  },
  dateLabel: {
    marginTop: 4,
    fontFamily: FontFamily.medium,
    fontSize: 14,
    color: A.textSecondary,
  },
  earningsCard: {
    marginHorizontal: 20,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: c.brand.primary,
    borderRadius: 16,
    padding: 16,
  },
  earningsMain: { flex: 1 },
  earningsLabel: {
    fontFamily: FontFamily.medium,
    fontSize: 13,
    color: "rgba(255,255,255,0.85)",
  },
  earningsValue: {
    marginTop: 4,
    fontFamily: FontFamily.bold,
    fontSize: 28,
    letterSpacing: -0.5,
    color: c.text.onPrimary,
  },
  earningsDivider: {
    width: StyleSheet.hairlineWidth,
    alignSelf: "stretch",
    backgroundColor: "rgba(255,255,255,0.25)",
    marginHorizontal: 16,
  },
  earningsSide: { minWidth: 96 },
  earningsSideLabel: {
    fontFamily: FontFamily.medium,
    fontSize: 12,
    color: "rgba(255,255,255,0.75)",
  },
  earningsSideValue: {
    marginTop: 4,
    fontFamily: FontFamily.semiBold,
    fontSize: 17,
    color: c.text.onPrimary,
  },
  statGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    paddingHorizontal: 20,
    marginTop: 16,
  },
  statTile: {
    width: "48%",
    flexGrow: 1,
    minWidth: "46%",
    backgroundColor: A.bg,
    borderWidth: 1,
    borderColor: A.border,
    borderRadius: 14,
    padding: 14,
    minHeight: 88,
    justifyContent: "space-between",
  },
  statTileAccent: {
    borderColor: c.brand.accent,
    backgroundColor: c.brand.accentLight,
  },
  statValue: {
    fontFamily: FontFamily.bold,
    fontSize: 22,
    color: A.text,
  },
  statValueAccent: { color: c.brand.accentDark },
  statLabel: {
    fontFamily: FontFamily.medium,
    fontSize: 13,
    color: A.textSecondary,
  },
  statLabelAccent: { color: c.brand.accentDark },
  quickActions: {
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: 20,
    marginTop: 20,
  },
  quickAction: {
    flex: 1,
    alignItems: "center",
    gap: 8,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: A.border,
    backgroundColor: A.bg,
  },
  pressed: { opacity: 0.92 },
  quickActionIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: c.brand.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  quickActionLabel: {
    fontFamily: FontFamily.medium,
    fontSize: 12,
    color: A.text,
  },
  section: { marginTop: 24, paddingHorizontal: 20 },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  sectionTitle: {
    fontFamily: FontFamily.semiBold,
    fontSize: 16,
    color: A.text,
  },
  sectionTitleSpaced: {
    marginBottom: 10,
  },
  sectionLink: {
    fontFamily: FontFamily.semiBold,
    fontSize: 13,
    color: c.brand.primary,
    marginBottom: 10,
  },
  card: {
    borderWidth: 1,
    borderColor: A.border,
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: A.bg,
  },
  alertRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    padding: 14,
  },
  alertText: {
    flex: 1,
    fontFamily: FontFamily.medium,
    fontSize: 13,
    lineHeight: 18,
    color: c.status.warningText,
  },
  listRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  listRowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: A.border,
  },
  listRowIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: A.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  listRowBody: { flex: 1, minWidth: 0, gap: 2 },
  listRowTitleLine: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  listRowTitle: {
    flex: 1,
    fontFamily: FontFamily.semiBold,
    fontSize: 14,
    color: A.text,
  },
  listRowMeta: {
    fontFamily: FontFamily.medium,
    fontSize: 12,
    lineHeight: 17,
    color: A.textSecondary,
  },
  listRowValue: {
    fontFamily: FontFamily.semiBold,
    fontSize: 13,
    color: A.text,
  },
  tripPill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  tripPillText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 10,
  },
  fleetSummary: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 24,
    marginHorizontal: 20,
    padding: 14,
    borderRadius: 12,
    backgroundColor: A.surface,
  },
  fleetSummaryText: {
    flex: 1,
    fontFamily: FontFamily.medium,
    fontSize: 13,
    lineHeight: 18,
    color: A.textSecondary,
  },
});
