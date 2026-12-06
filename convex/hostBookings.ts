import type { Id } from "./_generated/dataModel";
import { mutation, query, type MutationCtx, type QueryCtx } from "./_generated/server";
import { v } from "convex/values";

function billableDaysBetween(startAt: number, endAt: number) {
  const ms = endAt - startAt;
  if (ms <= 0) return 1;
  return Math.max(1, Math.ceil(ms / 86_400_000));
}

async function assertNoBookingOverlap(
  ctx: MutationCtx,
  hostVehicleId: Id<"hostVehicles">,
  startAt: number,
  endAt: number,
  excludeId?: Id<"hostBookings">,
) {
  const existing = await ctx.db
    .query("hostBookings")
    .withIndex("by_vehicle", (q) => q.eq("hostVehicleId", hostVehicleId))
    .collect();

  for (const booking of existing) {
    if (excludeId && booking._id === excludeId) continue;
    if (startAt < booking.endAt && endAt > booking.startAt) {
      throw new Error(
        "This vehicle already has a booking during the selected period.",
      );
    }
  }
}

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

export const listMine = query({
  args: { token: v.string() },
  returns: v.array(
    v.object({
      _id: v.id("hostBookings"),
      hostVehicleId: v.id("hostVehicles"),
      vehicleTitle: v.string(),
      vehicleRegistration: v.string(),
      customerName: v.string(),
      customerPhone: v.string(),
      startAt: v.number(),
      endAt: v.number(),
      billableDays: v.number(),
      totalRupees: v.number(),
      paidNowRupees: v.number(),
      source: v.optional(
        v.union(v.literal("external"), v.literal("platform")),
      ),
      notes: v.optional(v.string()),
      createdAt: v.number(),
    }),
  ),
  handler: async (ctx, args) => {
    try {
      const userId = await requireUserIdFromToken(ctx, args.token);
      const rows = await ctx.db
        .query("hostBookings")
        .withIndex("by_owner", (q) => q.eq("ownerUserId", userId))
        .collect();
      rows.sort((a, b) => b.createdAt - a.createdAt);
      type Row = {
        _id: Id<"hostBookings">;
        hostVehicleId: Id<"hostVehicles">;
        vehicleTitle: string;
        vehicleRegistration: string;
        customerName: string;
        customerPhone: string;
        startAt: number;
        endAt: number;
        billableDays: number;
        totalRupees: number;
        paidNowRupees: number;
        createdAt: number;
      };
      const out: Row[] = [];
      for (const b of rows) {
        const vh = await ctx.db.get(b.hostVehicleId);
        if (!vh) continue;
        out.push({
          _id: b._id,
          hostVehicleId: b.hostVehicleId,
          vehicleTitle: vh.title,
          vehicleRegistration: vh.registration,
          customerName: b.customerName,
          customerPhone: b.customerPhone,
          startAt: b.startAt,
          endAt: b.endAt,
          billableDays: b.billableDays,
          totalRupees: b.totalRupees,
          paidNowRupees: b.paidNowRupees,
          source: b.source ?? "platform",
          notes: b.notes,
          createdAt: b.createdAt,
        });
      }
      return out;
    } catch {
      return [];
    }
  },
});

export const create = mutation({
  args: {
    token: v.string(),
    hostVehicleId: v.id("hostVehicles"),
    customerName: v.string(),
    customerPhone: v.string(),
    startAt: v.number(),
    endAt: v.number(),
    billableDays: v.number(),
    totalRupees: v.number(),
    paidNowRupees: v.number(),
    helmetsCount: v.optional(v.number()),
    couponCode: v.optional(v.string()),
    email: v.optional(v.string()),
    address: v.optional(v.string()),
    emergencyContactName: v.optional(v.string()),
    emergencyPhone: v.optional(v.string()),
    notes: v.optional(v.string()),
  },
  returns: v.id("hostBookings"),
  handler: async (ctx, args) => {
    const userId = await requireUserIdFromToken(ctx, args.token);
    const vehicle = await ctx.db.get(args.hostVehicleId);
    if (!vehicle || vehicle.ownerUserId !== userId) {
      throw new Error("Vehicle not found.");
    }
    const name = args.customerName.trim();
    const phone = args.customerPhone.trim();
    if (!name) throw new Error("Customer name is required.");
    if (!phone) throw new Error("Phone number is required.");
    if (args.endAt <= args.startAt) throw new Error("End time must be after start.");
    await assertNoBookingOverlap(
      ctx,
      args.hostVehicleId,
      args.startAt,
      args.endAt,
    );
    const now = Date.now();
    return await ctx.db.insert("hostBookings", {
      ownerUserId: userId,
      hostVehicleId: args.hostVehicleId,
      customerName: name,
      customerPhone: phone,
      startAt: args.startAt,
      endAt: args.endAt,
      billableDays: Math.max(1, Math.floor(args.billableDays)),
      totalRupees: Math.max(0, Math.floor(args.totalRupees)),
      paidNowRupees: Math.max(0, Math.floor(args.paidNowRupees)),
      source: "platform",
      helmetsCount: args.helmetsCount,
      couponCode: args.couponCode?.trim() || undefined,
      email: args.email?.trim() || undefined,
      address: args.address?.trim() || undefined,
      emergencyContactName: args.emergencyContactName?.trim() || undefined,
      emergencyPhone: args.emergencyPhone?.trim() || undefined,
      notes: args.notes?.trim() || undefined,
      createdAt: now,
    });
  },
});

/** Block a vehicle for an off-platform rental so the period is unavailable in-app. */
export const createBlock = mutation({
  args: {
    token: v.string(),
    hostVehicleId: v.id("hostVehicles"),
    startAt: v.number(),
    endAt: v.number(),
    customerName: v.optional(v.string()),
    notes: v.optional(v.string()),
  },
  returns: v.id("hostBookings"),
  handler: async (ctx, args) => {
    const userId = await requireUserIdFromToken(ctx, args.token);
    const vehicle = await ctx.db.get(args.hostVehicleId);
    if (!vehicle || vehicle.ownerUserId !== userId) {
      throw new Error("Vehicle not found.");
    }
    if (args.endAt <= args.startAt) {
      throw new Error("End time must be after start.");
    }
    await assertNoBookingOverlap(
      ctx,
      args.hostVehicleId,
      args.startAt,
      args.endAt,
    );

    const name = args.customerName?.trim() || "External booking";
    const days = billableDaysBetween(args.startAt, args.endAt);
    const now = Date.now();

    return await ctx.db.insert("hostBookings", {
      ownerUserId: userId,
      hostVehicleId: args.hostVehicleId,
      customerName: name,
      customerPhone: "—",
      startAt: args.startAt,
      endAt: args.endAt,
      billableDays: days,
      totalRupees: 0,
      paidNowRupees: 0,
      source: "external",
      notes: args.notes?.trim() || undefined,
      createdAt: now,
    });
  },
});
