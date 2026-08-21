import Link from "next/link";
import { redirect } from "next/navigation";

import { requireUser } from "@/lib/auth";
import { CARE_STATUS_TONE, SEVERITY_TONE, formatDate, humanize } from "@/lib/format";
import { canAccessSpecialCare } from "@/lib/rbac";
import { listCareRecords } from "@/lib/specialCare";
import { Badge, Card, EmptyState, LinkButton, PageHeader, Table, Td } from "@/components/ui";

export default async function SpecialCarePage() {
  const user = await requireUser();
  // Not notFound() — a plain faculty member should simply land back on their
  // dashboard rather than learn anything about what lives at this URL.
  if (!canAccessSpecialCare(user)) redirect("/dashboard?denied=special-care");

  const records = await listCareRecords(user);

  return (
    <>
      <PageHeader
        title="Student special care & needs"
        description="Restricted — visible only to the HOD and staff granted access."
        action={<LinkButton href="/special-care/new">Flag a student</LinkButton>}
      />

      <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
        These records hold sensitive personal information. Share what is here only with people who
        need it to support the student.
      </div>

      <Card>
        {records.length === 0 ? (
          <EmptyState
            message="No students flagged."
            action={<LinkButton href="/special-care/new">Flag a student</LinkButton>}
          />
        ) : (
          <Table head={["Student", "Batch", "Category", "Severity", "Follow-ups", "Flagged", "Status"]}>
            {records.map((record) => (
              <tr key={record.id}>
                <Td className="font-medium text-slate-900">
                  <Link href={`/special-care/${record.id}`} className="hover:text-brand-600 hover:underline">
                    {record.student.name}
                  </Link>
                  <span className="block font-mono text-xs font-normal text-slate-500">
                    {record.student.rollNo}
                  </span>
                </Td>
                <Td>{record.student.batch.name}</Td>
                <Td>{humanize(record.category)}</Td>
                <Td>
                  <Badge tone={SEVERITY_TONE[record.severity]}>{humanize(record.severity)}</Badge>
                </Td>
                <Td>{record._count.followUps}</Td>
                <Td className="whitespace-nowrap text-slate-500">
                  {formatDate(record.flaggedDate)}
                  <span className="block text-xs">by {record.flaggedBy.name}</span>
                </Td>
                <Td>
                  <Badge tone={CARE_STATUS_TONE[record.status]}>{humanize(record.status)}</Badge>
                </Td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
    </>
  );
}
