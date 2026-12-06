import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { router } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { FontFamily } from "@/constants/fonts";
import { lightColors as c } from "@/constants/theme";

/**
 * Scaffold stub for a not-yet-built business screen: a titled header with back
 * nav + a centered "coming soon" empty state. Swap each route to its real
 * screen as it gets built.
 */
export function BusinessPlaceholderScreen({
  title,
  description = "We’re building this screen. It’ll land here soon.",
  icon = "construction",
}: {
  title: string;
  description?: string;
  icon?: keyof typeof MaterialIcons.glyphMap;
}) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Pressable style={styles.back} onPress={() => router.back()} hitSlop={8}>
          <MaterialIcons name="arrow-back" size={22} color={c.text.primary} />
        </Pressable>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {title}
        </Text>
      </View>

      <View style={styles.body}>
        <View style={styles.iconWrap}>
          <MaterialIcons name={icon} size={30} color={c.brand.accent} />
        </View>
        <Text style={styles.emptyTitle}>{title}</Text>
        <Text style={styles.emptyDesc}>{description}</Text>
        <View style={styles.chip}>
          <Text style={styles.chipText}>Coming soon</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: c.background.card, paddingHorizontal: 20 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingTop: 4,
    paddingBottom: 8,
  },
  back: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: -8,
  },
  headerTitle: {
    flex: 1,
    fontFamily: FontFamily.bold,
    fontSize: 24,
    color: c.text.primary,
    letterSpacing: -0.3,
  },
  body: { flex: 1, alignItems: "center", justifyContent: "center", gap: 10 },
  iconWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: c.brand.accentLight,
    marginBottom: 2,
  },
  emptyTitle: {
    fontFamily: FontFamily.semiBold,
    fontSize: 18,
    color: c.text.primary,
  },
  emptyDesc: {
    fontFamily: FontFamily.medium,
    fontSize: 14,
    lineHeight: 20,
    color: c.text.secondary,
    textAlign: "center",
    maxWidth: 280,
  },
  chip: {
    marginTop: 6,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: c.ui.comingSoonChip.bg,
  },
  chipText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 12,
    color: c.ui.comingSoonChip.text,
  },
});
