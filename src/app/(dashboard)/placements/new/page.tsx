import { createPlacement } from "@/lib/actions/extras";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/ui";

import { PlacementForm } from "../placement-form";

export default async function NewPlacementPage() {
  await requireUser();
  const students = await prisma.student.findMany({
    select: { id: true, name: true, rollNo: true, batch: { select: { name: true } } },
    orderBy: { rollNo: "asc" },
  });

  return (
    <>
      <PageHeader title="Add placement" />
      <PlacementForm action={createPlacement} students={students} />
    </>
  );
}
