import type { Id } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";

type VehicleImageDetails = {
  imageStorageIds?: Id<"_storage">[];
  imageUrls?: string[];
} | null | undefined;

/** Resolves stored file IDs to public URLs (falls back to legacy URL strings). */
export async function resolveVehicleImageUrls(
  ctx: QueryCtx | MutationCtx,
  details: VehicleImageDetails,
): Promise<string[]> {
  if (!details) return [];

  const ids = details.imageStorageIds ?? [];
  if (ids.length > 0) {
    const urls: string[] = [];
    for (const id of ids) {
      const url = await ctx.storage.getUrl(id);
      if (url) urls.push(url);
    }
    return urls;
  }

  return details.imageUrls ?? [];
}
