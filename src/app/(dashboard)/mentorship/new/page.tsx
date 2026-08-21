import { createAssignment } from "@/lib/actions/mentorship";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isAdmin } from "@/lib/rbac";
import { PageHeader } from "@/components/ui";

import { AssignmentForm } from "../assignment-form";

export default async function NewAssignmentPage() {
  const user = await requireUser();

  const [mentors, students] = await Promise.all([
    prisma.user.findMany({
      where: { isActive: true },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    prisma.student.findMany({
      where: { status: "ACTIVE" },
      select: { id: true, name: true, rollNo: true, batch: { select: { name: true } } },
      orderBy: { rollNo: "asc" },
    }),
  ]);

  return (
    <>
      <PageHeader title="Assign mentee" description="Pair a student with a faculty mentor." />
      <AssignmentForm
        action={createAssignment}
        mentors={mentors}
        students={students}
        currentUserId={user.id}
        canAssignOthers={isAdmin(user)}
      />
    </>
  );
}
