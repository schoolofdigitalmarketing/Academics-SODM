"use server";

import { put } from "@vercel/blob";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { requireUser } from "@/lib/auth";
import { parseForm, runAction, type ActionState } from "@/lib/forms";
import { prisma } from "@/lib/prisma";
import { assert, canManageBranding } from "@/lib/rbac";

const MAX_LOGO_BYTES = 2 * 1024 * 1024;

/**
 * PNG and JPEG only.
 *
 * Narrow on purpose: pptxgenjs measures images with `image-size`, whose ICNS,
 * JXL and HEIF parsers have published denial-of-service advisories. Those
 * formats are no use for a logo, so they are simply not accepted.
 */
const ALLOWED_LOGO_TYPES = new Set(["image/png", "image/jpeg"]);

const schema = z.object({
  directorName: z.string().trim().max(200),
  campusLabel: z.string().trim().max(200),
});

export async function saveBranding(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = parseForm(schema, formData);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  const entry = formData.get("logo");
  // Narrow once, so the rest of the action has a real File rather than a
  // FormDataEntryValue that TypeScript keeps re-widening to string.
  const file = entry instanceof File && entry.size > 0 ? entry : null;

  if (file) {
    if (!ALLOWED_LOGO_TYPES.has(file.type)) {
      return { error: "The logo must be a PNG or JPEG image." };
    }
    if (file.size > MAX_LOGO_BYTES) {
      return { error: "The logo must be 2 MB or smaller." };
    }
    if (!process.env.BLOB_READ_WRITE_TOKEN) {
      return {
        error:
          "File storage is not configured on this deployment, so the logo cannot be saved. The deck will keep using the AAFT text mark.",
      };
    }
  }

  return runAction(async () => {
    const user = await requireUser();
    assert(canManageBranding(user), "You cannot change campus branding.");

    const logo = file
      ? await put(`branding/aaft-logo-${Date.now()}`, file, {
          access: "public",
          addRandomSuffix: true,
          contentType: file.type,
        })
      : null;

    const values = {
      directorName: parsed.data.directorName || null,
      campusLabel: parsed.data.campusLabel || null,
      ...(logo && file ? { logoBlobUrl: logo.url, logoMimeType: file.type } : {}),
    };

    await prisma.brandSettings.upsert({
      where: { id: "singleton" },
      create: { id: "singleton", ...values },
      update: values,
    });

    revalidatePath("/settings/branding");
    revalidatePath("/directors-presentation");
  });
}

/** Drops the stored logo so the deck falls back to the AAFT text mark. */
export async function clearLogo(): Promise<ActionState> {
  return runAction(async () => {
    const user = await requireUser();
    assert(canManageBranding(user), "You cannot change campus branding.");
    await prisma.brandSettings.updateMany({
      where: { id: "singleton" },
      data: { logoBlobUrl: null, logoMimeType: null },
    });
    revalidatePath("/settings/branding");
    revalidatePath("/directors-presentation");
  });
}
