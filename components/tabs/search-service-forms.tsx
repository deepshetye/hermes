import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import * as Haptics from "expo-haptics";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  LayoutChangeEvent,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";

import {
  HourDateTimeSheet,
  formatHourFieldValue,
} from "@/components/ui/hour-date-time-sheet";
import { FontFamily } from "@/constants/fonts";
import { lightColors as c, searchScreen as C } from "@/constants/theme";
import {
  RENTAL_VEHICLE_KIND_OPTIONS,
  type RentalVehicleKind,
} from "@/constants/vehicle-taxonomy";
import { pickLocation } from "@/lib/location-picker-bridge";

const FC = {
  textMain: C.textMain,
  textSecondary: C.textSecondary,
  textSubtle: C.textSubtle,
  uiSubtle: C.uiSubtle,
  cardBorder: C.cardBorder,
  rail: C.uiSubtle,
  railActive: C.tabSlime,
  tabActive: C.tabActive,
};

const TAB_INDICATOR_HEIGHT = 3;
const TAB_INDICATOR_WIDTH_RATIO = 0.65;

const FORM_ROW_PADDING_X = 16;

export type ServiceMode = "carpool" | "self_drive" | "taxi";
export type TaxiTripKind = "outstation" | "local_airport";
export type TaxiDirection = "one_way" | "round_trip";

