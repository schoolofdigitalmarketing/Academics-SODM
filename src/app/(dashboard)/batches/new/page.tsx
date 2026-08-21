import { createBatch } from "@/lib/actions/batches";
import { PageHeader } from "@/components/ui";

import { BatchForm } from "../batch-form";

export default function NewBatchPage() {
  return (
    <>
      <PageHeader title="Add batch" description="Create a new student cohort." />
      <BatchForm action={createBatch} />
    </>
  );
}
