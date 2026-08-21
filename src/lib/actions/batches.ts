"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { requireAdmin, requireUser } from "@/lib/auth";
import { optionalText, parseForm, runAction, type ActionState } from "@/lib/forms";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  name: z.string().trim().min(2, "Give the batch a name."),
  program: z.string().trim().min(2, "Enter the programme."),
  startYear: z.coerce.number().int().min(1980).max(2100),
  endYear: z.coerce.number().int().min(1980).max(2100),
  isActive: optionalText,
});

function toData(input: z.infer<typeof schema>) {
  return {
    name: input.name,
    program: input.program,
    startYear: input.startYear,
    endYear: input.endYear,
    isActive: input.isActive === "on",
  };
}

export async function createBatch(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = parseForm(schema, formData);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  if (parsed.data.endYear < parsed.data.startYear) {
    return { error: "The end year cannot be before the start year." };
  }

  const state = await runAction(async () => {
    await requireUser();
    await prisma.batch.create({ data: toData(parsed.data) });
    revalidatePath("/batches");
  });

  if (state.ok) redirect("/batches");
  return state;
}

export async function updateBatch(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const id = String(formData.get("id"));
  const parsed = parseForm(schema, formData);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  if (parsed.data.endYear < parsed.data.startYear) {
    return { error: "The end year cannot be before the start year." };
  }

  const state = await runAction(async () => {
    await requireUser();
    await prisma.batch.update({ where: { id }, data: toData(parsed.data) });
    revalidatePath("/batches");
  });

  if (state.ok) redirect("/batches");
  return state;
}

export async function deleteBatch(formData: FormData) {
  await requireAdmin(); // deleting a batch would orphan its roster
  const id = String(formData.get("id"));

  const students = await prisma.student.count({ where: { batchId: id } });
  if (students > 0) {
    redirect(`/batches?error=${encodeURIComponent("Move or remove its students before deleting a batch.")}`);
  }

  await prisma.batch.delete({ where: { id } });
  revalidatePath("/batches");
}
