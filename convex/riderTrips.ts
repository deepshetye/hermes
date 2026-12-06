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

const ACTIVE_STATUSES = new Set(["requested", "confirmed", "ongoing"]);

export const listFeed = query({
  args: { token: v.string() },
  returns: v.object({
    featured: v.union(v.any(), v.null()),
    past: v.array(v.any()),
  }),
  handler: async (ctx, args) => {
    const userId = await requireUserIdFromToken(ctx, args.token);
    if (!userId) return { featured: null, past: [] };

    const trips = await ctx.db
      .query("riderTrips")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();

    trips.sort((a, b) => b.startAt - a.startAt);

    const active = trips.find((t) => ACTIVE_STATUSES.has(t.status));
    const featured = active
      ? {
          id: active._id,
          vehicleName: active.vehicleName ?? active.title,
          vehicleKind:
            active.kind === "bike" || active.kind === "carpool"
              ? "bike"
              : "car",
          imageUrl: active.imageUrl ?? "",
          locationLabel: active.locationLabel ?? "",
          startAt: active.startAt,
          endAt: active.endAt,
          priceInr: active.priceInr,
          bookingStatus:
            active.status === "ongoing"
              ? "ONGOING"
              : active.status === "confirmed"
                ? "CONFIRMED"
                : "REQUESTED",
          vehicleIcon:
            active.kind === "bike" ? "two-wheeler" : "directions-car",
        }
      : null;

    const past = trips
      .filter((t) => t.status === "completed" || t.status === "cancelled")
      .map((t) => ({
        id: t._id,
        kind: t.kind,
        title: t.title,
        date: t.startAt,
        priceInr: t.priceInr,
        status: t.status === "completed" ? "completed" : "cancelled",
        vehicleIcon:
          t.kind === "bike" || t.kind === "carpool"
            ? "two-wheeler"
            : t.kind === "taxi"
              ? "local-taxi"
              : "directions-car",
      }));

    return { featured, past };
  },
});
