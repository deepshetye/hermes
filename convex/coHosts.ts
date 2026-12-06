import type { Doc, Id } from "./_generated/dataModel";
import {
  mutation,
  query,
  type MutationCtx,
  type QueryCtx,
} from "./_generated/server";
import { v } from "convex/values";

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

function normalizePhone(raw: string) {
  let digits = raw.replace(/\D/g, "");
  if (digits.length > 10 && digits.startsWith("91")) {
    digits = digits.slice(2);
  }
  return digits.slice(0, 10);
}

function branchKeyFromVehicle(vehicle: Doc<"hostVehicles">) {
  const d = vehicle.details;
  return (
    d?.branchLabel?.trim() ||
    d?.branchAddress?.trim() ||
    "Unassigned location"
  );
}

async function ensureOrganization(ctx: MutationCtx, ownerUserId: Id<"users">) {
  const existing = await ctx.db
    .query("hostOrganizations")
    .withIndex("by_owner", (q) => q.eq("ownerUserId", ownerUserId))
    .unique();

  if (existing) return existing;

  const owner = await ctx.db.get(ownerUserId);
  const name =
    owner?.firstName?.trim()
      ? `${owner.firstName.trim()}'s fleet`
      : "My fleet";
  const now = Date.now();
  const orgId = await ctx.db.insert("hostOrganizations", {
    ownerUserId,
    name,
    createdAt: now,
    updatedAt: now,
  });
  const org = await ctx.db.get(orgId);
  if (!org) throw new Error("Failed to create organization.");
  return org;
}

async function requireOrgOwner(
  ctx: QueryCtx | MutationCtx,
  token: string,
  orgId: Id<"hostOrganizations">,
) {
  const userId = await requireUserIdFromToken(ctx, token);
  const org = await ctx.db.get(orgId);
  if (!org || org.ownerUserId !== userId) {
    throw new Error("Only the organization owner can manage co-hosts.");
  }
  return { userId, org };
}

async function ownerVehicles(ctx: QueryCtx | MutationCtx, ownerUserId: Id<"users">) {
  return await ctx.db
    .query("hostVehicles")
    .withIndex("by_owner", (q) => q.eq("ownerUserId", ownerUserId))
    .collect();
}

async function resolveVehicleIdsForAssignment(
  ctx: QueryCtx | MutationCtx,
  ownerUserId: Id<"users">,
  vehicleIds: Id<"hostVehicles">[] | undefined,
  branchKeys: string[] | undefined,
) {
  const vehicles = await ownerVehicles(ctx, ownerUserId);
  const selected = new Set<Id<"hostVehicles">>();

  for (const id of vehicleIds ?? []) {
    const row = vehicles.find((v) => v._id === id);
    if (row) selected.add(id);
  }

  if (branchKeys?.length) {
    const keySet = new Set(branchKeys);
    for (const vehicle of vehicles) {
      if (keySet.has(branchKeyFromVehicle(vehicle))) {
        selected.add(vehicle._id);
      }
    }
  }

  return [...selected];
}

async function replaceMemberVehicleAccess(
  ctx: MutationCtx,
  orgId: Id<"hostOrganizations">,
  memberId: Id<"hostCoHostMembers">,
  vehicleIds: Id<"hostVehicles">[],
  grantedByUserId: Id<"users">,
) {
  const existing = await ctx.db
    .query("hostCoHostVehicleAccess")
    .withIndex("by_member", (q) => q.eq("memberId", memberId))
    .collect();
  for (const row of existing) {
    await ctx.db.delete(row._id);
  }

  const now = Date.now();
  for (const hostVehicleId of vehicleIds) {
    await ctx.db.insert("hostCoHostVehicleAccess", {
      orgId,
      memberId,
      hostVehicleId,
      grantedByUserId,
      createdAt: now,
    });
  }
}

async function memberVehicleCount(
  ctx: QueryCtx | MutationCtx,
  memberId: Id<"hostCoHostMembers">,
) {
  const rows = await ctx.db
    .query("hostCoHostVehicleAccess")
    .withIndex("by_member", (q) => q.eq("memberId", memberId))
    .collect();
  return rows.length;
}

