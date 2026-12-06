import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

/** Optional extended fields captured on the host “Add vehicle” form. */
export const hostVehicleDetailsValidator = v.object({
  vehicleKind: v.optional(v.union(v.literal("bike"), v.literal("car"))),
  bikeFuelType: v.optional(
    v.union(v.literal("petrol"), v.literal("electric")),
  ),
  bikeTransmission: v.optional(
    v.union(v.literal("geared"), v.literal("non_geared")),
  ),
  bikeVehicleType: v.optional(
    v.union(v.literal("scooty"), v.literal("bike")),
  ),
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
  carBodyType: v.optional(
    v.union(
      v.literal("hatchback"),
      v.literal("suv"),
      v.literal("compact_suv"),
      v.literal("coupe"),
      v.literal("sedan"),
      v.literal("muv"),
      v.literal("compact_sedan"),
    ),
  ),
  seatingCapacity: v.optional(v.number()),
  modelVariant: v.optional(v.string()),
  year: v.optional(v.number()),
  pricingMode: v.optional(
    v.union(v.literal("flat"), v.literal("slab"), v.literal("both")),
  ),
  engineCc: v.optional(v.number()),
  dailyRate: v.optional(v.number()),
  weeklyMonthlyDeals: v.optional(v.boolean()),
  weeklyRate: v.optional(v.number()),
  monthlyRate: v.optional(v.number()),
  dailyKmLimitEnabled: v.optional(v.boolean()),
  hourlyLimitKm: v.optional(v.number()),
  dailyLimitKm: v.optional(v.number()),
  weeklyLimitKm: v.optional(v.number()),
  monthlyLimitKm: v.optional(v.number()),
  extraKmRate: v.optional(v.number()),
  hourlyBookingsEnabled: v.optional(v.boolean()),
  hourlyRate: v.optional(v.number()),
  weekendRateDay: v.optional(v.number()),
  branchLabel: v.optional(v.string()),
  branchAddress: v.optional(v.string()),
  branchLatitude: v.optional(v.number()),
  branchLongitude: v.optional(v.number()),
  availableForBooking: v.optional(v.boolean()),
  maintenanceEnabled: v.optional(v.boolean()),
  maintenanceIntervalKm: v.optional(v.number()),
  currentOdometerKm: v.optional(v.number()),
  slabPackages: v.optional(
    v.array(
      v.object({
        hours: v.number(),
        price: v.number(),
        weekendPrice: v.optional(v.number()),
        includedKm: v.optional(v.number()),
      }),
    ),
  ),
  /** Host-selected booking methods and per-type rules (source of truth for new listings). */
  bookingOffers: v.optional(
    v.array(
      v.object({
        type: v.union(
          v.literal("daily"),
          v.literal("hourly"),
          v.literal("weekly"),
          v.literal("monthly"),
        ),
        min: v.optional(v.number()),
        max: v.optional(v.number()),
        unitPrice: v.optional(v.number()),
        weekendUnitPrice: v.optional(v.number()),
        unlimitedKm: v.optional(v.boolean()),
        /** Included km for this booking unit (per hour/day/week/month). */
        includedKm: v.optional(v.number()),
        extraKmRate: v.optional(v.number()),
      }),
    ),
  ),
  /** Legacy local URLs — prefer `imageStorageIds` (Convex file storage). */
  imageUrls: v.optional(v.array(v.string())),
  imageStorageIds: v.optional(v.array(v.id("_storage"))),
  /** Registration certificate (required for marketplace visibility alerts). */
  rcStorageId: v.optional(v.id("_storage")),
  /** Optional motor insurance document. */
  insuranceStorageId: v.optional(v.id("_storage")),
  draftStepIndex: v.optional(v.number()),
  draftStepId: v.optional(v.string()),
  fastagIncluded: v.optional(v.boolean()),
  deliveryAvailable: v.optional(v.boolean()),
  deliveryChargePerKm: v.optional(v.number()),
  securityDeposit: v.optional(v.number()),
  features: v.optional(v.array(v.string())),
});