export function formatDate(d: Date) {
  return d.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function Divider() {
  return <View style={styles.divider} />;
}

export function LocationFieldRow({
  label,
  value,
  placeholder,
  onPress,
}: {
  label: string;
  value: string;
  placeholder: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      style={({ pressed }) => [
        styles.cardRowPlain,
        pressed && styles.rowPressed,
      ]}
      onPress={onPress}
    >
      <View style={styles.locationTextBlock}>
        <Text style={styles.fieldLabel}>{label}</Text>
        <Text
          style={[styles.fieldValue, !value && styles.fieldPlaceholder]}
          numberOfLines={2}
        >
          {value || placeholder}
        </Text>
      </View>
      <MaterialIcons name="chevron-right" size={22} color={FC.textSubtle} />
    </Pressable>
  );
}

export function DateTimeFieldRow({
  label,
  value,
  onChange,
  mode = "datetime",
}: {
  label: string;
  value: Date;
  onChange: (next: Date) => void;
  mode?: "date" | "datetime";
}) {
  const [open, setOpen] = useState(false);

  const display =
    mode === "date" ? formatDate(value) : formatHourFieldValue(value);

  return (
    <>
      <Pressable
        style={({ pressed }) => [
          styles.cardRowPlain,
          pressed && styles.rowPressed,
        ]}
        onPress={() => setOpen(true)}
      >
        <View style={styles.locationTextBlock}>
          <Text style={styles.fieldLabel}>{label}</Text>
          <Text style={styles.fieldValue}>{display}</Text>
        </View>
        <MaterialIcons name="chevron-right" size={22} color={FC.textSubtle} />
      </Pressable>

      <HourDateTimeSheet
        visible={open}
        title={label}
        value={value}
        mode={mode}
        onClose={() => setOpen(false)}
        onConfirm={onChange}
      />
    </>
  );
}

function SegmentedTwo<T extends string>({
  left,
  right,
  value,
  onChange,
}: {
  left: { key: T; label: string };
  right: { key: T; label: string };
  value: T;
  onChange: (k: T) => void;
}) {
  return (
    <View style={styles.segmentRow}>
      <Pressable
        style={[
          styles.segmentPill,
          value === left.key && styles.segmentPillActive,
        ]}
        onPress={() => onChange(left.key)}
      >
        <Text
          style={[
            styles.segmentLabel,
            value === left.key && styles.segmentLabelActive,
          ]}
        >
          {left.label}
        </Text>
      </Pressable>
      <Pressable
        style={[
          styles.segmentPill,
          value === right.key && styles.segmentPillActive,
        ]}
        onPress={() => onChange(right.key)}
      >
        <Text
          style={[
            styles.segmentLabel,
            value === right.key && styles.segmentLabelActive,
          ]}
        >
          {right.label}
        </Text>
      </Pressable>
    </View>
  );
}

function RentalVehicleKindTabs({
  value,
  onChange,
}: {
  value: RentalVehicleKind;
  onChange: (kind: RentalVehicleKind) => void;
}) {
  const [indicatorWidth, setIndicatorWidth] = useState(0);
  const [tabSlotWidth, setTabSlotWidth] = useState(0);
  const valueRef = useRef(value);
  valueRef.current = value;
  const slideX = useSharedValue(0);

  const syncIndicator = useCallback(
    (idx: number, slotWidth: number, animated = true) => {
      const width = slotWidth * TAB_INDICATOR_WIDTH_RATIO;
      const x = idx * slotWidth + (slotWidth - width) / 2;
      setIndicatorWidth(width);

      if (animated) {
        slideX.value = withSpring(x, {
          damping: 22,
          stiffness: 300,
          mass: 0.85,
        });
      } else {
        slideX.value = x;
      }
    },
    [slideX],
  );

  const onRowLayout = useCallback(
    (e: LayoutChangeEvent) => {
      const slotWidth =
        e.nativeEvent.layout.width / RENTAL_VEHICLE_KIND_OPTIONS.length;
      setTabSlotWidth(slotWidth);
      const idx = RENTAL_VEHICLE_KIND_OPTIONS.findIndex(
        (o) => o.id === valueRef.current,
      );
      syncIndicator(idx, slotWidth, false);
    },
    [syncIndicator],
  );

  useEffect(() => {
    if (tabSlotWidth <= 0) return;
    const idx = RENTAL_VEHICLE_KIND_OPTIONS.findIndex((o) => o.id === value);
    syncIndicator(idx, tabSlotWidth);
  }, [value, tabSlotWidth, syncIndicator]);

  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: slideX.value }],
  }));

  return (
    <View style={styles.kindTabsContainer}>
      <View style={styles.kindTabsRow} onLayout={onRowLayout}>
        {indicatorWidth > 0 ? (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.kindTabIndicator,
              { width: indicatorWidth, height: TAB_INDICATOR_HEIGHT },
              indicatorStyle,
            ]}
          />
        ) : null}
        {RENTAL_VEHICLE_KIND_OPTIONS.map((opt) => {
          const active = value === opt.id;
          return (
            <Pressable
              key={opt.id}
              style={styles.kindTab}
              onPress={() => {
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                onChange(opt.id);
              }}
            >
              <MaterialIcons
                name={opt.icon}
                size={18}
                color={active ? FC.tabActive : FC.textSecondary}
              />
              <Text
                style={[
                  styles.kindTabLabel,
                  active && styles.kindTabLabelActive,
                ]}
              >
                {opt.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export type SearchServiceFormsProps = {
  serviceMode: ServiceMode;
  /** Self drive */
  selfVehicleKind: RentalVehicleKind;
  selfFrom: string;
  selfStartAt: Date;
  selfEndAt: Date;
  onSelfVehicleKindChange: (kind: RentalVehicleKind) => void;
  onSelfFromChange: (v: string) => void;
  onSelfStartChange: (d: Date) => void;
  onSelfEndChange: (d: Date) => void;
  /** Carpool */
  carpoolFrom: string;
  carpoolTo: string;
  carpoolDate: Date;
  carpoolSeats: number;
  onCarpoolFromChange: (v: string) => void;
  onCarpoolToChange: (v: string) => void;
  onCarpoolDateChange: (d: Date) => void;
  onCarpoolSeatsChange: (n: number) => void;
  /** Taxi */
  taxiTripKind: TaxiTripKind;
  taxiDirection: TaxiDirection;
  taxiPickup: string;
  taxiDrop: string;
  taxiStartAt: Date;
  taxiEndAt: Date;
  onTaxiTripKindChange: (k: TaxiTripKind) => void;
  onTaxiDirectionChange: (d: TaxiDirection) => void;
  onTaxiPickupChange: (v: string) => void;
  onTaxiDropChange: (v: string) => void;
  onTaxiStartChange: (d: Date) => void;
  onTaxiEndChange: (d: Date) => void;
};

export function SearchServiceForms({
  serviceMode,
  selfVehicleKind,
  selfFrom,
  selfStartAt,
  selfEndAt,
  onSelfVehicleKindChange,
  onSelfFromChange,
  onSelfStartChange,
  onSelfEndChange,
  carpoolFrom,
  carpoolTo,
  carpoolDate,
  carpoolSeats,
  onCarpoolFromChange,
  onCarpoolToChange,
  onCarpoolDateChange,
  onCarpoolSeatsChange,
  taxiTripKind,
  taxiDirection,
  taxiPickup,
  taxiDrop,
  taxiStartAt,
  taxiEndAt,
  onTaxiTripKindChange,
  onTaxiDirectionChange,
  onTaxiPickupChange,
  onTaxiDropChange,
  onTaxiStartChange,
  onTaxiEndChange,
}: SearchServiceFormsProps) {
  const openSelfFrom = useCallback(async () => {
    const v = await pickLocation();
    if (v) onSelfFromChange(v.label);
  }, [onSelfFromChange]);

  const openCarpoolFrom = useCallback(async () => {
    const v = await pickLocation();
    if (v) onCarpoolFromChange(v.label);
  }, [onCarpoolFromChange]);

  const openCarpoolTo = useCallback(async () => {
    const v = await pickLocation();
    if (v) onCarpoolToChange(v.label);
  }, [onCarpoolToChange]);

  const openTaxiPickup = useCallback(async () => {
    const v = await pickLocation();
    if (v) onTaxiPickupChange(v.label);
  }, [onTaxiPickupChange]);

  const openTaxiDrop = useCallback(async () => {
    const v = await pickLocation();
    if (v) onTaxiDropChange(v.label);
  }, [onTaxiDropChange]);

  const swapCarpool = useCallback(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onCarpoolFromChange(carpoolTo);
    onCarpoolToChange(carpoolFrom);
  }, [carpoolFrom, carpoolTo, onCarpoolFromChange, onCarpoolToChange]);

  const showTaxiDrop = taxiDirection === "one_way";
  const showTaxiEnd =
    taxiTripKind === "outstation" && taxiDirection === "round_trip";

  if (serviceMode === "self_drive") {
    return (
      <View style={styles.cardBody}>
        <RentalVehicleKindTabs
          value={selfVehicleKind}
          onChange={onSelfVehicleKindChange}
        />
        <LocationFieldRow
          label="📍 Pickup location"
          value={selfFrom}
          placeholder="Select location"
          onPress={openSelfFrom}
        />
        <Divider />
        <DateTimeFieldRow
          label="Start time"
          value={selfStartAt}
          onChange={onSelfStartChange}
        />
        <Divider />
        <DateTimeFieldRow
          label="End time"
          value={selfEndAt}
          onChange={onSelfEndChange}
        />
      </View>
    );
  }

  if (serviceMode === "carpool") {
    return (
      <View style={styles.cardBody}>
        {/* <View style={styles.carpoolFromRow}> */}
        {/* <View style={styles.carpoolFromInner}> */}
        <LocationFieldRow
          label="From"
          value={carpoolFrom}
          placeholder="Select location"
          onPress={openCarpoolFrom}
        />
        <Divider />
        <View style={styles.swapRow}>
          <Pressable style={styles.swapChip} onPress={swapCarpool}>
            <MaterialIcons name="swap-vert" size={22} color={FC.textMain} />
          </Pressable>
        </View>
        <LocationFieldRow
          label="To"
          value={carpoolTo}
          placeholder="Select location"
          onPress={openCarpoolTo}
        />
        <Divider />
        <DateTimeFieldRow
          label="Date"
          value={carpoolDate}
          onChange={onCarpoolDateChange}
          mode="date"
        />
        <Divider />
        <View style={styles.seatsBlock}>
          <Text style={styles.seatsLabel}>Number of seats</Text>
          <View style={styles.seatsRow}>
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <Pressable
                key={n}
                style={[
                  styles.seatChip,
                  carpoolSeats === n && styles.seatChipActive,
                ]}
                onPress={() => {
                  void Haptics.selectionAsync();
                  onCarpoolSeatsChange(n);
                }}
              >
                <Text
                  style={[
                    styles.seatChipText,
                    carpoolSeats === n && styles.seatChipTextActive,
                  ]}
                >
                  {n}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.cardBody}>
      <View style={styles.segmentSection}>
        <Text style={styles.sectionHint}>Trip type</Text>
        <SegmentedTwo
          left={{ key: "outstation", label: "Outstation" }}
          right={{ key: "local_airport", label: "Local / Airport" }}
          value={taxiTripKind}
          onChange={onTaxiTripKindChange}
        />
      </View>
      <Divider />
      <View style={styles.segmentSection}>
        <Text style={styles.sectionHint}>Direction</Text>
        <SegmentedTwo
          left={{ key: "one_way", label: "One way" }}
          right={{ key: "round_trip", label: "Round trip" }}
          value={taxiDirection}
          onChange={onTaxiDirectionChange}
        />
      </View>
      <Divider />
      <LocationFieldRow
        label="Pickup location"
        value={taxiPickup}
        placeholder="Select location"
        onPress={openTaxiPickup}
      />
      {showTaxiDrop ? (
        <>
          <Divider />
          <LocationFieldRow
            label="Drop location"
            value={taxiDrop}
            placeholder="Select location"
            onPress={openTaxiDrop}
          />
        </>
      ) : null}
      <Divider />
      <DateTimeFieldRow
        label="Start date & time"
        value={taxiStartAt}
        onChange={onTaxiStartChange}
      />
      {showTaxiEnd ? (
        <>
          <Divider />
          <DateTimeFieldRow
            label="End date & time"
            value={taxiEndAt}
            onChange={onTaxiEndChange}
          />
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  cardBody: {
    backgroundColor: C.bg,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: FC.cardBorder,
  },
  cardRowPlain: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: FORM_ROW_PADDING_X,
    paddingVertical: 12,
    minHeight: 52,
  },
  rowPressed: {
    opacity: 0.75,
    backgroundColor: c.ui.glassBorder,
  },
  locationTextBlock: {
    flex: 1,
    minWidth: 0,
  },
  fieldLabel: {
    fontFamily: FontFamily.medium,
    fontSize: 12,
    lineHeight: 16,
    color: FC.textSubtle,
    marginBottom: 2,
  },
  fieldValue: {
    fontFamily: FontFamily.medium,
    fontSize: 15,
    lineHeight: 20,
    color: FC.textMain,
  },
  fieldPlaceholder: {
    color: FC.textSubtle,
  },
  checkboxRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: FORM_ROW_PADDING_X,
    paddingVertical: 14,
    minHeight: 52,
  },
  checkboxLabel: {
    flex: 1,
    fontFamily: FontFamily.medium,
    fontSize: 15,
    lineHeight: 20,
    color: FC.textMain,
  },
  carpoolFromRow: {
    flexDirection: "row",
    alignItems: "stretch",
  },
  carpoolFromInner: {
    flex: 1,
  },
  swapRow: {
    alignItems: "center",
    paddingVertical: 4,
    position: "absolute",
    right: FORM_ROW_PADDING_X,
    top: 48,
    zIndex: 100,
  },
  swapChip: {
    width: 32,
    height: 32,
    borderRadius: 50,
    backgroundColor: FC.uiSubtle,
    alignItems: "center",
    justifyContent: "center",
  },
  seatsBlock: {
    paddingHorizontal: FORM_ROW_PADDING_X,
    paddingVertical: 14,
    gap: 10,
  },
  seatsLabel: {
    fontFamily: FontFamily.medium,
    fontSize: 12,
    color: FC.textSubtle,
  },
  seatsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  seatChip: {
    minWidth: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: FC.cardBorder,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 10,
    backgroundColor: C.bg,
  },
  seatChipActive: {
    backgroundColor: FC.railActive,
    borderColor: c.border.strong,
  },
  seatChipText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 16,
    color: FC.textSecondary,
  },
  seatChipTextActive: {
    color: FC.textMain,
  },
  segmentSection: {
    paddingHorizontal: FORM_ROW_PADDING_X,
    paddingVertical: 12,
    gap: 10,
  },
  kindTabsContainer: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: FC.cardBorder,
  },
  kindTabsRow: {
    flexDirection: "row",
    position: "relative",
    minHeight: 46,
  },
  kindTab: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 12,
    paddingBottom: 10,
  },
  kindTabLabel: {
    fontFamily: FontFamily.medium,
    fontSize: 14,
    lineHeight: 20,
    color: FC.textSecondary,
  },
  kindTabLabelActive: {
    fontFamily: FontFamily.semiBold,
    color: FC.tabActive,
  },
  kindTabIndicator: {
    position: "absolute",
    left: 0,
    bottom: 0,
    backgroundColor: FC.tabActive,
  },
  sectionHint: {
    fontFamily: FontFamily.medium,
    fontSize: 12,
    color: FC.textSubtle,
  },
  segmentRow: {
    flexDirection: "row",
    gap: 8,
  },
  segmentPill: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 12,
    backgroundColor: FC.rail,
    alignItems: "center",
  },
  segmentPillActive: {
    backgroundColor: FC.railActive,
    borderWidth: 1,
    borderColor: c.border.strong,
  },
  segmentLabel: {
    fontFamily: FontFamily.medium,
    fontSize: 13,
    color: FC.textSecondary,
    textAlign: "center",
  },
  segmentLabelActive: {
    fontFamily: FontFamily.bold,
    color: FC.textMain,
  },
});
