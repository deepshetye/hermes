import type { Id } from "./_generated/dataModel";
import { query, type QueryCtx } from "./_generated/server";
import { v } from "convex/values";

import {
  hostVehicleToMarketplaceVehicle,
  type HostStats,
  type HostVehicleDoc,
  type OwnerProfile,
} from "../lib/marketplace-vehicle";
import { resolveVehicleImageUrls } from "./vehicleImages";

async function ownerStats(
  ctx: QueryCtx,
  ownerUserId: Id<"users">,
): Promise<HostStats> {
  const bookings = await ctx.db
    .query("hostBookings")
    .withIndex("by_owner", (q) => q.eq("ownerUserId", ownerUserId))
    .collect();

  const tripsCompleted = bookings.length;
  return {
    tripsCompleted,
    acceptanceRate: tripsCompleted > 0 ? 95 : 0,
    avgResponseMinutes: tripsCompleted > 0 ? 10 : 0,
    cancellationRate: tripsCompleted > 0 ? 2 : 0,
  };
}

async function mapVehicle(
  ctx: QueryCtx,
  vehicle: HostVehicleDoc,
  options?: { userLatitude?: number; userLongitude?: number },
) {
  const owner = await ctx.db.get(vehicle.ownerUserId as Id<"users">);
  if (!owner) return null;

  const stats = await ownerStats(ctx, vehicle.ownerUserId as Id<"users">);
  const imageUrls = await resolveVehicleImageUrls(ctx, vehicle.details);
  const vehicleWithImages = {
    ...vehicle,
    details: {
      ...(vehicle.details ?? {}),
      imageUrls,
    },
  };
  return hostVehicleToMarketplaceVehicle(
    vehicleWithImages,
    {
      firstName: owner.firstName,
      lastName: owner.lastName,
    } satisfies OwnerProfile,
    stats,
    {
      userLatitude: options?.userLatitude,
      userLongitude: options?.userLongitude,
    },
  );
}

export const listAvailable = query({
  args: {
    vehicleKind: v.optional(v.union(v.literal("bike"), v.literal("car"))),
    userLatitude: v.optional(v.number()),
    userLongitude: v.optional(v.number()),
  },
  returns: v.array(v.any()),
  handler: async (ctx, args) => {
    const rows = await ctx.db
      .query("hostVehicles")
      .withIndex("by_status", (q) => q.eq("status", "available"))
      .collect();

    const listings = [];
    for (const row of rows) {
      const d = row.details;
      if (args.vehicleKind && d?.vehicleKind !== args.vehicleKind) continue;

      const mapped = await mapVehicle(ctx, row as HostVehicleDoc, {
        userLatitude: args.userLatitude,
        userLongitude: args.userLongitude,
      });
      if (mapped) listings.push(mapped);
    }

    listings.sort((a, b) => {
      if (args.userLatitude != null && args.userLongitude != null) {
        return a.distanceKm - b.distanceKm;
      }
      return a.pricePerDay - b.pricePerDay;
    });

    return listings;
  },
});

export const getById = query({
  args: {
    vehicleId: v.id("hostVehicles"),
    userLatitude: v.optional(v.number()),
    userLongitude: v.optional(v.number()),
  },
  returns: v.union(v.any(), v.null()),
  handler: async (ctx, args) => {
    const row = await ctx.db.get(args.vehicleId);
    if (!row) return null;
    return await mapVehicle(ctx, row as HostVehicleDoc, {
      userLatitude: args.userLatitude,
      userLongitude: args.userLongitude,
    });
  },
});

export const listSimilar = query({
  args: {
    vehicleId: v.id("hostVehicles"),
    limit: v.optional(v.number()),
    userLatitude: v.optional(v.number()),
    userLongitude: v.optional(v.number()),
  },
  returns: v.array(v.any()),
  handler: async (ctx, args) => {
    const source = await ctx.db.get(args.vehicleId);
    if (!source) return [];

    const sourceKind = source.details?.vehicleKind;
    const cap = args.limit ?? 6;

    const rows = await ctx.db
      .query("hostVehicles")
      .withIndex("by_status", (q) => q.eq("status", "available"))
      .collect();

    const similar = [];
    for (const row of rows) {
      if (row._id === args.vehicleId) continue;
      if (sourceKind && row.details?.vehicleKind !== sourceKind) continue;

      const mapped = await mapVehicle(ctx, row as HostVehicleDoc, {
        userLatitude: args.userLatitude,
        userLongitude: args.userLongitude,
      });
      if (mapped) similar.push(mapped);
      if (similar.length >= cap) break;
    }

    return similar;
  },
});

export const searchLocations = query({
  args: { query: v.string() },
  returns: v.array(
    v.object({
      id: v.string(),
      title: v.string(),
      subtitle: v.string(),
    }),
  ),
  handler: async (ctx, args) => {
    const q = args.query.trim().toLowerCase();
    if (!q) return [];

    const rows = await ctx.db
      .query("hostVehicles")
      .withIndex("by_status", (q) => q.eq("status", "available"))
      .collect();

    const seen = new Set<string>();
    const hits: Array<{ id: string; title: string; subtitle: string }> = [];

    for (const row of rows) {
      const address = row.details?.branchAddress?.trim();
      if (!address) continue;
      if (seen.has(address)) continue;
      if (!address.toLowerCase().includes(q)) continue;
      seen.add(address);
      hits.push({
        id: address,
        title: address.split(",")[0] ?? address,
        subtitle: address,
      });
      if (hits.length >= 20) break;
    }

    return hits;
  },
});
