import { router } from "expo-router";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  ProfileSectionTitle,
  ProfileSettingsCard,
  ProfileSettingsRow,
} from "@/components/profile/profile-menu";
import { FontFamily } from "@/constants/fonts";
import { lightColors as c } from "@/constants/theme";
import { useSession } from "@/contexts/session-context";
import { openSupportWhatsApp } from "@/lib/open-support-whatsapp";
import { switchAppMode } from "@/lib/switch-app-mode";

function initials(fullName: string) {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "G";
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
  return `${parts[0].slice(0, 1)}${parts[1].slice(0, 1)}`.toUpperCase();
}

export function RiderProfileScreen() {
  const insets = useSafeAreaInsets();
  const { user, signOut } = useSession();
  const displayName =
    `${user?.firstName ?? ""} ${user?.lastName ?? ""}`.trim() || "Guest";
  const avatar = initials(displayName);

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.pageTitle}>Profile</Text>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
      >
        <View style={styles.profileCard}>
          <View style={styles.avatarWrap}>
            <Text style={styles.avatarLabel}>{avatar}</Text>
          </View>
          <Text style={styles.userName}>{displayName}</Text>
          <Text style={styles.userSub}>Guest</Text>
        </View>

        <ProfileSectionTitle label="Mode" />
        <ProfileSettingsCard>
          <ProfileSettingsRow
            label="Become a Business Owner"
            subtitle="List products & services and manage orders."
            icon="storefront"
            onPress={() => void switchAppMode("business")}
          />
        </ProfileSettingsCard>

        <ProfileSectionTitle label="Settings" />
        <ProfileSettingsCard>
          <ProfileSettingsRow
            label="Get Help"
            icon="help-outline"
            onPress={() => void openSupportWhatsApp("rider")}
          />
          <ProfileSettingsRow
            label="Privacy"
            icon="lock-outline"
            onPress={() => router.push("/(app)/privacy")}
          />
          <ProfileSettingsRow
            label="Legal"
            icon="gavel"
            onPress={() => router.push("/(app)/legal")}
          />
          <ProfileSettingsRow
            label="Logout"
            icon="logout"
            danger
            onPress={async () => {
              await signOut();
              router.replace("/(auth)/welcome");
            }}
          />
        </ProfileSettingsCard>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: c.background.card, paddingHorizontal: 20 },
  header: {
    paddingTop: 4,
    paddingBottom: 8,
  },
  pageTitle: {
    fontFamily: FontFamily.bold,
    fontSize: 28,
    lineHeight: 34,
    color: c.text.primary,
    letterSpacing: -0.4,
  },
  profileCard: {
    marginTop: 14,
    backgroundColor: c.background.card,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: c.border.default,
    alignItems: "center",
    paddingVertical: 22,
  },
  avatarWrap: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: c.ui.avatarBg,
  },
  avatarLabel: {
    fontFamily: FontFamily.semiBold,
    fontSize: 44,
    color: c.ui.avatarText,
  },
  userName: {
    marginTop: 10,
    fontFamily: FontFamily.bold,
    fontSize: 28,
    color: c.text.primary,
  },
  userSub: {
    marginTop: 1,
    fontFamily: FontFamily.medium,
    fontSize: 16,
    color: c.text.secondary,
  },
});
