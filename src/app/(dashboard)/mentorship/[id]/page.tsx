import { notFound } from "next/navigation";

import { deleteAssignment, deleteMeetingLog } from "@/lib/actions/mentorship";
import { requireUser } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { canEditMentorship } from "@/lib/rbac";
import { DeleteButton } from "@/components/delete-button";
import { Badge, Card, LinkButton, PageHeader } from "@/components/ui";

import { MeetingLogForm } from "./meeting-log-form";

export default async function MentorshipDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;

  const assignment = await prisma.mentorshipAssignment.findUnique({
    where: { id },
    include: {
      mentor: { select: { name: true } },
      student: { include: { batch: true } },
      meetingLogs: {
        include: { recordedBy: { select: { name: true } } },
        orderBy: { meetingDate: "desc" },
      },
    },
  });

  if (!assignment) notFound();
  const editable = canEditMentorship(user, assignment);

  return (
    <>
      <PageHeader
        title={assignment.student.name}
        description={`${assignment.student.rollNo} · ${assignment.student.batch.name} · mentored by ${assignment.mentor.name}`}
        action={
          editable ? (
            <div className="flex gap-2">
              <LinkButton href={`/students/${assignment.studentId}`} variant="secondary">
                Student profile
              </LinkButton>
              <LinkButton href={`/mentorship/${assignment.id}/edit`} variant="secondary">
                Edit
              </LinkButton>
              <DeleteButton
                action={deleteAssignment}
                id={assignment.id}
                confirmMessage="Delete this mentorship and all of its meeting logs?"
              />
            </div>
          ) : (
            <LinkButton href={`/students/${assignment.studentId}`} variant="secondary">
              Student profile
            </LinkButton>
          )
        }
      />

      <div className="space-y-5">
        <Card className="p-5">
          <dl className="grid gap-4 sm:grid-cols-4">
            <div>
              <dt className="text-xs uppercase tracking-wide text-slate-400">Since</dt>
              <dd className="mt-0.5 text-sm text-slate-800">{formatDate(assignment.startDate)}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-slate-400">Until</dt>
              <dd className="mt-0.5 text-sm text-slate-800">{formatDate(assignment.endDate)}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-slate-400">Meetings logged</dt>
              <dd className="mt-0.5 text-sm text-slate-800">{assignment.meetingLogs.length}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-slate-400">Status</dt>
              <dd className="mt-0.5 text-sm">
                {assignment.isActive ? <Badge tone="green">Active</Badge> : <Badge>Ended</Badge>}
              </dd>
            </div>
          </dl>
        </Card>

        {editable ? <MeetingLogForm assignmentId={assignment.id} /> : null}

        <Card className="p-5">
          <h2 className="mb-4 text-sm font-semibold text-slate-800">Meeting history</h2>

          {assignment.meetingLogs.length === 0 ? (
            <p className="text-sm text-slate-500">No meetings logged yet.</p>
          ) : (
            <ol className="space-y-4">
              {assignment.meetingLogs.map((log) => (
                <li key={log.id} className="rounded-lg border border-slate-200 p-4">
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900">
                      {formatDate(log.meetingDate)}
                    </span>
                    <span className="text-xs text-slate-400">logged by {log.recordedBy.name}</span>
                    {log.nextMeetingDate ? (
                      <Badge tone="blue">Next: {formatDate(log.nextMeetingDate)}</Badge>
                    ) : null}
                    {editable ? (
                      <div className="ml-auto">
                        <DeleteButton
                          action={deleteMeetingLog}
                          id={log.id}
                          label="Remove"
                          confirmMessage="Delete this meeting log?"
                        />
                      </div>
                    ) : null}
                  </div>

                  <p className="whitespace-pre-line text-sm text-slate-700">{log.notes}</p>

                  {log.progressSummary ? (
                    <p className="mt-2 text-sm text-slate-600">
                      <span className="font-medium text-slate-700">Progress: </span>
                      {log.progressSummary}
                    </p>
                  ) : null}
                  {log.actionItems ? (
                    <p className="mt-1 text-sm text-slate-600">
                      <span className="font-medium text-slate-700">Actions: </span>
                      {log.actionItems}
                    </p>
                  ) : null}
                </li>
              ))}
            </ol>
          )}
        </Card>
      </div>
    </>
  );
}
