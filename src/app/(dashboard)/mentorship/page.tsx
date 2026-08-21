import Link from "next/link";

import { requireUser } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { isAdmin } from "@/lib/rbac";
import { Badge, Card, EmptyState, LinkButton, PageHeader, Table, Td } from "@/components/ui";

export default async function MentorshipPage({
  searchParams,
}: {
  searchParams: Promise<{ scope?: string }>;
}) {
  const user = await requireUser();
  const { scope } = await searchParams;

  // Faculty see their own mentees by default; the HOD sees the whole department.
  const showAll = isAdmin(user) && scope !== "mine";

  const assignments = await prisma.mentorshipAssignment.findMany({
    where: showAll ? {} : { mentorId: user.id },
    include: {
      mentor: { select: { name: true } },
      student: { include: { batch: true } },
      _count: { select: { meetingLogs: true } },
      meetingLogs: { orderBy: { meetingDate: "desc" }, take: 1 },
    },
    orderBy: [{ isActive: "desc" }, { startDate: "desc" }],
  });

  return (
    <>
      <PageHeader
        title="Mentorship"
        description={
          showAll
            ? "Every mentor–mentee pairing in the department."
            : "The students you are mentoring."
        }
        action={<LinkButton href="/mentorship/new">Assign mentee</LinkButton>}
      />

      {isAdmin(user) ? (
        <div className="mb-4 flex gap-2">
          <LinkButton href="/mentorship" variant={showAll ? "primary" : "secondary"}>
            Whole department
          </LinkButton>
          <LinkButton href="/mentorship?scope=mine" variant={showAll ? "secondary" : "primary"}>
            My mentees
          </LinkButton>
        </div>
      ) : null}

      <Card>
        {assignments.length === 0 ? (
          <EmptyState
            message="No mentorship assignments yet."
            action={<LinkButton href="/mentorship/new">Assign mentee</LinkButton>}
          />
        ) : (
          <Table head={["Student", "Batch", "Mentor", "Since", "Meetings", "Last met", "Status"]}>
            {assignments.map((a) => (
              <tr key={a.id}>
                <Td className="font-medium text-slate-900">
                  <Link href={`/mentorship/${a.id}`} className="hover:text-brand-600 hover:underline">
                    {a.student.name}
                  </Link>
                  <span className="block font-mono text-xs font-normal text-slate-500">
                    {a.student.rollNo}
                  </span>
                </Td>
                <Td>{a.student.batch.name}</Td>
                <Td>{a.mentor.name}</Td>
                <Td className="whitespace-nowrap">{formatDate(a.startDate)}</Td>
                <Td>{a._count.meetingLogs}</Td>
                <Td className="whitespace-nowrap">
                  {a.meetingLogs[0] ? formatDate(a.meetingLogs[0].meetingDate) : "—"}
                </Td>
                <Td>{a.isActive ? <Badge tone="green">Active</Badge> : <Badge>Ended</Badge>}</Td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
    </>
  );
}
