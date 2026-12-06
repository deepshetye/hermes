import { Redirect, Stack } from "expo-router";

import { useSession } from "@/contexts/session-context";

/**
 * Pre-authentication flow (onboarding, sign-in, etc.). Screens here are not
 * reachable once the user is in the app group until session state changes.
 */
export default function AuthGroupLayout() {
  const { isAuthenticated, isLoading, isProfileComplete } = useSession();
  if (isLoading) return null;
  if (isAuthenticated && isProfileComplete) return <Redirect href="/(app)/(tabs)/home" />;

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="welcome" />
      <Stack.Screen name="sign-in" />
      <Stack.Screen name="otp" />
      <Stack.Screen name="name" />
    </Stack>
  );
}
