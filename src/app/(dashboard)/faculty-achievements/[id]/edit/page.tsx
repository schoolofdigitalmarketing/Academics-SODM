import { notFound, redirect } from "next/navigation";

import { updateFacultyAchievement } from "@/lib/actions/facultyAchievements";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isAdmin } from "@/lib/rbac";
import { PageHeader } from "@/components/ui";

import { FacultyAchievementForm } from "../../faculty-achievement-form";

export default async function EditFacultyAchievementPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;

  const [achievement, faculty] = await Promise.all([
    prisma.facultyAchievement.findUnique({ where: { id } }),
    prisma.user.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ]);

  if (!achievement) notFound();
  if (!isAdmin(user) && achievement.userId !== user.id) redirect(`/faculty-achievements/${id}`);

  return (
    <>
      <PageHeader title="Edit faculty achievement" description={achievement.title} />
      <FacultyAchievementForm
        action={updateFacultyAchievement}
        faculty={faculty}
        currentUserId={user.id}
        canRecordForOthers={isAdmin(user)}
        achievement={achievement}
      />
    </>
  );
}
