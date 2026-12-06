import type { Id } from "@/convex/_generated/dataModel";
import { useQuery } from "convex/react";
import { anyApi } from "convex/server";
import { useLocalSearchParams, router } from "expo-router";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { SelfDriveCarDetailScreen } from "@/components/self-drive/self-drive-car-detail-screen";
import { FontFamily } from "@/constants/fonts";
import { searchScreen as C } from "@/constants/theme";
import type { MarketplaceVehicle } from "@/lib/marketplace-vehicle";

export default function SelfDriveCarRoute() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{
    carId?: string;
    startAt?: string;
    endAt?: string;
  }>();
  const carId = typeof params.carId === "string" ? params.carId : "";
  const searchStartAt =
    typeof params.startAt === "string" ? params.startAt : undefined;
  const searchEndAt =
    typeof params.endAt === "string" ? params.endAt : undefined;

  const car = useQuery(
    anyApi.marketplace.getById,
    carId ? { vehicleId: carId as Id<"hostVehicles"> } : "skip",
  ) as MarketplaceVehicle | null | undefined;

  if (!carId) {
    return (
      <View style={[styles.empty, { paddingTop: insets.top }]}>
        <Text style={styles.title}>Car not found</Text>
        <Pressable
          style={styles.backBtn}
          onPress={() => router.replace("/(app)/self-drive-results")}
        >
          <Text style={styles.backLabel}>Back to cars</Text>
        </Pressable>
      </View>
    );
  }

  if (car === undefined) {
    return (
      <View style={[styles.empty, { paddingTop: insets.top }]}>
        <ActivityIndicator size="large" color={C.textMain} />
      </View>
    );
  }

  if (!car) {
    return (
      <View style={[styles.empty, { paddingTop: insets.top }]}>
        <Text style={styles.title}>Car not found</Text>
        <Pressable
          style={styles.backBtn}
          onPress={() => router.replace("/(app)/self-drive-results")}
        >
          <Text style={styles.backLabel}>Back to cars</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <SelfDriveCarDetailScreen
      car={car}
      searchStartAt={searchStartAt}
      searchEndAt={searchEndAt}
    />
  );
}

const styles = StyleSheet.create({
  empty: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 14,
    padding: 24,
    backgroundColor: C.bg,
  },
  title: {
    fontFamily: FontFamily.bold,
    fontSize: 20,
    color: C.textMain,
  },
  backBtn: {
    height: 48,
    borderRadius: 14,
    paddingHorizontal: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: C.buttonSurface,
  },
  backLabel: {
    fontFamily: FontFamily.semiBold,
    fontSize: 15,
    color: C.buttonText,
  },
});
