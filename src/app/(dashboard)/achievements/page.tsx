import Link from "next/link";

import { requireUser } from "@/lib/auth";
import { APPROVAL_TONE, formatDate, humanize } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { Badge, Card, EmptyState, LinkButton, PageHeader, Select, Table, Td } from "@/components/ui";

export default async function AchievementsPage({
  searchParams,
}: {
  searchParams: Promise<{ batch?: string; level?: string; approval?: string }>;
}) {
  await requireUser();
  const { batch, level, approval } = await searchParams;

  const [batches, achievements] = await Promise.all([
    prisma.batch.findMany({ orderBy: { startYear: "desc" } }),
    prisma.studentAchievement.findMany({
      where: {
        student: batch ? { batchId: batch } : undefined,
        level: (level as "WINNER" | "RUNNER_UP" | "PARTICIPANT" | "CERTIFICATE") || undefined,
        approvalStatus: (approval as "PENDING" | "APPROVED" | "REJECTED") || undefined,
      },
      include: {
        student: { include: { batch: true } },
        event: { select: { id: true, name: true } },
      },
      orderBy: { date: "desc" },
    }),
  ]);

  return (
    <>
      <PageHeader
        title="Student achievements"
        description="Participation, wins and certificates — inside and outside the campus."
        action={<LinkButton href="/achievements/new">Record achievement</LinkButton>}
      />

      <form className="mb-4 flex flex-wrap gap-2">
        <Select name="batch" defaultValue={batch ?? ""} className="max-w-[200px]">
          <option value="">All batches</option>
          {batches.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </Select>
        <Select name="level" defaultValue={level ?? ""} className="max-w-[180px]">
          <option value="">Any level</option>
          <option value="WINNER">Winner</option>
          <option value="RUNNER_UP">Runner up</option>
          <option value="PARTICIPANT">Participant</option>
          <option value="CERTIFICATE">Certificate</option>
        </Select>
        <Select name="approval" defaultValue={approval ?? ""} className="max-w-[180px]">
          <option value="">Any approval</option>
          <option value="PENDING">Pending</option>
          <option value="APPROVED">Approved</option>
          <option value="REJECTED">Rejected</option>
        </Select>
        <button
          type="submit"
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Filter
        </button>
      </form>

      <Card>
        {achievements.length === 0 ? (
          <EmptyState
            message="Nothing recorded yet."
            action={<LinkButton href="/achievements/new">Record achievement</LinkButton>}
          />
        ) : (
          <Table head={["Student", "Batch", "Event / competition", "Level", "Date", "Approval"]}>
            {achievements.map((a) => (
              <tr key={a.id}>
                <Td className="font-medium text-slate-900">
                  <Link href={`/achievements/${a.id}`} className="hover:text-brand-600 hover:underline">
                    {a.student.name}
                  </Link>
                  <span className="block font-mono text-xs font-normal text-slate-500">
                    {a.student.rollNo}
                  </span>
                </Td>
                <Td>{a.student.batch.name}</Td>
                <Td>{a.event?.name ?? a.competitionName ?? "—"}</Td>
                <Td>
                  <Badge tone={a.level === "WINNER" ? "green" : a.level === "RUNNER_UP" ? "blue" : "slate"}>
                    {humanize(a.level)}
                  </Badge>
                </Td>
                <Td className="whitespace-nowrap">{formatDate(a.date)}</Td>
                <Td>
                  <Badge tone={APPROVAL_TONE[a.approvalStatus]}>{humanize(a.approvalStatus)}</Badge>
                </Td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
    </>
  );
}
