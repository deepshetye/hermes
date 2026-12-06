import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { type ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { FontFamily } from "@/constants/fonts";
import { lightColors as c } from "@/constants/theme";

export function ProfileSectionTitle({ label }: { label: string }) {
  return (
    <View style={styles.sectionTitleWrap}>
      <Text style={styles.sectionTitle}>{label}</Text>
    </View>
  );
}

export function ProfileSettingsCard({ children }: { children: ReactNode }) {
  return <View style={styles.settingsCard}>{children}</View>;
}

export function ProfileSettingsRow({
  label,
  subtitle,
  icon,
  onPress,
  danger,
  showChevron = true,
}: {
  label: string;
  subtitle?: string;
  icon: keyof typeof MaterialIcons.glyphMap;
  onPress: () => void;
  danger?: boolean;
  showChevron?: boolean;
}) {
  return (
    <Pressable style={styles.row} onPress={onPress}>
      <View style={styles.rowMain}>
        <MaterialIcons
          name={icon}
          size={18}
          color={danger ? c.status.errorText : c.text.primary}
        />
        <View style={styles.textCol}>
          <Text
            style={[styles.label, danger && styles.labelDanger]}
            numberOfLines={subtitle ? 2 : 1}
          >
            {label}
          </Text>
          {subtitle ? (
            <Text style={styles.subtitle} numberOfLines={2}>
              {subtitle}
            </Text>
          ) : null}
        </View>
      </View>
      {showChevron ? (
        <MaterialIcons name="chevron-right" size={20} color={c.text.tertiary} />
      ) : (
        <View style={styles.chevronSpacer} />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  sectionTitleWrap: { marginTop: 16, marginBottom: 8, paddingHorizontal: 2 },
  sectionTitle: {
    fontFamily: FontFamily.semiBold,
    fontSize: 14,
    color: c.text.secondary,
  },
  settingsCard: {
    backgroundColor: c.background.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: c.border.default,
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: c.border.default,
  },
  rowMain: {
    flex: 1,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    paddingRight: 8,
  },
  textCol: { flex: 1, minWidth: 0 },
  label: {
    fontFamily: FontFamily.medium,
    fontSize: 14,
    color: c.text.primary,
  },
  labelDanger: {
    color: c.status.errorText,
    fontFamily: FontFamily.semiBold,
  },
  subtitle: {
    marginTop: 2,
    fontFamily: FontFamily.medium,
    fontSize: 12,
    lineHeight: 18,
    color: c.text.secondary,
  },
  chevronSpacer: { width: 20 },
});
