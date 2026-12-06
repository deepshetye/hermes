import { mutation } from "./_generated/server";
import { v } from "convex/values";

/** Wipes marketplace and booking data so you can start fresh. Keeps users/sessions. */
export const clearMarketplaceData = mutation({
  args: {},
  returns: v.object({
    hostVehicles: v.number(),
    hostBookings: v.number(),
    riderTrips: v.number(),
    carpoolListings: v.number(),
  }),
  handler: async (ctx) => {
    const counts = {
      hostVehicles: 0,
      hostBookings: 0,
      riderTrips: 0,
      carpoolListings: 0,
    };

    for (const table of [
      "hostVehicles",
      "hostBookings",
      "riderTrips",
      "carpoolListings",
    ] as const) {
      const rows = await ctx.db.query(table).collect();
      for (const row of rows) {
        await ctx.db.delete(row._id);
        counts[table] += 1;
      }
    }

    return counts;
  },
});
