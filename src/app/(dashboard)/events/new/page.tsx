import { createEvent } from "@/lib/actions/events";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/ui";

import { EventForm } from "../event-form";

export default async function NewEventPage() {
  await requireUser();
  const faculty = await prisma.user.findMany({
    where: { isActive: true },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });

  return (
    <>
      <PageHeader title="Add event" description="Record a departmental or campus event." />
      <EventForm action={createEvent} faculty={faculty} />
    </>
  );
}
