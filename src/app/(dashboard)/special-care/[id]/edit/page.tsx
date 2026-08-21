import { notFound, redirect } from "next/navigation";

import { updateCareRecord } from "@/lib/actions/specialCare";
import { requireUser } from "@/lib/auth";
import { canAccessSpecialCare } from "@/lib/rbac";
import { getCareRecord } from "@/lib/specialCare";
import { PageHeader } from "@/components/ui";

import { CareForm } from "../../care-form";

export default async function EditCareRecordPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (!canAccessSpecialCare(user)) redirect("/dashboard?denied=special-care");

  const { id } = await params;
  const record = await getCareRecord(user, id);
  if (!record) notFound();

  return (
    <>
      <PageHeader title="Edit care record" description={record.student.name} />
      <CareForm
        action={updateCareRecord}
        record={record}
        studentLabel={`${record.student.rollNo} — ${record.student.name}`}
      />
    </>
  );
}
