import { router } from "expo-router";
import { useState } from "react";
import { Alert, Pressable, StyleSheet, Switch, Text, View } from "react-native";

import {
  Field,
  SectionCard,
  SelectField,
  ToggleField,
} from "@/components/business-owner/listing/form-kit";
import {
  SettingsScaffold,
  useBusinessForm,
} from "@/components/business-owner/settings/settings-scaffold";
import { FontFamily } from "@/constants/fonts";
import { lightColors as c } from "@/constants/theme";
import {
  DAYS,
  TIME_OPTIONS,
  defaultWorkingHours,
  type Business,
  type WorkingDay,
} from "@/lib/business";

type F = { working_hours: WorkingDay[]; working_hours_same: boolean };

function normalize(hours: WorkingDay[]): WorkingDay[] {
  const byDay = new Map(hours.map((h) => [h.day, h]));
  return DAYS.map((d, i) => {
    const h = byDay.get(d.key);
    return h
      ? { day: d.key, open: !!h.open, start: h.start || "09:00", end: h.end || "18:00" }
      : { day: d.key, open: i < 5, start: "09:00", end: "18:00" };
  });
}

function toForm(b: Business): F {
  return {
    working_hours: b.working_hours?.length
      ? normalize(b.working_hours)
      : defaultWorkingHours(),
    working_hours_same: b.working_hours_same,
  };
}

const dayLabel = (key: string) => DAYS.find((d) => d.key === key)?.label ?? key;

export function BusinessHoursScreen() {
  const { ready, form, set, save } = useBusinessForm(toForm);
  const [saving, setSaving] = useState(false);

  const hours = form?.working_hours ?? [];
  const same = form?.working_hours_same ?? true;
  const shared = hours[0] ?? { start: "09:00", end: "18:00" };

  const updateDay = (key: string, patch: Partial<WorkingDay>) =>
    set(
      "working_hours",
      hours.map((h) => (h.day === key ? { ...h, ...patch } : h)),
    );

  const setAllTimes = (field: "start" | "end", value: string) =>
    set(
      "working_hours",
      hours.map((h) => ({ ...h, [field]: value })),
    );

  const onSave = async () => {
    setSaving(true);
    try {
      await save({ working_hours: hours, working_hours_same: same });
      router.back();
    } catch (e) {
      Alert.alert("Couldn’t save", (e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <SettingsScaffold
      title="Working hours"
      ready={ready}
      saving={saving}
      onSave={onSave}
    >
      {ready ? (
        <>
          <ToggleField
            label="Same hours every day"
            value={same}
            onValueChange={(v) => set("working_hours_same", v)}
          />

          {same ? (
            <SectionCard title="Open days & hours">
              <View style={styles.dayChips}>
                {hours.map((h) => (
                  <Pressable
                    key={h.day}
                    onPress={() => updateDay(h.day, { open: !h.open })}
                    style={[styles.chip, h.open && styles.chipOn]}
                  >
                    <Text style={[styles.chipText, h.open && styles.chipTextOn]}>
                      {dayLabel(h.day)}
                    </Text>
                  </Pressable>
                ))}
              </View>
              <Field label="Opens">
                <SelectField
                  value={shared.start}
                  options={TIME_OPTIONS}
                  onChange={(v) => setAllTimes("start", v)}
                  searchable
                  sheetTitle="Opening time"
                />
              </Field>
              <Field label="Closes">
                <SelectField
                  value={shared.end}
                  options={TIME_OPTIONS}
                  onChange={(v) => setAllTimes("end", v)}
                  searchable
                  sheetTitle="Closing time"
                />
              </Field>
            </SectionCard>
          ) : (
            <View style={styles.card}>
              {hours.map((h, i) => (
                <View
                  key={h.day}
                  style={[styles.dayRow, i < hours.length - 1 && styles.rowBorder]}
                >
                  <View style={styles.dayHead}>
                    <Text style={styles.dayLabelText}>{dayLabel(h.day)}</Text>
                    <Switch
                      value={h.open}
                      onValueChange={(v) => updateDay(h.day, { open: v })}
                      trackColor={{ false: c.ui.switchTrackOff, true: c.brand.primary }}
                      thumbColor={c.ui.switchThumb}
                    />
                  </View>
                  {h.open ? (
                    <View style={styles.timeRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.timeLabel}>Opens</Text>
                        <SelectField
                          value={h.start}
                          options={TIME_OPTIONS}
                          onChange={(v) => updateDay(h.day, { start: v })}
                          searchable
                          sheetTitle="Opening time"
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.timeLabel}>Closes</Text>
                        <SelectField
                          value={h.end}
                          options={TIME_OPTIONS}
                          onChange={(v) => updateDay(h.day, { end: v })}
                          searchable
                          sheetTitle="Closing time"
                        />
                      </View>
                    </View>
                  ) : (
                    <Text style={styles.closed}>Closed</Text>
                  )}
                </View>
              ))}
            </View>
          )}
        </>
      ) : null}
    </SettingsScaffold>
  );
}

const styles = StyleSheet.create({
  dayChips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    paddingHorizontal: 14,
    height: 36,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: c.border.default,
    alignItems: "center",
    justifyContent: "center",
  },
  chipOn: { backgroundColor: c.brand.accentLight, borderColor: c.brand.primary },
  chipText: { fontFamily: FontFamily.medium, fontSize: 13, color: c.text.secondary },
  chipTextOn: { color: c.brand.primary, fontFamily: FontFamily.semiBold },

  card: {
    backgroundColor: c.background.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: c.border.default,
    overflow: "hidden",
    marginTop: 16,
  },
  dayRow: { padding: 14, gap: 10 },
  rowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: c.border.default,
  },
  dayHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  dayLabelText: { fontFamily: FontFamily.semiBold, fontSize: 15, color: c.text.primary },
  timeRow: { flexDirection: "row", gap: 12 },
  timeLabel: {
    fontFamily: FontFamily.medium,
    fontSize: 12,
    color: c.text.tertiary,
    marginBottom: 6,
  },
  closed: { fontFamily: FontFamily.medium, fontSize: 13, color: c.text.tertiary },
});
