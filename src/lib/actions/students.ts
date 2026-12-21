"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { requireAdmin, requireUser } from "@/lib/auth";
import { optionalInt, optionalText, parseForm, runAction, type ActionState } from "@/lib/forms";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  rollNo: z.string().trim().min(1, "Enter the roll number."),
  name: z.string().trim().min(2, "Enter the student's name."),
  email: z.string().trim().pipe(z.email("Enter a valid email.")).or(z.literal("")),
  phone: optionalText,
  batchId: z.string().min(1, "Pick a batch."),
  currentSemester: optionalInt,
  admissionYear: z.coerce.number().int().min(1980).max(2100),
  status: z.enum(["ACTIVE", "GRADUATED", "DROPPED"]),
});

function toData(input: z.infer<typeof schema>) {
  return {
    rollNo: input.rollNo,
    name: input.name,
    email: input.email === "" ? null : input.email,
    phone: input.phone,
    batchId: input.batchId,
    currentSemester: input.currentSemester,
    admissionYear: input.admissionYear,
    status: input.status,
  };
}

export async function createStudent(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = parseForm(schema, formData);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  const state = await runAction(async () => {
    await requireUser();
    await prisma.student.create({ data: toData(parsed.data) });
    revalidatePath("/students");
  });

  if (state.ok) redirect("/students");
  return state;
}

export async function updateStudent(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const id = String(formData.get("id"));
  const parsed = parseForm(schema, formData);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  const state = await runAction(async () => {
    await requireUser();
    await prisma.student.update({ where: { id }, data: toData(parsed.data) });
    revalidatePath("/students");
    revalidatePath(`/students/${id}`);
  });

  if (state.ok) redirect(`/students/${id}`);
  return state;
}

export async function deleteStudent(formData: FormData) {
  // Removing a student cascades to their achievements, mentorship history and
  // care records, so this stays with the HOD.
  await requireAdmin();
  await prisma.student.delete({ where: { id: String(formData.get("id")) } });
  revalidatePath("/students");
  redirect("/students");
}
