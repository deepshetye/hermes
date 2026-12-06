import * as Location from "expo-location";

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

/** Resolves device location to a display label, or null if unavailable. */
export async function getCurrentLocationLabel(): Promise<string | null> {
  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== "granted") return null;

  try {
    const pos = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    const rows = await Location.reverseGeocodeAsync({
      latitude: pos.coords.latitude,
      longitude: pos.coords.longitude,
    });
    const address = formatAddress(rows);
    if (address) return address;
    return `${pos.coords.latitude.toFixed(5)}, ${pos.coords.longitude.toFixed(5)}`;
  } catch {
    return null;
  }
}
