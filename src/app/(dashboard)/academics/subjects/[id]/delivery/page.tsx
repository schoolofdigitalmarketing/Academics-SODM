import { notFound } from "next/navigation";

import { clearDelivery, markSessionSkipped } from "@/lib/actions/academics";
import { requireUser } from "@/lib/auth";
import { DELIVERY_TONE, formatDate, humanize } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { canEditSubject } from "@/lib/rbac";
import { Badge, Button, Card, EmptyState, LinkButton, PageHeader } from "@/components/ui";

import { DeliveryRowForm } from "./delivery-row-form";

export default async function DeliveryPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;

  const subject = await prisma.subject.findUnique({
    where: { id },
    include: {
      batch: true,
      sessionPlans: {
        include: { delivery: { include: { recordedBy: { select: { name: true } } } } },
        orderBy: { sessionNumber: "asc" },
      },
    },
  });

  if (!subject) notFound();
  const editable = canEditSubject(user, subject);

  const counts = subject.sessionPlans.reduce(
    (acc, plan) => {
      if (!plan.delivery) acc.pending += 1;
      else acc[plan.delivery.status] += 1;
      return acc;
    },
    { ON_TRACK: 0, AHEAD: 0, DELAYED: 0, SKIPPED: 0, pending: 0 },
  );

  return (
    <>
      <PageHeader
        title="Class delivery record"
        description={`${subject.code} · ${subject.name} · ${subject.batch.name}`}
        action={
          <LinkButton href={`/academics/subjects/${subject.id}/plan`} variant="secondary">
            Session plan
          </LinkButton>
        }
      />

      <div className="mb-5 grid gap-4 sm:grid-cols-5">
        {[
          { label: "On track", value: counts.ON_TRACK },
          { label: "Ahead", value: counts.AHEAD },
          { label: "Delayed", value: counts.DELAYED },
          { label: "Skipped", value: counts.SKIPPED },
          { label: "Not logged", value: counts.pending },
        ].map((stat) => (
          <Card key={stat.label} className="p-4">
            <p className="text-xs uppercase tracking-wide text-slate-400">{stat.label}</p>
            <p className="mt-1 text-lg font-semibold text-slate-900">{stat.value}</p>
          </Card>
        ))}
      </div>

      {!editable ? (
        <p className="mb-4 rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-slate-500">
          You can view this record, but only the faculty teaching this subject (or the HOD) can log
          delivery against it.
        </p>
      ) : null}

      <Card>
        {subject.sessionPlans.length === 0 ? (
          <EmptyState
            message="Nothing to log yet — build the session plan first."
            action={
              <LinkButton href={`/academics/subjects/${subject.id}/plan`}>Session plan</LinkButton>
            }
          />
        ) : (
          <ul className="divide-y divide-slate-100">
            {subject.sessionPlans.map((plan) => (
              <li key={plan.id} className="px-4 py-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900">
                      <span className="mr-2 font-mono text-xs text-slate-400">
                        #{plan.sessionNumber}
                      </span>
                      {plan.topic}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Planned for {formatDate(plan.plannedDate)}
                      {plan.delivery
                        ? ` · delivered ${formatDate(plan.delivery.actualDate)} · logged by ${plan.delivery.recordedBy.name}`
                        : ""}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {plan.delivery ? (
                      <Badge tone={DELIVERY_TONE[plan.delivery.status]}>
                        {humanize(plan.delivery.status)}
                      </Badge>
                    ) : (
                      <Badge>Not logged</Badge>
                    )}

                    {editable && !plan.delivery ? (
                      <form action={markSessionSkipped}>
                        <input type="hidden" name="sessionPlanId" value={plan.id} />
                        <Button type="submit" variant="ghost">
                          Mark not delivered
                        </Button>
                      </form>
                    ) : null}

                    {editable && plan.delivery ? (
                      <form action={clearDelivery}>
                        <input type="hidden" name="sessionPlanId" value={plan.id} />
                        <Button type="submit" variant="ghost">
                          Clear
                        </Button>
                      </form>
                    ) : null}
                  </div>
                </div>

                {editable ? (
                  <div className="mt-3">
                    <DeliveryRowForm
                      sessionPlanId={plan.id}
                      plannedDate={plan.plannedDate}
                      plannedTopic={plan.topic}
                      actualDate={plan.delivery?.actualDate}
                      topicCovered={plan.delivery?.topicCovered}
                      remarks={plan.delivery?.remarks}
                    />
                  </div>
                ) : plan.delivery ? (
                  <p className="mt-2 text-sm text-slate-600">
                    Covered: {plan.delivery.topicCovered}
                    {plan.delivery.remarks ? ` — ${plan.delivery.remarks}` : ""}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
