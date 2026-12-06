import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import * as Haptics from "expo-haptics";
import { useMutation, useQuery } from "convex/react";
import { anyApi } from "convex/server";
import { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AddVehicleFormModal } from "@/components/business-owner/add-vehicle-form-modal";
import {
  BlockPeriodFormModal,
  type HostVehiclePickerRow,
} from "@/components/business-owner/block-period-form-modal";
import { FontFamily } from "@/constants/fonts";
import { lightColors as c } from "@/constants/theme";
import { useSession } from "@/contexts/session-context";

const A = {
  bg: c.background.card,
  text: c.text.primary,
  textSecondary: c.text.secondary,
  textSubtle: c.text.tertiary,
  border: c.border.default,
  surface: c.background.input,
  blocked: c.ui.hostBlockedBg,
  blockedText: c.ui.hostBlockedText,
  requested: c.ui.hostRequestedBg,
  requestedText: c.ui.hostRequestedText,
  accept: c.status.successText,
  decline: c.status.errorText,
  conflict: c.status.errorBg,
};

type BookingRow = {
  _id: string;
  vehicleTitle: string;
  vehicleRegistration: string;
  customerName: string;
  customerPhone: string;
  startAt: number;
  endAt: number;
  billableDays: number;
  totalRupees: number;
  paidNowRupees: number;
  source?: "external" | "platform";
  notes?: string;
  createdAt: number;
};

type RequestRow = {
  tripId: string;
  vehicleId: string;
  vehicleTitle: string;
  vehicleRegistration: string;
  vehicleKind?: "car" | "bike";
  riderName: string;
  riderPhone: string;
  startAt: number;
  endAt: number;
  priceInr: number;
  createdAt: number;
  hasConflict: boolean;
};

function fmtRange(startAt: number, endAt: number) {
  const fmt = (d: number) =>
    new Date(d).toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      hour: "numeric",
      minute: "2-digit",
    });
  return `${fmt(startAt)} – ${fmt(endAt)}`;
}

