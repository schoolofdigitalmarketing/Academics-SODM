import { notFound } from "next/navigation";

import { updatePlacement } from "@/lib/actions/extras";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/ui";

import { PlacementForm } from "../../placement-form";

export default async function EditPlacementPage({ params }: { params: Promise<{ id: string }> }) {
  await requireUser();
  const { id } = await params;

  const [placement, students] = await Promise.all([
    prisma.placementRecord.findUnique({ where: { id } }),
    prisma.student.findMany({
      select: { id: true, name: true, rollNo: true, batch: { select: { name: true } } },
      orderBy: { rollNo: "asc" },
    }),
  ]);

  if (!placement) notFound();

  return (
    <>
      <PageHeader title="Edit placement" description={placement.companyName} />
      <PlacementForm action={updatePlacement} students={students} placement={placement} />
    </>
  );
}
