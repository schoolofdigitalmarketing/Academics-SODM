import { createStudent } from "@/lib/actions/students";
import { prisma } from "@/lib/prisma";
import { EmptyState, LinkButton, PageHeader, Card } from "@/components/ui";

import { StudentForm } from "../student-form";

export default async function NewStudentPage() {
  const batches = await prisma.batch.findMany({
    where: { isActive: true },
    orderBy: { startYear: "desc" },
  });

  return (
    <>
      <PageHeader title="Add student" description="Add a student to a batch roster." />
      {batches.length === 0 ? (
        <Card>
          <EmptyState
            message="There are no active batches yet — create one before adding students."
            action={<LinkButton href="/batches/new">Add batch</LinkButton>}
          />
        </Card>
      ) : (
        <StudentForm action={createStudent} batches={batches} />
      )}
    </>
  );
}
