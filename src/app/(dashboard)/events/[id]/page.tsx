import { notFound } from "next/navigation";
import Link from "next/link";

import { deleteEvent, setEventApproval } from "@/lib/actions/events";
import { requireUser } from "@/lib/auth";
import { APPROVAL_TONE, formatDate, humanize } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { canEditRecord, isAdmin } from "@/lib/rbac";
import { ApprovalControls } from "@/components/approval-controls";
import { Attachments } from "@/components/attachments";
import { DeleteButton } from "@/components/delete-button";
import { Badge, Card, LinkButton, PageHeader, Table, Td } from "@/components/ui";

export default async function EventDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;

  const event = await prisma.event.findUnique({
    where: { id },
    include: {
      createdBy: { select: { name: true } },
      organizers: { include: { user: { select: { id: true, name: true } } } },
      achievements: {
        include: { student: { select: { id: true, name: true, rollNo: true } } },
        orderBy: { date: "desc" },
      },
    },
  });

  if (!event) notFound();
  const editable = canEditRecord(user, event);

  return (
    <>
      <PageHeader
        title={event.name}
        description={`${humanize(event.type)}${event.category ? ` · ${event.category}` : ""} · ${formatDate(event.startDate)}`}
        action={
          editable ? (
            <div className="flex gap-2">
              <LinkButton href={`/events/${event.id}/edit`} variant="secondary">
                Edit
              </LinkButton>
              <DeleteButton action={deleteEvent} id={event.id} confirmMessage={`Delete "${event.name}"?`} />
            </div>
          ) : null
        }
      />

      <div className="space-y-5">
        <ApprovalControls
          id={event.id}
          status={event.approvalStatus}
          action={setEventApproval}
          canApprove={isAdmin(user)}
        />

        <Card className="p-5">
          <dl className="grid gap-4 sm:grid-cols-3">
            <div>
              <dt className="text-xs uppercase tracking-wide text-slate-400">Dates</dt>
              <dd className="mt-0.5 text-sm text-slate-800">
                {formatDate(event.startDate)}
                {event.endDate ? ` – ${formatDate(event.endDate)}` : ""}
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-slate-400">Venue</dt>
              <dd className="mt-0.5 text-sm text-slate-800">{event.venue ?? "—"}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-slate-400">Status</dt>
              <dd className="mt-0.5 text-sm">
                <Badge tone={event.status === "COMPLETED" ? "green" : event.status === "CANCELLED" ? "red" : "blue"}>
                  {humanize(event.status)}
                </Badge>
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs uppercase tracking-wide text-slate-400">Faculty organisers</dt>
              <dd className="mt-0.5 text-sm text-slate-800">
                {event.organizers.map((o) => o.user.name).join(", ") || "—"}
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-slate-400">Guest organisers</dt>
              <dd className="mt-0.5 text-sm text-slate-800">{event.externalOrganizers ?? "—"}</dd>
            </div>
            {event.description ? (
              <div className="sm:col-span-3">
                <dt className="text-xs uppercase tracking-wide text-slate-400">Description</dt>
                <dd className="mt-0.5 whitespace-pre-line text-sm text-slate-800">{event.description}</dd>
              </div>
            ) : null}
            <div className="sm:col-span-3 border-t border-slate-100 pt-3 text-xs text-slate-400">
              Recorded by {event.createdBy.name} on {formatDate(event.createdAt)}
            </div>
          </dl>
        </Card>

        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-800">Student participation & achievements</h2>
            <LinkButton href={`/achievements/new?eventId=${event.id}`} variant="secondary">
              Record achievement
            </LinkButton>
          </div>

          {event.achievements.length === 0 ? (
            <p className="text-sm text-slate-500">No student achievements recorded for this event yet.</p>
          ) : (
            <Table head={["Student", "Level", "Position", "Date", "Approval"]}>
              {event.achievements.map((a) => (
                <tr key={a.id}>
                  <Td className="font-medium text-slate-900">
                    <Link href={`/students/${a.student.id}`} className="hover:text-brand-600 hover:underline">
                      {a.student.name}
                    </Link>
                    <span className="block font-mono text-xs font-normal text-slate-500">{a.student.rollNo}</span>
                  </Td>
                  <Td>{humanize(a.level)}</Td>
                  <Td>{a.position ?? "—"}</Td>
                  <Td>{formatDate(a.date)}</Td>
                  <Td>
                    <Badge tone={APPROVAL_TONE[a.approvalStatus]}>{humanize(a.approvalStatus)}</Badge>
                  </Td>
                </tr>
              ))}
            </Table>
          )}
        </Card>

        <Card className="p-5">
          <Attachments entityType="Event" entityId={event.id} returnTo={`/events/${event.id}`} />
        </Card>
      </div>
    </>
  );
}
