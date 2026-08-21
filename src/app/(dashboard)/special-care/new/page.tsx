import { redirect } from "next/navigation";

import { createCareRecord } from "@/lib/actions/specialCare";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { canAccessSpecialCare } from "@/lib/rbac";
import { PageHeader } from "@/components/ui";

import { CareForm } from "../care-form";

export default async function NewCareRecordPage() {
  const user = await requireUser();
  if (!canAccessSpecialCare(user)) redirect("/dashboard?denied=special-care");

  const students = await prisma.student.findMany({
    where: { status: "ACTIVE" },
    select: { id: true, name: true, rollNo: true, batch: { select: { name: true } } },
    orderBy: { rollNo: "asc" },
  });

  return (
    <>
      <PageHeader
        title="Flag a student"
        description="Record a concern so the department can follow it through."
      />
      <CareForm action={createCareRecord} students={students} />
    </>
  );
}
