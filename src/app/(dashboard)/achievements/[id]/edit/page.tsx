import { notFound, redirect } from "next/navigation";

import { updateAchievement } from "@/lib/actions/achievements";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { canEditRecord } from "@/lib/rbac";
import { PageHeader } from "@/components/ui";

import { AchievementForm } from "../../achievement-form";

export default async function EditAchievementPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;

  const [achievement, students, events] = await Promise.all([
    prisma.studentAchievement.findUnique({ where: { id } }),
    prisma.student.findMany({
      select: { id: true, name: true, rollNo: true, batch: { select: { name: true } } },
      orderBy: { rollNo: "asc" },
    }),
    prisma.event.findMany({ select: { id: true, name: true }, orderBy: { startDate: "desc" } }),
  ]);

  if (!achievement) notFound();
  if (!canEditRecord(user, achievement)) redirect(`/achievements/${id}`);

  return (
    <>
      <PageHeader title="Edit achievement" />
      <AchievementForm
        action={updateAchievement}
        students={students}
        events={events}
        achievement={achievement}
      />
    </>
  );
}
