import { query } from "./_generated/server";
import { v } from "convex/values";

export const searchTrips = query({
  args: {
    from: v.optional(v.string()),
    to: v.optional(v.string()),
    dateStartMs: v.optional(v.number()),
    dateEndMs: v.optional(v.number()),
    seats: v.optional(v.number()),
  },
  returns: v.array(v.any()),
  handler: async (ctx, args) => {
    const rows = await ctx.db
      .query("carpoolListings")
      .withIndex("by_status", (q) => q.eq("status", "open"))
      .collect();

    const fromQ = args.from?.trim().toLowerCase();
    const toQ = args.to?.trim().toLowerCase();
    const seats = args.seats ?? 1;

    return rows
      .filter((row) => {
        if (fromQ && !row.fromLabel.toLowerCase().includes(fromQ)) return false;
        if (toQ && !row.toLabel.toLowerCase().includes(toQ)) return false;
        if (args.dateStartMs != null && row.departureAt < args.dateStartMs) {
          return false;
        }
        if (args.dateEndMs != null && row.departureAt > args.dateEndMs) {
          return false;
        }
        if (row.seatsAvailable < seats) return false;
        return true;
      })
      .sort((a, b) => a.departureAt - b.departureAt)
      .map((row) => ({
        id: row._id,
        from: row.fromLabel,
        to: row.toLabel,
        departureAt: new Date(row.departureAt).toISOString(),
        arrivalAt: new Date(row.arrivalAt).toISOString(),
        seatsAvailable: row.seatsAvailable,
        seatsTotal: row.seatsTotal,
        pricePerSeat: row.pricePerSeat,
        vehicleLabel: row.vehicleLabel,
        hostName: row.hostName,
        hostRating: row.hostRating,
        hostTripsCompleted: row.hostTripsCompleted,
        verified: row.verified,
      }));
  },
});
