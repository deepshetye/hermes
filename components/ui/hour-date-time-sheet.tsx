import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import * as Haptics from "expo-haptics";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { FontFamily } from "@/constants/fonts";
import { lightColors as c, searchScreen as C } from "@/constants/theme";

const DAY_MS = 86_400_000;
const PICKER_DAY_COUNT = 60;
const DAY_CHIP_WIDTH = 64;
const HOUR_CHIP_WIDTH = 78;
const CHIP_GAP = 8;

export function nextFullHour(offsetHours = 1): Date {
  const d = new Date();
  d.setMinutes(0, 0, 0);
  d.setHours(d.getHours() + offsetHours);
  return d;
}

/** Rounds to the nearest full hour (≥30 min rounds up). */
export function snapToHour(d: Date): Date {
  const out = new Date(d);
  const roundUp = out.getMinutes() >= 30;
  out.setMinutes(0, 0, 0);
  if (roundUp) out.setHours(out.getHours() + 1);
  return out;
}

/** Truncates to the start of the hour (never moves forward). */
export function floorToHour(d: Date): Date {
  const out = new Date(d);
  out.setMinutes(0, 0, 0);
  return out;
}

export function startOfDay(d: Date): Date {
  const out = new Date(d);
  out.setHours(0, 0, 0, 0);
  return out;
}

