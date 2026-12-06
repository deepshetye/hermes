import type { Id } from "./_generated/dataModel";
import {
  mutation,
  query,
  type MutationCtx,
  type QueryCtx,
} from "./_generated/server";
import { v } from "convex/values";

import { hostVehicleDetailsValidator } from "./schema";
import { canUserAccessVehicle, coHostVehicleIdsForUser } from "./coHosts";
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

function validatePublishDetails(
  details:
    | {
        bookingOffers?: Array<{ unitPrice?: number }>;
        dailyRate?: number;
        hourlyRate?: number;
        weeklyRate?: number;
        monthlyRate?: number;
        pricingMode?: string;
        engineCc?: number;
        imageStorageIds?: Id<"_storage">[];
        branchAddress?: string;
      }
    | undefined,
) {
  const d = details;
  const offers = d?.bookingOffers;
  if (offers && offers.length > 0) {
    const hasRate =
      (d?.dailyRate != null && d.dailyRate > 0) ||
      (d?.hourlyRate != null && d.hourlyRate > 0) ||
      (d?.weeklyRate != null && d.weeklyRate > 0) ||
      (d?.monthlyRate != null && d.monthlyRate > 0) ||
      offers.some((o) => o.unitPrice != null && o.unitPrice > 0);
    if (!hasRate) {
      throw new Error(
        "Configure at least one booking type with valid pricing.",
      );
    }
  } else {
    const mode = d?.pricingMode;
    if (mode === "flat" || mode === "both") {
      const dr = d?.dailyRate;
      if (dr == null || dr <= 0) {
        throw new Error("Daily rate is required for flat pricing.");
      }
    }
    if (mode === "slab" || mode === "both") {
      const cc = d?.engineCc;
      if (cc == null || cc <= 0) {
        throw new Error("Engine CC is required for slab pricing.");
      }
    }
  }

  if (!d?.imageStorageIds?.length) {
    throw new Error("Add at least a cover photo before publishing.");
  }
  if (!d?.branchAddress?.trim()) {
    throw new Error("Set branch pickup location before publishing.");
  }
}

const listItemValidator = v.object({
  _id: v.id("hostVehicles"),
  title: v.string(),
  registration: v.string(),
  status: v.union(
    v.literal("pending"),
    v.literal("available"),
    v.literal("rented"),
    v.literal("repair"),
  ),
  createdAt: v.number(),
  updatedAt: v.number(),
  dailyRate: v.optional(v.number()),
  hourlyRate: v.optional(v.number()),
  weeklyRate: v.optional(v.number()),
  monthlyRate: v.optional(v.number()),
  vehicleKind: v.optional(v.union(v.literal("bike"), v.literal("car"))),
  modelVariant: v.optional(v.string()),
  branchAddress: v.optional(v.string()),
  branchLabel: v.optional(v.string()),
  availableForBooking: v.optional(v.boolean()),
  bikeVehicleType: v.optional(v.union(v.literal("scooty"), v.literal("bike"))),
  bikeFuelType: v.optional(
    v.union(v.literal("petrol"), v.literal("electric")),
  ),
  bikeTransmission: v.optional(
    v.union(v.literal("geared"), v.literal("non_geared")),
  ),
  engineCc: v.optional(v.number()),
  carBodyType: v.optional(v.string()),
  carFuelType: v.optional(
    v.union(
      v.literal("petrol"),
      v.literal("diesel"),
      v.literal("cng"),
      v.literal("electric"),
    ),
  ),
  carTransmission: v.optional(
    v.union(v.literal("manual"), v.literal("automatic")),
  ),
  seatingCapacity: v.optional(v.number()),
  draftStepIndex: v.optional(v.number()),
  draftStepId: v.optional(v.string()),
  imageUrls: v.optional(v.array(v.string())),
  rcUploaded: v.optional(v.boolean()),
  hasOngoingBooking: v.optional(v.boolean()),
  isCoHostManaged: v.optional(v.boolean()),
});

