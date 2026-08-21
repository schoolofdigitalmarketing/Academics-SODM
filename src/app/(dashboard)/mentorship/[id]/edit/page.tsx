import { notFound, redirect } from "next/navigation";

import { updateAssignment } from "@/lib/actions/mentorship";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { canEditMentorship, isAdmin } from "@/lib/rbac";
import { PageHeader } from "@/components/ui";

import { AssignmentForm } from "../../assignment-form";

export default async function EditAssignmentPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;

  const [assignment, mentors, students] = await Promise.all([
    prisma.mentorshipAssignment.findUnique({ where: { id } }),
    prisma.user.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
    prisma.student.findMany({
      select: { id: true, name: true, rollNo: true, batch: { select: { name: true } } },
      orderBy: { rollNo: "asc" },
    }),
  ]);

  if (!assignment) notFound();
  if (!canEditMentorship(user, assignment)) redirect("/mentorship");

  return (
    <>
      <PageHeader title="Edit mentorship" />
      <AssignmentForm
        action={updateAssignment}
        mentors={mentors}
        students={students}
        currentUserId={user.id}
        canAssignOthers={isAdmin(user)}
        assignment={assignment}
      />
    </>
  );
}
