import { notFound, redirect } from "next/navigation";
import Link from "next/link";

import { deleteCareRecord, deleteFollowUp } from "@/lib/actions/specialCare";
import { requireUser } from "@/lib/auth";
import { CARE_STATUS_TONE, SEVERITY_TONE, formatDate, humanize } from "@/lib/format";
import { canAccessSpecialCare } from "@/lib/rbac";
import { getCareRecord } from "@/lib/specialCare";
import { Attachments } from "@/components/attachments";
import { DeleteButton } from "@/components/delete-button";
import { Badge, Card, LinkButton, PageHeader } from "@/components/ui";

import { FollowUpForm } from "./follow-up-form";

export default async function CareRecordPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (!canAccessSpecialCare(user)) redirect("/dashboard?denied=special-care");

  const { id } = await params;
  const record = await getCareRecord(user, id);
  if (!record) notFound();

  return (
    <>
      <PageHeader
        title={record.student.name}
        description={`${record.student.rollNo} · ${record.student.batch.name}`}
        action={
          <div className="flex gap-2">
            <LinkButton href={`/students/${record.studentId}`} variant="secondary">
              Student profile
            </LinkButton>
            <LinkButton href={`/special-care/${record.id}/edit`} variant="secondary">
              Edit
            </LinkButton>
            <DeleteButton
              action={deleteCareRecord}
              id={record.id}
              confirmMessage="Delete this care record and all of its follow-ups?"
            />
          </div>
        }
      />

      <div className="space-y-5">
        <Card className="p-5">
          <div className="mb-4 flex flex-wrap gap-2">
            <Badge tone={SEVERITY_TONE[record.severity]}>{humanize(record.severity)} severity</Badge>
            <Badge tone={CARE_STATUS_TONE[record.status]}>{humanize(record.status)}</Badge>
            <Badge>{humanize(record.category)}</Badge>
          </div>

          <p className="whitespace-pre-line text-sm text-slate-800">{record.description}</p>

          <p className="mt-4 border-t border-slate-100 pt-3 text-xs text-slate-400">
            Flagged by {record.flaggedBy.name} on {formatDate(record.flaggedDate)} · last updated{" "}
            {formatDate(record.updatedAt)}
          </p>
        </Card>

        <FollowUpForm careRecordId={record.id} />

        <Card className="p-5">
          <h2 className="mb-4 text-sm font-semibold text-slate-800">Follow-up history</h2>

          {record.followUps.length === 0 ? (
            <p className="text-sm text-slate-500">No follow-ups recorded yet.</p>
          ) : (
            <ol className="space-y-3">
              {record.followUps.map((followUp) => (
                <li key={followUp.id} className="rounded-lg border border-slate-200 p-4">
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900">
                      {formatDate(followUp.actionDate)}
                    </span>
                    <span className="text-xs text-slate-400">by {followUp.followUpBy.name}</span>
                    <div className="ml-auto">
                      <DeleteButton
                        action={deleteFollowUp}
                        id={followUp.id}
                        label="Remove"
                        confirmMessage="Delete this follow-up?"
                      />
                    </div>
                  </div>
                  <p className="whitespace-pre-line text-sm text-slate-700">{followUp.actionTaken}</p>
                  {followUp.nextSteps ? (
                    <p className="mt-1 text-sm text-slate-600">
                      <span className="font-medium text-slate-700">Next: </span>
                      {followUp.nextSteps}
                    </p>
                  ) : null}
                </li>
              ))}
            </ol>
          )}
        </Card>

        <Card className="p-5">
          <Attachments
            entityType="StudentSpecialCare"
            entityId={record.id}
            returnTo={`/special-care/${record.id}`}
          />
          <p className="mt-3 text-xs text-slate-400">
            Files here are backed up to the separate restricted Drive folder, not the general
            department folder.
          </p>
        </Card>
      </div>
    </>
  );
}
