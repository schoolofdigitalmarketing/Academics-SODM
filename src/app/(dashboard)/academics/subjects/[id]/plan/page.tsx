import { notFound } from "next/navigation";

import { deleteSessionPlan } from "@/lib/actions/academics";
import { requireUser } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { canEditSubject } from "@/lib/rbac";
import { DeleteButton } from "@/components/delete-button";
import { Card, EmptyState, LinkButton, PageHeader, Table, Td } from "@/components/ui";

import { SessionPlanForm } from "./session-plan-form";

export default async function SessionPlanPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;

  const subject = await prisma.subject.findUnique({
    where: { id },
    include: {
      batch: true,
      sessionPlans: { include: { delivery: true }, orderBy: { sessionNumber: "asc" } },
    },
  });

  if (!subject) notFound();
  const editable = canEditSubject(user, subject);
  const nextNumber =
    subject.sessionPlans.reduce((max, p) => Math.max(max, p.sessionNumber), 0) + 1;

  return (
    <>
      <PageHeader
        title="Session plan"
        description={`${subject.code} · ${subject.name} · ${subject.batch.name}`}
        action={
          <LinkButton href={`/academics/subjects/${subject.id}/delivery`} variant="secondary">
            Delivery record
          </LinkButton>
        }
      />

      <div className="space-y-5">
        {editable ? (
          <SessionPlanForm subjectId={subject.id} nextSessionNumber={nextNumber} />
        ) : (
          <p className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-slate-500">
            Only the faculty teaching this subject (or the HOD) can change its plan.
          </p>
        )}

        <Card>
          {subject.sessionPlans.length === 0 ? (
            <EmptyState message="No sessions planned yet." />
          ) : (
            <Table head={["#", "Topic", "Unit", "Planned date", "Delivered", ""]}>
              {subject.sessionPlans.map((plan) => (
                <tr key={plan.id}>
                  <Td className="font-mono text-xs">{plan.sessionNumber}</Td>
                  <Td className="font-medium text-slate-900">{plan.topic}</Td>
                  <Td>{plan.unit ?? "—"}</Td>
                  <Td className="whitespace-nowrap">{formatDate(plan.plannedDate)}</Td>
                  <Td>{plan.delivery ? formatDate(plan.delivery.actualDate) : "—"}</Td>
                  <Td>
                    {editable ? (
                      <div className="flex justify-end">
                        <DeleteButton
                          action={deleteSessionPlan}
                          id={plan.id}
                          label="Remove"
                          confirmMessage={`Remove session ${plan.sessionNumber} from the plan?`}
                        />
                      </div>
                    ) : null}
                  </Td>
                </tr>
              ))}
            </Table>
          )}
        </Card>
      </div>
    </>
  );
}
