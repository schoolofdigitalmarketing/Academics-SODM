import "server-only";

import { Readable } from "node:stream";
import { auth as googleAuth, drive as driveApi } from "@googleapis/drive";

import { prisma } from "@/lib/prisma";

/**
 * Google Drive backup mirror.
 *
 * Vercel Blob holds the copy the app serves; Drive holds a durable, staff-
 * browsable second copy so records survive independently of the hosting
 * account. Mirroring is best-effort and never blocks an upload — failures are
 * recorded on the Attachment row and retried by /api/cron/drive-backup.
 */

const SCOPES = ["https://www.googleapis.com/auth/drive.file"];

/** Modules whose files must land in the restricted folder, not the general one. */
const RESTRICTED_ENTITY_TYPES = new Set(["StudentSpecialCare", "SpecialCareFollowUp"]);

const FOLDER_LABELS: Record<string, string> = {
  Event: "Events",
  StudentAchievement: "Student Achievements",
  FacultyAchievement: "Faculty Achievements",
  Student: "Students",
  MentorshipMeetingLog: "Mentorship",
  SessionPlan: "Session Plans",
  SessionDelivery: "Class Delivery",
  PlacementRecord: "Placements",
  AlumniProfile: "Alumni",
  StudentSpecialCare: "Special Care",
  SpecialCareFollowUp: "Special Care",
};

export function isDriveConfigured() {
  return Boolean(
    process.env.GOOGLE_SERVICE_ACCOUNT_KEY && process.env.GOOGLE_DRIVE_ROOT_FOLDER_ID,
  );
}

function driveClient() {
  const raw = process.env.GOOGLE_SERVICE_ACCOUNT_KEY;
  if (!raw) throw new Error("GOOGLE_SERVICE_ACCOUNT_KEY is not set");

  const credentials = JSON.parse(raw) as { client_email: string; private_key: string };
  const auth = new googleAuth.JWT({
    email: credentials.client_email,
    // Vercel env vars store newlines escaped; restore them.
    key: credentials.private_key.replace(/\\n/g, "\n"),
    scopes: SCOPES,
  });

  return driveApi({ version: "v3", auth });
}

type Drive = ReturnType<typeof driveClient>;

/** Find-or-create a subfolder, so the layout builds itself on first upload. */
async function ensureFolder(drive: Drive, name: string, parentId: string): Promise<string> {
  const escaped = name.replace(/'/g, "\\'");
  const { data } = await drive.files.list({
    q: `name='${escaped}' and '${parentId}' in parents and mimeType='application/vnd.google-apps.folder' and trashed=false`,
    fields: "files(id)",
    pageSize: 1,
  });

  const existing = data.files?.[0]?.id;
  if (existing) return existing;

  const created = await drive.files.create({
    requestBody: {
      name,
      mimeType: "application/vnd.google-apps.folder",
      parents: [parentId],
    },
    fields: "id",
  });

  if (!created.data.id) throw new Error(`Could not create Drive folder "${name}"`);
  return created.data.id;
}

/**
 * Copy one attachment to Drive under `<Module>/<Year>/`, then stamp the result
 * onto the Attachment row. Never throws — the caller is a background path.
 */
export async function mirrorToDrive(attachmentId: string): Promise<void> {
  const attachment = await prisma.attachment.findUnique({ where: { id: attachmentId } });
  if (!attachment || attachment.driveBackedUpAt) return;

  if (!isDriveConfigured()) {
    await prisma.attachment.update({
      where: { id: attachmentId },
      data: { driveError: "Drive backup is not configured on this deployment." },
    });
    return;
  }

  try {
    // Resolve the destination BEFORE anything else: a sensitive file must fail
    // loudly on a missing restricted folder rather than have that mistake
    // masked by some later credential error.
    const restricted = RESTRICTED_ENTITY_TYPES.has(attachment.entityType);
    const rootId = restricted
      ? process.env.GOOGLE_DRIVE_RESTRICTED_FOLDER_ID
      : process.env.GOOGLE_DRIVE_ROOT_FOLDER_ID;

    if (!rootId) {
      throw new Error(
        restricted
          ? "GOOGLE_DRIVE_RESTRICTED_FOLDER_ID is not set — refusing to mirror a sensitive file into the general folder."
          : "GOOGLE_DRIVE_ROOT_FOLDER_ID is not set",
      );
    }

    const drive = driveClient();
    const moduleFolder = FOLDER_LABELS[attachment.entityType] ?? attachment.entityType;
    const year = String(attachment.createdAt.getFullYear());

    const moduleFolderId = await ensureFolder(drive, moduleFolder, rootId);
    const yearFolderId = await ensureFolder(drive, year, moduleFolderId);

    const response = await fetch(attachment.blobUrl);
    if (!response.ok || !response.body) {
      throw new Error(`Could not read the stored file (HTTP ${response.status})`);
    }

    const created = await drive.files.create({
      requestBody: {
        // Prefixed so a file found in Drive alone is still traceable to a record.
        name: `${attachment.entityType}-${attachment.entityId}-${attachment.fileName}`,
        parents: [yearFolderId],
      },
      media: {
        mimeType: attachment.mimeType,
        body: Readable.fromWeb(response.body as Parameters<typeof Readable.fromWeb>[0]),
      },
      fields: "id",
    });

    await prisma.attachment.update({
      where: { id: attachmentId },
      data: {
        driveFileId: created.data.id,
        driveBackedUpAt: new Date(),
        driveError: null,
      },
    });
  } catch (error) {
    await prisma.attachment.update({
      where: { id: attachmentId },
      data: { driveError: error instanceof Error ? error.message : String(error) },
    });
  }
}

/** Retry sweep for the nightly cron: everything not yet confirmed in Drive. */
export async function retryPendingBackups(limit = 50) {
  const pending = await prisma.attachment.findMany({
    where: { driveBackedUpAt: null },
    orderBy: { createdAt: "asc" },
    take: limit,
    select: { id: true },
  });

  for (const { id } of pending) {
    await mirrorToDrive(id);
  }

  const stillFailing = await prisma.attachment.count({ where: { driveBackedUpAt: null } });
  return { attempted: pending.length, stillPending: stillFailing };
}
