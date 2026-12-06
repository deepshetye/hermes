import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

import { activateCoHostInvitesForPhone, purgeCoHostDataForUser } from "./coHosts";

const OTP_TTL_MS = 5 * 60 * 1000;
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

function normalizePhone(raw: string) {
  return raw.replace(/\D/g, "").slice(-10);
}

function ensureOtpCode() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export const requestOtp = mutation({
  args: { phone: v.string() },
  returns: v.object({ ok: v.boolean(), devOtp: v.optional(v.string()) }),
  handler: async (ctx, args) => {
    const phone = normalizePhone(args.phone);
    if (phone.length !== 10) {
      throw new Error("Phone number must contain 10 digits.");
    }

    const now = Date.now();
    const code = ensureOtpCode();
    await ctx.db.insert("otpCodes", {
      phone,
      code,
      expiresAt: now + OTP_TTL_MS,
      createdAt: now,
    });

    // In production, wire your SMS provider here and do not return the OTP.
    return { ok: true, devOtp: code };
  },
});

export const verifyOtp = mutation({
  args: { phone: v.string(), code: v.string() },
  returns: v.object({
    token: v.string(),
    user: v.object({
      _id: v.id("users"),
      phone: v.string(),
      firstName: v.string(),
      lastName: v.string(),
    }),
  }),
  handler: async (ctx, args) => {
    const phone = normalizePhone(args.phone);
    const code = args.code.replace(/\D/g, "");
    if (phone.length !== 10 || code.length !== 6) {
      throw new Error("Invalid phone number or OTP code.");
    }

    const now = Date.now();
    const latestOtp = await ctx.db
      .query("otpCodes")
      .withIndex("by_phone_createdAt", (q) => q.eq("phone", phone))
      .order("desc")
      .first();

    if (!latestOtp) {
      throw new Error("No OTP requested for this phone number.");
    }
    if (latestOtp.expiresAt < now) {
      throw new Error("OTP has expired. Please request a new code.");
    }
    if (latestOtp.code !== code) {
      throw new Error("Incorrect OTP code.");
    }

    let user = await ctx.db
      .query("users")
      .withIndex("by_phone", (q) => q.eq("phone", phone))
      .unique();

    if (!user) {
      const userId = await ctx.db.insert("users", {
        phone,
        firstName: "",
        lastName: "",
        createdAt: now,
        updatedAt: now,
        lastLoginAt: now,
      });
      user = await ctx.db.get(userId);
      if (!user) throw new Error("Failed to create user.");
    } else {
      await ctx.db.patch(user._id, { lastLoginAt: now, updatedAt: now });
    }

    await activateCoHostInvitesForPhone(ctx, user._id, phone);

    const token = crypto.randomUUID().replace(/-/g, "");
    await ctx.db.insert("sessions", {
      token,
      userId: user._id,
      expiresAt: now + SESSION_TTL_MS,
      createdAt: now,
    });

    return {
      token,
      user: {
        _id: user._id,
        phone: user.phone,
        firstName: user.firstName,
        lastName: user.lastName,
      },
    };
  },
});

export const updateProfile = mutation({
  args: {
    token: v.string(),
    firstName: v.string(),
    lastName: v.string(),
  },
  returns: v.object({
    ok: v.boolean(),
    user: v.object({
      _id: v.id("users"),
      phone: v.string(),
      firstName: v.string(),
      lastName: v.string(),
    }),
  }),
  handler: async (ctx, args) => {
    const now = Date.now();
    const session = await ctx.db
      .query("sessions")
      .withIndex("by_token", (q) => q.eq("token", args.token))
      .unique();

    if (!session || session.expiresAt < now || session.revokedAt) {
      throw new Error("Session expired. Please sign in again.");
    }

    const firstName = args.firstName.trim();
    const lastName = args.lastName.trim();
    if (!firstName || !lastName) {
      throw new Error("First name and last name are required.");
    }

    await ctx.db.patch(session.userId, {
      firstName,
      lastName,
      updatedAt: now,
    });
    const user = await ctx.db.get(session.userId);
    if (!user) throw new Error("User not found.");

    await activateCoHostInvitesForPhone(ctx, user._id, user.phone);

    return {
      ok: true,
      user: {
        _id: user._id,
        phone: user.phone,
        firstName: user.firstName,
        lastName: user.lastName,
      },
    };
  },
});

