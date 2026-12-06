import { action } from "./_generated/server";
import { v } from "convex/values";

type MapboxFeature = {
  id: string;
  place_name: string;
  text: string;
  center: [number, number];
};

export const autocomplete = action({
  args: {
    query: v.string(),
    proximityLatitude: v.optional(v.number()),
    proximityLongitude: v.optional(v.number()),
  },
  returns: v.array(
    v.object({
      id: v.string(),
      title: v.string(),
      subtitle: v.string(),
      latitude: v.number(),
      longitude: v.number(),
    }),
  ),
  handler: async (_ctx, args) => {
    const token = process.env.MAPBOX_ACCESS_TOKEN;
    if (!token) {
      throw new Error(
        "Place search is not configured. Set MAPBOX_ACCESS_TOKEN in Convex.",
      );
    }

    const q = args.query.trim();
    if (q.length < 2) return [];

    const params = new URLSearchParams({
      access_token: token,
      autocomplete: "true",
      country: "in",
      limit: "8",
      language: "en",
      types: "address,poi,place,locality,neighborhood",
    });

    if (
      args.proximityLatitude != null &&
      args.proximityLongitude != null
    ) {
      params.set(
        "proximity",
        `${args.proximityLongitude},${args.proximityLatitude}`,
      );
    }

    const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(q)}.json?${params}`;
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error("Place search failed. Please try again.");
    }

    const data = (await response.json()) as { features?: MapboxFeature[] };
    return (data.features ?? []).map((feature) => ({
      id: feature.id,
      title: feature.text,
      subtitle: feature.place_name,
      latitude: feature.center[1],
      longitude: feature.center[0],
    }));
  },
});
