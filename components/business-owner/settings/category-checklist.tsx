import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { useMemo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { FontFamily } from "@/constants/fonts";
import { lightColors as c } from "@/constants/theme";
import type { CategoryNode } from "@/lib/business";

/** Indented multi-select over the category tree. Presentational — pass the tree. */
export function CategoryChecklist({
  tree,
  value,
  onChange,
}: {
  tree: CategoryNode[];
  value: string[];
  onChange: (next: string[]) => void;
}) {
  const rows = useMemo(() => flatten(tree), [tree]);

  const toggle = (id: string) =>
    onChange(
      value.includes(id) ? value.filter((x) => x !== id) : [...value, id],
    );

  if (rows.length === 0) {
    return (
      <Text style={styles.empty}>No categories yet — add some in the admin.</Text>
    );
  }

  return (
    <View style={styles.card}>
      {rows.map(({ node, depth }, i) => {
        const on = value.includes(node.id);
        return (
          <Pressable
            key={node.id}
            onPress={() => toggle(node.id)}
            style={[
              styles.row,
              i < rows.length - 1 && styles.rowBorder,
              { paddingLeft: 14 + depth * 18 },
            ]}
          >
            <Text style={[styles.rowText, on && styles.rowTextOn]} numberOfLines={1}>
              {node.name}
            </Text>
            <MaterialIcons
              name={on ? "check-box" : "check-box-outline-blank"}
              size={22}
              color={on ? c.brand.primary : c.text.tertiary}
            />
          </Pressable>
        );
      })}
    </View>
  );
}

function flatten(nodes: CategoryNode[]): { node: CategoryNode; depth: number }[] {
  const children = new Map<string | null, CategoryNode[]>();
  for (const n of nodes) {
    const arr = children.get(n.parent_id) ?? [];
    arr.push(n);
    children.set(n.parent_id, arr);
  }
  for (const arr of children.values()) arr.sort((a, b) => a.name.localeCompare(b.name));
  const out: { node: CategoryNode; depth: number }[] = [];
  const walk = (parent: string | null, depth: number) => {
    for (const n of children.get(parent) ?? []) {
      out.push({ node: n, depth });
      walk(n.id, depth + 1);
    }
  };
  walk(null, 0);
  return out;
}

const styles = StyleSheet.create({
  empty: {
    fontFamily: FontFamily.medium,
    fontSize: 14,
    color: c.text.tertiary,
    textAlign: "center",
    paddingVertical: 24,
  },
  card: {
    backgroundColor: c.background.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: c.border.default,
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 14,
    paddingRight: 14,
  },
  rowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: c.border.default,
  },
  rowText: {
    flex: 1,
    fontFamily: FontFamily.medium,
    fontSize: 15,
    color: c.text.primary,
    paddingRight: 10,
  },
  rowTextOn: { fontFamily: FontFamily.semiBold, color: c.brand.primary },
});
