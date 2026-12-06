import { Redirect, Stack } from "expo-router";

import { useSession } from "@/contexts/session-context";

export default function RentalHostGroupLayout() {
  const { isAuthenticated, isLoading, isProfileComplete } = useSession();
  if (isLoading) return null;
  if (!isAuthenticated) return <Redirect href="/(auth)/welcome" />;
  if (!isProfileComplete) return <Redirect href="/(auth)/name" />;

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="vehicle/[vehicleId]" />
      <Stack.Screen name="cohosts" options={{ headerShown: false }} />
      <Stack.Screen name="privacy" options={{ headerShown: false }} />
      <Stack.Screen name="legal" options={{ headerShown: false }} />
    </Stack>
  );
}