export function formatHourLabel(hour: number): string {
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${h12} ${hour < 12 ? "AM" : "PM"}`;
}

/** "Thu, 12 Jun · 1 PM" */
export function formatHourFieldValue(d: Date): string {
  const day = d.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
  return `${day} · ${formatHourLabel(d.getHours())}`;
}

/** "Thu, 12 Jun 2026" */
export function formatDayFieldValue(d: Date): string {
  return d.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/** Pressable field row that pairs with `HourDateTimeSheet`. */
export function HourFieldRow({
  label,
  value,
  mode = "datetime",
  onPress,
}: {
  label: string;
  value: Date;
  mode?: "datetime" | "date";
  onPress: () => void;
}) {
  return (
    <Pressable
      style={({ pressed }) => [styles.fieldRow, pressed && { opacity: 0.7 }]}
      onPress={() => {
        void Haptics.selectionAsync();
        onPress();
      }}
    >
      <View style={{ flex: 1 }}>
        <Text style={styles.fieldLabel}>{label}</Text>
        <Text style={styles.fieldValue}>
          {mode === "date"
            ? formatDayFieldValue(value)
            : formatHourFieldValue(value)}
        </Text>
      </View>
      <MaterialIcons name="chevron-right" size={22} color={C.textSubtle} />
    </Pressable>
  );
}

/**
 * Cross-platform date + hour bottom-sheet picker. Time selection is
 * hour-level only — users pick e.g. 8 AM or 1 PM, never exact minutes.
 * Use `mode="date"` to hide the time strip entirely.
 */
export function HourDateTimeSheet({
  visible,
  title,
  value,
  minAt,
  mode = "datetime",
  onClose,
  onConfirm,
}: {
  visible: boolean;
  title: string;
  value: Date;
  /** Earliest selectable instant (hour-aligned). Defaults to the current hour. */
  minAt?: Date;
  mode?: "datetime" | "date";
  onClose: () => void;
  onConfirm: (next: Date) => void;
}) {
  const effectiveMinAt = useMemo(
    () => minAt ?? (mode === "date" ? startOfDay(new Date()) : floorToHour(new Date())),
    [minAt, mode],
  );

  const [draft, setDraft] = useState(value);
  const dayListRef = useRef<FlatList<Date>>(null);
  const hourListRef = useRef<FlatList<number>>(null);

  useEffect(() => {
    if (!visible) return;
    const aligned = floorToHour(value);
    setDraft(
      aligned.getTime() < effectiveMinAt.getTime()
        ? new Date(effectiveMinAt)
        : aligned,
    );
  }, [visible, value, effectiveMinAt]);

  const days = useMemo(() => {
    const base = startOfDay(effectiveMinAt);
    return Array.from(
      { length: PICKER_DAY_COUNT },
      (_, i) => new Date(base.getTime() + i * DAY_MS),
    );
  }, [effectiveMinAt]);

  const hours = useMemo(() => Array.from({ length: 24 }, (_, i) => i), []);

  const selectedDayStart = startOfDay(draft).getTime();
  const isMinDay = selectedDayStart === startOfDay(effectiveMinAt).getTime();
  const minHour = mode === "date" ? 0 : isMinDay ? effectiveMinAt.getHours() : 0;
  const selectedDayIndex = Math.max(
    0,
    Math.round((selectedDayStart - days[0].getTime()) / DAY_MS),
  );

  useEffect(() => {
    if (!visible) return;
    const t = setTimeout(() => {
      dayListRef.current?.scrollToOffset({
        offset: selectedDayIndex * (DAY_CHIP_WIDTH + CHIP_GAP),
        animated: false,
      });
      hourListRef.current?.scrollToOffset({
        offset: draft.getHours() * (HOUR_CHIP_WIDTH + CHIP_GAP),
        animated: false,
      });
    }, 50);
    return () => clearTimeout(t);
    // Only on open — we don't want to re-scroll while the user is picking.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const pickDay = (day: Date) => {
    void Haptics.selectionAsync();
    const next = new Date(day);
    const sameAsMinDay = day.getTime() === startOfDay(effectiveMinAt).getTime();
    const hour =
      mode === "date"
        ? draft.getHours()
        : Math.max(draft.getHours(), sameAsMinDay ? effectiveMinAt.getHours() : 0);
    next.setHours(hour, 0, 0, 0);
    setDraft(next);
  };

  const pickHour = (hour: number) => {
    void Haptics.selectionAsync();
    const next = new Date(draft);
    next.setHours(hour, 0, 0, 0);
    setDraft(next);
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.sheetBackdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={styles.sheet}>
          <View style={styles.sheetBar}>
            <Pressable onPress={onClose} hitSlop={8}>
              <Text style={styles.sheetCancel}>Cancel</Text>
            </Pressable>
            <Text style={styles.sheetTitle}>{title}</Text>
            <Pressable
              onPress={() => {
                onConfirm(draft);
                onClose();
              }}
              hitSlop={8}
            >
              <Text style={styles.sheetDone}>Done</Text>
            </Pressable>
          </View>

          <Text style={styles.sheetPreview}>
            {mode === "date"
              ? formatDayFieldValue(draft)
              : formatHourFieldValue(draft)}
          </Text>

          <Text style={styles.sheetSectionLabel}>Date</Text>
          <FlatList
            ref={dayListRef}
            data={days}
            horizontal
            showsHorizontalScrollIndicator={false}
            keyExtractor={(d) => String(d.getTime())}
            contentContainerStyle={styles.chipRow}
            getItemLayout={(_, index) => ({
              length: DAY_CHIP_WIDTH + CHIP_GAP,
              offset: index * (DAY_CHIP_WIDTH + CHIP_GAP),
              index,
            })}
            renderItem={({ item: day }) => {
              const selected = day.getTime() === selectedDayStart;
              return (
                <Pressable
                  style={[styles.dayChip, selected && styles.chipSelected]}
                  onPress={() => pickDay(day)}
                >
                  <Text
                    style={[
                      styles.dayChipWeekday,
                      selected && styles.chipTextSelected,
                    ]}
                  >
                    {day.toLocaleDateString("en-IN", { weekday: "short" })}
                  </Text>
                  <Text
                    style={[
                      styles.dayChipDate,
                      selected && styles.chipTextSelected,
                    ]}
                  >
                    {day.getDate()}
                  </Text>
                  <Text
                    style={[
                      styles.dayChipMonth,
                      selected && styles.chipTextSelected,
                    ]}
                  >
                    {day.toLocaleDateString("en-IN", { month: "short" })}
                  </Text>
                </Pressable>
              );
            }}
          />

          {mode === "datetime" ? (
            <>
              <Text style={styles.sheetSectionLabel}>Time</Text>
              <FlatList
                ref={hourListRef}
                data={hours}
                horizontal
                showsHorizontalScrollIndicator={false}
                keyExtractor={(h) => String(h)}
                contentContainerStyle={styles.chipRow}
                getItemLayout={(_, index) => ({
                  length: HOUR_CHIP_WIDTH + CHIP_GAP,
                  offset: index * (HOUR_CHIP_WIDTH + CHIP_GAP),
                  index,
                })}
                renderItem={({ item: hour }) => {
                  const disabled = hour < minHour;
                  const selected = !disabled && hour === draft.getHours();
                  return (
                    <Pressable
                      style={[
                        styles.hourChip,
                        selected && styles.chipSelected,
                        disabled && styles.chipDisabled,
                      ]}
                      disabled={disabled}
                      onPress={() => pickHour(hour)}
                    >
                      <Text
                        style={[
                          styles.hourChipText,
                          selected && styles.chipTextSelected,
                          disabled && styles.chipTextDisabled,
                        ]}
                      >
                        {formatHourLabel(hour)}
                      </Text>
                    </Pressable>
                  );
                }}
              />
            </>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fieldRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    gap: 8,
  },
  fieldLabel: {
    fontFamily: FontFamily.medium,
    fontSize: 12,
    color: C.textSubtle,
  },
  fieldValue: {
    marginTop: 2,
    fontFamily: FontFamily.semiBold,
    fontSize: 15,
    color: C.textMain,
  },
  sheetBackdrop: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: c.ui.scrimDark,
  },
  sheet: {
    backgroundColor: C.bg,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 28,
  },
  sheetBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 4,
  },
  sheetCancel: {
    fontFamily: FontFamily.medium,
    fontSize: 15,
    color: C.textSecondary,
  },
  sheetTitle: {
    fontFamily: FontFamily.bold,
    fontSize: 16,
    color: C.textMain,
  },
  sheetDone: {
    fontFamily: FontFamily.bold,
    fontSize: 15,
    color: C.link,
  },
  sheetPreview: {
    textAlign: "center",
    marginTop: 6,
    fontFamily: FontFamily.semiBold,
    fontSize: 14,
    color: C.textSecondary,
  },
  sheetSectionLabel: {
    fontFamily: FontFamily.semiBold,
    fontSize: 12,
    letterSpacing: 0.4,
    textTransform: "uppercase",
    color: C.textSubtle,
    paddingHorizontal: 20,
    marginTop: 16,
    marginBottom: 8,
  },
  chipRow: {
    paddingHorizontal: 20,
    gap: CHIP_GAP,
  },
  dayChip: {
    width: DAY_CHIP_WIDTH,
    alignItems: "center",
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.cardBorder,
    backgroundColor: C.bg,
  },
  dayChipWeekday: {
    fontFamily: FontFamily.medium,
    fontSize: 11,
    color: C.textSubtle,
  },
  dayChipDate: {
    marginTop: 2,
    fontFamily: FontFamily.bold,
    fontSize: 18,
    color: C.textMain,
  },
  dayChipMonth: {
    marginTop: 1,
    fontFamily: FontFamily.medium,
    fontSize: 11,
    color: C.textSecondary,
  },
  hourChip: {
    width: HOUR_CHIP_WIDTH,
    alignItems: "center",
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.cardBorder,
    backgroundColor: C.bg,
  },
  hourChipText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 14,
    color: C.textMain,
  },
  chipSelected: {
    backgroundColor: C.tabSlime,
    borderColor: C.textMain,
  },
  chipTextSelected: {
    color: C.textMain,
  },
  chipDisabled: {
    opacity: 0.35,
  },
  chipTextDisabled: {
    color: C.textSubtle,
  },
});