function BookingRequestCard({
  request,
  onRespond,
  busy,
}: {
  request: RequestRow;
  onRespond: (tripId: string, action: "accept" | "decline") => void;
  busy: boolean;
}) {
  return (
    <View style={[styles.rowCard, styles.requestCard]}>
      <View style={[styles.rowIcon, styles.rowIconRequested]}>
        <MaterialIcons
          name={request.vehicleKind === "bike" ? "two-wheeler" : "directions-car"}
          size={22}
          color={A.requestedText}
        />
      </View>
      <View style={styles.rowMain}>
        <View style={styles.rowTitleRow}>
          <Text style={styles.rowTitle} numberOfLines={1}>
            {request.vehicleTitle}
          </Text>
          <View style={styles.requestBadge}>
            <Text style={styles.requestBadgeText}>Request</Text>
          </View>
        </View>
        <Text style={styles.rowMeta} numberOfLines={1}>
          {request.riderName} · {request.riderPhone}
        </Text>
        <Text style={styles.rowMeta}>
          {fmtRange(request.startAt, request.endAt)}
        </Text>
        <Text style={styles.rowPrice}>
          ₹{request.priceInr.toLocaleString("en-IN")}
        </Text>
        {request.hasConflict ? (
          <View style={styles.conflictPill}>
            <MaterialIcons name="warning-amber" size={14} color={A.decline} />
            <Text style={styles.conflictText}>
              Overlaps an existing booking
            </Text>
          </View>
        ) : null}
        <View style={styles.requestActions}>
          <Pressable
            style={[
              styles.requestBtn,
              styles.requestBtnDecline,
              busy && styles.requestBtnDisabled,
            ]}
            disabled={busy}
            onPress={() => onRespond(request.tripId, "decline")}
          >
            <Text style={styles.requestBtnDeclineText}>Decline</Text>
          </Pressable>
          <Pressable
            style={[
              styles.requestBtn,
              styles.requestBtnAccept,
              (busy || request.hasConflict) && styles.requestBtnDisabled,
            ]}
            disabled={busy || request.hasConflict}
            onPress={() => onRespond(request.tripId, "accept")}
          >
            <Text style={styles.requestBtnAcceptText}>Accept</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

export function BusinessOrdersScreen() {
  const insets = useSafeAreaInsets();
  const { sessionToken } = useSession();
  const bookings = useQuery(
    anyApi.hostBookings.listMine,
    sessionToken ? { token: sessionToken } : "skip",
  ) as BookingRow[] | undefined;
  const vehicles = useQuery(
    anyApi.hostVehicles.listMine,
    sessionToken ? { token: sessionToken } : "skip",
  ) as HostVehiclePickerRow[] | undefined;
  const requests = useQuery(
    anyApi.bookingRequests.listRequests,
    sessionToken ? { token: sessionToken } : "skip",
  ) as RequestRow[] | undefined;
  const respondToRequest = useMutation(anyApi.bookingRequests.respondToRequest);

  const [blockOpen, setBlockOpen] = useState(false);
  const [addVehicleOpen, setAddVehicleOpen] = useState(false);
  const [respondingId, setRespondingId] = useState<string | null>(null);

  const onRespond = useCallback(
    (tripId: string, action: "accept" | "decline") => {
      if (!sessionToken) return;
      const run = async () => {
        try {
          setRespondingId(tripId);
          await respondToRequest({ token: sessionToken, tripId, action });
          void Haptics.notificationAsync(
            Haptics.NotificationFeedbackType.Success,
          );
        } catch (e) {
          Alert.alert(
            "Could not update request",
            e instanceof Error ? e.message : "Try again.",
          );
        } finally {
          setRespondingId(null);
        }
      };
      if (action === "decline") {
        Alert.alert(
          "Decline request?",
          "The rider will see this trip as cancelled.",
          [
            { text: "Keep", style: "cancel" },
            { text: "Decline", style: "destructive", onPress: () => void run() },
          ],
        );
      } else {
        void run();
      }
    },
    [respondToRequest, sessionToken],
  );

  const skipped = !sessionToken;
  const list = useMemo(() => bookings ?? [], [bookings]);
  const vehicleList = useMemo(() => vehicles ?? [], [vehicles]);
  const requestList = useMemo(() => requests ?? [], [requests]);
  const loading = skipped || bookings === undefined;

  const onAdd = useCallback(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (!vehicleList.length) {
      setAddVehicleOpen(true);
      return;
    }
    setBlockOpen(true);
  }, [vehicleList.length]);

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Bookings</Text>
        <Pressable style={styles.headerAction} onPress={onAdd}>
          <Text style={styles.headerActionText}>Add</Text>
          <MaterialIcons name="add" size={18} color={A.text} />
        </Pressable>
      </View>

      {loading ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="small" color={A.text} />
        </View>
      ) : (
        <FlatList
          data={list}
          keyExtractor={(item) => item._id}
          contentContainerStyle={[
            styles.listContent,
            list.length === 0 && styles.listContentEmpty,
            { paddingBottom: insets.bottom + 24 },
          ]}
          ListHeaderComponent={
            requestList.length > 0 ? (
              <View style={styles.requestsSection}>
                <Text style={styles.sectionTitle}>
                  Booking requests ({requestList.length})
                </Text>
                {requestList.map((request) => (
                  <BookingRequestCard
                    key={request.tripId}
                    request={request}
                    onRespond={onRespond}
                    busy={respondingId === request.tripId}
                  />
                ))}
                <Text style={styles.sectionTitle}>Confirmed & blocked</Text>
              </View>
            ) : undefined          }
          ListEmptyComponent={
            requestList.length > 0 ? (
              <Text style={styles.emptyInline}>No confirmed bookings yet.</Text>
            ) : (
              <View style={styles.empty}>
                <MaterialIcons name="event-note" size={48} color={A.textSubtle} />
                <Text style={styles.emptyTitle}>No bookings yet</Text>
                <Text style={styles.emptyBody}>
                  Booking requests from riders show up here. You can also tap Add
                  to block a period when a vehicle is rented outside the app.
                </Text>
                {vehicleList.length > 0 ? (
                  <Pressable style={styles.emptyCta} onPress={onAdd}>
                    <Text style={styles.emptyCtaText}>Block a period</Text>
                  </Pressable>
                ) : null}
              </View>
            )
          }
          renderItem={({ item }) => {
            const isExternal = item.source === "external";
            return (
              <View style={styles.rowCard}>
                <View
                  style={[
                    styles.rowIcon,
                    isExternal && styles.rowIconBlocked,
                  ]}
                >
                  <MaterialIcons
                    name={isExternal ? "block" : "event-available"}
                    size={22}
                    color={isExternal ? A.blockedText : A.text}
                  />
                </View>
                <View style={styles.rowMain}>
                  <View style={styles.rowTitleRow}>
                    <Text style={styles.rowTitle} numberOfLines={1}>
                      {item.vehicleTitle}
                    </Text>
                    {isExternal ? (
                      <View style={styles.blockedBadge}>
                        <Text style={styles.blockedBadgeText}>Blocked</Text>
                      </View>
                    ) : null}
                  </View>
                  <Text style={styles.rowMeta} numberOfLines={1}>
                    {item.customerName}
                    {item.customerPhone !== "—" ? ` · ${item.customerPhone}` : ""}
                  </Text>
                  <Text style={styles.rowMeta}>{fmtRange(item.startAt, item.endAt)}</Text>
                  {item.notes ? (
                    <Text style={styles.rowNotes} numberOfLines={2}>
                      {item.notes}
                    </Text>
                  ) : null}
                  {!isExternal && item.totalRupees > 0 ? (
                    <Text style={styles.rowPrice}>
                      ₹{item.totalRupees.toLocaleString("en-IN")}
                    </Text>
                  ) : null}
                </View>
              </View>
            );
          }}
        />
      )}

      <BlockPeriodFormModal
        visible={blockOpen}
        onClose={() => setBlockOpen(false)}
        sessionToken={sessionToken}
        vehicles={vehicleList}
        onCreated={() => void Haptics.selectionAsync()}
      />

      <AddVehicleFormModal
        visible={addVehicleOpen}
        onClose={() => setAddVehicleOpen(false)}
        sessionToken={sessionToken}
        onCreated={() => {
          setAddVehicleOpen(false);
          setBlockOpen(true);
        }}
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
    color: A.text,
    letterSpacing: -0.4,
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
  loadingWrap: { paddingTop: 24, alignItems: "center" },
  listContent: { paddingHorizontal: 20, paddingTop: 8 },
  listContentEmpty: { flexGrow: 1 },
  rowCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    backgroundColor: A.bg,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: A.border,
    padding: 12,
    marginBottom: 10,
  },
  rowIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: A.surface,
  },
  rowIconBlocked: {
    backgroundColor: A.blocked,
  },
  rowIconRequested: {
    backgroundColor: A.requested,
  },
  requestsSection: {
    gap: 0,
  },
  sectionTitle: {
    fontFamily: FontFamily.semiBold,
    fontSize: 13,
    letterSpacing: 0.3,
    textTransform: "uppercase",
    color: A.textSecondary,
    marginTop: 4,
    marginBottom: 10,
  },
  requestCard: {
    borderColor: c.ui.hostRequestedBorder,
    backgroundColor: c.ui.hostRequestedBg,
  },
  requestBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: A.requested,
  },
  requestBadgeText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 11,
    color: A.requestedText,
  },
  conflictPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    alignSelf: "flex-start",
    marginTop: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: A.conflict,
  },
  conflictText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 11,
    color: A.decline,
  },
  requestActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 10,
  },
  requestBtn: {
    flex: 1,
    height: 40,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  requestBtnDecline: {
    borderWidth: 1,
    borderColor: A.border,
    backgroundColor: A.bg,
  },
  requestBtnDeclineText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 14,
    color: A.decline,
  },
  requestBtnAccept: {
    backgroundColor: A.text,
  },
  requestBtnAcceptText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 14,
    color: A.bg,
  },
  requestBtnDisabled: {
    opacity: 0.5,
  },
  emptyInline: {
    fontFamily: FontFamily.medium,
    fontSize: 13,
    color: A.textSecondary,
    paddingVertical: 8,
  },
  rowMain: { flex: 1, minWidth: 0 },
  rowTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  rowTitle: {
    flex: 1,
    fontFamily: FontFamily.semiBold,
    fontSize: 15,
    color: A.text,
  },
  blockedBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: A.blocked,
  },
  blockedBadgeText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 11,
    color: A.blockedText,
  },
  rowMeta: {
    marginTop: 2,
    fontFamily: FontFamily.medium,
    fontSize: 12,
    color: A.textSecondary,
  },
  rowNotes: {
    marginTop: 4,
    fontFamily: FontFamily.medium,
    fontSize: 12,
    lineHeight: 17,
    color: A.textSecondary,
  },
  rowPrice: {
    marginTop: 4,
    fontFamily: FontFamily.semiBold,
    fontSize: 13,
    color: A.text,
  },
  empty: {
    alignItems: "flex-start",
    paddingTop: 48,
    paddingHorizontal: 4,
    gap: 10,
  },
  emptyTitle: {
    fontFamily: FontFamily.semiBold,
    fontSize: 20,
    color: A.text,
  },
  emptyBody: {
    fontFamily: FontFamily.medium,
    fontSize: 15,
    lineHeight: 22,
    color: A.textSecondary,
  },
  emptyCta: {
    marginTop: 12,
    backgroundColor: A.text,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 10,
  },
  emptyCtaText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 15,
    color: A.bg,
  },
});
