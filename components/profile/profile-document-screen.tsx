import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { router } from "expo-router";
import { type ReactNode } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { FontFamily } from "@/constants/fonts";
import { lightColors as c } from "@/constants/theme";

export function ProfileDocumentScreen({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          hitSlop={12}
          style={({ pressed }) => [
            styles.backChip,
            pressed && styles.backChipPressed,
          ]}
          onPress={() => {
            if (router.canGoBack()) {
              router.back();
            }
          }}
        >
          <MaterialIcons name="arrow-back" size={20} color={c.text.primary} />
        </Pressable>
        <Text style={styles.pageTitle}>{title}</Text>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
      >
        {children}
      </ScrollView>
    </View>
  );
}

export function ProfileDocumentSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

export function ProfileDocumentParagraph({ children }: { children: string }) {
  return <Text style={styles.paragraph}>{children}</Text>;
}

export function ProfileDocumentBulletList({ items }: { items: string[] }) {
  return (
    <View style={styles.bulletList}>
      {items.map((item) => (
        <View key={item} style={styles.bulletRow}>
          <Text style={styles.bulletMarker}>•</Text>
          <Text style={styles.bulletText}>{item}</Text>
        </View>
      ))}
    </View>
  );
}

export function ProfileDocumentLink({
  label,
  onPress,
}: {
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      style={({ pressed }) => [styles.linkRow, pressed && styles.linkRowPressed]}
      onPress={onPress}
    >
      <Text style={styles.linkLabel}>{label}</Text>
      <MaterialIcons name="open-in-new" size={18} color={c.brand.primary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: c.background.card,
    paddingHorizontal: 20,
  },
  header: {
    paddingTop: 4,
    paddingBottom: 12,
    gap: 12,
  },
  backChip: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: c.background.input,
    alignItems: "center",
    justifyContent: "center",
  },
  backChipPressed: {
    opacity: 0.85,
  },
  pageTitle: {
    fontFamily: FontFamily.bold,
    fontSize: 28,
    lineHeight: 34,
    color: c.text.primary,
    letterSpacing: -0.4,
  },
  section: {
    marginTop: 8,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: c.border.default,
    backgroundColor: c.background.card,
    gap: 10,
  },
  sectionTitle: {
    fontFamily: FontFamily.semiBold,
    fontSize: 16,
    color: c.text.primary,
  },
  paragraph: {
    fontFamily: FontFamily.medium,
    fontSize: 14,
    lineHeight: 22,
    color: c.text.secondary,
  },
  bulletList: {
    gap: 8,
  },
  bulletRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
  },
  bulletMarker: {
    fontFamily: FontFamily.bold,
    fontSize: 14,
    lineHeight: 22,
    color: c.text.secondary,
  },
  bulletText: {
    flex: 1,
    fontFamily: FontFamily.medium,
    fontSize: 14,
    lineHeight: 22,
    color: c.text.secondary,
  },
  linkRow: {
    marginTop: 4,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: c.border.default,
    backgroundColor: c.background.input,
  },
  linkRowPressed: {
    opacity: 0.9,
  },
  linkLabel: {
    fontFamily: FontFamily.semiBold,
    fontSize: 14,
    color: c.brand.primary,
  },
});
