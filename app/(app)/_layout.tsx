import { Redirect, Stack } from "expo-router";

import "@/components/renderer/register-ctas";
import { useSession } from "@/contexts/session-context";

/**
 * Authenticated application shell. Add stack screens here that sit above tabs
 * (e.g. settings stack, detail flows) without exposing them to the auth group.
 */
export default function AppGroupLayout() {
  const { isAuthenticated, isLoading, isProfileComplete } = useSession();
  if (isLoading) return null;
  if (!isAuthenticated) return <Redirect href="/(auth)/welcome" />;
  if (!isProfileComplete) return <Redirect href="/(auth)/name" />;

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen
        name="location-selector"
        options={{
          headerShown: true,
          title: "Choose location",
          headerBackTitle: "Back",
        }}
      />
      <Stack.Screen name="carpool-results" options={{ headerShown: false }} />
      <Stack.Screen name="self-drive-results" options={{ headerShown: false }} />
      <Stack.Screen name="self-drive-car" options={{ headerShown: false }} />
      <Stack.Screen name="business-detail" options={{ headerShown: false }} />
      <Stack.Screen
        name="search"
        options={{ headerShown: false, animation: "none" }}
      />
      <Stack.Screen name="booking-request" options={{ headerShown: false }} />
      <Stack.Screen name="privacy" options={{ headerShown: false }} />
      <Stack.Screen name="legal" options={{ headerShown: false }} />
    </Stack>
  );
}
