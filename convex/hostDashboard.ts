import type { Id } from "./_generated/dataModel";
import { query, type QueryCtx } from "./_generated/server";
import { v } from "convex/values";

async function requireUserIdFromToken(
  ctx: QueryCtx,
  token: string,
): Promise<Id<"users"> | null> {
  const now = Date.now();
  const session = await ctx.db
    .query("sessions")
    .withIndex("by_token", (q) => q.eq("token", token))
    .unique();
  if (!session || session.expiresAt < now || session.revokedAt) return null;
  return session.userId;
}

function startOfTodayMs() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export const getStats = query({
  args: { token: v.string() },
  returns: v.object({
    activeListings: v.number(),
    pendingRequests: v.number(),
    todayEarningsInr: v.number(),
    occupancyPct: v.number(),
  }),
  handler: async (ctx, args) => {
    const userId = await requireUserIdFromToken(ctx, args.token);
    if (!userId) {
      return {
        activeListings: 0,
        pendingRequests: 0,
        todayEarningsInr: 0,
        occupancyPct: 0,
      };
    }

    const vehicles = await ctx.db
      .query("hostVehicles")
      .withIndex("by_owner", (q) => q.eq("ownerUserId", userId))
      .collect();

    const bookings = await ctx.db
      .query("hostBookings")
      .withIndex("by_owner", (q) => q.eq("ownerUserId", userId))
      .collect();

    const activeListings = vehicles.filter(
      (v) =>
        v.status === "available" &&
        v.details?.availableForBooking !== false,
    ).length;

    const rentedCount = vehicles.filter((v) => v.status === "rented").length;
    const occupancyPct =
      vehicles.length > 0
        ? Math.round((rentedCount / vehicles.length) * 100)
        : 0;

    const todayStart = startOfTodayMs();
    const todayEarningsInr = bookings
      .filter((b) => b.createdAt >= todayStart)
      .reduce((sum, b) => sum + b.paidNowRupees, 0);

    const riderTrips = await ctx.db.query("riderTrips").collect();
    const pendingRequests = riderTrips.filter(
      (t) => t.status === "requested",
    ).length;

    return {
      activeListings,
      pendingRequests,
      todayEarningsInr,
      occupancyPct,
    };
  },
});
