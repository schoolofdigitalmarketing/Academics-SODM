import { notFound } from "next/navigation";

import { deleteSubject } from "@/lib/actions/academics";
import { requireUser } from "@/lib/auth";
import { DELIVERY_TONE, formatDate, humanize } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { canEditSubject, isAdmin } from "@/lib/rbac";
import { DeleteButton } from "@/components/delete-button";
import { Badge, Card, LinkButton, PageHeader, Table, Td } from "@/components/ui";

export default async function SubjectDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;

  const subject = await prisma.subject.findUnique({
    where: { id },
    include: {
      batch: true,
      faculty: { select: { name: true } },
      sessionPlans: {
        include: { delivery: true },
        orderBy: { sessionNumber: "asc" },
      },
    },
  });

  if (!subject) notFound();
  const editable = canEditSubject(user, subject);

  const planned = subject.sessionPlans.length;
  const delivered = subject.sessionPlans.filter(
    (p) => p.delivery && p.delivery.status !== "SKIPPED",
  ).length;
  const pending = subject.sessionPlans.filter((p) => !p.delivery).length;

  return (
    <>
      <PageHeader
        title={subject.name}
        description={`${subject.code} · ${subject.batch.name} · Semester ${subject.semester}`}
        action={
          <div className="flex gap-2">
            <LinkButton href={`/academics/subjects/${subject.id}/plan`} variant="secondary">
              Session plan
            </LinkButton>
            <LinkButton href={`/academics/subjects/${subject.id}/delivery`}>
              Delivery record
            </LinkButton>
            {editable ? (
              <LinkButton href={`/academics/subjects/${subject.id}/edit`} variant="secondary">
                Edit
              </LinkButton>
            ) : null}
            {isAdmin(user) ? (
              <DeleteButton
                action={deleteSubject}
                id={subject.id}
                confirmMessage={`Delete ${subject.code}? Its session plan and delivery record go too.`}
              />
            ) : null}
          </div>
        }
      />

      <div className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-4">
          {[
            { label: "Faculty", value: subject.faculty?.name ?? "Unassigned" },
            { label: "Sessions planned", value: planned },
            { label: "Delivered", value: delivered },
            { label: "Not yet logged", value: pending },
          ].map((stat) => (
            <Card key={stat.label} className="p-4">
              <p className="text-xs uppercase tracking-wide text-slate-400">{stat.label}</p>
              <p className="mt-1 text-lg font-semibold text-slate-900">{stat.value}</p>
            </Card>
          ))}
        </div>

        <Card>
          {subject.sessionPlans.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="text-sm text-slate-500">
                No sessions planned yet for this subject.
              </p>
              {editable ? (
                <div className="mt-3">
                  <LinkButton href={`/academics/subjects/${subject.id}/plan`}>
                    Build the session plan
                  </LinkButton>
                </div>
              ) : null}
            </div>
          ) : (
            <Table head={["#", "Planned topic", "Planned", "Actual", "Covered", "Status"]}>
              {subject.sessionPlans.map((plan) => (
                <tr key={plan.id}>
                  <Td className="font-mono text-xs">{plan.sessionNumber}</Td>
                  <Td className="font-medium text-slate-900">
                    {plan.topic}
                    {plan.unit ? (
                      <span className="block text-xs font-normal text-slate-500">{plan.unit}</span>
                    ) : null}
                  </Td>
                  <Td className="whitespace-nowrap">{formatDate(plan.plannedDate)}</Td>
                  <Td className="whitespace-nowrap">{formatDate(plan.delivery?.actualDate)}</Td>
                  <Td>{plan.delivery?.topicCovered ?? "—"}</Td>
                  <Td>
                    {plan.delivery ? (
                      <Badge tone={DELIVERY_TONE[plan.delivery.status]}>
                        {humanize(plan.delivery.status)}
                      </Badge>
                    ) : (
                      <Badge>Not logged</Badge>
                    )}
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