async function serializeMember(
  ctx: QueryCtx,
  member: Doc<"hostCoHostMembers">,
  teamsById: Map<Id<"hostTeams">, Doc<"hostTeams">>,
  membersById: Map<Id<"hostCoHostMembers">, Doc<"hostCoHostMembers">>,
) {
  const user = member.userId ? await ctx.db.get(member.userId) : null;
  const team = member.teamId ? teamsById.get(member.teamId) : undefined;
  const parent = member.parentMemberId
    ? membersById.get(member.parentMemberId)
    : undefined;
  const vehicleCount = await memberVehicleCount(ctx, member._id);

  const displayName =
    member.displayName?.trim() ||
    (user ? `${user.firstName} ${user.lastName}`.trim() : "") ||
    undefined;

  return {
    _id: member._id,
    phone: member.phone,
    displayName,
    role: member.role,
    status: member.status,
    title: member.title,
    teamId: member.teamId,
    teamName: team?.name,
    parentMemberId: member.parentMemberId,
    parentDisplayName: parent?.displayName,
    vehicleCount,
    onPlatform: Boolean(member.userId),
    createdAt: member.createdAt,
  };
}

export const overview = query({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    const userId = await requireUserIdFromToken(ctx, args.token);
    const org = await ctx.db
      .query("hostOrganizations")
      .withIndex("by_owner", (q) => q.eq("ownerUserId", userId))
      .unique();

    if (!org) {
      const vehicles = await ownerVehicles(ctx, userId);
      const branchMap = new Map<string, { key: string; vehicleCount: number }>();
      for (const vehicle of vehicles) {
        const key = branchKeyFromVehicle(vehicle);
        const row = branchMap.get(key) ?? { key, vehicleCount: 0 };
        row.vehicleCount += 1;
        branchMap.set(key, row);
      }
      return {
        org: null,
        teams: [],
        members: [],
        branchGroups: [...branchMap.values()].sort((a, b) =>
          a.key.localeCompare(b.key),
        ),
        totalVehicles: vehicles.length,
        allVehicles: vehicles.map((v) => ({
          _id: v._id,
          title: v.title,
          registration: v.registration,
          branchKey: branchKeyFromVehicle(v),
          status: v.status,
        })),
      };
    }

    const [teams, members, vehicles] = await Promise.all([
      ctx.db
        .query("hostTeams")
        .withIndex("by_org", (q) => q.eq("orgId", org._id))
        .collect(),
      ctx.db
        .query("hostCoHostMembers")
        .withIndex("by_org", (q) => q.eq("orgId", org._id))
        .collect(),
      ownerVehicles(ctx, userId),
    ]);

    const activeMembers = members.filter((m) => m.status !== "revoked");
    const teamsById = new Map(teams.map((t) => [t._id, t]));
    const membersById = new Map(members.map((m) => [m._id, m]));

    const branchMap = new Map<string, { key: string; vehicleCount: number }>();
    for (const vehicle of vehicles) {
      const key = branchKeyFromVehicle(vehicle);
      const row = branchMap.get(key) ?? { key, vehicleCount: 0 };
      row.vehicleCount += 1;
      branchMap.set(key, row);
    }

    const serializedMembers = await Promise.all(
      activeMembers.map((m) =>
        serializeMember(ctx, m, teamsById, membersById),
      ),
    );

    return {
      org: { _id: org._id, name: org.name },
      teams: teams.map((t) => ({
        _id: t._id,
        name: t.name,
        locationLabel: t.locationLabel,
        memberCount: activeMembers.filter((m) => m.teamId === t._id).length,
      })),
      members: serializedMembers.sort((a, b) => b.createdAt - a.createdAt),
      branchGroups: [...branchMap.values()].sort((a, b) =>
        a.key.localeCompare(b.key),
      ),
      totalVehicles: vehicles.length,
      allVehicles: vehicles.map((v) => ({
        _id: v._id,
        title: v.title,
        registration: v.registration,
        branchKey: branchKeyFromVehicle(v),
        status: v.status,
      })),
    };
  },
});

