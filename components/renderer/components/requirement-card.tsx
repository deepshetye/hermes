import { type DimensionValue, Pressable, StyleSheet, Text, View } from "react-native";

import { FontFamily } from "@/constants/fonts";
import { searchScreen as C } from "@/constants/theme";
import { useModal } from "@/providers/modal-provider";

import { useLayoutBox } from "../layout-context";
import type { RenderableProps } from "../types";

/** A buyer requirement (RFQ): long text that truncates in the list and opens a modal in full. */
export interface RequirementCardData {
  title?: string;
  description?: string;
  tags?: string[];
  /** One-line context, e.g. "Qty 500kg · Budget ₹40k · Delhi". */
  meta?: string;
}

export function RequirementCard({ node }: RenderableProps<RequirementCardData>) {
  const d = node.data;
  const { open } = useModal();

  const box = useLayoutBox(1);
  const width: DimensionValue = typeof box.width === "number" ? box.width : "100%";

  return (
    <Pressable style={[styles.card, { width }]} onPress={() => open("requirement", d)}>
      <View style={styles.topRow}>
        <View style={styles.kind}>
          <Text style={styles.kindText}>Requirement</Text>
        </View>
        {d.meta ? (
          <Text style={styles.meta} numberOfLines={1}>
            {d.meta}
          </Text>
        ) : null}
      </View>

      {d.title ? (
        <Text style={styles.title} numberOfLines={2}>
          {d.title}
        </Text>
      ) : null}
      {d.description ? (
        <Text style={styles.desc} numberOfLines={3}>
          {d.description}
        </Text>
      ) : null}

      {d.tags?.length ? (
        <View style={styles.tags}>
          {d.tags.map((t) => (
            <View key={t} style={styles.tag}>
              <Text style={styles.tagText}>{t}</Text>
            </View>
          ))}
        </View>
      ) : null}

      <Text style={styles.more}>View details</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: C.bg,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: C.cardBorder,
    padding: 14,
    gap: 8,
  },
  topRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  kind: {
    backgroundColor: C.buttonSurface,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  kindText: { fontFamily: FontFamily.bold, fontSize: 10, color: C.buttonText },
  meta: {
    flex: 1,
    fontFamily: FontFamily.medium,
    fontSize: 12,
    color: C.textSubtle,
  },
  title: {
    fontFamily: FontFamily.semiBold,
    fontSize: 16,
    lineHeight: 21,
    color: C.textMain,
  },
  desc: {
    fontFamily: FontFamily.regular,
    fontSize: 14,
    lineHeight: 20,
    color: C.textSecondary,
  },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  tag: {
    backgroundColor: C.uiSubtle,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  tagText: { fontFamily: FontFamily.medium, fontSize: 12, color: C.textSecondary },
  more: { fontFamily: FontFamily.semiBold, fontSize: 13, color: C.link },
});
