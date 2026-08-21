import { notFound } from "next/navigation";

import {
  deleteFacultyAchievement,
  setFacultyAchievementApproval,
} from "@/lib/actions/facultyAchievements";
import { requireUser } from "@/lib/auth";
import { formatDate, humanize } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { isAdmin } from "@/lib/rbac";
import { ApprovalControls } from "@/components/approval-controls";
import { Attachments } from "@/components/attachments";
import { DeleteButton } from "@/components/delete-button";
import { Card, LinkButton, PageHeader } from "@/components/ui";

export default async function FacultyAchievementDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;

  const achievement = await prisma.facultyAchievement.findUnique({
    where: { id },
    include: { user: { select: { name: true, designation: true } } },
  });

  if (!achievement) notFound();
  const editable = isAdmin(user) || achievement.userId === user.id;

  return (
    <>
      <PageHeader
        title={achievement.title}
        description={`${humanize(achievement.type)} · ${achievement.user.name}`}
        action={
          editable ? (
            <div className="flex gap-2">
              <LinkButton href={`/faculty-achievements/${achievement.id}/edit`} variant="secondary">
                Edit
              </LinkButton>
              <DeleteButton action={deleteFacultyAchievement} id={achievement.id} />
            </div>
          ) : null
        }
      />

      <div className="space-y-5">
        <ApprovalControls
          id={achievement.id}
          status={achievement.approvalStatus}
          action={setFacultyAchievementApproval}
          canApprove={isAdmin(user)}
        />

        <Card className="p-5">
          <dl className="grid gap-4 sm:grid-cols-3">
            <div>
              <dt className="text-xs uppercase tracking-wide text-slate-400">Issuing body</dt>
              <dd className="mt-0.5 text-sm text-slate-800">{achievement.issuingOrg ?? "—"}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-slate-400">Date</dt>
              <dd className="mt-0.5 text-sm text-slate-800">{formatDate(achievement.date)}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-slate-400">Link</dt>
              <dd className="mt-0.5 truncate text-sm">
                {achievement.link ? (
                  <a
                    href={achievement.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-brand-600 hover:underline"
                  >
                    {achievement.link}
                  </a>
                ) : (
                  "—"
                )}
              </dd>
            </div>
            {achievement.description ? (
              <div className="sm:col-span-3">
                <dt className="text-xs uppercase tracking-wide text-slate-400">Description</dt>
                <dd className="mt-0.5 whitespace-pre-line text-sm text-slate-800">
                  {achievement.description}
                </dd>
              </div>
            ) : null}
          </dl>
        </Card>

        <Card className="p-5">
          <Attachments
            entityType="FacultyAchievement"
            entityId={achievement.id}
            returnTo={`/faculty-achievements/${achievement.id}`}
          />
        </Card>
      </div>
    </>
  );
}