export default defineSchema({
  users: defineTable({
    phone: v.string(),
    firstName: v.string(),
    lastName: v.string(),
    createdAt: v.number(),
    updatedAt: v.number(),
    lastLoginAt: v.number(),
  }).index("by_phone", ["phone"]),

  otpCodes: defineTable({
    phone: v.string(),
    code: v.string(),
    expiresAt: v.number(),
    createdAt: v.number(),
  })
    .index("by_phone", ["phone"])
    .index("by_phone_createdAt", ["phone", "createdAt"]),

  sessions: defineTable({
    token: v.string(),
    userId: v.id("users"),
    expiresAt: v.number(),
    revokedAt: v.optional(v.number()),
    createdAt: v.number(),
  })
    .index("by_token", ["token"])
    .index("by_user", ["userId"]),

  hostVehicles: defineTable({
    ownerUserId: v.id("users"),
    title: v.string(),
    registration: v.string(),
    status: v.union(
      v.literal("pending"),
      v.literal("available"),
      v.literal("rented"),
      v.literal("repair"),
    ),
    details: v.optional(hostVehicleDetailsValidator),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_owner", ["ownerUserId"])
    .index("by_status", ["status"]),

  hostBookings: defineTable({
    ownerUserId: v.id("users"),
    hostVehicleId: v.id("hostVehicles"),
    customerName: v.string(),
    customerPhone: v.string(),
    startAt: v.number(),
    endAt: v.number(),
    billableDays: v.number(),
    totalRupees: v.number(),
    paidNowRupees: v.number(),
    /** `external` = blocked by host for off-platform rental; `platform` = in-app booking. */
    source: v.optional(
      v.union(v.literal("external"), v.literal("platform")),
    ),
    /** Linked rider trip when this booking came from an in-app request. */
    riderTripId: v.optional(v.id("riderTrips")),
    helmetsCount: v.optional(v.number()),
    couponCode: v.optional(v.string()),
    email: v.optional(v.string()),
    address: v.optional(v.string()),
    emergencyContactName: v.optional(v.string()),
    emergencyPhone: v.optional(v.string()),
    notes: v.optional(v.string()),
    createdAt: v.number(),
  })
    .index("by_owner", ["ownerUserId"])
    .index("by_vehicle", ["hostVehicleId"]),

  riderTrips: defineTable({
    userId: v.id("users"),
    hostVehicleId: v.optional(v.id("hostVehicles")),
    kind: v.union(
      v.literal("rental"),
      v.literal("carpool"),
      v.literal("taxi"),
      v.literal("bike"),
    ),
    title: v.string(),
    vehicleName: v.optional(v.string()),
    imageUrl: v.optional(v.string()),
    locationLabel: v.optional(v.string()),
    startAt: v.number(),
    endAt: v.number(),
    priceInr: v.number(),
    status: v.union(
      v.literal("requested"),
      v.literal("confirmed"),
      v.literal("ongoing"),
      v.literal("completed"),
      v.literal("cancelled"),
    ),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_user_status", ["userId", "status"])
    .index("by_vehicle", ["hostVehicleId"]),

  carpoolListings: defineTable({
    hostUserId: v.id("users"),
    fromLabel: v.string(),
    toLabel: v.string(),
    departureAt: v.number(),
    arrivalAt: v.number(),
    seatsTotal: v.number(),
    seatsAvailable: v.number(),
    pricePerSeat: v.number(),
    vehicleLabel: v.string(),
    hostName: v.string(),
    hostRating: v.number(),
    hostTripsCompleted: v.number(),
    verified: v.boolean(),
    status: v.union(v.literal("open"), v.literal("full"), v.literal("cancelled")),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_status", ["status"])
    .index("by_departure", ["departureAt"]),

  hostOrganizations: defineTable({
    ownerUserId: v.id("users"),
    name: v.string(),
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index("by_owner", ["ownerUserId"]),

  /** Location / branch grouping for bulk co-host assignment at scale. */
  hostTeams: defineTable({
    orgId: v.id("hostOrganizations"),
    name: v.string(),
    locationLabel: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index("by_org", ["orgId"]),

  hostCoHostMembers: defineTable({
    orgId: v.id("hostOrganizations"),
    userId: v.optional(v.id("users")),
    phone: v.string(),
    displayName: v.optional(v.string()),
    role: v.union(v.literal("manager"), v.literal("support")),
    status: v.union(
      v.literal("active"),
      v.literal("pending"),
      v.literal("revoked"),
    ),
    parentMemberId: v.optional(v.id("hostCoHostMembers")),
    teamId: v.optional(v.id("hostTeams")),
    title: v.optional(v.string()),
    invitedByUserId: v.id("users"),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_org", ["orgId"])
    .index("by_org_phone", ["orgId", "phone"])
    .index("by_user", ["userId"])
    .index("by_parent", ["parentMemberId"])
    .index("by_phone", ["phone"]),

  hostCoHostVehicleAccess: defineTable({
    orgId: v.id("hostOrganizations"),
    memberId: v.id("hostCoHostMembers"),
    hostVehicleId: v.id("hostVehicles"),
    grantedByUserId: v.id("users"),
    createdAt: v.number(),
  })
    .index("by_member", ["memberId"])
    .index("by_vehicle", ["hostVehicleId"])
    .index("by_org", ["orgId"]),
});
