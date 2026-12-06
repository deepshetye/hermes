import { Alert, Linking } from "react-native";

const SUPPORT_WHATSAPP_E164 = "918888807241";

const SUPPORT_MESSAGES = {
  host: "Hi Produx team, I'm a rental host and need help with hosting on the app.",
  rider:
    "Hi Produx team, I'm a rider on Produx and need help with my trip or booking.",
} as const;

export type SupportWhatsAppRole = keyof typeof SUPPORT_MESSAGES;

function buildWhatsAppUrl(role: SupportWhatsAppRole) {
  const text = encodeURIComponent(SUPPORT_MESSAGES[role]);
  return `https://wa.me/${SUPPORT_WHATSAPP_E164}?text=${text}`;
}

export async function openSupportWhatsApp(role: SupportWhatsAppRole) {
  const url = buildWhatsAppUrl(role);
  try {
    await Linking.openURL(url);
  } catch {
    Alert.alert(
      "Unable to open WhatsApp",
      "Please install WhatsApp or contact us at +91 88888 07241.",
    );
  }
}
