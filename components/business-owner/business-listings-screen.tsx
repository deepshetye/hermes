import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { Image } from "expo-image";
import { useMutation, useQuery } from "convex/react";
import { anyApi } from "convex/server";
import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AddVehicleFormModal } from "@/components/business-owner/add-vehicle-form-modal";
import { FontFamily } from "@/constants/fonts";
import { lightColors as c, lightTheme } from "@/constants/theme";
import { useSession } from "@/contexts/session-context";
import {
  AVAILABILITY_BADGE,
  getCardAvailabilityStatus,
  matchesVehicleFilter,
  VEHICLE_FILTER_OPTIONS,
  type VehicleFilterKey,
  type VehicleListStatus,
} from "@/lib/host-vehicle-status";
import {
  primaryRateLabel,
  shortLocationLine,
  vehicleSpecLine,
  type VehicleListDetails,
} from "@/lib/vehicle-display";

const A = {
  bg: c.background.card,
  card: c.background.card,
  text: c.text.primary,
  textSecondary: c.text.secondary,
  textLight: c.text.tertiary,
  border: c.border.default,
  surface: c.background.input,
  warnBg: c.ui.hostBlockedBg,
  warnText: c.ui.hostBlockedText,
};

type HostVehicleRow = {
  _id: string;
  title: string;
  registration: string;
  status: VehicleListStatus;
  createdAt: number;
  updatedAt?: number;
  imageUrls?: string[];
  draftStepId?: string;
  rcUploaded?: boolean;
  hasOngoingBooking?: boolean;
} & VehicleListDetails;

function VehicleListCard({
  item,
  onOpen,
  onBookingToggle,
  onContinueSetup,
  onDiscard,
  busy,
}: {
  item: HostVehicleRow;
  onOpen: (vehicleId: string) => void;
  onBookingToggle: (open: boolean) => void;
  onContinueSetup: (vehicleId: string) => void;
  onDiscard: (vehicleId: string) => void;
  busy: boolean;
}) {
  const isPending = item.status === "pending";
  const isBike = item.vehicleKind === "bike";
  const specLine = vehicleSpecLine(item);
  const rate = primaryRateLabel(item);
  const location = shortLocationLine(item);
  const listed = item.availableForBooking !== false;
  const coverUrl = item.imageUrls?.[0];
  const registration =
    item.registration && item.registration !== "DRAFT"
      ? item.registration
      : null;

  const availability = getCardAvailabilityStatus(
    item,
    !!item.hasOngoingBooking,
  );
  const badge = AVAILABILITY_BADGE[availability];
  const showRcAlert = !isPending && !item.rcUploaded;

  const metaLine = [registration, specLine].filter(Boolean).join(" · ");
  const locationRateLine = [location, rate].filter(Boolean).join(" · ");

  return (
    <View style={styles.card}>
      <Pressable
        style={({ pressed }) => [
          styles.cardMain,
          pressed && styles.cardPressed,
        ]}
        onPress={() => onOpen(item._id)}
      >
        <View style={styles.thumb}>
          {coverUrl ? (
            <Image
              source={{ uri: coverUrl }}
              style={styles.thumbImage}
              contentFit="cover"
            />
          ) : (
            <View style={styles.thumbPlaceholder}>
              <MaterialIcons
                name={isBike ? "two-wheeler" : "directions-car"}
                size={28}
                color={A.textLight}
              />
            </View>
          )}
        </View>

        <View style={styles.cardContent}>
          <View style={styles.titleRow}>
            <Text style={styles.cardTitle} numberOfLines={1}>
              {item.title}
            </Text>
            <View style={[styles.statusPill, { backgroundColor: badge.bg }]}>
              <Text style={[styles.statusPillText, { color: badge.text }]}>
                {badge.label}
              </Text>
            </View>
          </View>

          {metaLine ? (
            <Text style={styles.cardMeta} numberOfLines={1}>
              {metaLine}
            </Text>
          ) : null}

          {locationRateLine ? (
            <Text style={styles.cardSubMeta} numberOfLines={1}>
              {locationRateLine}
            </Text>
          ) : null}

          {showRcAlert ? (
            <View style={styles.rcAlert}>
              <MaterialIcons name="warning-amber" size={14} color={A.warnText} />
              <Text style={styles.rcAlertText}>RC required</Text>
            </View>
          ) : null}
        </View>

        <MaterialIcons
          name="chevron-right"
          size={22}
          color={A.textLight}
          style={styles.cardChevron}
        />
      </Pressable>

      {isPending ? (
        <View style={styles.cardActions}>
          <Pressable
            style={styles.continueBtn}
            disabled={busy}
            onPress={() => onContinueSetup(item._id)}
          >
            <Text style={styles.continueBtnText}>Continue setup</Text>
          </Pressable>
          <Pressable
            style={styles.discardBtn}
            disabled={busy}
            onPress={() => onDiscard(item._id)}
          >
            <Text style={styles.discardBtnText}>Discard</Text>
          </Pressable>
        </View>
      ) : (
        <View
          style={styles.listingRow}
          onStartShouldSetResponder={() => true}
        >
          <Text style={styles.listingLabel}>
            {listed ? "Accepting bookings" : "Paused"}
          </Text>
          <Switch
            value={listed}
            disabled={busy || !!item.hasOngoingBooking}
            onValueChange={onBookingToggle}
            trackColor={{ false: c.ui.switchTrackOff, true: c.brand.primary }}
            thumbColor={c.ui.switchThumb}
            ios_backgroundColor={c.ui.switchTrackOff}
          />
        </View>
      )}
    </View>
  );
}

