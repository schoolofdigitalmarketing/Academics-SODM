import { notFound } from "next/navigation";

import { updateStudent } from "@/lib/actions/students";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/ui";

import { StudentForm } from "../../student-form";

export default async function EditStudentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [student, batches] = await Promise.all([
    prisma.student.findUnique({ where: { id } }),
    prisma.batch.findMany({ orderBy: { startYear: "desc" } }),
  ]);
  if (!student) notFound();

  return (
    <>
      <PageHeader title="Edit student" description={`${student.rollNo} · ${student.name}`} />
      <StudentForm action={updateStudent} batches={batches} student={student} />
    </>
  );
}
