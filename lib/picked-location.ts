export type PickedLocation = {
  label: string;
  latitude: number;
  longitude: number;
};

export type PlaceSearchHit = {
  id: string;
  title: string;
  subtitle: string;
  latitude: number;
  longitude: number;
};

export function placeHitToPicked(hit: PlaceSearchHit): PickedLocation {
  return {
    label: hit.subtitle || hit.title,
    latitude: hit.latitude,
    longitude: hit.longitude,
  };
}
