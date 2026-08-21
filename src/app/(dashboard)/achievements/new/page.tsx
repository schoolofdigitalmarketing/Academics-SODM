import { createAchievement } from "@/lib/actions/achievements";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/ui";

import { AchievementForm } from "../achievement-form";

export default async function NewAchievementPage({
  searchParams,
}: {
  searchParams: Promise<{ eventId?: string }>;
}) {
  await requireUser();
  const { eventId } = await searchParams;

  const [students, events] = await Promise.all([
    prisma.student.findMany({
      where: { status: "ACTIVE" },
      select: { id: true, name: true, rollNo: true, batch: { select: { name: true } } },
      orderBy: { rollNo: "asc" },
    }),
    prisma.event.findMany({ select: { id: true, name: true }, orderBy: { startDate: "desc" } }),
  ]);

  return (
    <>
      <PageHeader
        title="Record achievement"
        description="Log a student's participation, win or certificate."
      />
      <AchievementForm
        action={createAchievement}
        students={students}
        events={events}
        defaultEventId={eventId}
      />
    </>
  );
}