export const lookupPhone = query({
  args: { token: v.string(), phone: v.string() },
  returns: v.object({
    phone: v.string(),
    found: v.boolean(),
    user: v.optional(
      v.object({
        firstName: v.string(),
        lastName: v.string(),
      }),
    ),
  }),
  handler: async (ctx, args) => {
    await requireUserIdFromToken(ctx, args.token);
    const phone = normalizePhone(args.phone);
    if (phone.length !== 10) {
      throw new Error("Enter a 10-digit phone number.");
    }

    const user = await ctx.db
      .query("users")
      .withIndex("by_phone", (q) => q.eq("phone", phone))
      .unique();

    if (!user || !user.firstName.trim()) {
      return { phone, found: false };
    }

    return {
      phone,
      found: true,
      user: {
        firstName: user.firstName,
        lastName: user.lastName,
      },
    };
  },
});

export const memberDetail = query({
  args: {
    token: v.string(),
    memberId: v.id("hostCoHostMembers"),
  },
  handler: async (ctx, args) => {
    const userId = await requireUserIdFromToken(ctx, args.token);
    const member = await ctx.db.get(args.memberId);
    if (!member || member.status === "revoked") {
      throw new Error("Co-host not found.");
    }

    const org = await ctx.db.get(member.orgId);
    if (!org || org.ownerUserId !== userId) {
      throw new Error("Co-host not found.");
    }

    const [teams, allMembers, accessRows, vehicles] = await Promise.all([
      ctx.db
        .query("hostTeams")
        .withIndex("by_org", (q) => q.eq("orgId", org._id))
        .collect(),
      ctx.db
        .query("hostCoHostMembers")
        .withIndex("by_org", (q) => q.eq("orgId", org._id))
        .collect(),
      ctx.db
        .query("hostCoHostVehicleAccess")
        .withIndex("by_member", (q) => q.eq("memberId", member._id))
        .collect(),
      ownerVehicles(ctx, userId),
    ]);

    const vehicleIds = new Set(accessRows.map((r) => r.hostVehicleId));
    const assignedVehicles = vehicles
      .filter((v) => vehicleIds.has(v._id))
      .map((v) => ({
        _id: v._id,
        title: v.title,
        registration: v.registration,
        branchKey: branchKeyFromVehicle(v),
        status: v.status,
      }));

    const teamsById = new Map(teams.map((t) => [t._id, t]));
    const membersById = new Map(allMembers.map((m) => [m._id, m]));
    const serialized = await serializeMember(
      ctx,
      member,
      teamsById,
      membersById,
    );

    const supportMembers = allMembers.filter(
      (m) =>
        m.parentMemberId === member._id &&
        m.status !== "revoked" &&
        m.role === "support",
    );

    const otherManagers = allMembers.filter(
      (m) =>
        m._id !== member._id &&
        m.status !== "revoked" &&
        m.role === "manager",
    );

    return {
      member: serialized,
      orgName: org.name,
      assignedVehicles,
      supportMembers: await Promise.all(
        supportMembers.map((m) =>
          serializeMember(ctx, m, teamsById, membersById),
        ),
      ),
      transferTargets: await Promise.all(
        otherManagers.map((m) =>
          serializeMember(ctx, m, teamsById, membersById),
        ),
      ),
      branchGroups: [...new Set(vehicles.map(branchKeyFromVehicle))].sort(),
      allVehicles: vehicles.map((v) => ({
        _id: v._id,
        title: v.title,
        registration: v.registration,
        branchKey: branchKeyFromVehicle(v),
        assigned: vehicleIds.has(v._id),
      })),
    };
  },
});

