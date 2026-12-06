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

function billableDaysBetween(start: Date, end: Date) {
  const ms = end.getTime() - start.getTime();
  if (ms <= 0) return 1;
  return Math.max(1, Math.ceil(ms / 86400000));
}

function fmtDate(d: Date) {
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

function fmtTime(d: Date) {
  return d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
}

export function QuickBookingFormModal({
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
  const createBooking = useMutation(anyApi.hostBookings.create);

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [vehicleId, setVehicleId] = useState<string | null>(null);
  const [vehiclePickerOpen, setVehiclePickerOpen] = useState(false);
  const [start, setStart] = useState(() => new Date());
  const [end, setEnd] = useState(() => {
    const t = new Date();
    t.setDate(t.getDate() + 1);
    return t;
  });
  const [picker, setPicker] = useState<PickerTarget>(null);
  const [helmets, setHelmets] = useState(1);
  const [couponCode, setCouponCode] = useState("");
  const [paidNow, setPaidNow] = useState("0");
  const [moreOpen, setMoreOpen] = useState(true);
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [emergencyName, setEmergencyName] = useState("");
  const [emergencyPhone, setEmergencyPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!visible) return;
    const first = vehicles[0]?._id ?? null;
    setVehicleId(first);
    setCustomerName("");
    setCustomerPhone("");
    const s = new Date();
    const e = new Date();
    e.setDate(e.getDate() + 1);
    setStart(s);
    setEnd(e);
    setHelmets(1);
    setCouponCode("");
    setPaidNow("0");
    setMoreOpen(true);
    setEmail("");
    setAddress("");
    setEmergencyName("");
    setEmergencyPhone("");
    setNotes("");
    setSaving(false);
    setPicker(null);
    setVehiclePickerOpen(false);
  }, [visible, vehicles]);

  const selected = useMemo(
    () => vehicles.find((v) => v._id === vehicleId) ?? null,
    [vehicleId, vehicles],
  );

  const days = useMemo(() => billableDaysBetween(start, end), [start, end]);
  const daily = selected?.dailyRate ?? 0;
  const helmetExtraPerDay = 20;
  const helmetCharge = Math.max(0, helmets - 1) * helmetExtraPerDay * days;
  const calculatedTotal = Math.round(days * daily + helmetCharge);

  const openPicker = useCallback((p: PickerTarget) => {
    if (Platform.OS === "web") {
      Alert.alert("Web preview", "Date and time pickers are available on iOS and Android.");
      return;
    }
    setPicker(p);
  }, []);

  const onPickChange = useCallback((event: DateTimePickerEvent, date?: Date) => {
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
  }, [picker]);

  const submit = useCallback(async () => {
    if (!sessionToken) {
      Alert.alert("Sign in required", "Please sign in again.");
      return;
    }
    if (!vehicleId || !selected) {
      Alert.alert("Vehicle", "Select a vehicle.");
      return;
    }
    const name = customerName.trim();
    const phone = customerPhone.trim().replace(/\s+/g, "");
    if (!name || !phone) {
      Alert.alert("Customer", "Enter customer name and phone.");
      return;
    }
    if (end.getTime() <= start.getTime()) {
      Alert.alert("Duration", "End must be after start.");
      return;
    }
    if (!daily || daily <= 0) {
      Alert.alert(
        "Daily rate",
        "This vehicle has no daily rate. Edit the vehicle and set a daily rate (flat pricing), then try again.",
      );
      return;
    }
    const paid = Number(paidNow.trim() || "0");
    if (!Number.isFinite(paid) || paid < 0) {
      Alert.alert("Payment", "Enter a valid paid amount.");
      return;
    }
    try {
      setSaving(true);
      await createBooking({
        token: sessionToken,
        hostVehicleId: vehicleId as Id<"hostVehicles">,
        customerName: name,
        customerPhone: phone,
        startAt: start.getTime(),
        endAt: end.getTime(),
        billableDays: days,
        totalRupees: calculatedTotal,
        paidNowRupees: Math.round(paid),
        helmetsCount: helmets,
        couponCode: couponCode.trim() || undefined,
        email: email.trim() || undefined,
        address: address.trim() || undefined,
        emergencyContactName: emergencyName.trim() || undefined,
        emergencyPhone: emergencyPhone.trim() || undefined,
        notes: notes.trim() || undefined,
      });
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      onCreated?.();
      onClose();
    } catch (e) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert("Could not create booking", e instanceof Error ? e.message : "Try again.");
    } finally {
      setSaving(false);
    }
  }, [
    calculatedTotal,
    couponCode,
    createBooking,
    customerName,
    customerPhone,
    days,
    daily,
    address,
    email,
    emergencyName,
    emergencyPhone,
    end,
    helmets,
    notes,
    onClose,
    onCreated,
    paidNow,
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
  const pickerMode = picker === "startDate" || picker === "endDate" ? "date" : "time";

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen" onRequestClose={onClose}>
      <View style={[styles.root, { paddingTop: insets.top }]}>
        <View style={styles.topBar}>
          <Pressable style={styles.closeBtn} onPress={onClose}>
            <MaterialIcons name="close" size={22} color={HF.textMain} />
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={styles.pageTitle}>Quick Booking</Text>
            <Text style={styles.pageSub}>Create a new rental in seconds</Text>
          </View>
        </View>

        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <ScrollView
            contentContainerStyle={{
              paddingHorizontal: 16,
              paddingTop: 12,
              paddingBottom: insets.bottom + 110,
              backgroundColor: HF.canvas,
            }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.summaryBanner}>
              <Text style={styles.summaryLabel}>Calculated amount</Text>
              <Text style={styles.summaryValue}>₹{calculatedTotal.toLocaleString("en-IN")}</Text>
            </View>

            <Text style={styles.sectionTitle}>Customer</Text>
            <View style={styles.card}>
              <OutlineInput
                icon="person-outline"
                value={customerName}
                onChangeText={setCustomerName}
                placeholder="Customer name *"
              />
              <View style={styles.phoneRow}>
                <View style={styles.ccBox}>
                  <Text style={styles.ccText}>+91</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <OutlineInput
                    icon="phone-iphone"
                    value={customerPhone}
                    onChangeText={setCustomerPhone}
                    placeholder="Phone number *"
                    keyboardType="phone-pad"
                  />
                </View>
              </View>
            </View>

            <Text style={styles.sectionTitle}>Vehicle</Text>
            <Pressable style={styles.vehicleSelect} onPress={() => setVehiclePickerOpen(true)}>
              <MaterialIcons name="two-wheeler" size={22} color={HF.accentDeep} />
              <View style={{ flex: 1 }}>
                {selected ? (
                  <>
                    <Text style={styles.vehicleTitle}>{selected.title}</Text>
                    <Text style={styles.vehicleSub}>
                      {selected.registration}
                      {selected.dailyRate != null && selected.dailyRate > 0
                        ? ` · ₹${selected.dailyRate}/day`
                        : " · Set daily rate on vehicle"}
                    </Text>
                  </>
                ) : (
                  <Text style={styles.vehicleTitle}>Select a vehicle</Text>
                )}
              </View>
              <MaterialIcons name="keyboard-arrow-down" size={24} color={HF.textMuted} />
            </Pressable>

            <Text style={styles.sectionTitle}>Duration</Text>
            <View style={styles.card}>
              <DateTimeRow
                label="Start"
                dateText={fmtDate(start)}
                timeText={fmtTime(start)}
                onDate={() => openPicker("startDate")}
                onTime={() => openPicker("startTime")}
              />
              <DateTimeRow
                label="End"
                dateText={fmtDate(end)}
                timeText={fmtTime(end)}
                onDate={() => openPicker("endDate")}
                onTime={() => openPicker("endTime")}
              />
              <View style={styles.durationBox}>
                <RowKV label="Actual duration" value={`${days} days`} />
                <RowKV label="Billable days" value={`${days} days`} strong />
                <RowKV label="Calculated amount" value={`₹${calculatedTotal}`} strong />
              </View>
            </View>

            <Text style={styles.sectionTitle}>Extra options</Text>
            <View style={styles.card}>
              <View style={styles.helmetRow}>
                <MaterialIcons name="sports-motorsports" size={22} color={HF.accentDeep} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.helmetTitle}>Helmets</Text>
                  <Text style={styles.helmetSub}>1 free + extra × ₹{helmetExtraPerDay}/day</Text>
                </View>
                <View style={styles.stepper}>
                  <Pressable
                    style={styles.stepBtn}
                    onPress={() => setHelmets((h) => Math.max(1, h - 1))}
                  >
                    <MaterialIcons name="remove" size={18} color={HF.textMain} />
                  </Pressable>
                  <Text style={styles.stepVal}>{helmets}</Text>
                  <Pressable
                    style={styles.stepBtn}
                    onPress={() => setHelmets((h) => Math.min(5, h + 1))}
                  >
                    <MaterialIcons name="add" size={18} color={HF.textMain} />
                  </Pressable>
                </View>
              </View>
            </View>

            <Text style={styles.sectionTitle}>Coupon code</Text>
            <View style={styles.couponRow}>
              <View style={{ flex: 1 }}>
                <OutlineInput
                  icon="confirmation-number"
                  value={couponCode}
                  onChangeText={setCouponCode}
                  placeholder="Enter coupon code"
                />
              </View>
              <Pressable style={styles.applyBtn} disabled>
                <Text style={styles.applyBtnLabel}>Apply</Text>
              </Pressable>
            </View>

            <Text style={styles.sectionTitle}>Payment</Text>
            <View style={styles.payRow}>
              <View style={styles.payCard}>
                <Text style={styles.payLabel}>Total</Text>
                <Text style={styles.payValue}>₹ {calculatedTotal}</Text>
              </View>
              <View style={styles.payCard}>
                <Text style={styles.payLabel}>Paid now</Text>
                <TextInput
                  value={paidNow}
                  onChangeText={setPaidNow}
                  placeholder="0"
                  placeholderTextColor={HF.textSubtle}
                  keyboardType="number-pad"
                  style={styles.paidInput}
                />
              </View>
            </View>

            <Pressable style={styles.moreToggle} onPress={() => setMoreOpen((v) => !v)}>
              <Text style={styles.moreToggleText}>{moreOpen ? "Hide more details" : "Show more details"}</Text>
              <MaterialIcons name={moreOpen ? "expand-less" : "expand-more"} size={22} color={HF.accentDeep} />
            </Pressable>

            {moreOpen && (
              <View style={styles.card}>
                <OutlineInput
                  icon="email"
                  value={email}
                  onChangeText={setEmail}
                  placeholder="Email (optional)"
                  keyboardType="email-address"
                />
                <View style={{ height: 10 }} />
                <OutlineInput
                  icon="place"
                  value={address}
                  onChangeText={setAddress}
                  placeholder="Address (optional)"
                />
                <View style={{ height: 10 }} />
                <OutlineInput
                  icon="groups"
                  value={emergencyName}
                  onChangeText={setEmergencyName}
                  placeholder="Emergency contact name (optional)"
                />
                <View style={{ height: 10 }} />
                <View style={styles.phoneRow}>
                  <View style={styles.ccBox}>
                    <Text style={styles.ccText}>+91</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <OutlineInput
                      icon="phone-in-talk"
                      value={emergencyPhone}
                      onChangeText={setEmergencyPhone}
                      placeholder="Emergency phone (optional)"
                      keyboardType="phone-pad"
                    />
                  </View>
                </View>
                <View style={{ height: 10 }} />
                <OutlineInput
                  icon="description"
                  value={notes}
                  onChangeText={setNotes}
                  placeholder="Notes (optional)"
                  multiline
                />
              </View>
            )}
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
                  <MaterialIcons name="check-circle" size={22} color={HF.accentText} />
                  <Text style={styles.primaryBtnLabel}>Create Booking</Text>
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
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setVehiclePickerOpen(false)} />
          <View style={styles.pickerSheet}>
            <Text style={styles.pickerTitle}>Select vehicle</Text>
            <ScrollView style={{ maxHeight: 360 }}>
              {vehicles.map((v) => (
                <Pressable
                  key={v._id}
                  style={styles.pickerRow}
                  onPress={() => {
                    setVehicleId(v._id);
                    setVehiclePickerOpen(false);
                  }}
                >
                  <MaterialIcons name="two-wheeler" size={20} color={HF.accentDeep} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.pickerRowTitle}>{v.title}</Text>
                    <Text style={styles.pickerRowSub}>{v.registration}</Text>
                  </View>
                  {vehicleId === v._id ? (
                    <MaterialIcons name="check" size={20} color={HF.accentDeep} />
                  ) : null}
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </Modal>
  );
}

