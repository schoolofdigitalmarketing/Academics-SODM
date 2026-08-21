"use server";

import { revalidatePath } from "next/cache";

import { deleteAttachment, saveAttachment } from "@/lib/attachments";
import { requireUser } from "@/lib/auth";
import { runAction, type ActionState } from "@/lib/forms";

export async function uploadAttachment(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction(async () => {
    const user = await requireUser();
    const file = formData.get("file");
    const entityType = String(formData.get("entityType"));
    const entityId = String(formData.get("entityId"));

    if (!(file instanceof File)) throw new Error("No file was selected.");

    await saveAttachment(user, entityType, entityId, file);
    revalidatePath(String(formData.get("returnTo") || "/dashboard"));
  });
}

export async function removeAttachment(formData: FormData) {
  const user = await requireUser();
  await deleteAttachment(user, String(formData.get("id")));
  revalidatePath(String(formData.get("returnTo") || "/dashboard"));
}
