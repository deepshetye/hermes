import { Alert, Linking } from "react-native";

import {
  ProfileDocumentBulletList,
  ProfileDocumentLink,
  ProfileDocumentParagraph,
  ProfileDocumentScreen,
  ProfileDocumentSection,
} from "@/components/profile/profile-document-screen";
import { PRIVACY_POLICY_URL, TERMS_URL } from "@/lib/profile-legal-links";

function openExternalUrl(url: string) {
  Linking.openURL(url).catch(() => {
    Alert.alert("Unable to open link", "Please try again later.");
  });
}

export function LegalScreen() {
  return (
    <ProfileDocumentScreen title="Legal">
      <ProfileDocumentSection title="Terms and policies">
        <ProfileDocumentParagraph>
          Produx connects riders and hosts for self-drive rentals, carpool, and
          related mobility services. By using the app, you agree to our terms
          and community guidelines.
        </ProfileDocumentParagraph>
        <ProfileDocumentLink
          label="Terms & Conditions"
          onPress={() => openExternalUrl(TERMS_URL)}
        />
        <ProfileDocumentLink
          label="Privacy Policy"
          onPress={() => openExternalUrl(PRIVACY_POLICY_URL)}
        />
      </ProfileDocumentSection>

      <ProfileDocumentSection title="Community and safety">
        <ProfileDocumentBulletList
          items={[
            "Hosts must provide accurate vehicle details, pricing, and availability.",
            "Riders must follow local traffic laws and treat vehicles with care.",
            "Harassment, fraud, and unsafe behavior may lead to account suspension.",
            "Disputes related to bookings should first be raised in the app or with Produx support.",
          ]}
        />
      </ProfileDocumentSection>

      <ProfileDocumentSection title="Contact">
        <ProfileDocumentParagraph>
          For legal notices or policy questions, contact Produx support through
          the Get Help option in your profile.
        </ProfileDocumentParagraph>
      </ProfileDocumentSection>
    </ProfileDocumentScreen>
  );
}
