import { router } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import {
  ProfileDocumentBulletList,
  ProfileDocumentLink,
  ProfileDocumentParagraph,
  ProfileDocumentScreen,
  ProfileDocumentSection,
} from "@/components/profile/profile-document-screen";
import { FontFamily } from "@/constants/fonts";
import { lightColors as c } from "@/constants/theme";
import { useSession } from "@/contexts/session-context";
import { PRIVACY_POLICY_URL } from "@/lib/profile-legal-links";

function openExternalUrl(url: string) {
  Linking.openURL(url).catch(() => {
    Alert.alert("Unable to open link", "Please try again later.");
  });
}

export function PrivacyScreen() {
  const { deleteAccount } = useSession();
  const [deleting, setDeleting] = useState(false);

  const confirmDeleteAccount = useCallback(() => {
    Alert.alert(
      "Delete account permanently?",
      "This removes your Produx profile, saved preferences, trip history, and host listings. This action cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Continue",
          style: "destructive",
          onPress: () => {
            Alert.alert(
              "Confirm permanent deletion",
              "Your phone number will be removed from Produx. You can sign up again later, but your previous data will not be restored.",
              [
                { text: "Keep account", style: "cancel" },
                {
                  text: "Delete permanently",
                  style: "destructive",
                  onPress: async () => {
                    setDeleting(true);
                    try {
                      await deleteAccount();
                      router.replace("/(auth)/welcome");
                    } catch (error) {
                      Alert.alert(
                        "Unable to delete account",
                        error instanceof Error
                          ? error.message
                          : "Please try again later.",
                      );
                    } finally {
                      setDeleting(false);
                    }
                  },
                },
              ],
            );
          },
        },
      ],
    );
  }, [deleteAccount]);

  return (
    <ProfileDocumentScreen title="Privacy">
      <ProfileDocumentSection title="Your privacy on Produx">
        <ProfileDocumentParagraph>
          We collect only what we need to run bookings, verify your identity,
          and keep trips safe. Your phone number is used for sign-in and
          important trip updates.
        </ProfileDocumentParagraph>
        <ProfileDocumentBulletList
          items={[
            "Trip and booking details are shared only with the people involved in your ride.",
            "Location is used when you search, book, or manage a vehicle pickup.",
            "We do not sell your personal data to third parties.",
          ]}
        />
        <ProfileDocumentLink
          label="Read full Privacy Policy"
          onPress={() => openExternalUrl(PRIVACY_POLICY_URL)}
        />
      </ProfileDocumentSection>

      <ProfileDocumentSection title="Account deletion policy">
        <ProfileDocumentParagraph>
          You can permanently delete your Produx account at any time from this
          screen. Deletion is immediate and cannot be reversed.
        </ProfileDocumentParagraph>
        <ProfileDocumentBulletList
          items={[
            "Your profile, session, and phone-based login are removed.",
            "Rider trip history and saved preferences are deleted.",
            "Host vehicles, listings, and booking records tied to your account are removed.",
            "You must cancel or complete active trips and host bookings before deletion.",
            "Some records may be retained where required by law, such as payment or fraud-prevention obligations.",
          ]}
        />
      </ProfileDocumentSection>

      <View style={styles.deleteSection}>
        <Text style={styles.deleteTitle}>Delete your account</Text>
        <Text style={styles.deleteCopy}>
          Permanently remove your Produx account and associated data from our
          systems.
        </Text>
        <Pressable
          disabled={deleting}
          style={({ pressed }) => [
            styles.deleteButton,
            deleting && styles.deleteButtonDisabled,
            pressed && !deleting && styles.deleteButtonPressed,
          ]}
          onPress={confirmDeleteAccount}
        >
          {deleting ? (
            <ActivityIndicator color={c.status.errorText} />
          ) : (
            <Text style={styles.deleteButtonLabel}>Delete account permanently</Text>
          )}
        </Pressable>
      </View>
    </ProfileDocumentScreen>
  );
}

const styles = StyleSheet.create({
  deleteSection: {
    marginTop: 16,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: c.ui.hostRequestedBorder,
    backgroundColor: c.status.errorBg,
    gap: 10,
  },
  deleteTitle: {
    fontFamily: FontFamily.semiBold,
    fontSize: 16,
    color: c.status.errorText,
  },
  deleteCopy: {
    fontFamily: FontFamily.medium,
    fontSize: 14,
    lineHeight: 22,
    color: c.text.secondary,
  },
  deleteButton: {
    marginTop: 4,
    minHeight: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: c.ui.hostRequestedBorder,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: c.background.card,
  },
  deleteButtonDisabled: {
    opacity: 0.7,
  },
  deleteButtonPressed: {
    opacity: 0.9,
  },
  deleteButtonLabel: {
    fontFamily: FontFamily.semiBold,
    fontSize: 15,
    color: c.status.errorText,
  },
});
