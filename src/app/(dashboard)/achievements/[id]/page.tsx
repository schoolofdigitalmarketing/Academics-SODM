import { notFound } from "next/navigation";
import Link from "next/link";

import { deleteAchievement, setAchievementApproval } from "@/lib/actions/achievements";
import { requireUser } from "@/lib/auth";
import { formatDate, humanize } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { canEditRecord, isAdmin } from "@/lib/rbac";
import { ApprovalControls } from "@/components/approval-controls";
import { Attachments } from "@/components/attachments";
import { DeleteButton } from "@/components/delete-button";
import { Card, LinkButton, PageHeader } from "@/components/ui";

export default async function AchievementDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;

  const achievement = await prisma.studentAchievement.findUnique({
    where: { id },
    include: {
      student: { include: { batch: true } },
      event: { select: { id: true, name: true } },
      recordedBy: { select: { name: true } },
    },
  });

  if (!achievement) notFound();
  const editable = canEditRecord(user, achievement);

  return (
    <>
      <PageHeader
        title={achievement.student.name}
        description={`${achievement.student.rollNo} · ${achievement.student.batch.name}`}
        action={
          editable ? (
            <div className="flex gap-2">
              <LinkButton href={`/achievements/${achievement.id}/edit`} variant="secondary">
                Edit
              </LinkButton>
              <DeleteButton action={deleteAchievement} id={achievement.id} />
            </div>
          ) : null
        }
      />

      <div className="space-y-5">
        <ApprovalControls
          id={achievement.id}
          status={achievement.approvalStatus}
          action={setAchievementApproval}
          canApprove={isAdmin(user)}
        />

        <Card className="p-5">
          <dl className="grid gap-4 sm:grid-cols-3">
            <div>
              <dt className="text-xs uppercase tracking-wide text-slate-400">Event / competition</dt>
              <dd className="mt-0.5 text-sm text-slate-800">
                {achievement.event ? (
                  <Link href={`/events/${achievement.event.id}`} className="text-brand-600 hover:underline">
                    {achievement.event.name}
                  </Link>
                ) : (
                  achievement.competitionName ?? "—"
                )}
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-slate-400">Level</dt>
              <dd className="mt-0.5 text-sm text-slate-800">{humanize(achievement.level)}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-slate-400">Position</dt>
              <dd className="mt-0.5 text-sm text-slate-800">{achievement.position ?? "—"}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-slate-400">Date</dt>
              <dd className="mt-0.5 text-sm text-slate-800">{formatDate(achievement.date)}</dd>
            </div>
            {achievement.remarks ? (
              <div className="sm:col-span-3">
                <dt className="text-xs uppercase tracking-wide text-slate-400">Remarks</dt>
                <dd className="mt-0.5 whitespace-pre-line text-sm text-slate-800">{achievement.remarks}</dd>
              </div>
            ) : null}
            <div className="sm:col-span-3 border-t border-slate-100 pt-3 text-xs text-slate-400">
              Recorded by {achievement.recordedBy.name} on {formatDate(achievement.createdAt)}
            </div>
          </dl>
        </Card>

        <Card className="p-5">
          <Attachments
            entityType="StudentAchievement"
            entityId={achievement.id}
            returnTo={`/achievements/${achievement.id}`}
          />
        </Card>
      </div>
    </>
  );
}
