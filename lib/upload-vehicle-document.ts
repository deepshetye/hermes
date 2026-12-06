import type { ConvexReactClient } from "convex/react";
import { anyApi } from "convex/server";

import type { StorageId } from "@/lib/upload-vehicle-image";

function isLocalUri(uri: string): boolean {
  return (
    uri.startsWith("file://") ||
    uri.startsWith("content://") ||
    uri.startsWith("ph://") ||
    uri.startsWith("assets-library://")
  );
}

/** Uploads a local image/PDF URI to Convex storage, or returns existing remote ID. */
export async function uploadVehicleDocument(
  convex: ConvexReactClient,
  token: string,
  localUri: string | null,
  existingStorageId: StorageId | null,
): Promise<StorageId | null> {
  if (!localUri) return existingStorageId;

  if (!isLocalUri(localUri)) {
    return existingStorageId;
  }

  const uploadUrl = await convex.mutation(anyApi.files.generateUploadUrl, {
    token,
  });
  const fileResponse = await fetch(localUri);
  const blob = await fileResponse.blob();
  const contentType = blob.type || "image/jpeg";
  const response = await fetch(uploadUrl, {
    method: "POST",
    headers: { "Content-Type": contentType },
    body: blob,
  });
  if (!response.ok) {
    throw new Error("Document upload failed. Please try again.");
  }
  const json = (await response.json()) as { storageId?: StorageId };
  if (!json.storageId) {
    throw new Error("Document upload failed. Please try again.");
  }
  return json.storageId;
}
