import Link from "next/link";

import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Badge, Card, EmptyState, LinkButton, PageHeader, Table, Td } from "@/components/ui";

export default async function SubjectsPage() {
  await requireUser();

  const subjects = await prisma.subject.findMany({
    include: {
      batch: true,
      faculty: { select: { name: true } },
      sessionPlans: { include: { delivery: { select: { status: true } } } },
    },
    orderBy: [{ batch: { startYear: "desc" } }, { semester: "asc" }, { code: "asc" }],
  });

  return (
    <>
      <PageHeader
        title="Subjects & class delivery"
        description="Planned sessions against what was actually delivered."
        action={<LinkButton href="/academics/subjects/new">Add subject</LinkButton>}
      />

      <Card>
        {subjects.length === 0 ? (
          <EmptyState
            message="No subjects yet. Add one to start building its session plan."
            action={<LinkButton href="/academics/subjects/new">Add subject</LinkButton>}
          />
        ) : (
          <Table head={["Subject", "Batch", "Sem", "Faculty", "Planned", "Delivered", "Variance"]}>
            {subjects.map((subject) => {
              const planned = subject.sessionPlans.length;
              const delivered = subject.sessionPlans.filter(
                (p) => p.delivery && p.delivery.status !== "SKIPPED",
              ).length;
              const offTrack = subject.sessionPlans.filter(
                (p) => p.delivery && p.delivery.status !== "ON_TRACK",
              ).length;

              return (
                <tr key={subject.id}>
                  <Td className="font-medium text-slate-900">
                    <Link
                      href={`/academics/subjects/${subject.id}`}
                      className="hover:text-brand-600 hover:underline"
                    >
                      {subject.name}
                    </Link>
                    <span className="block font-mono text-xs font-normal text-slate-500">
                      {subject.code}
                    </span>
                  </Td>
                  <Td>{subject.batch.name}</Td>
                  <Td>{subject.semester}</Td>
                  <Td>{subject.faculty?.name ?? <span className="text-slate-400">Unassigned</span>}</Td>
                  <Td>{planned}</Td>
                  <Td>{delivered}</Td>
                  <Td>
                    {planned === 0 ? (
                      "—"
                    ) : offTrack === 0 ? (
                      <Badge tone="green">On track</Badge>
                    ) : (
                      <Badge tone="amber">{offTrack} off plan</Badge>
                    )}
                  </Td>
                </tr>
              );
            })}
          </Table>
        )}
      </Card>
    </>
  );
}
