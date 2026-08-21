import { createFacultyAchievement } from "@/lib/actions/facultyAchievements";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isAdmin } from "@/lib/rbac";
import { PageHeader } from "@/components/ui";

import { FacultyAchievementForm } from "../faculty-achievement-form";

export default async function NewFacultyAchievementPage() {
  const user = await requireUser();
  const faculty = await prisma.user.findMany({
    where: { isActive: true },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });

  return (
    <>
      <PageHeader title="Add faculty achievement" />
      <FacultyAchievementForm
        action={createFacultyAchievement}
        faculty={faculty}
        currentUserId={user.id}
        canRecordForOthers={isAdmin(user)}
      />
    </>
  );
}
