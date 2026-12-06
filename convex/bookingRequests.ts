import type { Id } from "./_generated/dataModel";
import {
  mutation,
  query,
  type MutationCtx,
  type QueryCtx,
} from "./_generated/server";
import { v } from "convex/values";

import {
  buildPricingRates,
  quoteBooking,
} from "../lib/booking-pricing";
import { resolveVehicleImageUrls } from "./vehicleImages";

async function requireUserIdFromToken(
  ctx: QueryCtx | MutationCtx,
  token: string,
): Promise<Id<"users">> {
  const now = Date.now();
  const session = await ctx.db
    .query("sessions")
    .withIndex("by_token", (q) => q.eq("token", token))
    .unique();
  if (!session || session.expiresAt < now || session.revokedAt) {
    throw new Error("Session expired. Please sign in again.");
  }
  return session.userId;
}

async function hasBookingConflict(
  ctx: QueryCtx | MutationCtx,
  hostVehicleId: Id<"hostVehicles">,
  startAt: number,
  endAt: number,
): Promise<boolean> {
  const bookings = await ctx.db
    .query("hostBookings")
    .withIndex("by_vehicle", (q) => q.eq("hostVehicleId", hostVehicleId))
    .collect();
  return bookings.some((b) => startAt < b.endAt && endAt > b.startAt);
}

/** Live availability check for the booking confirmation screen. */
export const checkAvailability = query({
  args: {
    vehicleId: v.id("hostVehicles"),
    startAt: v.number(),
    endAt: v.number(),
  },
  returns: v.object({ available: v.boolean() }),
  handler: async (ctx, args) => {
    if (args.endAt <= args.startAt) return { available: false };
    const vehicle = await ctx.db.get(args.vehicleId);
    if (
      !vehicle ||
      vehicle.status !== "available" ||
      vehicle.details?.availableForBooking === false
    ) {
      return { available: false };
    }
    const conflict = await hasBookingConflict(
      ctx,
      args.vehicleId,
      args.startAt,
      args.endAt,
    );
    return { available: !conflict };
  },
});

/** Rider posts a booking request; price is recomputed server-side. */
export const requestBooking = mutation({
  args: {
    token: v.string(),
    vehicleId: v.id("hostVehicles"),
    startAt: v.number(),
    endAt: v.number(),
  },
  returns: v.object({
    tripId: v.id("riderTrips"),
    totalInr: v.number(),
  }),
  handler: async (ctx, args) => {
    const userId = await requireUserIdFromToken(ctx, args.token);

    if (args.endAt <= args.startAt) {
      throw new Error("End time must be after start time.");
    }
    if (args.startAt < Date.now() - 5 * 60_000) {
      throw new Error("Start time can't be in the past.");
    }

    const vehicle = await ctx.db.get(args.vehicleId);
    if (
      !vehicle ||
      vehicle.status !== "available" ||
      vehicle.details?.availableForBooking === false
    ) {
      throw new Error("This vehicle is not accepting bookings right now.");
    }
    if (vehicle.ownerUserId === userId) {
      throw new Error("You can't book your own vehicle.");
    }

    const conflict = await hasBookingConflict(
      ctx,
      args.vehicleId,
      args.startAt,
      args.endAt,
    );
    if (conflict) {
      throw new Error(
        "This vehicle is already booked during the selected period. Try different dates.",
      );
    }

    const existing = await ctx.db
      .query("riderTrips")
      .withIndex("by_vehicle", (q) => q.eq("hostVehicleId", args.vehicleId))
      .collect();
    const duplicate = existing.some(
      (t) =>
        t.userId === userId &&
        t.status === "requested" &&
        args.startAt < t.endAt &&
        args.endAt > t.startAt,
    );
    if (duplicate) {
      throw new Error(
        "You already have a pending request for this vehicle in that period.",
      );
    }

    const d = vehicle.details;
    const rates = buildPricingRates(d?.bookingOffers, {
      dailyRate: d?.dailyRate,
      hourlyRate: d?.hourlyRate,
      weeklyRate: d?.weeklyRate,
      monthlyRate: d?.monthlyRate,
      weekendRateDay: d?.weekendRateDay,
    });
    const quote = quoteBooking(rates, args.startAt, args.endAt);
    if (!quote) {
      throw new Error("This vehicle has no pricing configured for that duration.");
    }

    const imageUrls = await resolveVehicleImageUrls(ctx, d);
    const now = Date.now();

    const tripId = await ctx.db.insert("riderTrips", {
      userId,
      hostVehicleId: args.vehicleId,
      kind: d?.vehicleKind === "bike" ? "bike" : "rental",
      title: vehicle.title,
      vehicleName: [vehicle.title, d?.modelVariant?.trim()]
        .filter(Boolean)
        .join(" "),
      imageUrl: imageUrls[0],
      locationLabel: d?.branchAddress?.trim() || d?.branchLabel?.trim(),
      startAt: args.startAt,
      endAt: args.endAt,
      priceInr: quote.total,
      status: "requested",
      createdAt: now,
      updatedAt: now,
    });

    return { tripId, totalInr: quote.total };
  },
});

