import type { ConvexReactClient } from "convex/react";
import { anyApi } from "convex/server";

export type StorageId = string;

function isLocalImageUri(uri: string): boolean {
  return (
    uri.startsWith("file://") ||
    uri.startsWith("content://") ||
    uri.startsWith("ph://") ||
    uri.startsWith("assets-library://")
  );
}

async function uploadBlob(
  uploadUrl: string,
  blob: Blob,
  contentType: string,
): Promise<StorageId> {
  const response = await fetch(uploadUrl, {
    method: "POST",
    headers: { "Content-Type": contentType },
    body: blob,
  });
  if (!response.ok) {
    throw new Error("Image upload failed. Please try again.");
  }
  const json = (await response.json()) as { storageId?: StorageId };
  if (!json.storageId) {
    throw new Error("Image upload failed. Please try again.");
  }
  return json.storageId;
}

async function uploadLocalUri(
  convex: ConvexReactClient,
  token: string,
  localUri: string,
): Promise<StorageId> {
  const uploadUrl = await convex.mutation(anyApi.files.generateUploadUrl, {
    token,
  });
  const fileResponse = await fetch(localUri);
  const blob = await fileResponse.blob();
  const contentType = blob.type || "image/jpeg";
  return uploadBlob(uploadUrl, blob, contentType);
}

/**
 * Uploads local photo slots to Convex storage. Reuses existing storage IDs for
 * remote URLs that were already uploaded.
 */
export async function uploadVehiclePhotoSlots(
  convex: ConvexReactClient,
  token: string,
  photos: (string | null)[],
  existingStorageIds: (StorageId | null)[],
): Promise<StorageId[]> {
  const storageIds: StorageId[] = [];

  for (let i = 0; i < photos.length; i++) {
    const uri = photos[i];
    if (!uri) continue;

    if (isLocalImageUri(uri)) {
      const id = await uploadLocalUri(convex, token, uri);
      storageIds.push(id);
      continue;
    }

    const existing = existingStorageIds[i];
    if (existing) {
      storageIds.push(existing);
    }
  }

  return storageIds;
}
