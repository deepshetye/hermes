import { mutation } from "./_generated/server";
import { v } from "convex/values";

import type { Id } from "./_generated/dataModel";
import type { MutationCtx } from "./_generated/server";

async function requireUserIdFromToken(
  ctx: MutationCtx,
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

export const generateUploadUrl = mutation({
  args: { token: v.string() },
  returns: v.string(),
  handler: async (ctx, args) => {
    await requireUserIdFromToken(ctx, args.token);
    return await ctx.storage.generateUploadUrl();
  },
});