export const createTeam = mutation({
  args: {
    token: v.string(),
    name: v.string(),
    locationLabel: v.optional(v.string()),
  },
  returns: v.id("hostTeams"),
  handler: async (ctx, args) => {
    const userId = await requireUserIdFromToken(ctx, args.token);
    const org = await ensureOrganization(ctx, userId);
    const name = args.name.trim();
    if (!name) throw new Error("Team name is required.");

    const now = Date.now();
    return await ctx.db.insert("hostTeams", {
      orgId: org._id,
      name,
      locationLabel: args.locationLabel?.trim() || undefined,
      createdAt: now,
      updatedAt: now,
    });
  },
});

export const inviteCoHost = mutation({
  args: {
    token: v.string(),
    phone: v.string(),
    role: v.union(v.literal("manager"), v.literal("support")),
    title: v.optional(v.string()),
    teamId: v.optional(v.id("hostTeams")),
    parentMemberId: v.optional(v.id("hostCoHostMembers")),
    vehicleIds: v.optional(v.array(v.id("hostVehicles"))),
    branchKeys: v.optional(v.array(v.string())),
    displayName: v.optional(v.string()),
  },
  returns: v.object({
    memberId: v.id("hostCoHostMembers"),
    onPlatform: v.boolean(),
    orgName: v.string(),
  }),
  handler: async (ctx, args) => {
    const userId = await requireUserIdFromToken(ctx, args.token);
    const org = await ensureOrganization(ctx, userId);
    const phone = normalizePhone(args.phone);

    if (phone.length !== 10) {
      throw new Error("Enter a 10-digit phone number.");
    }

    const owner = await ctx.db.get(userId);
    if (owner?.phone === phone) {
      throw new Error("You cannot add yourself as a co-host.");
    }

    const existing = await ctx.db
      .query("hostCoHostMembers")
      .withIndex("by_org_phone", (q) =>
        q.eq("orgId", org._id).eq("phone", phone),
      )
      .collect();
    const active = existing.find((m) => m.status !== "revoked");
    if (active) {
      throw new Error("This phone number is already a co-host.");
    }

    if (args.role === "support" && !args.parentMemberId) {
      throw new Error("Select a manager for a supporting co-host.");
    }

    if (args.parentMemberId) {
      const parent = await ctx.db.get(args.parentMemberId);
      if (
        !parent ||
        parent.orgId !== org._id ||
        parent.role !== "manager" ||
        parent.status === "revoked"
      ) {
        throw new Error("Invalid manager for supporting co-host.");
      }
    }

    if (args.teamId) {
      const team = await ctx.db.get(args.teamId);
      if (!team || team.orgId !== org._id) {
        throw new Error("Invalid team.");
      }
    }

    const matchedUser = await ctx.db
      .query("users")
      .withIndex("by_phone", (q) => q.eq("phone", phone))
      .unique();

    const vehicleIds = await resolveVehicleIdsForAssignment(
      ctx,
      userId,
      args.vehicleIds,
      args.branchKeys,
    );

    if (vehicleIds.length === 0) {
      throw new Error("Select at least one vehicle or location to manage.");
    }

    const now = Date.now();
    const displayName =
      args.displayName?.trim() ||
      (matchedUser
        ? `${matchedUser.firstName} ${matchedUser.lastName}`.trim()
        : undefined);

    const memberId = await ctx.db.insert("hostCoHostMembers", {
      orgId: org._id,
      userId: matchedUser?._id,
      phone,
      displayName,
      role: args.role,
      status: matchedUser ? "active" : "pending",
      parentMemberId: args.parentMemberId,
      teamId: args.teamId,
      title: args.title?.trim() || undefined,
      invitedByUserId: userId,
      createdAt: now,
      updatedAt: now,
    });

    await replaceMemberVehicleAccess(
      ctx,
      org._id,
      memberId,
      vehicleIds,
      userId,
    );

    await ctx.db.patch(org._id, { updatedAt: now });

    return {
      memberId,
      onPlatform: Boolean(matchedUser),
      orgName: org.name,
    };
  },
});

