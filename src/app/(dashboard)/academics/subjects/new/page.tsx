import { createSubject } from "@/lib/actions/academics";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/ui";

import { SubjectForm } from "../subject-form";

export default async function NewSubjectPage() {
  await requireUser();

  const [batches, faculty] = await Promise.all([
    prisma.batch.findMany({ orderBy: { startYear: "desc" } }),
    prisma.user.findMany({
      where: { isActive: true },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);

  return (
    <>
      <PageHeader title="Add subject" description="A subject taught to one batch in one semester." />
      <SubjectForm action={createSubject} batches={batches} faculty={faculty} />
    </>
  );
}