export function BusinessListingsScreen() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ resumeVehicleId?: string }>();
  const { sessionToken } = useSession();
  const vehicles = useQuery(
    anyApi.hostVehicles.listMine,
    sessionToken ? { token: sessionToken } : "skip",
  ) as HostVehicleRow[] | undefined;
  const updateListing = useMutation(anyApi.hostVehicles.updateListing);
  const deleteVehicle = useMutation(anyApi.hostVehicles.deleteVehicle);

  const [filter, setFilter] = useState<VehicleFilterKey>("all");
  const [addOpen, setAddOpen] = useState(false);
  const [resumeVehicleId, setResumeVehicleId] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    const id =
      typeof params.resumeVehicleId === "string"
        ? params.resumeVehicleId
        : null;
    if (!id) return;
    setResumeVehicleId(id);
    setAddOpen(true);
    router.setParams({ resumeVehicleId: undefined });
  }, [params.resumeVehicleId]);

  const skipped = !sessionToken;
  const list = useMemo(() => vehicles ?? [], [vehicles]);
  const loading = skipped || vehicles === undefined;

  const counts = useMemo(() => {
    const tally: Record<VehicleFilterKey, number> = {
      all: list.length,
      pending: 0,
      available: 0,
      ongoing: 0,
      unavailable: 0,
    };
    for (const v of list) {
      const ongoing = !!v.hasOngoingBooking;
      if (matchesVehicleFilter(v, ongoing, "pending")) tally.pending += 1;
      if (matchesVehicleFilter(v, ongoing, "available")) tally.available += 1;
      if (matchesVehicleFilter(v, ongoing, "ongoing")) tally.ongoing += 1;
      if (matchesVehicleFilter(v, ongoing, "unavailable")) tally.unavailable += 1;
    }
    return tally;
  }, [list]);

  const filtered = useMemo(
    () =>
      list.filter((v) =>
        matchesVehicleFilter(v, !!v.hasOngoingBooking, filter),
      ),
    [list, filter],
  );

  const patchVehicle = useCallback(
    async (vehicleId: string, availableForBooking: boolean) => {
      if (!sessionToken) return;
      setUpdatingId(vehicleId);
      try {
        await updateListing({
          token: sessionToken,
          vehicleId: vehicleId as never,
          availableForBooking,
        });
        void Haptics.selectionAsync();
      } catch {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      } finally {
        setUpdatingId(null);
      }
    },
    [sessionToken, updateListing],
  );

  const discardDraft = useCallback(
    (vehicleId: string) => {
      Alert.alert(
        "Discard draft?",
        "This incomplete vehicle will be permanently removed.",
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Discard",
            style: "destructive",
            onPress: () => {
              void (async () => {
                if (!sessionToken) return;
                setUpdatingId(vehicleId);
                try {
                  await deleteVehicle({
                    token: sessionToken,
                    vehicleId: vehicleId as never,
                  });
                  void Haptics.notificationAsync(
                    Haptics.NotificationFeedbackType.Success,
                  );
                } catch (e) {
                  void Haptics.notificationAsync(
                    Haptics.NotificationFeedbackType.Error,
                  );
                  Alert.alert(
                    "Could not discard",
                    e instanceof Error ? e.message : "Try again.",
                  );
                } finally {
                  setUpdatingId(null);
                }
              })();
            },
          },
        ],
      );
    },
    [deleteVehicle, sessionToken],
  );

  const emptyMessage = useMemo(() => {
    if (list.length === 0) {
      return {
        title: "Start hosting vehicles",
        body: "List your first bike or car. Manage availability and documents from each listing.",
      };
    }
    if (filter !== "all") {
      const label =
        VEHICLE_FILTER_OPTIONS.find((f) => f.key === filter)?.label ?? filter;
      return {
        title: "No matches",
        body: `No vehicles in "${label.toLowerCase()}".`,
      };
    }
    return null;
  }, [filter, list.length]);

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Vehicles</Text>
        <Pressable
          style={styles.headerAction}
          onPress={() => {
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            setResumeVehicleId(null);
            setAddOpen(true);
          }}
        >
          <Text style={styles.headerActionText}>Add</Text>
          <MaterialIcons name="add" size={18} color={A.text} />
        </Pressable>
      </View>

      {!loading && list.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterScroll}
          style={styles.filterBar}
        >
          {VEHICLE_FILTER_OPTIONS.map(({ key, label }) => {
            const active = filter === key;
            const count = counts[key];
            return (
              <Pressable
                key={key}
                onPress={() => {
                  void Haptics.selectionAsync();
                  setFilter(key);
                }}
                style={[styles.filterChip, active && styles.filterChipOn]}
              >
                <Text
                  style={[
                    styles.filterChipLabel,
                    active && styles.filterChipLabelOn,
                  ]}
                >
                  {label}
                </Text>
                {count > 0 ? (
                  <View
                    style={[
                      styles.filterCount,
                      active && styles.filterCountOn,
                    ]}
                  >
                    <Text
                      style={[
                        styles.filterCountText,
                        active && styles.filterCountTextOn,
                      ]}
                    >
                      {count}
                    </Text>
                  </View>
                ) : null}
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}

      {loading ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="small" color={A.text} />
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item._id}
          contentContainerStyle={[
            styles.listContent,
            filtered.length === 0 && styles.listContentEmpty,
            { paddingBottom: insets.bottom + 24 },
          ]}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                setTimeout(() => setRefreshing(false), 600);
              }}
              tintColor={A.text}
            />
          }
          ListEmptyComponent={
            emptyMessage ? (
              <View style={styles.empty}>
                <Text style={styles.emptyTitle}>{emptyMessage.title}</Text>
                <Text style={styles.emptyBody}>{emptyMessage.body}</Text>
                {list.length === 0 ? (
                  <Pressable
                    style={styles.emptyCta}
                    onPress={() => {
                      setResumeVehicleId(null);
                      setAddOpen(true);
                    }}
                  >
                    <Text style={styles.emptyCtaText}>Add your first vehicle</Text>
                  </Pressable>
                ) : null}
              </View>
            ) : undefined          }
          renderItem={({ item }) => (
            <VehicleListCard
              item={item}
              busy={updatingId === item._id}
              onOpen={(vehicleId) =>
                router.push(`/(business)/vehicle/${vehicleId}`)
              }
              onContinueSetup={(vehicleId) => {
                setResumeVehicleId(vehicleId);
                setAddOpen(true);
              }}
              onDiscard={discardDraft}
              onBookingToggle={(open) =>
                void patchVehicle(item._id, open)
              }
            />
          )}
        />
      )}

      <AddVehicleFormModal
        visible={addOpen}
        vehicleId={resumeVehicleId}
        onClose={() => {
          setAddOpen(false);
          setResumeVehicleId(null);
        }}
        sessionToken={sessionToken}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: A.bg },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 4,
    paddingBottom: 8,
  },
  headerTitle: {
    fontFamily: FontFamily.bold,
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.4,
    color: A.text,
  },
  headerAction: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  headerActionText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 15,
    color: A.text,
    textDecorationLine: "underline",
  },
  filterBar: { flexGrow: 0, marginBottom: 8 },
  filterScroll: {
    paddingHorizontal: 20,
    paddingRight: 28,
    gap: 8,
    paddingBottom: 6,
  },
  filterChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingLeft: 14,
    paddingRight: 10,
    paddingVertical: 8,
    borderRadius: 32,
    backgroundColor: A.card,
    borderWidth: 1,
    borderColor: A.border,
  },
  filterChipOn: { backgroundColor: c.brand.primary, borderColor: c.brand.primary },
  filterChipLabel: {
    fontFamily: FontFamily.medium,
    fontSize: 14,
    color: A.text,
  },
  filterChipLabelOn: { color: c.text.onPrimary, fontFamily: FontFamily.semiBold },
  filterCount: {
    minWidth: 22,
    height: 22,
    paddingHorizontal: 6,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: A.surface,
  },
  filterCountOn: { backgroundColor: "rgba(255,255,255,0.22)" },
  filterCountText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 12,
    color: A.textSecondary,
  },
  filterCountTextOn: { color: c.text.onPrimary },
  loadingWrap: { paddingTop: 48, alignItems: "center" },
  listContent: { paddingHorizontal: 20, paddingTop: 4 },
  listContentEmpty: { flexGrow: 1 },
  card: {
    backgroundColor: A.card,
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: A.border,
    marginBottom: 12,
    ...lightTheme.shadows.sm,
  },
  cardMain: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    gap: 12,
  },
  cardPressed: { opacity: 0.94 },
  thumb: {
    width: 80,
    height: 80,
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: A.surface,
  },
  thumbImage: { width: "100%", height: "100%" },
  thumbPlaceholder: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  cardContent: { flex: 1, minWidth: 0, gap: 3 },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  cardTitle: {
    flex: 1,
    fontFamily: FontFamily.semiBold,
    fontSize: 16,
    letterSpacing: -0.2,
    color: A.text,
  },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  statusPillText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 11,
  },
  cardMeta: {
    fontFamily: FontFamily.medium,
    fontSize: 13,
    color: A.textSecondary,
  },
  cardSubMeta: {
    fontFamily: FontFamily.medium,
    fontSize: 13,
    color: A.textLight,
  },
  cardChevron: { marginRight: -2 },
  rcAlert: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 4,
    marginTop: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: A.warnBg,
  },
  rcAlertText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 11,
    color: A.warnText,
  },
  cardActions: {
    flexDirection: "row",
    gap: 8,
    paddingHorizontal: 12,
    paddingBottom: 12,
    paddingTop: 0,
  },
  listingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: A.border,
    backgroundColor: A.surface,
  },
  listingLabel: {
    fontFamily: FontFamily.medium,
    fontSize: 13,
    color: A.textSecondary,
  },
  continueBtn: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    height: 40,
    borderRadius: 10,
    backgroundColor: c.brand.primary,
  },
  continueBtnText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 14,
    color: c.text.onPrimary,
  },
  discardBtn: {
    paddingHorizontal: 16,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: c.status.errorIcon,
    backgroundColor: c.status.errorBg,
    alignItems: "center",
    justifyContent: "center",
  },
  discardBtnText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 14,
    color: c.status.errorText,
  },
  empty: {
    paddingTop: 64,
    paddingHorizontal: 12,
    alignItems: "flex-start",
  },
  emptyTitle: {
    fontFamily: FontFamily.semiBold,
    fontSize: 22,
    letterSpacing: -0.3,
    color: A.text,
  },
  emptyBody: {
    marginTop: 8,
    fontFamily: FontFamily.medium,
    fontSize: 15,
    lineHeight: 22,
    color: A.textSecondary,
  },
  emptyCta: {
    marginTop: 24,
    backgroundColor: c.brand.primary,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 8,
  },
  emptyCtaText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 15,
    color: c.text.onPrimary,
  },
});