export const viewer = query({
  args: { token: v.string() },
  returns: v.union(
    v.null(),
    v.object({
      _id: v.id("users"),
      phone: v.string(),
      firstName: v.string(),
      lastName: v.string(),
    }),
  ),
  handler: async (ctx, args) => {
    const now = Date.now();
    const session = await ctx.db
      .query("sessions")
      .withIndex("by_token", (q) => q.eq("token", args.token))
      .unique();

    if (!session || session.expiresAt < now || session.revokedAt) {
      return null;
    }

    const user = await ctx.db.get(session.userId);
    if (!user) return null;

    return {
      _id: user._id,
      phone: user.phone,
      firstName: user.firstName,
      lastName: user.lastName,
    };
  },
});

export const signOut = mutation({
  args: { token: v.string() },
  returns: v.object({ ok: v.boolean() }),
  handler: async (ctx, args) => {
    const session = await ctx.db
      .query("sessions")
      .withIndex("by_token", (q) => q.eq("token", args.token))
      .unique();
    if (session) {
      await ctx.db.patch(session._id, { revokedAt: Date.now() });
    }
    return { ok: true };
  },
});

export const deleteAccount = mutation({
  args: { token: v.string() },
  returns: v.object({ ok: v.boolean() }),
  handler: async (ctx, args) => {
    const now = Date.now();
    const session = await ctx.db
      .query("sessions")
      .withIndex("by_token", (q) => q.eq("token", args.token))
      .unique();

    if (!session || session.expiresAt < now || session.revokedAt) {
      throw new Error("Session expired. Please sign in again.");
    }

    const userId = session.userId;
    const user = await ctx.db.get(userId);
    if (!user) {
      throw new Error("User not found.");
    }

    const vehicles = await ctx.db
      .query("hostVehicles")
      .withIndex("by_owner", (q) => q.eq("ownerUserId", userId))
      .collect();

    for (const vehicle of vehicles) {
      const bookings = await ctx.db
        .query("hostBookings")
        .withIndex("by_vehicle", (q) => q.eq("hostVehicleId", vehicle._id))
        .collect();
      const hasOngoingBooking = bookings.some(
        (booking) => booking.startAt <= now && booking.endAt > now,
      );
      if (hasOngoingBooking) {
        throw new Error(
          "Finish or cancel active host bookings before deleting your account.",
        );
      }
    }

    const riderTrips = await ctx.db
      .query("riderTrips")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();
    const hasActiveTrip = riderTrips.some(
      (trip) =>
        trip.status === "requested" ||
        trip.status === "confirmed" ||
        trip.status === "ongoing",
    );
    if (hasActiveTrip) {
      throw new Error(
        "Cancel or complete active trips before deleting your account.",
      );
    }

    const hostBookings = await ctx.db
      .query("hostBookings")
      .withIndex("by_owner", (q) => q.eq("ownerUserId", userId))
      .collect();
    for (const booking of hostBookings) {
      await ctx.db.delete(booking._id);
    }

    for (const vehicle of vehicles) {
      await ctx.db.delete(vehicle._id);
    }

    for (const trip of riderTrips) {
      await ctx.db.delete(trip._id);
    }

    const carpoolListings = await ctx.db.query("carpoolListings").collect();
    for (const listing of carpoolListings) {
      if (listing.hostUserId === userId) {
        await ctx.db.delete(listing._id);
      }
    }

    const sessions = await ctx.db
      .query("sessions")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();
    for (const row of sessions) {
      await ctx.db.delete(row._id);
    }

    const otpCodes = await ctx.db
      .query("otpCodes")
      .withIndex("by_phone", (q) => q.eq("phone", user.phone))
      .collect();
    for (const otp of otpCodes) {
      await ctx.db.delete(otp._id);
    }

    await purgeCoHostDataForUser(ctx, userId);

    await ctx.db.delete(userId);
    return { ok: true };
  },
});
