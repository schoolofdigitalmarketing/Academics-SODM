import Link from "next/link";

import { requireUser } from "@/lib/auth";
import { APPROVAL_TONE, formatDate, humanize } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { isAdmin } from "@/lib/rbac";
import { countOpenCareRecords } from "@/lib/specialCare";
import { Badge, Card, LinkButton, PageHeader } from "@/components/ui";

const DENIED_MESSAGES: Record<string, string> = {
  admin: "That area is limited to the HOD.",
  "special-care": "Special care records are restricted. Ask the HOD if you need access.",
};

function Stat({ label, value, href }: { label: string; value: number | string; href: string }) {
  return (
    <Link href={href}>
      <Card className="p-4 transition hover:border-brand-500 hover:shadow">
        <p className="text-xs uppercase tracking-wide text-slate-400">{label}</p>
        <p className="mt-1 text-2xl font-semibold text-slate-900">{value}</p>
      </Card>
    </Link>
  );
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ denied?: string }>;
}) {
  const user = await requireUser();
  const { denied } = await searchParams;
  const today = new Date();

  const [
    students,
    activeBatches,
    upcomingEvents,
    pendingApprovals,
    myMentees,
    unloggedSessions,
    recentAchievements,
    nextEvents,
    openCare,
  ] = await Promise.all([
    prisma.student.count({ where: { status: "ACTIVE" } }),
    prisma.batch.count({ where: { isActive: true } }),
    prisma.event.count({ where: { startDate: { gte: today }, status: { not: "CANCELLED" } } }),
    isAdmin(user)
      ? prisma.event.count({ where: { approvalStatus: "PENDING" } }).then(async (events) => {
          const [sa, fa] = await Promise.all([
            prisma.studentAchievement.count({ where: { approvalStatus: "PENDING" } }),
            prisma.facultyAchievement.count({ where: { approvalStatus: "PENDING" } }),
          ]);
          return events + sa + fa;
        })
      : Promise.resolve(0),
    prisma.mentorshipAssignment.count({ where: { mentorId: user.id, isActive: true } }),
    // Sessions whose planned date has passed with nothing logged against them —
    // the number that tells the HOD whether the delivery record is being kept up.
    prisma.sessionPlan.count({ where: { plannedDate: { lt: today }, delivery: null } }),
    prisma.studentAchievement.findMany({
      include: { student: { select: { name: true } }, event: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
    prisma.event.findMany({
      where: { startDate: { gte: today }, status: { not: "CANCELLED" } },
      orderBy: { startDate: "asc" },
      take: 5,
    }),
    countOpenCareRecords(user),
  ]);

  return (
    <>
      <PageHeader
        title={`Welcome, ${user.name.split(" ")[0]}`}
        description="Everything the department is keeping track of, at a glance."
      />

      {denied && DENIED_MESSAGES[denied] ? (
        <div className="mb-5 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {DENIED_MESSAGES[denied]}
        </div>
      ) : null}

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Active students" value={students} href="/students" />
        <Stat label="Active batches" value={activeBatches} href="/batches" />
        <Stat label="Upcoming events" value={upcomingEvents} href="/events" />
        <Stat label="My mentees" value={myMentees} href="/mentorship?scope=mine" />
        {isAdmin(user) ? (
          <Stat label="Awaiting approval" value={pendingApprovals} href="/events" />
        ) : null}
        <Stat
          label="Sessions not logged"
          value={unloggedSessions}
          href="/academics/subjects"
        />
        {openCare !== null ? (
          <Stat label="Open care records" value={openCare} href="/special-care" />
        ) : null}
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-800">Coming up</h2>
            <LinkButton href="/events" variant="ghost">
              All events
            </LinkButton>
          </div>

          {nextEvents.length === 0 ? (
            <p className="text-sm text-slate-500">Nothing scheduled.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {nextEvents.map((event) => (
                <li key={event.id} className="flex items-center gap-3 py-2.5">
                  <span className="w-24 shrink-0 text-xs text-slate-500">
                    {formatDate(event.startDate)}
                  </span>
                  <Link
                    href={`/events/${event.id}`}
                    className="min-w-0 flex-1 truncate text-sm font-medium text-slate-900 hover:text-brand-600 hover:underline"
                  >
                    {event.name}
                  </Link>
                  <Badge tone="blue">{humanize(event.type)}</Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-800">Latest achievements</h2>
            <LinkButton href="/achievements" variant="ghost">
              All achievements
            </LinkButton>
          </div>

          {recentAchievements.length === 0 ? (
            <p className="text-sm text-slate-500">Nothing recorded yet.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {recentAchievements.map((a) => (
                <li key={a.id} className="flex items-center gap-3 py-2.5">
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/achievements/${a.id}`}
                      className="block truncate text-sm font-medium text-slate-900 hover:text-brand-600 hover:underline"
                    >
                      {a.student.name}
                    </Link>
                    <p className="truncate text-xs text-slate-500">
                      {humanize(a.level)} · {a.event?.name ?? a.competitionName ?? "—"}
                    </p>
                  </div>
                  <Badge tone={APPROVAL_TONE[a.approvalStatus]}>{humanize(a.approvalStatus)}</Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