export const listMine = query({
  args: { token: v.string() },
  returns: v.array(listItemValidator),
  handler: async (ctx, args) => {
    try {
      const userId = await requireUserIdFromToken(ctx, args.token);
      const ownedRows = await ctx.db
        .query("hostVehicles")
        .withIndex("by_owner", (q) => q.eq("ownerUserId", userId))
        .collect();

      const coHostIds = await coHostVehicleIdsForUser(ctx, userId);
      const coHostRows = await Promise.all(
        [...coHostIds].map((id) => ctx.db.get(id)),
      );
      const managedRows = coHostRows.filter(
        (row): row is NonNullable<typeof row> =>
          row != null && row.ownerUserId !== userId,
      );

      const ownedIds = new Set(ownedRows.map((r) => r._id));
      const rows = [
        ...ownedRows.map((r) => ({ row: r, isCoHostManaged: false })),
        ...managedRows
          .filter((r) => !ownedIds.has(r._id))
          .map((r) => ({ row: r, isCoHostManaged: true })),
      ];
      rows.sort((a, b) => b.row.updatedAt - a.row.updatedAt);

      const now = Date.now();
      const ownerIds = [...new Set(rows.map(({ row }) => row.ownerUserId))];
      const allBookings = await Promise.all(
        ownerIds.map((ownerId) =>
          ctx.db
            .query("hostBookings")
            .withIndex("by_owner", (q) => q.eq("ownerUserId", ownerId))
            .collect(),
        ),
      );
      const ongoingVehicleIds = new Set(
        allBookings
          .flat()
          .filter((b) => b.startAt <= now && b.endAt > now)
          .map((b) => b.hostVehicleId),
      );

      return await Promise.all(
        rows.map(async ({ row: r, isCoHostManaged }) => {
          const d = r.details;
          const imageUrls = await resolveVehicleImageUrls(ctx, d);
          return {
            _id: r._id,
            title: r.title,
            registration: r.registration,
            status: r.status,
            createdAt: r.createdAt,
            updatedAt: r.updatedAt,
            dailyRate: d?.dailyRate,
            hourlyRate: d?.hourlyRate,
            weeklyRate: d?.weeklyRate,
            monthlyRate: d?.monthlyRate,
            vehicleKind: d?.vehicleKind,
            modelVariant: d?.modelVariant,
            branchAddress: d?.branchAddress,
            branchLabel: d?.branchLabel,
            availableForBooking: d?.availableForBooking ?? true,
            bikeVehicleType: d?.bikeVehicleType,
            bikeFuelType: d?.bikeFuelType,
            bikeTransmission: d?.bikeTransmission,
            engineCc: d?.engineCc,
            carBodyType: d?.carBodyType,
            carFuelType: d?.carFuelType,
            carTransmission: d?.carTransmission,
            seatingCapacity: d?.seatingCapacity,
            draftStepIndex: d?.draftStepIndex,
            draftStepId: d?.draftStepId,
            imageUrls: imageUrls.length > 0 ? imageUrls : undefined,
            rcUploaded: !!d?.rcStorageId,
            hasOngoingBooking: ongoingVehicleIds.has(r._id),
            isCoHostManaged,
          };
        }),
      );
    } catch {
      return [];
    }
  },
});

export const getForEdit = query({
  args: {
    token: v.string(),
    vehicleId: v.id("hostVehicles"),
  },
  returns: v.union(v.any(), v.null()),
  handler: async (ctx, args) => {
    try {
      const userId = await requireUserIdFromToken(ctx, args.token);
      const row = await ctx.db.get(args.vehicleId);
      const access = row
        ? await canUserAccessVehicle(ctx, userId, args.vehicleId)
        : null;
      if (!row || !access?.allowed) return null;

      const d = row.details;
      const imageUrls = await resolveVehicleImageUrls(ctx, d);
      const rcUrl = d?.rcStorageId
        ? await ctx.storage.getUrl(d.rcStorageId)
        : null;
      const insuranceUrl = d?.insuranceStorageId
        ? await ctx.storage.getUrl(d.insuranceStorageId)
        : null;

      const now = Date.now();
      const bookings = await ctx.db
        .query("hostBookings")
        .withIndex("by_vehicle", (q) => q.eq("hostVehicleId", row._id))
        .collect();
      const hasOngoingBooking = bookings.some(
        (b) => b.startAt <= now && b.endAt > now,
      );

      return {
        _id: row._id,
        title: row.title,
        registration: row.registration,
        status: row.status,
        hasOngoingBooking,
        isCoHostManaged: access.isCoHost,
        rcUrl,
        insuranceUrl,
        details: {
          ...d,
          imageUrls,
        },
      };
    } catch {
      return null;
    }
  },
});

