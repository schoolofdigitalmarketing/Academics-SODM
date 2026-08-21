import { notFound } from "next/navigation";

import { updateBatch } from "@/lib/actions/batches";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/ui";

import { BatchForm } from "../../batch-form";

export default async function EditBatchPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const batch = await prisma.batch.findUnique({ where: { id } });
  if (!batch) notFound();

  return (
    <>
      <PageHeader title="Edit batch" description={batch.name} />
      <BatchForm action={updateBatch} batch={batch} />
    </>
  );
}
