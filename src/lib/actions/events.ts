"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { requireAdmin, requireUser } from "@/lib/auth";
import {
  dateField,
  optionalDate,
  optionalText,
  parseForm,
  runAction,
  type ActionState,
} from "@/lib/forms";
import { prisma } from "@/lib/prisma";
import { assert, canEditRecord } from "@/lib/rbac";

const schema = z.object({
  name: z.string().trim().min(2, "Give the event a name."),
  type: z.enum(["DEPARTMENTAL", "CAMPUS", "EXTERNAL"]),
  category: optionalText,
  startDate: dateField,
  endDate: optionalDate,
  venue: optionalText,
  description: optionalText,
  status: z.enum(["PLANNED", "COMPLETED", "CANCELLED"]),
  externalOrganizers: optionalText,
});

/** Faculty organisers arrive as repeated `organizerIds` checkbox values. */
function organizerIds(formData: FormData) {
  return formData.getAll("organizerIds").map(String).filter(Boolean);
}

export async function createEvent(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = parseForm(schema, formData);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  let newId = "";
  const state = await runAction(async () => {
    const user = await requireUser();
    const event = await prisma.event.create({
      data: {
        ...parsed.data,
        createdById: user.id,
        organizers: { create: organizerIds(formData).map((userId) => ({ userId })) },
      },
    });
    newId = event.id;
    revalidatePath("/events");
  });

  if (state.ok) redirect(`/events/${newId}`);
  return state;
}

export async function updateEvent(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const id = String(formData.get("id"));
  const parsed = parseForm(schema, formData);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  const state = await runAction(async () => {
    const user = await requireUser();
    const existing = await prisma.event.findUnique({ where: { id } });
    assert(Boolean(existing), "That event no longer exists.");
    assert(canEditRecord(user, existing!), "You can only edit events you created.");

    await prisma.$transaction([
      prisma.eventOrganizer.deleteMany({ where: { eventId: id } }),
      prisma.event.update({
        where: { id },
        data: {
          ...parsed.data,
          organizers: { create: organizerIds(formData).map((userId) => ({ userId })) },
        },
      }),
    ]);

    revalidatePath("/events");
    revalidatePath(`/events/${id}`);
  });

  if (state.ok) redirect(`/events/${id}`);
  return state;
}

export async function deleteEvent(formData: FormData) {
  const user = await requireUser();
  const id = String(formData.get("id"));

  const existing = await prisma.event.findUnique({ where: { id } });
  assert(Boolean(existing), "That event no longer exists.");
  assert(canEditRecord(user, existing!), "You can only delete events you created.");

  await prisma.event.delete({ where: { id } });
  revalidatePath("/events");
  redirect("/events");
}

/** HOD sign-off — this is the data that feeds department reports. */
export async function setEventApproval(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id"));
  const approvalStatus = String(formData.get("approvalStatus")) as "APPROVED" | "REJECTED";

  await prisma.event.update({ where: { id }, data: { approvalStatus } });
  revalidatePath("/events");
  revalidatePath(`/events/${id}`);
}
