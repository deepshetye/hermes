import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import * as Location from "expo-location";
import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import {
  ActivityIndicator,
  Platform,
  StyleSheet,
  Text,
  View,
} from "react-native";
import MapView, { type Region } from "react-native-maps";

import { FontFamily } from "@/constants/fonts";
import { lightColors as c } from "@/constants/theme";

export type MapPinCoords = {
  address: string;
  latitude: number;
  longitude: number;
};

export type MapPinPickerHandle = {
  moveTo: (latitude: number, longitude: number, address?: string) => void;
};

const DEFAULT_REGION: Region = {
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
  value: MapPinCoords | null;
  onChange: (next: MapPinCoords) => void;
  mapHeight?: number;
  /** When true, map expands to fill the parent instead of a fixed height. */
  fill?: boolean;
  showAddressBar?: boolean;
};

export const MapPinPicker = forwardRef<MapPinPickerHandle, Props>(
  function MapPinPicker(
    {
      value,
      onChange,
      mapHeight = 320,
      fill = false,
      showAddressBar = true,
    },
    ref,
  ) {
    const mapRef = useRef<MapView>(null);
    const geocodeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const [region, setRegion] = useState<Region>(DEFAULT_REGION);
    const [resolving, setResolving] = useState(false);
    const [permissionDenied, setPermissionDenied] = useState(false);
    const bootstrapped = useRef(false);
    const skipNextGeocode = useRef(false);

    const resolveAddress = useCallback(
      async (latitude: number, longitude: number) => {
        setResolving(true);
        try {
          const rows = await Location.reverseGeocodeAsync({
            latitude,
            longitude,
          });
          const address = formatAddress(rows);
          onChange({
            address:
              address || `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`,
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
        if (skipNextGeocode.current) {
          skipNextGeocode.current = false;
          return;
        }
        if (geocodeTimer.current) clearTimeout(geocodeTimer.current);
        geocodeTimer.current = setTimeout(() => {
          void resolveAddress(latitude, longitude);
        }, 450);
      },
      [resolveAddress],
    );

    const moveTo = useCallback(
      (latitude: number, longitude: number, address?: string) => {
        const next: Region = {
          ...DEFAULT_REGION,
          latitude,
          longitude,
        };
        setRegion(next);
        mapRef.current?.animateToRegion(next, 350);
        if (address) {
          skipNextGeocode.current = true;
          onChange({ address, latitude, longitude });
          return;
        }
        void resolveAddress(latitude, longitude);
      },
      [onChange, resolveAddress],
    );

    useImperativeHandle(ref, () => ({ moveTo }), [moveTo]);

    useEffect(() => {
      if (bootstrapped.current) return;
      bootstrapped.current = true;

      void (async () => {
        if (value) {
          moveTo(value.latitude, value.longitude, value.address);
          return;
        }

        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== "granted") {
          setPermissionDenied(true);
          void resolveAddress(DEFAULT_REGION.latitude, DEFAULT_REGION.longitude);
          return;
        }

        try {
          const pos = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Balanced,
          });
          moveTo(pos.coords.latitude, pos.coords.longitude);
        } catch {
          void resolveAddress(DEFAULT_REGION.latitude, DEFAULT_REGION.longitude);
        }
      })();
    }, [moveTo, resolveAddress, value]);

    useEffect(
      () => () => {
        if (geocodeTimer.current) clearTimeout(geocodeTimer.current);
      },
      [],
    );

    if (Platform.OS === "web") {
      return (
        <View
          style={[
            styles.webFallback,
            fill ? styles.fill : { minHeight: mapHeight },
          ]}
        >
          <MaterialIcons name="map" size={28} color={c.text.tertiary} />
          <Text style={styles.webFallbackText}>
            Map picker runs on iOS and Android. Use search results on web.
          </Text>
          {value ? (
            <Text style={styles.addressPreview}>{value.address}</Text>
          ) : null}
        </View>
      );
    }

    return (
      <View style={[styles.wrap, fill && styles.wrapFill]}>
        <View
          style={[
            styles.mapShell,
            fill ? styles.mapShellFill : { height: mapHeight },
          ]}
        >
          <MapView
            ref={mapRef}
            style={styles.map}
            initialRegion={region}
            onRegionChangeComplete={(next) => {
              setRegion(next);
              scheduleGeocode(next.latitude, next.longitude);
            }}
            showsUserLocation={!permissionDenied}
            showsMyLocationButton={!fill}
          />
          <View style={styles.pinOverlay} pointerEvents="none">
            <MaterialIcons
              name="location-on"
              size={44}
              color={c.brand.primary}
            />
            <View style={styles.pinDot} />
          </View>
        </View>

        {showAddressBar ? (
          <View style={styles.addressBar}>
            {resolving ? (
              <ActivityIndicator size="small" color={c.brand.primary} />
            ) : (
              <MaterialIcons name="place" size={20} color={c.brand.primary} />
            )}
            <Text style={styles.addressText} numberOfLines={3}>
              {value?.address ?? "Move the map or search to set your location."}
            </Text>
          </View>
        ) : null}

        {showAddressBar && permissionDenied ? (
          <Text style={styles.permissionHint}>
            Location permission off — you can still search or pan the map.
          </Text>
        ) : null}
      </View>
    );
  },
);

const styles = StyleSheet.create({
  wrap: { gap: 10 },
  wrapFill: { flex: 1, gap: 0 },
  mapShell: {
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: c.border.default,
  },
  mapShellFill: {
    flex: 1,
    borderRadius: 0,
    borderWidth: 0,
  },
  fill: { flex: 1 },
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
    backgroundColor: c.brand.primary,
    marginTop: -8,
  },
  addressBar: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: c.border.default,
    backgroundColor: c.background.input,
  },
  addressText: {
    flex: 1,
    fontFamily: FontFamily.medium,
    fontSize: 14,
    lineHeight: 20,
    color: c.text.primary,
  },
  permissionHint: {
    fontFamily: FontFamily.medium,
    fontSize: 12,
    color: c.text.secondary,
    lineHeight: 17,
  },
  webFallback: {
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    padding: 24,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: c.border.default,
    backgroundColor: c.background.input,
  },
  webFallbackText: {
    fontFamily: FontFamily.medium,
    fontSize: 14,
    lineHeight: 20,
    color: c.text.secondary,
    textAlign: "center",
  },
  addressPreview: {
    fontFamily: FontFamily.semiBold,
    fontSize: 14,
    color: c.text.primary,
    textAlign: "center",
  },
});