export const updateMember = mutation({
  args: {
    token: v.string(),
    memberId: v.id("hostCoHostMembers"),
    title: v.optional(v.string()),
    teamId: v.optional(v.union(v.id("hostTeams"), v.null())),
    vehicleIds: v.optional(v.array(v.id("hostVehicles"))),
    branchKeys: v.optional(v.array(v.string())),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await requireUserIdFromToken(ctx, args.token);
    const member = await ctx.db.get(args.memberId);
    if (!member || member.status === "revoked") {
      throw new Error("Co-host not found.");
    }

    const { org } = await requireOrgOwner(ctx, args.token, member.orgId);

    if (args.teamId) {
      const team = await ctx.db.get(args.teamId);
      if (!team || team.orgId !== org._id) {
        throw new Error("Invalid team.");
      }
    }

    const patch: Partial<Doc<"hostCoHostMembers">> = {
      updatedAt: Date.now(),
    };
    if (args.title !== undefined) {
      patch.title = args.title.trim() || undefined;
    }
    if (args.teamId !== undefined) {
      patch.teamId = args.teamId ?? undefined;
    }

    await ctx.db.patch(args.memberId, patch);

    if (args.vehicleIds !== undefined || args.branchKeys !== undefined) {
      const vehicleIds = await resolveVehicleIdsForAssignment(
        ctx,
        org.ownerUserId,
        args.vehicleIds,
        args.branchKeys,
      );
      if (vehicleIds.length === 0) {
        throw new Error("Select at least one vehicle or location.");
      }
      await replaceMemberVehicleAccess(
        ctx,
        org._id,
        args.memberId,
        vehicleIds,
        userId,
      );
    }

    return null;
  },
});

export const transferVehicles = mutation({
  args: {
    token: v.string(),
    fromMemberId: v.id("hostCoHostMembers"),
    toMemberId: v.id("hostCoHostMembers"),
    vehicleIds: v.optional(v.array(v.id("hostVehicles"))),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await requireUserIdFromToken(ctx, args.token);
    const from = await ctx.db.get(args.fromMemberId);
    const to = await ctx.db.get(args.toMemberId);

    if (
      !from ||
      !to ||
      from.orgId !== to.orgId ||
      from.status === "revoked" ||
      to.status === "revoked"
    ) {
      throw new Error("Invalid co-host selection.");
    }

    await requireOrgOwner(ctx, args.token, from.orgId);

    const fromAccess = await ctx.db
      .query("hostCoHostVehicleAccess")
      .withIndex("by_member", (q) => q.eq("memberId", from._id))
      .collect();

    const fromVehicleIds = new Set(fromAccess.map((r) => r.hostVehicleId));
    const transferIds =
      args.vehicleIds?.filter((id) => fromVehicleIds.has(id)) ??
      [...fromVehicleIds];

    if (transferIds.length === 0) {
      throw new Error("No vehicles to transfer.");
    }

    const toAccess = await ctx.db
      .query("hostCoHostVehicleAccess")
      .withIndex("by_member", (q) => q.eq("memberId", to._id))
      .collect();
    const toVehicleIds = new Set(toAccess.map((r) => r.hostVehicleId));

    const now = Date.now();
    for (const hostVehicleId of transferIds) {
      const fromRow = fromAccess.find((r) => r.hostVehicleId === hostVehicleId);
      if (fromRow) await ctx.db.delete(fromRow._id);

      if (!toVehicleIds.has(hostVehicleId)) {
        await ctx.db.insert("hostCoHostVehicleAccess", {
          orgId: from.orgId,
          memberId: to._id,
          hostVehicleId,
          grantedByUserId: userId,
          createdAt: now,
        });
      }
    }

    await ctx.db.patch(from._id, { updatedAt: now });
    await ctx.db.patch(to._id, { updatedAt: now });
    return null;
  },
});