export const updateListing = mutation({
  args: {
    token: v.string(),
    vehicleId: v.id("hostVehicles"),
    status: v.optional(
      v.union(
        v.literal("available"),
        v.literal("rented"),
        v.literal("repair"),
      ),
    ),
    availableForBooking: v.optional(v.boolean()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await requireUserIdFromToken(ctx, args.token);
    const row = await ctx.db.get(args.vehicleId);
    const access = row
      ? await canUserAccessVehicle(ctx, userId, args.vehicleId)
      : null;
    if (!row || !access?.allowed) {
      throw new Error("Vehicle not found.");
    }
    if (access.isCoHost && args.status != null) {
      throw new Error("Only the fleet owner can change vehicle status.");
    }
    if (row.status === "pending") {
      throw new Error("Complete setup before changing listing status.");
    }
    if (args.status == null && args.availableForBooking == null) {
      return null;
    }
    await ctx.db.patch(args.vehicleId, {
      ...(args.status != null ? { status: args.status } : {}),
      ...(args.availableForBooking != null
        ? {
            details: {
              ...(row.details ?? {}),
              availableForBooking: args.availableForBooking,
            },
          }
        : {}),
      updatedAt: Date.now(),
    });
    return null;
  },
});

export const savePending = mutation({
  args: {
    token: v.string(),
    vehicleId: v.optional(v.id("hostVehicles")),
    title: v.optional(v.string()),
    registration: v.optional(v.string()),
    details: v.optional(hostVehicleDetailsValidator),
    draftStepIndex: v.optional(v.number()),
    draftStepId: v.optional(v.string()),
  },
  returns: v.id("hostVehicles"),
  handler: async (ctx, args) => {
    const userId = await requireUserIdFromToken(ctx, args.token);
    const now = Date.now();
    const title = args.title?.trim() || "Untitled vehicle";
    const registration = args.registration?.trim().toUpperCase() || "DRAFT";

    const mergedDetails = {
      ...(args.details ?? {}),
      draftStepIndex: args.draftStepIndex,
      draftStepId: args.draftStepId,
      availableForBooking: false,
      imageUrls: undefined,
    };

    if (args.vehicleId) {
      const row = await ctx.db.get(args.vehicleId);
      if (!row || row.ownerUserId !== userId) {
        throw new Error("Vehicle not found.");
      }
      await ctx.db.patch(args.vehicleId, {
        title,
        registration,
        status: "pending",
        details: {
          ...(row.details ?? {}),
          ...mergedDetails,
        },
        updatedAt: now,
      });
      return args.vehicleId;
    }

    return await ctx.db.insert("hostVehicles", {
      ownerUserId: userId,
      title,
      registration,
      status: "pending",
      details: mergedDetails,
      createdAt: now,
      updatedAt: now,
    });
  },
});

const EDITABLE_PUBLISHED_KEYS = [
  "modelVariant",
  "branchAddress",
  "branchLabel",
  "branchLatitude",
  "branchLongitude",
  "imageStorageIds",
  "bookingOffers",
  "dailyRate",
  "hourlyRate",
  "weeklyRate",
  "monthlyRate",
  "dailyLimitKm",
  "hourlyLimitKm",
  "weeklyLimitKm",
  "monthlyLimitKm",
  "extraKmRate",
  "hourlyBookingsEnabled",
  "weekendRateDay",
  "weeklyMonthlyDeals",
  "fastagIncluded",
  "deliveryAvailable",
  "deliveryChargePerKm",
  "securityDeposit",
  "maintenanceEnabled",
  "maintenanceIntervalKm",
  "currentOdometerKm",
  "availableForBooking",
] as const;

function pickEditablePublishedDetails(
  patch: Record<string, unknown>,
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const key of EDITABLE_PUBLISHED_KEYS) {
    if (patch[key] !== undefined) out[key] = patch[key];
  }
  return out;
}

