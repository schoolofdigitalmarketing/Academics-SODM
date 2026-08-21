import { notFound, redirect } from "next/navigation";

import { updateEvent } from "@/lib/actions/events";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { canEditRecord } from "@/lib/rbac";
import { PageHeader } from "@/components/ui";

import { EventForm } from "../../event-form";

export default async function EditEventPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;

  const [event, faculty] = await Promise.all([
    prisma.event.findUnique({ where: { id }, include: { organizers: true } }),
    prisma.user.findMany({
      where: { isActive: true },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);

  if (!event) notFound();
  if (!canEditRecord(user, event)) redirect(`/events/${id}`);

  return (
    <>
      <PageHeader title="Edit event" description={event.name} />
      <EventForm
        action={updateEvent}
        faculty={faculty}
        event={event}
        organizerIds={event.organizers.map((o) => o.userId)}
      />
    </>
  );
}
