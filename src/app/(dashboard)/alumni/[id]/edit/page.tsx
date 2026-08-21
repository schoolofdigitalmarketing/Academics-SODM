import { notFound } from "next/navigation";

import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/ui";

import { AlumniForm } from "./alumni-form";

export default async function EditAlumniPage({ params }: { params: Promise<{ id: string }> }) {
  await requireUser();
  const { id } = await params;

  const student = await prisma.student.findUnique({
    where: { id },
    include: { batch: true, alumniProfile: true },
  });

  if (!student) notFound();

  return (
    <>
      <PageHeader
        title="Alumni details"
        description={`${student.name} · ${student.batch.name}`}
      />
      <AlumniForm studentId={student.id} profile={student.alumniProfile} />
    </>
  );
}
