import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { useQuery } from "convex/react";
import { anyApi } from "convex/server";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  DateTimeFieldRow,
  LocationFieldRow,
} from "@/components/tabs/search-service-forms";
import { FontFamily } from "@/constants/fonts";
import { lightColors as c, searchScreen as C } from "@/constants/theme";
import {
  type CarpoolFilterId,
  type CarpoolTripOffer,
  CARPOOL_FILTER_IDS,
  CARPOOL_FILTER_LABELS,
  filterCarpoolTrips,
  mapCarpoolRowFromConvex,
} from "@/lib/carpool-types";
import { pickLocation } from "@/lib/location-picker-bridge";

export type CarpoolSearchCriteria = {
  from: string;
  to: string;
  date: Date;
  seats: number;
};

function formatPassengerLine(seats: number) {
  return seats === 1 ? "1 passenger" : `${seats} passengers`;
}

/** Header subtitle e.g. "Thu 07 May" to match compact trip summary bars. */
function formatSummaryDate(d: Date) {
  const weekday = d.toLocaleDateString(undefined, { weekday: "short" });
  const day = String(d.getDate()).padStart(2, "0");
  const month = d.toLocaleDateString(undefined, { month: "short" });
  return `${weekday} ${day} ${month}`;
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatDurationMinutes(totalMins: number) {
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  if (h <= 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

function TripCard({
  trip,
  onPress,
}: {
  trip: CarpoolTripOffer;
  onPress: () => void;
}) {
  const seatsLeft = trip.seatsOffered - trip.seatsBooked;
  const timeLabel = formatTime(trip.departureAt);

  return (
    <Pressable
      style={({ pressed }) => [
        styles.tripCard,
        pressed && styles.tripCardPressed,
      ]}
      onPress={() => {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress();
      }}
    >
      <View style={styles.tripCardTop}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{trip.initials}</Text>
        </View>
        <View style={styles.tripCardTopMid}>
          <Text style={styles.driverName} numberOfLines={1}>
            {trip.driverName}
          </Text>
          <View style={styles.metaRow}>
            <MaterialIcons name="star" size={14} color={c.ui.ratingStar} />
            <Text style={styles.ratingText}>
              {trip.rating.toFixed(1)} ({trip.reviewCount})
            </Text>
            {trip.verified ? (
              <View style={styles.verifiedBadge}>
                <MaterialIcons
                  name="verified-user"
                  size={14}
                  color={c.ui.verifiedBadge}
                />
                <Text style={styles.verifiedText}>Verified</Text>
              </View>
            ) : null}
          </View>
        </View>
        <View style={styles.priceBlock}>
          <Text style={styles.priceValue}>
            {trip.currency}
            {trip.pricePerSeat}
          </Text>
          <Text style={styles.priceHint}>per seat</Text>
        </View>
      </View>

      <View style={styles.routeJourneyRow}>
        <View style={styles.routeCol}>
          <Text style={styles.routeColLabel}>Pickup</Text>
          <Text style={styles.routeColPlace} numberOfLines={2}>
            {trip.pickupLabel}
          </Text>
          <Text style={styles.routeColTime}>{timeLabel}</Text>
        </View>

        <View style={styles.routeMid}>
          <View style={styles.routeMidLine} pointerEvents="none" />
          <View style={styles.routeMidChip}>
            <Text style={styles.routeMidDur}>
              {formatDurationMinutes(trip.journeyMinutes)}
            </Text>
            <Text style={styles.routeMidDist}>{trip.distanceKm} km</Text>
          </View>
        </View>

        <View style={[styles.routeCol, styles.routeColEnd]}>
          <Text style={[styles.routeColLabel, styles.routeColEndText]}>
            Drop
          </Text>
          <Text
            style={[styles.routeColPlace, styles.routeColEndText]}
            numberOfLines={2}
          >
            {trip.dropLabel}
          </Text>
          <Text style={[styles.routeColTime, styles.routeColEndText]}>
            {formatTime(trip.arrivalAt)}
          </Text>
          <View style={styles.routeColSpacer} />
        </View>
      </View>

      <View style={styles.tripFooter}>
        <View style={styles.footerLeft}>
          <MaterialIcons
            name="airline-seat-recline-normal"
            size={18}
            color={C.textSecondary}
          />
          <Text style={styles.footerText}>
            {seatsLeft} seat{seatsLeft === 1 ? "" : "s"} left
            <Text style={styles.footerMuted}> · </Text>
            {trip.seatsOffered} offered
          </Text>
        </View>
      </View>
      <View style={styles.vehicleRow}>
        <MaterialIcons name="directions-car" size={18} color={C.textSubtle} />
        <Text style={styles.vehicleText} numberOfLines={1}>
          {trip.vehicleModel} · {trip.vehicleColor}
          <Text style={styles.plateText}> · {trip.plateMasked}</Text>
        </Text>
      </View>
    </Pressable>
  );
}

function TripCardSkeleton() {
  return (
    <View style={styles.skeletonCard}>
      <View style={styles.skRow}>
        <View style={styles.skAvatar} />
        <View style={{ flex: 1, gap: 8 }}>
          <View style={[styles.skLine, { width: "55%" }]} />
          <View style={[styles.skLine, { width: "35%" }]} />
        </View>
        <View style={styles.skPrice} />
      </View>
      <View style={[styles.skLine, { width: "70%", marginTop: 16 }]} />
      <View style={[styles.skLine, { width: "90%", marginTop: 12 }]} />
      <View style={[styles.skLine, { width: "85%", marginTop: 8 }]} />
    </View>
  );
}

function CarpoolEditCriteriaModal({
  visible,
  initial,
  onClose,
  onApply,
}: {
  visible: boolean;
  initial: CarpoolSearchCriteria;
  onClose: () => void;
  onApply: (next: CarpoolSearchCriteria) => void;
}) {
  const [draftFrom, setDraftFrom] = useState(initial.from);
  const [draftTo, setDraftTo] = useState(initial.to);
  const [draftDate, setDraftDate] = useState(initial.date);
  const [draftSeats, setDraftSeats] = useState(initial.seats);

  useEffect(() => {
    if (visible) {
      setDraftFrom(initial.from);
      setDraftTo(initial.to);
      setDraftDate(initial.date);
      setDraftSeats(initial.seats);
    }
  }, [visible, initial.from, initial.to, initial.date, initial.seats]);

  const openFrom = useCallback(async () => {
    const v = await pickLocation();
    if (v) setDraftFrom(v.label);
  }, []);

  const openTo = useCallback(async () => {
    const v = await pickLocation();
    if (v) setDraftTo(v.label);
  }, []);

  const swapDraft = useCallback(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const f = draftFrom;
    const t = draftTo;
    setDraftFrom(t);
    setDraftTo(f);
  }, [draftFrom, draftTo]);

  const apply = useCallback(() => {
    if (!draftFrom.trim() || !draftTo.trim()) {
      Alert.alert(
        "Almost there",
        "Please choose both pickup and drop locations.",
      );
      return;
    }
    onApply({
      from: draftFrom.trim(),
      to: draftTo.trim(),
      date: draftDate,
      seats: draftSeats,
    });
  }, [draftFrom, draftTo, draftDate, draftSeats, onApply]);

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.editBackdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={[styles.editSheet, { paddingBottom: 28 }]}>
          <View style={styles.editGrab} />
          <Text style={styles.editTitle}>Edit search</Text>
          <Text style={styles.editSubtitle}>Update route, date, or seats</Text>

          <ScrollView
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            style={styles.editScroll}
          >
            <LocationFieldRow
              label="From"
              value={draftFrom}
              placeholder="Select location"
              onPress={openFrom}
            />
            <View style={styles.editSwapWrap}>
              <Pressable style={styles.editSwapChip} onPress={swapDraft}>
                <MaterialIcons name="swap-vert" size={22} color={C.textMain} />
              </Pressable>
            </View>
            <LocationFieldRow
              label="To"
              value={draftTo}
              placeholder="Select location"
              onPress={openTo}
            />
            <View style={styles.editDivider} />
            <DateTimeFieldRow
              label="Travel date"
              value={draftDate}
              onChange={setDraftDate}
              mode="date"
            />
            <View style={styles.editDivider} />
            <View style={styles.seatsBlock}>
              <Text style={styles.seatsLabel}>Passengers</Text>
              <View style={styles.seatsRow}>
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <Pressable
                    key={n}
                    style={[
                      styles.seatChip,
                      draftSeats === n && styles.seatChipActive,
                    ]}
                    onPress={() => {
                      void Haptics.selectionAsync();
                      setDraftSeats(n);
                    }}
                  >
                    <Text
                      style={[
                        styles.seatChipText,
                        draftSeats === n && styles.seatChipTextActive,
                      ]}
                    >
                      {n}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          </ScrollView>

          <View style={styles.editActions}>
            <Pressable style={styles.editBtnGhost} onPress={onClose}>
              <Text style={styles.editBtnGhostLabel}>Cancel</Text>
            </Pressable>
            <Pressable
              style={[
                styles.editBtnPrimary,
                (!draftFrom.trim() || !draftTo.trim()) &&
                  styles.editBtnDisabled,
              ]}
              onPress={apply}
              disabled={!draftFrom.trim() || !draftTo.trim()}
            >
              <Text style={styles.editBtnPrimaryLabel}>Apply</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

type Props = {
  initialCriteria: CarpoolSearchCriteria;
};

export function CarpoolResultsScreen({ initialCriteria }: Props) {
  const insets = useSafeAreaInsets();
  const [criteria, setCriteria] =
    useState<CarpoolSearchCriteria>(initialCriteria);
  const [editOpen, setEditOpen] = useState(false);
  const [filters, setFilters] = useState<Set<CarpoolFilterId>>(new Set());
  const [refreshing, setRefreshing] = useState(false);

  const searchArgs = useMemo(() => {
    const dayStart = new Date(criteria.date);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(criteria.date);
    dayEnd.setHours(23, 59, 59, 999);
    return {
      from: criteria.from.trim() || undefined,
      to: criteria.to.trim() || undefined,
      dateStartMs: dayStart.getTime(),
      dateEndMs: dayEnd.getTime(),
      seats: criteria.seats,
    };
  }, [criteria]);

  const rows = useQuery(anyApi.carpool.searchTrips, searchArgs);
  const loading = rows === undefined;

  const baseTrips = useMemo(
    () => (rows ?? []).map(mapCarpoolRowFromConvex),
    [rows],
  );
  const filteredTrips = useMemo(
    () => filterCarpoolTrips(baseTrips, filters),
    [baseTrips, filters],
  );

  const toggleFilter = useCallback((id: CarpoolFilterId) => {
    void Haptics.selectionAsync();
    setFilters((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const listHeader = useMemo(() => {
    return (
      <View style={styles.listHeader}>
        <Text style={styles.filterHeading}>Filters</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterScroll}
        >
          {CARPOOL_FILTER_IDS.map((id) => {
            const on = filters.has(id);
            return (
              <Pressable
                key={id}
                style={[styles.filterPill, on && styles.filterPillOn]}
                onPress={() => toggleFilter(id)}
              >
                <Text
                  style={[styles.filterPillText, on && styles.filterPillTextOn]}
                >
                  {CARPOOL_FILTER_LABELS[id]}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <Text style={styles.resultsHeading}>
          {loading ? "Finding rides…" : `${filteredTrips.length} rides`}
        </Text>
      </View>
    );
  }, [criteria, filters, loading, filteredTrips.length, toggleFilter]);

  const onTripPress = useCallback(() => {
    // Hook: navigate to trip detail when ready
  }, []);

  const openEdit = useCallback(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setEditOpen(true);
  }, []);

  const headerSubtitle = `${formatSummaryDate(criteria.date)}, ${formatPassengerLine(criteria.seats)}`;

  return (
    <View style={[styles.screen, { paddingBottom: insets.bottom + 8 }]}>
      <View
        style={[
          styles.chromeHeader,
          { paddingTop: insets.top + 10, paddingHorizontal: 16 },
        ]}
      >
        <View style={styles.headerPill}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            hitSlop={12}
            style={({ pressed }) => [
              styles.headerBack,
              pressed && styles.headerBackPressed,
            ]}
            onPress={() => {
              void Haptics.selectionAsync();
              if (router.canGoBack()) {
                router.back();
              } else {
                router.replace("/(app)/(tabs)/home");
              }
            }}
          >
            <MaterialIcons name="chevron-left" size={30} color={C.textMain} />
          </Pressable>
          <Pressable
            style={({ pressed }) => [
              styles.headerSummary,
              pressed && styles.headerSummaryPressed,
            ]}
            onPress={openEdit}
          >
            <Text style={styles.headerRoute} numberOfLines={1}>
              {`${criteria.from || "From"} → ${criteria.to || "To"}`}
            </Text>
            <Text style={styles.headerMeta} numberOfLines={1}>
              {headerSubtitle}
            </Text>
          </Pressable>
        </View>
      </View>

      <FlatList
        style={styles.list}
        data={loading ? [] : filteredTrips}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={listHeader}
        ListEmptyComponent={
          loading ? (
            <View style={styles.skeletonWrap}>
              <TripCardSkeleton />
              <TripCardSkeleton />
              <TripCardSkeleton />
            </View>
          ) : (
            <View style={styles.emptyWrap}>
              <MaterialIcons name="search-off" size={40} color={C.textSubtle} />
              <Text style={styles.emptyTitle}>No rides match</Text>
              <Text style={styles.emptyBody}>
                Try clearing filters or adjusting your date and route.
              </Text>
            </View>
          )
        }
        renderItem={({ item }) => (
          <TripCard trip={item} onPress={onTripPress} />
        )}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              setTimeout(() => setRefreshing(false), 650);
            }}
            tintColor={C.textMain}
          />
        }
      />

      <CarpoolEditCriteriaModal
        visible={editOpen}
        initial={criteria}
        onClose={() => setEditOpen(false)}
        onApply={(next) => {
          setCriteria(next);
          setEditOpen(false);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: C.canvas,
  },
  chromeHeader: {
    paddingBottom: 4,
  },
  headerPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: C.bg,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: C.cardBorder,
    paddingLeft: 4,
    paddingRight: 14,
    paddingVertical: 10,
    minHeight: 56,
  },
  headerBack: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  headerBackPressed: { opacity: 0.65 },
  headerSummary: {
    flex: 1,
    minWidth: 0,
    justifyContent: "center",
    paddingVertical: 2,
    paddingLeft: 4,
  },
  headerSummaryPressed: { opacity: 0.88 },
  headerRoute: {
    fontFamily: FontFamily.bold,
    fontSize: 15,
    lineHeight: 20,
    letterSpacing: -0.2,
    color: C.textMain,
  },
  headerMeta: {
    marginTop: 2,
    fontFamily: FontFamily.medium,
    fontSize: 13,
    lineHeight: 18,
    color: C.textSecondary,
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
    flexGrow: 1,
  },
  listHeader: {
    marginBottom: 8,
  },
  filterHeading: {
    fontFamily: FontFamily.semiBold,
    fontSize: 13,
    color: C.textSecondary,
    marginBottom: 8,
  },
  filterScroll: { gap: 8, paddingBottom: 4 },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: C.bg,
    borderWidth: 1,
    borderColor: C.cardBorder,
  },
  filterPillOn: {
    backgroundColor: C.tabSlime,
    borderColor: c.border.strong,
  },
  filterPillText: {
    fontFamily: FontFamily.medium,
    fontSize: 13,
    color: C.textSecondary,
  },
  filterPillTextOn: {
    fontFamily: FontFamily.semiBold,
    color: C.textMain,
  },
  resultsHeading: {
    fontFamily: FontFamily.bold,
    fontSize: 16,
    color: C.textMain,
    marginTop: 16,
    marginBottom: 10,
  },
  skeletonWrap: { gap: 12, paddingBottom: 24 },
  skeletonCard: {
    backgroundColor: C.bg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.cardBorder,
    padding: 16,
  },
  skRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  skAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: c.ui.shimmerBase,
  },
  skLine: { height: 12, borderRadius: 6, backgroundColor: c.ui.shimmerBase },
  skPrice: {
    width: 52,
    height: 28,
    borderRadius: 8,
    backgroundColor: c.ui.shimmerBase,
  },
  emptyWrap: {
    alignItems: "center",
    paddingVertical: 48,
    paddingHorizontal: 24,
    gap: 8,
  },
  emptyTitle: { fontFamily: FontFamily.bold, fontSize: 17, color: C.textMain },
  emptyBody: {
    fontFamily: FontFamily.medium,
    fontSize: 14,
    color: C.textSecondary,
    textAlign: "center",
    lineHeight: 20,
  },
  tripCard: {
    backgroundColor: C.bg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.cardBorder,
    padding: 14,
    marginBottom: 12,
  },
  tripCardPressed: { opacity: 0.94 },
  tripCardTop: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: C.tabSlime,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { fontFamily: FontFamily.bold, fontSize: 16, color: C.textMain },
  tripCardTopMid: { flex: 1, minWidth: 0 },
  driverName: { fontFamily: FontFamily.bold, fontSize: 16, color: C.textMain },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 4,
    flexWrap: "wrap",
  },
  ratingText: {
    fontFamily: FontFamily.medium,
    fontSize: 12,
    color: C.textSecondary,
  },
  verifiedBadge: { flexDirection: "row", alignItems: "center", gap: 2 },
  verifiedText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 11,
    color: c.ui.verifiedBadge,
  },
  priceBlock: { alignItems: "flex-end" },
  priceValue: { fontFamily: FontFamily.bold, fontSize: 17, color: C.textMain },
  priceHint: {
    fontFamily: FontFamily.medium,
    fontSize: 11,
    color: C.textSubtle,
  },
  routeJourneyRow: {
    flexDirection: "row",
    alignItems: "stretch",
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: C.cardBorder,
    minHeight: 76,
  },
  routeCol: {
    flex: 1,
    minWidth: 0,
    justifyContent: "flex-start",
  },
  routeColEnd: {
    alignItems: "flex-end",
  },
  routeColEndText: {
    alignSelf: "stretch",
    textAlign: "right",
  },
  routeColLabel: {
    fontFamily: FontFamily.medium,
    fontSize: 10,
    color: C.textSubtle,
    letterSpacing: 0.5,
    textTransform: "uppercase",
  },
  routeColPlace: {
    marginTop: 3,
    fontFamily: FontFamily.semiBold,
    fontSize: 13,
    lineHeight: 17,
    color: C.textMain,
  },
  routeColTime: {
    marginTop: 4,
    fontFamily: FontFamily.bold,
    fontSize: 15,
    letterSpacing: -0.2,
    color: C.textMain,
  },
  routeColRel: {
    marginTop: 2,
    fontFamily: FontFamily.medium,
    fontSize: 11,
    lineHeight: 14,
    color: C.textSecondary,
  },
  routeColSpacer: {
    marginTop: 2,
    height: 14,
  },
  routeMid: {
    width: 86,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
    marginHorizontal: 2,
  },
  routeMidLine: {
    position: "absolute",
    left: "50%",
    width: 2,
    marginLeft: -1,
    top: 2,
    bottom: 2,
    borderRadius: 1,
    backgroundColor: C.cardBorder,
  },
  routeMidChip: {
    backgroundColor: c.background.input,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: C.cardBorder,
    alignItems: "center",
    zIndex: 1,
  },
  routeMidDur: {
    fontFamily: FontFamily.semiBold,
    fontSize: 12,
    color: C.textMain,
    letterSpacing: 0.15,
  },
  routeMidDist: {
    marginTop: 2,
    fontFamily: FontFamily.medium,
    fontSize: 11,
    color: C.textSecondary,
  },
  tripFooter: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: C.cardBorder,
  },
  footerLeft: { flexDirection: "row", alignItems: "center", gap: 8, flex: 1 },
  footerText: {
    fontFamily: FontFamily.medium,
    fontSize: 13,
    color: C.textMain,
  },
  footerMuted: { color: C.textSubtle },
  vehicleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 10,
  },
  vehicleText: {
    flex: 1,
    fontFamily: FontFamily.medium,
    fontSize: 13,
    color: C.textSecondary,
  },
  plateText: { fontFamily: FontFamily.medium, color: C.textSubtle },
  editBackdrop: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: c.ui.scrimDark,
  },
  editSheet: {
    backgroundColor: C.bg,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: "88%",
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  editGrab: {
    alignSelf: "center",
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: c.ui.modalGrab,
    marginBottom: 12,
  },
  editTitle: {
    fontFamily: FontFamily.bold,
    fontSize: 20,
    color: C.textMain,
  },
  editSubtitle: {
    fontFamily: FontFamily.medium,
    fontSize: 14,
    color: C.textSecondary,
    marginTop: 4,
    marginBottom: 12,
  },
  editScroll: { maxHeight: 420 },
  editSwapWrap: { alignItems: "center", paddingVertical: 4 },
  editSwapChip: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: c.background.input,
    alignItems: "center",
    justifyContent: "center",
  },
  editDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: C.cardBorder,
    marginVertical: 4,
    marginHorizontal: 10,
  },
  seatsBlock: { paddingVertical: 12, paddingHorizontal: 4, gap: 10 },
  seatsLabel: {
    fontFamily: FontFamily.medium,
    fontSize: 12,
    color: C.textSubtle,
  },
  seatsRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  seatChip: {
    minWidth: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.cardBorder,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 10,
  },
  seatChipActive: {
    backgroundColor: C.tabSlime,
    borderColor: c.border.strong,
  },
  seatChipText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 16,
    color: C.textSecondary,
  },
  seatChipTextActive: { color: C.textMain },
  editActions: {
    flexDirection: "row",
    gap: 12,
    marginTop: 12,
    paddingTop: 8,
  },
  editBtnGhost: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.cardBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  editBtnGhostLabel: {
    fontFamily: FontFamily.semiBold,
    fontSize: 15,
    color: C.textSecondary,
  },
  editBtnPrimary: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    backgroundColor: C.buttonSurface,
    alignItems: "center",
    justifyContent: "center",
  },
  editBtnDisabled: { opacity: 0.45 },
  editBtnPrimaryLabel: {
    fontFamily: FontFamily.semiBold,
    fontSize: 15,
    color: C.textMain,
  },
});
