import { Alert, Share } from "react-native";

export function buildCoHostInviteMessage({
  orgName,
  inviterName,
}: {
  orgName: string;
  inviterName: string;
}) {
  return (
    `Hi! ${inviterName} invited you to manage vehicles on Produx for ${orgName}.\n\n` +
    `1. Download Produx and sign up with this phone number\n` +
    `2. Switch to Business Owner mode in Profile\n` +
    `3. Your co-host access will appear automatically\n\n` +
    `Produx — book or list vehicles in one app.`
  );
}

export async function shareCoHostInvite(params: {
  orgName: string;
  inviterName: string;
}) {
  const message = buildCoHostInviteMessage(params);
  try {
    await Share.share({ message });
  } catch {
    Alert.alert("Unable to share", "Copy the invite message and send it manually.");
  }
}
