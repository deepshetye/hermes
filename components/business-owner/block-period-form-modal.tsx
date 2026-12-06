import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import DateTimePicker, { type DateTimePickerEvent } from "@react-native-community/datetimepicker";
import { useMutation } from "convex/react";
import { anyApi } from "convex/server";
import type { Id } from "../../convex/_generated/dataModel";
import * as Haptics from "expo-haptics";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { HF } from "@/components/business-owner/host-forms-theme";
import { FontFamily } from "@/constants/fonts";
import { lightColors as c } from "@/constants/theme";

export type HostVehiclePickerRow = {
  _id: string;
  title: string;
  registration: string;
  dailyRate?: number;
  vehicleKind?: "bike" | "car";
};

type PickerTarget = "startDate" | "startTime" | "endDate" | "endTime" | null;

function mergeDatePart(base: Date, picked: Date) {
  const x = new Date(base);
  x.setFullYear(picked.getFullYear(), picked.getMonth(), picked.getDate());
  return x;
}

function mergeTimePart(base: Date, picked: Date) {
  const x = new Date(base);
  x.setHours(picked.getHours(), picked.getMinutes(), 0, 0);
  return x;
}

function fmtDate(d: Date) {
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function fmtTime(d: Date) {
  return d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
}

function fmtDuration(start: Date, end: Date) {
  const ms = end.getTime() - start.getTime();
  const hours = ms / 3_600_000;
  if (hours < 24) {
    const rounded = Math.max(1, Math.round(hours));
    return `${rounded} hour${rounded === 1 ? "" : "s"}`;
  }
  const days = Math.ceil(ms / 86_400_000);
  return `${days} day${days === 1 ? "" : "s"}`;
}

export function BlockPeriodFormModal({
  visible,
  onClose,
  sessionToken,
  vehicles,
  onCreated,
}: {
  visible: boolean;
  onClose: () => void;
  sessionToken: string | null;
  vehicles: HostVehiclePickerRow[];
  onCreated?: () => void;
}) {
  const insets = useSafeAreaInsets();
  const createBlock = useMutation(anyApi.hostBookings.createBlock);

  const [vehicleId, setVehicleId] = useState<string | null>(null);
  const [vehiclePickerOpen, setVehiclePickerOpen] = useState(false);
  const [start, setStart] = useState(() => new Date());
  const [end, setEnd] = useState(() => {
    const t = new Date();
    t.setHours(t.getHours() + 4);
    return t;
  });
  const [picker, setPicker] = useState<PickerTarget>(null);
  const [customerName, setCustomerName] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setVehicleId(vehicles[0]?._id ?? null);
    const s = new Date();
    const e = new Date();
    e.setHours(e.getHours() + 4);
    setStart(s);
    setEnd(e);
    setCustomerName("");
    setNotes("");
    setSaving(false);
    setPicker(null);
    setVehiclePickerOpen(false);
  }, [visible, vehicles]);

  const selected = useMemo(
    () => vehicles.find((v) => v._id === vehicleId) ?? null,
    [vehicleId, vehicles],
  );

  const durationLabel = useMemo(() => fmtDuration(start, end), [start, end]);

  const openPicker = useCallback((p: PickerTarget) => {
    if (Platform.OS === "web") {
      Alert.alert("Web preview", "Date and time pickers are available on iOS and Android.");
      return;
    }
    setPicker(p);
  }, []);

  const onPickChange = useCallback(
    (event: DateTimePickerEvent, date?: Date) => {
      if (event.type === "dismissed") {
        setPicker(null);
        return;
      }
      if (!date || !picker) return;
      if (picker === "startDate") setStart((b) => mergeDatePart(b, date));
      if (picker === "endDate") setEnd((b) => mergeDatePart(b, date));
      if (picker === "startTime") setStart((b) => mergeTimePart(b, date));
      if (picker === "endTime") setEnd((b) => mergeTimePart(b, date));
      if (Platform.OS === "android") setPicker(null);
    },
    [picker],
  );

  const submit = useCallback(async () => {
    if (!sessionToken) {
      Alert.alert("Sign in required", "Please sign in again.");
      return;
    }
    if (!vehicleId || !selected) {
      Alert.alert("Vehicle", "Select a vehicle to block.");
      return;
    }
    if (end.getTime() <= start.getTime()) {
      Alert.alert("Duration", "End must be after start.");
      return;
    }
    try {
      setSaving(true);
      await createBlock({
        token: sessionToken,
        hostVehicleId: vehicleId as Id<"hostVehicles">,
        startAt: start.getTime(),
        endAt: end.getTime(),
        customerName: customerName.trim() || undefined,
        notes: notes.trim() || undefined,
      });
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      onCreated?.();
      onClose();
    } catch (e) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert(
        "Could not block period",
        e instanceof Error ? e.message : "Try again.",
      );
    } finally {
      setSaving(false);
    }
  }, [
    createBlock,
    customerName,
    end,
    notes,
    onClose,
    onCreated,
    selected,
    sessionToken,
    start,
    vehicleId,
  ]);

  const pickerValue =
    picker === "startDate" || picker === "startTime"
      ? start
      : picker === "endDate" || picker === "endTime"
        ? end
        : start;
  const pickerMode =
    picker === "startDate" || picker === "endDate" ? "date" : "time";

  const vehicleIcon =
    selected?.vehicleKind === "car" ? "directions-car" : "two-wheeler";

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onClose}
    >
      <View style={[styles.root, { paddingTop: insets.top }]}>
        <View style={styles.topBar}>
          <Pressable style={styles.closeBtn} onPress={onClose}>
            <MaterialIcons name="close" size={22} color={HF.textMain} />
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={styles.pageTitle}>Block period</Text>
            <Text style={styles.pageSub}>
              Mark off-platform bookings so the app stays unavailable
            </Text>
          </View>
        </View>

        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <ScrollView
            contentContainerStyle={{
              paddingHorizontal: 20,
              paddingTop: 16,
              paddingBottom: insets.bottom + 110,
            }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.infoBanner}>
              <MaterialIcons name="event-busy" size={20} color={HF.accentDeep} />
              <Text style={styles.infoBannerText}>
                Riders won&apos;t be able to book this vehicle during the blocked
                window — useful for WhatsApp, walk-in, or other offline rentals.
              </Text>
            </View>

            <Text style={styles.sectionTitle}>Vehicle</Text>
            <Pressable
              style={styles.vehicleSelect}
              onPress={() => setVehiclePickerOpen(true)}
            >
              <MaterialIcons name={vehicleIcon} size={22} color={HF.accentDeep} />
              <View style={{ flex: 1 }}>
                {selected ? (
                  <>
                    <Text style={styles.vehicleTitle}>{selected.title}</Text>
                    <Text style={styles.vehicleSub}>{selected.registration}</Text>
                  </>
                ) : (
                  <Text style={styles.vehicleTitle}>Select a vehicle</Text>
                )}
              </View>
              <MaterialIcons name="keyboard-arrow-down" size={24} color={HF.textMuted} />
            </Pressable>

            <Text style={styles.sectionTitle}>Blocked period</Text>
            <View style={styles.card}>
              <DateTimeRow
                label="From"
                dateText={fmtDate(start)}
                timeText={fmtTime(start)}
                onDate={() => openPicker("startDate")}
                onTime={() => openPicker("startTime")}
              />
              <DateTimeRow
                label="To"
                dateText={fmtDate(end)}
                timeText={fmtTime(end)}
                onDate={() => openPicker("endDate")}
                onTime={() => openPicker("endTime")}
                last
              />
              <View style={styles.durationBox}>
                <Text style={styles.durationLabel}>Duration</Text>
                <Text style={styles.durationValue}>{durationLabel}</Text>
              </View>
            </View>

            <Text style={styles.sectionTitle}>Details (optional)</Text>
            <View style={styles.card}>
              <TextInput
                value={customerName}
                onChangeText={setCustomerName}
                placeholder="Customer name"
                placeholderTextColor={HF.textSubtle}
                style={styles.input}
              />
              <View style={styles.inputDivider} />
              <TextInput
                value={notes}
                onChangeText={setNotes}
                placeholder="Notes — e.g. booked via phone"
                placeholderTextColor={HF.textSubtle}
                style={[styles.input, styles.inputMultiline]}
                multiline
              />
            </View>
          </ScrollView>

          <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
            <Pressable
              style={[styles.primaryBtn, saving && { opacity: 0.65 }]}
              disabled={saving}
              onPress={() => void submit()}
            >
              {saving ? (
                <ActivityIndicator color={HF.accentText} />
              ) : (
                <>
                  <MaterialIcons name="block" size={20} color={HF.accentText} />
                  <Text style={styles.primaryBtnLabel}>Block period</Text>
                </>
              )}
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </View>

      {picker && Platform.OS === "android" && (
        <DateTimePicker
          value={pickerValue}
          mode={pickerMode}
          display="default"
          onChange={onPickChange}
        />
      )}

      {picker && Platform.OS === "ios" && (
        <Modal transparent animationType="fade" visible>
          <View style={styles.iosPickerWrap}>
            <Pressable style={StyleSheet.absoluteFill} onPress={() => setPicker(null)} />
            <View style={styles.iosPickerSheet}>
              <DateTimePicker
                value={pickerValue}
                mode={pickerMode}
                display="spinner"
                themeVariant="light"
                onChange={onPickChange}
              />
              <Pressable style={styles.iosPickerDone} onPress={() => setPicker(null)}>
                <Text style={styles.iosPickerDoneLabel}>Done</Text>
              </Pressable>
            </View>
          </View>
        </Modal>
      )}

      <Modal visible={vehiclePickerOpen} transparent animationType="fade">
        <View style={styles.pickerBackdrop}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setVehiclePickerOpen(false)}
          />
          <View style={styles.pickerSheet}>
            <Text style={styles.pickerTitle}>Select vehicle</Text>
            <ScrollView style={{ maxHeight: 360 }}>
              {vehicles.map((v) => {
                const icon =
                  v.vehicleKind === "car" ? "directions-car" : "two-wheeler";
                return (
                  <Pressable
                    key={v._id}
                    style={styles.pickerRow}
                    onPress={() => {
                      setVehicleId(v._id);
                      setVehiclePickerOpen(false);
                    }}
                  >
                    <MaterialIcons name={icon} size={20} color={HF.accentDeep} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.pickerRowTitle}>{v.title}</Text>
                      <Text style={styles.pickerRowSub}>{v.registration}</Text>
                    </View>
                    {vehicleId === v._id ? (
                      <MaterialIcons name="check" size={20} color={HF.accentDeep} />
                    ) : null}
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </Modal>
  );
}

function DateTimeRow({
  label,
  dateText,
  timeText,
  onDate,
  onTime,
  last,
}: {
  label: string;
  dateText: string;
  timeText: string;
  onDate: () => void;
  onTime: () => void;
  last?: boolean;
}) {
  return (
    <View style={[!last && { marginBottom: 12 }]}>
      <Text style={styles.dtLabel}>{label}</Text>
      <View style={styles.dtRow}>
        <Pressable style={styles.dtChip} onPress={onDate}>
          <MaterialIcons name="calendar-today" size={18} color={HF.accentDeep} />
          <Text style={styles.dtChipText}>{dateText}</Text>
        </Pressable>
        <Pressable style={styles.dtChip} onPress={onTime}>
          <MaterialIcons name="schedule" size={18} color={HF.accentDeep} />
          <Text style={styles.dtChipText}>{timeText}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: c.background.card },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: HF.border,
    backgroundColor: c.background.card,
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: HF.closeBg,
    alignItems: "center",
    justifyContent: "center",
  },
  pageTitle: { fontFamily: FontFamily.bold, fontSize: 20, color: HF.textMain },
  pageSub: {
    marginTop: 2,
    fontFamily: FontFamily.medium,
    fontSize: 13,
    color: HF.textMuted,
  },
  infoBanner: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    backgroundColor: HF.greenBanner,
    borderWidth: 1,
    borderColor: HF.greenBannerBorder,
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
  },
  infoBannerText: {
    flex: 1,
    fontFamily: FontFamily.medium,
    fontSize: 13,
    lineHeight: 19,
    color: HF.greenText,
  },
  sectionTitle: {
    fontFamily: FontFamily.bold,
    fontSize: 15,
    color: HF.textMain,
    marginBottom: 8,
  },
  card: {
    backgroundColor: c.background.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: HF.border,
    padding: 12,
    marginBottom: 16,
  },
  vehicleSelect: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
    borderColor: HF.border,
    backgroundColor: c.background.card,
    borderRadius: 14,
    padding: 12,
    marginBottom: 16,
  },
  vehicleTitle: { fontFamily: FontFamily.semiBold, fontSize: 15, color: HF.textMain },
  vehicleSub: {
    marginTop: 2,
    fontFamily: FontFamily.medium,
    fontSize: 12,
    color: HF.textMuted,
  },
  dtLabel: {
    fontFamily: FontFamily.semiBold,
    fontSize: 13,
    color: HF.textMain,
    marginBottom: 6,
  },
  dtRow: { flexDirection: "row", gap: 10 },
  dtChip: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: HF.innerWell,
    borderWidth: 1,
    borderColor: HF.border,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 10,
  },
  dtChipText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 13,
    color: HF.textMain,
    flex: 1,
  },
  durationBox: {
    marginTop: 4,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderRadius: 10,
    backgroundColor: HF.innerWell,
    padding: 12,
  },
  durationLabel: { fontFamily: FontFamily.medium, fontSize: 13, color: HF.textMuted },
  durationValue: { fontFamily: FontFamily.bold, fontSize: 14, color: HF.textMain },
  input: {
    fontFamily: FontFamily.medium,
    fontSize: 15,
    color: HF.textMain,
    paddingVertical: 10,
    minHeight: 44,
  },
  inputMultiline: { minHeight: 72, textAlignVertical: "top" },
  inputDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: HF.border,
    marginVertical: 4,
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: HF.border,
    backgroundColor: c.background.card,
  },
  primaryBtn: {
    height: 52,
    borderRadius: 12,
    backgroundColor: HF.accent,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  primaryBtnLabel: { fontFamily: FontFamily.bold, fontSize: 16, color: HF.accentText },
  iosPickerWrap: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: c.background.overlay,
  },
  iosPickerSheet: {
    backgroundColor: c.background.card,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingBottom: 12,
  },
  iosPickerDone: {
    marginHorizontal: 16,
    marginTop: 8,
    height: 48,
    borderRadius: 12,
    backgroundColor: HF.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  iosPickerDoneLabel: { fontFamily: FontFamily.bold, fontSize: 16, color: HF.accentText },
  pickerBackdrop: {
    flex: 1,
    backgroundColor: c.ui.scrimDark,
    justifyContent: "flex-end",
    padding: 16,
    position: "relative",
  },
  pickerSheet: {
    backgroundColor: c.background.card,
    borderRadius: 16,
    padding: 12,
    maxHeight: "70%",
  },
  pickerTitle: {
    fontFamily: FontFamily.bold,
    fontSize: 16,
    marginBottom: 8,
    color: HF.textMain,
  },
  pickerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: HF.border,
  },
  pickerRowTitle: { fontFamily: FontFamily.semiBold, fontSize: 15, color: HF.textMain },
  pickerRowSub: {
    marginTop: 2,
    fontFamily: FontFamily.medium,
    fontSize: 12,
    color: HF.textMuted,
  },
});
