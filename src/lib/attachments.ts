import "server-only";

import { put, del } from "@vercel/blob";

import { type SessionUser } from "@/lib/auth";
import { mirrorToDrive } from "@/lib/drive";
import { prisma } from "@/lib/prisma";
import { assert, canAccessSpecialCare, isAdmin } from "@/lib/rbac";

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

const RESTRICTED_ENTITY_TYPES = new Set(["StudentSpecialCare", "SpecialCareFollowUp"]);

/**
 * Attachments on special-care records inherit that module's restriction.
 * Blob URLs are unguessable but are treated as private regardless — downloads
 * are served through /api/files/[id], which calls this first.
 */
export function canAccessAttachment(user: SessionUser, entityType: string) {
  if (RESTRICTED_ENTITY_TYPES.has(entityType)) return canAccessSpecialCare(user);
  return true;
}

export async function listAttachments(user: SessionUser, entityType: string, entityId: string) {
  if (!canAccessAttachment(user, entityType)) return [];
  return prisma.attachment.findMany({
    where: { entityType, entityId },
    include: { uploadedBy: { select: { name: true } } },
    orderBy: { createdAt: "desc" },
  });
}

export async function saveAttachment(
  user: SessionUser,
  entityType: string,
  entityId: string,
  file: File,
) {
  assert(canAccessAttachment(user, entityType), "You cannot attach files to that record.");
  assert(file.size > 0, "The uploaded file is empty.");
  assert(file.size <= MAX_UPLOAD_BYTES, "Files must be 10 MB or smaller.");

  const blob = await put(`${entityType}/${entityId}/${file.name}`, file, {
    access: "public",
    addRandomSuffix: true,
  });

  const attachment = await prisma.attachment.create({
    data: {
      entityType,
      entityId,
      fileName: file.name,
      blobUrl: blob.url,
      mimeType: file.type || "application/octet-stream",
      sizeBytes: file.size,
      uploadedById: user.id,
    },
  });

  // Fire-and-forget: a Drive outage must never fail the user's upload.
  void mirrorToDrive(attachment.id);

  return attachment;
}

/**
 * Removes the served copy. The Drive backup is intentionally left in place —
 * it is append-only, and clearing it is a deliberate manual Drive operation.
 */
export async function deleteAttachment(user: SessionUser, id: string) {
  const attachment = await prisma.attachment.findUnique({ where: { id } });
  assert(Boolean(attachment), "That file no longer exists.");
  assert(canAccessAttachment(user, attachment!.entityType), "You cannot remove that file.");
  assert(
    isAdmin(user) || attachment!.uploadedById === user.id,
    "Only the uploader or an admin can remove a file.",
  );

  await del(attachment!.blobUrl).catch(() => undefined);
  await prisma.attachment.delete({ where: { id } });
}