function RowKV({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <View style={styles.kvRow}>
      <Text style={styles.kvLabel}>{label}</Text>
      <Text style={[styles.kvValue, strong && styles.kvValueStrong]}>{value}</Text>
    </View>
  );
}

function DateTimeRow({
  label,
  dateText,
  timeText,
  onDate,
  onTime,
}: {
  label: string;
  dateText: string;
  timeText: string;
  onDate: () => void;
  onTime: () => void;
}) {
  return (
    <View style={{ marginBottom: 12 }}>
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

function OutlineInput({
  icon,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  multiline,
  compact,
}: {
  icon: keyof typeof MaterialIcons.glyphMap;
  value: string;
  onChangeText: (t: string) => void;
  placeholder: string;
  keyboardType?: "default" | "number-pad" | "phone-pad" | "email-address" | "decimal-pad";
  multiline?: boolean;
  compact?: boolean;
}) {
  return (
    <View style={[styles.outlineInput, compact && { minHeight: 40 }]}>
      <MaterialIcons name={icon} size={18} color={HF.textSubtle} style={{ marginRight: 8 }} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={HF.textSubtle}
        keyboardType={keyboardType}
        multiline={multiline}
        style={[styles.outlineText, compact && { fontSize: 15, paddingVertical: 8 }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: HF.card },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 12,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: HF.border,
    backgroundColor: HF.card,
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
  pageSub: { marginTop: 2, fontFamily: FontFamily.medium, fontSize: 13, color: HF.textMuted },
  summaryBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: HF.greenBanner,
    borderWidth: 1,
    borderColor: HF.greenBannerBorder,
    borderRadius: 12,
    padding: 14,
    marginBottom: 14,
  },
  summaryLabel: { fontFamily: FontFamily.semiBold, fontSize: 14, color: HF.greenText },
  summaryValue: { fontFamily: FontFamily.bold, fontSize: 18, color: HF.greenText },
  sectionTitle: {
    fontFamily: FontFamily.bold,
    fontSize: 15,
    color: HF.textMain,
    marginBottom: 8,
    marginTop: 4,
  },
  card: {
    backgroundColor: HF.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: HF.border,
    padding: 12,
    marginBottom: 14,
  },
  outlineInput: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: HF.border,
    borderRadius: 12,
    paddingHorizontal: 10,
    minHeight: 46,
    backgroundColor: HF.card,
  },
  outlineText: {
    flex: 1,
    fontFamily: FontFamily.medium,
    fontSize: 15,
    color: HF.textMain,
    paddingVertical: 10,
    minHeight: 44,
  },
  phoneRow: { flexDirection: "row", gap: 10, marginTop: 10, alignItems: "stretch" },
  ccBox: {
    width: 56,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: HF.border,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: HF.innerWell,
  },
  ccText: { fontFamily: FontFamily.semiBold, fontSize: 14, color: HF.textMuted },
  vehicleSelect: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
    borderColor: HF.accentSoftBorder,
    backgroundColor: HF.accentSoft,
    borderRadius: 14,
    padding: 12,
    marginBottom: 14,
  },
  vehicleTitle: { fontFamily: FontFamily.semiBold, fontSize: 15, color: HF.textMain },
  vehicleSub: { marginTop: 2, fontFamily: FontFamily.medium, fontSize: 12, color: HF.textMuted },
  dtLabel: { fontFamily: FontFamily.semiBold, fontSize: 13, color: HF.textMain, marginBottom: 6 },
  dtRow: { flexDirection: "row", gap: 10 },
  dtChip: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: HF.accentSoft,
    borderWidth: 1,
    borderColor: HF.accentSoftBorder,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 10,
  },
  dtChipText: { fontFamily: FontFamily.semiBold, fontSize: 13, color: HF.textMain, flex: 1 },
  durationBox: {
    marginTop: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: HF.greenBannerBorder,
    backgroundColor: HF.greenBanner,
    padding: 12,
    gap: 8,
  },
  kvRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  kvLabel: { fontFamily: FontFamily.medium, fontSize: 13, color: HF.greenText },
  kvValue: { fontFamily: FontFamily.semiBold, fontSize: 13, color: HF.textMain },
  kvValueStrong: { fontFamily: FontFamily.bold, fontSize: 14, color: HF.greenText },
  helmetRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  helmetTitle: { fontFamily: FontFamily.semiBold, fontSize: 15, color: HF.accentDeep },
  helmetSub: { marginTop: 2, fontFamily: FontFamily.medium, fontSize: 12, color: HF.textMuted },
  stepper: { flexDirection: "row", alignItems: "center", gap: 8 },
  stepBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: HF.innerWell,
    alignItems: "center",
    justifyContent: "center",
  },
  stepVal: { fontFamily: FontFamily.bold, fontSize: 16, color: HF.textMain, minWidth: 22, textAlign: "center" },
  couponRow: { flexDirection: "row", gap: 10, alignItems: "center", marginBottom: 14 },
  applyBtn: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: HF.innerWell,
  },
  applyBtnLabel: { fontFamily: FontFamily.semiBold, fontSize: 13, color: HF.textSubtle },
  payRow: { flexDirection: "row", gap: 10, marginBottom: 14 },
  payCard: {
    flex: 1,
    borderWidth: 1,
    borderColor: HF.border,
    borderRadius: 12,
    padding: 12,
    backgroundColor: HF.card,
  },
  payLabel: { fontFamily: FontFamily.medium, fontSize: 12, color: HF.textMuted, marginBottom: 6 },
  payValue: { fontFamily: FontFamily.bold, fontSize: 20, color: HF.textMain },
  paidInput: {
    fontFamily: FontFamily.bold,
    fontSize: 20,
    color: HF.textMain,
    paddingVertical: 4,
    marginTop: 2,
  },
  iosPickerWrap: { flex: 1, justifyContent: "flex-end", backgroundColor: c.background.overlay },
  iosPickerSheet: {
    backgroundColor: HF.card,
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
  moreToggle: { flexDirection: "row", alignItems: "center", gap: 4, marginBottom: 10 },
  moreToggleText: { fontFamily: FontFamily.semiBold, fontSize: 14, color: HF.accentDeep },
  footer: {
    paddingHorizontal: 16,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: HF.border,
    backgroundColor: HF.card,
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
  pickerBackdrop: {
    flex: 1,
    backgroundColor: c.ui.scrimDark,
    justifyContent: "flex-end",
    padding: 16,
    position: "relative",
  },
  pickerSheet: {
    backgroundColor: HF.card,
    borderRadius: 16,
    padding: 12,
    maxHeight: "70%",
  },
  pickerTitle: { fontFamily: FontFamily.bold, fontSize: 16, marginBottom: 8, color: HF.textMain },
  pickerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: HF.border,
  },
  pickerRowTitle: { fontFamily: FontFamily.semiBold, fontSize: 15, color: HF.textMain },
  pickerRowSub: { marginTop: 2, fontFamily: FontFamily.medium, fontSize: 12, color: HF.textMuted },
});
