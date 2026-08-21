import { notFound, redirect } from "next/navigation";

import { updateSubject } from "@/lib/actions/academics";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { canEditSubject } from "@/lib/rbac";
import { PageHeader } from "@/components/ui";

import { SubjectForm } from "../../subject-form";

export default async function EditSubjectPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;

  const [subject, batches, faculty] = await Promise.all([
    prisma.subject.findUnique({ where: { id } }),
    prisma.batch.findMany({ orderBy: { startYear: "desc" } }),
    prisma.user.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ]);

  if (!subject) notFound();
  if (!canEditSubject(user, subject)) redirect(`/academics/subjects/${id}`);

  return (
    <>
      <PageHeader title="Edit subject" description={`${subject.code} · ${subject.name}`} />
      <SubjectForm action={updateSubject} batches={batches} faculty={faculty} subject={subject} />
    </>
  );
}
