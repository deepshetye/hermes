import { router } from "expo-router";
import { useMemo } from "react";
import { Alert, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  ProfileSectionTitle,
  ProfileSettingsCard,
  ProfileSettingsRow,
} from "@/components/profile/profile-menu";
import { FontFamily } from "@/constants/fonts";
import { lightColors as c } from "@/constants/theme";
import { useSession } from "@/contexts/session-context";
import { switchAppMode } from "@/lib/switch-app-mode";
import { openSupportWhatsApp } from "@/lib/open-support-whatsapp";

function initials(fullName: string) {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "G";
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
  return `${parts[0].slice(0, 1)}${parts[1].slice(0, 1)}`.toUpperCase();
}

function orgCodeFromUserId(id: string | undefined) {
  if (!id) return "ORG-—";
  const tail = id
    .replace(/[^a-zA-Z0-9]/g, "")
    .slice(-6)
    .toUpperCase();
  return tail.length ? `ORG-${tail}` : "ORG-—";
}

export function BusinessProfileScreen() {
  const insets = useSafeAreaInsets();
  const { user, signOut } = useSession();

  const hostName =
    `${user?.firstName ?? ""} ${user?.lastName ?? ""}`.trim() || "Host";
  const avatar = initials(hostName);
  const orgCode = useMemo(() => orgCodeFromUserId(user?._id), [user?._id]);

  const comingSoon = (label: string) => () =>
    Alert.alert(label, "This will be available in a future update.");

  const confirmLogout = () =>
    Alert.alert(
      "Logout",
      "This will end your session and sign you out of the app.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Logout",
          style: "destructive",
          onPress: async () => {
            await signOut();
            router.replace("/(auth)/welcome");
          },
        },
      ],
    );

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
          <Text style={styles.userName}>{hostName}</Text>
          <Text style={styles.userSub}>Business owner · {orgCode}</Text>
        </View>

        <ProfileSectionTitle label="Mode" />
        <ProfileSettingsCard>
          <ProfileSettingsRow
            label="Switch to personal profile"
            subtitle="Trips, wallet and personal tools"
            icon="person-outline"
            onPress={() => void switchAppMode("rider")}
          />
        </ProfileSettingsCard>

        <ProfileSectionTitle label="Business tools" />
        <ProfileSettingsCard>
          <ProfileSettingsRow
            label="Business Profile"
            subtitle="Manage your business profile"
            icon="group-add"
            onPress={comingSoon("Manage staff")}
          />
          <ProfileSettingsRow
            label="Manage Co-Hosts"
            subtitle="Invite Co-Hosts to your organization"
            icon="group-add"
            onPress={() => router.push("/(business)/cohosts")}
          />
          <ProfileSettingsRow
            label="Branches"
            subtitle="Locations and pickup points"
            icon="location-on"
            onPress={comingSoon("Branches")}
          />
          <ProfileSettingsRow
            label="Activity log"
            subtitle="Recent changes"
            icon="history"
            onPress={comingSoon("Activity log")}
          />
        </ProfileSettingsCard>

        <ProfileSectionTitle label="Settings" />
        <ProfileSettingsCard>
          <ProfileSettingsRow
            label="Get Help"
            icon="help-outline"
            onPress={() => void openSupportWhatsApp("host")}
          />
          <ProfileSettingsRow
            label="Privacy"
            icon="lock-outline"
            onPress={() => router.push("/(business)/privacy")}
          />
          <ProfileSettingsRow
            label="Legal"
            icon="gavel"
            onPress={() => router.push("/(business)/legal")}
          />
          <ProfileSettingsRow
            label="Logout"
            icon="logout"
            danger
            onPress={confirmLogout}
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