export const revokeMember = mutation({
  args: {
    token: v.string(),
    memberId: v.id("hostCoHostMembers"),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const member = await ctx.db.get(args.memberId);
    if (!member || member.status === "revoked") {
      throw new Error("Co-host not found.");
    }

    await requireOrgOwner(ctx, args.token, member.orgId);

    const access = await ctx.db
      .query("hostCoHostVehicleAccess")
      .withIndex("by_member", (q) => q.eq("memberId", member._id))
      .collect();
    for (const row of access) {
      await ctx.db.delete(row._id);
    }

    const children = await ctx.db
      .query("hostCoHostMembers")
      .withIndex("by_parent", (q) => q.eq("parentMemberId", member._id))
      .collect();
    for (const child of children) {
      if (child.status !== "revoked") {
        await ctx.db.patch(child._id, {
          status: "revoked",
          updatedAt: Date.now(),
        });
      }
    }

    await ctx.db.patch(member._id, {
      status: "revoked",
      updatedAt: Date.now(),
    });
    return null;
  },
});

export async function coHostVehicleIdsForUser(
  ctx: QueryCtx | MutationCtx,
  userId: Id<"users">,
) {
  const memberships = await ctx.db
    .query("hostCoHostMembers")
    .withIndex("by_user", (q) => q.eq("userId", userId))
    .collect();

  const ids = new Set<Id<"hostVehicles">>();
  for (const member of memberships) {
    if (member.status !== "active") continue;
    const access = await ctx.db
      .query("hostCoHostVehicleAccess")
      .withIndex("by_member", (q) => q.eq("memberId", member._id))
      .collect();
    for (const row of access) ids.add(row.hostVehicleId);
  }
  return ids;
}

export async function canUserAccessVehicle(
  ctx: QueryCtx | MutationCtx,
  userId: Id<"users">,
  vehicleId: Id<"hostVehicles">,
) {
  const row = await ctx.db.get(vehicleId);
  if (!row) {
    return { allowed: false, isOwner: false, isCoHost: false };
  }
  if (row.ownerUserId === userId) {
    return { allowed: true, isOwner: true, isCoHost: false };
  }

  const coHostIds = await coHostVehicleIdsForUser(ctx, userId);
  if (coHostIds.has(vehicleId)) {
    return { allowed: true, isOwner: false, isCoHost: true };
  }

  return { allowed: false, isOwner: false, isCoHost: false };
}

/** Called after sign-in to link pending invites to the signed-in user. */
export async function activateCoHostInvitesForPhone(
  ctx: MutationCtx,
  userId: Id<"users">,
  phone: string,
) {
  const normalized = normalizePhone(phone);
  const pending = await ctx.db
    .query("hostCoHostMembers")
    .withIndex("by_phone", (q) => q.eq("phone", normalized))
    .collect();

  const now = Date.now();
  for (const member of pending) {
    if (member.status === "pending") {
      await ctx.db.patch(member._id, {
        userId,
        status: "active",
        updatedAt: now,
      });
    }
  }
}

export async function purgeCoHostDataForUser(
  ctx: MutationCtx,
  userId: Id<"users">,
) {
  const org = await ctx.db
    .query("hostOrganizations")
    .withIndex("by_owner", (q) => q.eq("ownerUserId", userId))
    .unique();

  if (org) {
    const access = await ctx.db
      .query("hostCoHostVehicleAccess")
      .withIndex("by_org", (q) => q.eq("orgId", org._id))
      .collect();
    for (const row of access) await ctx.db.delete(row._id);

    const members = await ctx.db
      .query("hostCoHostMembers")
      .withIndex("by_org", (q) => q.eq("orgId", org._id))
      .collect();
    for (const row of members) await ctx.db.delete(row._id);

    const teams = await ctx.db
      .query("hostTeams")
      .withIndex("by_org", (q) => q.eq("orgId", org._id))
      .collect();
    for (const row of teams) await ctx.db.delete(row._id);

    await ctx.db.delete(org._id);
  }

  const memberships = await ctx.db
    .query("hostCoHostMembers")
    .withIndex("by_user", (q) => q.eq("userId", userId))
    .collect();
  for (const member of memberships) {
    const access = await ctx.db
      .query("hostCoHostVehicleAccess")
      .withIndex("by_member", (q) => q.eq("memberId", member._id))
      .collect();
    for (const row of access) await ctx.db.delete(row._id);
    await ctx.db.delete(member._id);
  }
}