/** Rider cancels a requested/confirmed trip before it starts. */
export const cancelRequest = mutation({
  args: {
    token: v.string(),
    tripId: v.id("riderTrips"),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await requireUserIdFromToken(ctx, args.token);
    const trip = await ctx.db.get(args.tripId);
    if (!trip || trip.userId !== userId) {
      throw new Error("Trip not found.");
    }
    if (trip.status !== "requested" && trip.status !== "confirmed") {
      throw new Error("This trip can no longer be cancelled.");
    }
    if (trip.status === "confirmed" && trip.startAt <= Date.now()) {
      throw new Error("The trip has already started. Contact support.");
    }

    // Free the blocked period when the host had already accepted.
    if (trip.status === "confirmed" && trip.hostVehicleId) {
      const bookings = await ctx.db
        .query("hostBookings")
        .withIndex("by_vehicle", (q) =>
          q.eq("hostVehicleId", trip.hostVehicleId!),
        )
        .collect();
      const linked = bookings.find((b) => b.riderTripId === args.tripId);
      if (linked) await ctx.db.delete(linked._id);
    }

    await ctx.db.patch(args.tripId, {
      status: "cancelled",
      updatedAt: Date.now(),
    });
    return null;
  },
});

const requestItemValidator = v.object({
  tripId: v.id("riderTrips"),
  vehicleId: v.id("hostVehicles"),
  vehicleTitle: v.string(),
  vehicleRegistration: v.string(),
  vehicleKind: v.optional(v.union(v.literal("bike"), v.literal("car"))),
  riderName: v.string(),
  riderPhone: v.string(),
  startAt: v.number(),
  endAt: v.number(),
  priceInr: v.number(),
  createdAt: v.number(),
  hasConflict: v.boolean(),
});

/** Pending booking requests across all of the host's vehicles. */
export const listRequests = query({
  args: { token: v.string() },
  returns: v.array(requestItemValidator),
  handler: async (ctx, args) => {
    try {
      const userId = await requireUserIdFromToken(ctx, args.token);
      const vehicles = await ctx.db
        .query("hostVehicles")
        .withIndex("by_owner", (q) => q.eq("ownerUserId", userId))
        .collect();

      const out = [];
      for (const vehicle of vehicles) {
        const trips = await ctx.db
          .query("riderTrips")
          .withIndex("by_vehicle", (q) => q.eq("hostVehicleId", vehicle._id))
          .collect();

        for (const trip of trips) {
          if (trip.status !== "requested") continue;
          const rider = await ctx.db.get(trip.userId);
          if (!rider) continue;
          const conflict = await hasBookingConflict(
            ctx,
            vehicle._id,
            trip.startAt,
            trip.endAt,
          );
          out.push({
            tripId: trip._id,
            vehicleId: vehicle._id,
            vehicleTitle: vehicle.title,
            vehicleRegistration: vehicle.registration,
            vehicleKind: vehicle.details?.vehicleKind,
            riderName: `${rider.firstName} ${rider.lastName}`.trim() || "Rider",
            riderPhone: rider.phone,
            startAt: trip.startAt,
            endAt: trip.endAt,
            priceInr: trip.priceInr,
            createdAt: trip.createdAt,
            hasConflict: conflict,
          });
        }
      }

      out.sort((a, b) => b.createdAt - a.createdAt);
      return out;
    } catch {
      return [];
    }
  },
});

/** Host accepts or declines a pending request. Accepting blocks the period. */
export const respondToRequest = mutation({
  args: {
    token: v.string(),
    tripId: v.id("riderTrips"),
    action: v.union(v.literal("accept"), v.literal("decline")),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await requireUserIdFromToken(ctx, args.token);
    const trip = await ctx.db.get(args.tripId);
    if (!trip || !trip.hostVehicleId) {
      throw new Error("Request not found.");
    }
    const vehicle = await ctx.db.get(trip.hostVehicleId);
    if (!vehicle || vehicle.ownerUserId !== userId) {
      throw new Error("Request not found.");
    }
    if (trip.status !== "requested") {
      throw new Error("This request has already been handled.");
    }

    const now = Date.now();

    if (args.action === "decline") {
      await ctx.db.patch(args.tripId, {
        status: "cancelled",
        updatedAt: now,
      });
      return null;
    }

    const conflict = await hasBookingConflict(
      ctx,
      trip.hostVehicleId,
      trip.startAt,
      trip.endAt,
    );
    if (conflict) {
      throw new Error(
        "This period is no longer free — another booking overlaps it.",
      );
    }

    const rider = await ctx.db.get(trip.userId);
    const days = Math.max(1, Math.ceil((trip.endAt - trip.startAt) / 86_400_000));

    await ctx.db.insert("hostBookings", {
      ownerUserId: userId,
      hostVehicleId: trip.hostVehicleId,
      customerName:
        `${rider?.firstName ?? ""} ${rider?.lastName ?? ""}`.trim() || "Rider",
      customerPhone: rider?.phone ?? "—",
      startAt: trip.startAt,
      endAt: trip.endAt,
      billableDays: days,
      totalRupees: trip.priceInr,
      paidNowRupees: 0,
      source: "platform",
      riderTripId: args.tripId,
      createdAt: now,
    });

    await ctx.db.patch(args.tripId, {
      status: "confirmed",
      updatedAt: now,
    });
    return null;
  },
});