export const updatePublished = mutation({
  args: {
    token: v.string(),
    vehicleId: v.id("hostVehicles"),
    title: v.string(),
    details: hostVehicleDetailsValidator,
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await requireUserIdFromToken(ctx, args.token);
    const row = await ctx.db.get(args.vehicleId);
    if (!row || row.ownerUserId !== userId) {
      throw new Error("Vehicle not found.");
    }
    if (row.status === "pending") {
      throw new Error("Complete setup before editing this listing.");
    }

    const title = args.title.trim();
    if (!title) throw new Error("Vehicle name is required.");

    const editable = pickEditablePublishedDetails(
      args.details as Record<string, unknown>,
    );
    const imageStorageIds = editable.imageStorageIds as Id<"_storage">[] | undefined;
    if (!imageStorageIds?.length) {
      throw new Error("Add at least a cover photo.");
    }
    if (!(editable.branchAddress as string | undefined)?.trim()) {
      throw new Error("Pickup location is required.");
    }

    await ctx.db.patch(args.vehicleId, {
      title,
      status: "available",
      details: {
        ...(row.details ?? {}),
        ...editable,
        imageUrls: undefined,
        draftStepIndex: undefined,
        draftStepId: undefined,
      },
      updatedAt: Date.now(),
    });
    return null;
  },
});

export const updateDocuments = mutation({
  args: {
    token: v.string(),
    vehicleId: v.id("hostVehicles"),
    rcStorageId: v.optional(v.union(v.id("_storage"), v.null())),
    insuranceStorageId: v.optional(v.union(v.id("_storage"), v.null())),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await requireUserIdFromToken(ctx, args.token);
    const row = await ctx.db.get(args.vehicleId);
    if (!row || row.ownerUserId !== userId) {
      throw new Error("Vehicle not found.");
    }
    if (row.status === "pending") {
      throw new Error("Complete setup before uploading documents.");
    }

    const patch: {
      rcStorageId?: Id<"_storage">;
      insuranceStorageId?: Id<"_storage">;
    } = {};

    if (args.rcStorageId !== undefined) {
      patch.rcStorageId =
        args.rcStorageId === null ? undefined : args.rcStorageId;
    }
    if (args.insuranceStorageId !== undefined) {
      patch.insuranceStorageId =
        args.insuranceStorageId === null ? undefined : args.insuranceStorageId;
    }

    await ctx.db.patch(args.vehicleId, {
      details: {
        ...(row.details ?? {}),
        ...patch,
      },
      updatedAt: Date.now(),
    });
    return null;
  },
});

export const deleteVehicle = mutation({
  args: {
    token: v.string(),
    vehicleId: v.id("hostVehicles"),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await requireUserIdFromToken(ctx, args.token);
    const row = await ctx.db.get(args.vehicleId);
    if (!row || row.ownerUserId !== userId) {
      throw new Error("Vehicle not found.");
    }

    const now = Date.now();
    const bookings = await ctx.db
      .query("hostBookings")
      .withIndex("by_vehicle", (q) => q.eq("hostVehicleId", args.vehicleId))
      .collect();
    const ongoing = bookings.some(
      (b) => b.startAt <= now && b.endAt > now,
    );
    if (ongoing) {
      throw new Error("Cannot remove a vehicle while a ride is in progress.");
    }

    await ctx.db.delete(args.vehicleId);
    return null;
  },
});

export const publish = mutation({
  args: {
    token: v.string(),
    vehicleId: v.optional(v.id("hostVehicles")),
    title: v.string(),
    registration: v.string(),
    details: v.optional(hostVehicleDetailsValidator),
  },
  returns: v.id("hostVehicles"),
  handler: async (ctx, args) => {
    const userId = await requireUserIdFromToken(ctx, args.token);
    const now = Date.now();
    const title = args.title.trim();
    const registration = args.registration.trim().toUpperCase();
    if (!title) throw new Error("Vehicle name is required.");
    if (!registration) throw new Error("Registration number is required.");

    validatePublishDetails(args.details);

    const details = {
      ...(args.details ?? {}),
      availableForBooking: true,
      imageUrls: undefined,
      draftStepIndex: undefined,
      draftStepId: undefined,
    };

    if (args.vehicleId) {
      const row = await ctx.db.get(args.vehicleId);
      if (!row || row.ownerUserId !== userId) {
        throw new Error("Vehicle not found.");
      }
      await ctx.db.patch(args.vehicleId, {
        title,
        registration,
        status: "available",
        details: {
          ...(row.details ?? {}),
          ...details,
        },
        updatedAt: now,
      });
      return args.vehicleId;
    }

    return await ctx.db.insert("hostVehicles", {
      ownerUserId: userId,
      title,
      registration,
      status: "available",
      details,
      createdAt: now,
      updatedAt: now,
    });
  },
});
