import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import * as Location from "expo-location";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  StyleSheet,
  Text,
  View,
} from "react-native";
import MapView, { type Region } from "react-native-maps";

import { HF } from "@/components/business-owner/host-forms-theme";
import { FontFamily } from "@/constants/fonts";

export type BranchLocationValue = {
  address: string;
  latitude: number;
  longitude: number;
};

const PANAJI_REGION: Region = {
  latitude: 15.4989,
  longitude: 73.8278,
  latitudeDelta: 0.04,
  longitudeDelta: 0.04,
};

function formatAddress(rows: Location.LocationGeocodedAddress[]): string {
  const row = rows[0];
  if (!row) return "";
  const parts = [
    row.name,
    row.street,
    row.district,
    row.city,
    row.region,
    row.postalCode,
    row.country,
  ].filter(Boolean);
  return [...new Set(parts)].join(", ");
}

type Props = {
  value: BranchLocationValue | null;
  onChange: (next: BranchLocationValue) => void;
};

/**
 * Map with a fixed center pin; moving the map updates address + coordinates via reverse geocoding.
 */
export function BranchLocationMapPicker({ value, onChange }: Props) {
  const mapRef = useRef<MapView>(null);
  const geocodeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [region, setRegion] = useState<Region>(PANAJI_REGION);
  const [resolving, setResolving] = useState(false);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const bootstrapped = useRef(false);

  const resolveAddress = useCallback(
    async (latitude: number, longitude: number) => {
      setResolving(true);
      try {
        const rows = await Location.reverseGeocodeAsync({ latitude, longitude });
        const address = formatAddress(rows);
        onChange({
          address: address || `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`,
          latitude,
          longitude,
        });
      } catch {
        onChange({
          address: `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`,
          latitude,
          longitude,
        });
      } finally {
        setResolving(false);
      }
    },
    [onChange],
  );

  const scheduleGeocode = useCallback(
    (latitude: number, longitude: number) => {
      if (geocodeTimer.current) clearTimeout(geocodeTimer.current);
      geocodeTimer.current = setTimeout(() => {
        void resolveAddress(latitude, longitude);
      }, 450);
    },
    [resolveAddress],
  );

  useEffect(() => {
    if (bootstrapped.current) return;
    bootstrapped.current = true;

    void (async () => {
      if (value) {
        const next: Region = {
          ...PANAJI_REGION,
          latitude: value.latitude,
          longitude: value.longitude,
        };
        setRegion(next);
        mapRef.current?.animateToRegion(next, 0);
        return;
      }

      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        setPermissionDenied(true);
        void resolveAddress(PANAJI_REGION.latitude, PANAJI_REGION.longitude);
        return;
      }
      try {
        const pos = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        const next: Region = {
          ...PANAJI_REGION,
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        };
        setRegion(next);
        mapRef.current?.animateToRegion(next, 400);
        void resolveAddress(pos.coords.latitude, pos.coords.longitude);
      } catch {
        void resolveAddress(PANAJI_REGION.latitude, PANAJI_REGION.longitude);
      }
    })();
  }, [resolveAddress, value]);

  useEffect(
    () => () => {
      if (geocodeTimer.current) clearTimeout(geocodeTimer.current);
    },
    [],
  );

  if (Platform.OS === "web") {
    return (
      <View style={styles.webFallback}>
        <MaterialIcons name="map" size={28} color={HF.textMuted} />
        <Text style={styles.webFallbackText}>
          Map picker runs on iOS and Android. Open the app on a device to set
          branch location with the map.
        </Text>
        {value ? (
          <Text style={styles.addressPreview}>{value.address}</Text>
        ) : null}
      </View>
    );
  }

  return (
    <View style={styles.wrap}>
      <View style={styles.mapShell}>
        <MapView
          ref={mapRef}
          style={styles.map}
          initialRegion={region}
          onRegionChangeComplete={(r) => {
            setRegion(r);
            scheduleGeocode(r.latitude, r.longitude);
          }}
          showsUserLocation={!permissionDenied}
          showsMyLocationButton
        />
        <View style={styles.pinOverlay} pointerEvents="none">
          <MaterialIcons name="location-on" size={44} color={HF.accentDeep} />
          <View style={styles.pinDot} />
        </View>
      </View>
      <View style={styles.addressBar}>
        {resolving ? (
          <ActivityIndicator size="small" color={HF.accentDeep} />
        ) : (
          <MaterialIcons name="place" size={20} color={HF.accentDeep} />
        )}
        <Text style={styles.addressText} numberOfLines={3}>
          {value?.address ??
            "Move the map so the pin sits on your branch location."}
        </Text>
      </View>
      {permissionDenied ? (
        <Text style={styles.permissionHint}>
          Location permission off — defaulting to map center. You can still pan
          to your branch.
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 10 },
  mapShell: {
    height: 280,
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: HF.border,
  },
  map: { ...StyleSheet.absoluteFill },
  pinOverlay: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 22,
  },
  pinDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: HF.accentDeep,
    marginTop: -8,
  },
  addressBar: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: HF.border,
    backgroundColor: HF.innerWell,
  },
  addressText: {
    flex: 1,
    fontFamily: FontFamily.medium,
    fontSize: 14,
    lineHeight: 20,
    color: HF.textMain,
  },
  permissionHint: {
    fontFamily: FontFamily.medium,
    fontSize: 12,
    color: HF.textMuted,
    lineHeight: 17,
  },
  webFallback: {
    alignItems: "center",
    gap: 10,
    padding: 24,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: HF.border,
    backgroundColor: HF.innerWell,
  },
  webFallbackText: {
    fontFamily: FontFamily.medium,
    fontSize: 14,
    lineHeight: 20,
    color: HF.textMuted,
    textAlign: "center",
  },
  addressPreview: {
    fontFamily: FontFamily.semiBold,
    fontSize: 14,
    color: HF.textMain,
    textAlign: "center",
  },
});
