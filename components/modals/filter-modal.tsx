import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import * as Haptics from "expo-haptics";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { FontFamily } from "@/constants/fonts";
import { searchScreen as C } from "@/constants/theme";
import type { ModalRenderProps } from "@/providers/modal-registry";

const FILTER_GROUPS: { title: string; options: { id: string; label: string }[] }[] = [
  {
    title: "Listing type",
    options: [
      { id: "product", label: "Product" },
      { id: "service", label: "Service" },
    ],
  },
  {
    title: "Trust & ratings",
    options: [
      { id: "gst", label: "GST-verified" },
      { id: "verified", label: "Verified" },
      { id: "certifications", label: "Certifications" },
      { id: "ratings", label: "Highly rated" },
    ],
  },
];

export type FilterModalParams = {
  selected: Set<string>;
  onApply: (next: Set<string>) => void;
};

export function FilterModal({ params, close }: ModalRenderProps<FilterModalParams>) {
  const insets = useSafeAreaInsets();
  // Fresh draft each open — the modal mounts anew, so no reset effect needed.
  const [draft, setDraft] = useState<Set<string>>(() => new Set(params.selected));

  const toggle = (id: string) =>
    setDraft((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Filters</Text>
        <Pressable onPress={close} hitSlop={8}>
          <MaterialIcons name="close" size={24} color={C.textMain} />
        </Pressable>
      </View>

      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        {FILTER_GROUPS.map((group) => (
          <View key={group.title} style={styles.group}>
            <Text style={styles.groupTitle}>{group.title}</Text>
            <View style={styles.chips}>
              {group.options.map((opt) => {
                const on = draft.has(opt.id);
                return (
                  <Pressable
                    key={opt.id}
                    style={[styles.chip, on && styles.chipActive]}
                    onPress={() => toggle(opt.id)}
                  >
                    {on ? <MaterialIcons name="check" size={16} color="#fff" /> : null}
                    <Text style={[styles.chipText, on && styles.chipTextActive]}>
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ))}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 8 }]}>
        <Pressable style={styles.reset} onPress={() => setDraft(new Set())}>
          <Text style={styles.resetText}>Reset</Text>
        </Pressable>
        <Pressable
          style={styles.apply}
          onPress={() => {
            void Haptics.selectionAsync();
            params.onApply(draft);
            close();
          }}
        >
          <Text style={styles.applyText}>Apply</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexShrink: 1, paddingHorizontal: 20 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  title: { fontFamily: FontFamily.bold, fontSize: 18, color: C.textMain },
  scroll: { flexGrow: 0, flexShrink: 1 },
  group: { marginTop: 16 },
  groupTitle: {
    fontFamily: FontFamily.semiBold,
    fontSize: 12,
    letterSpacing: 0.5,
    textTransform: "uppercase",
    color: C.textSubtle,
    marginBottom: 10,
  },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: 1,
    borderColor: C.cardBorder,
    borderRadius: 999,
    paddingHorizontal: 14,
    height: 38,
  },
  chipActive: { backgroundColor: C.buttonSurface, borderColor: C.buttonSurface },
  chipText: { fontFamily: FontFamily.medium, fontSize: 14, color: C.textMain },
  chipTextActive: { color: C.buttonText },
  footer: { flexDirection: "row", gap: 12, paddingTop: 16 },
  reset: {
    flex: 1,
    height: 50,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.cardBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  resetText: { fontFamily: FontFamily.semiBold, fontSize: 15, color: C.textMain },
  apply: {
    flex: 2,
    height: 50,
    borderRadius: 14,
    backgroundColor: C.buttonSurface,
    alignItems: "center",
    justifyContent: "center",
  },
  applyText: { fontFamily: FontFamily.semiBold, fontSize: 15, color: C.buttonText },
});
