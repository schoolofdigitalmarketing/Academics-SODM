import Link from "next/link";

import { requireUser } from "@/lib/auth";
import { APPROVAL_TONE, formatDate, humanize } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { Badge, Card, EmptyState, LinkButton, PageHeader, Select, Table, Td } from "@/components/ui";

export default async function FacultyAchievementsPage({
  searchParams,
}: {
  searchParams: Promise<{ faculty?: string; type?: string }>;
}) {
  await requireUser();
  const { faculty, type } = await searchParams;

  const [people, achievements] = await Promise.all([
    prisma.user.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
    prisma.facultyAchievement.findMany({
      where: {
        userId: faculty || undefined,
        type: (type as "PUBLICATION" | "AWARD" | "CERTIFICATION" | "TRAINING") || undefined,
      },
      include: { user: { select: { id: true, name: true } } },
      orderBy: { date: "desc" },
    }),
  ]);

  return (
    <>
      <PageHeader
        title="Faculty achievements"
        description="Publications, awards, certifications and training across the department."
        action={<LinkButton href="/faculty-achievements/new">Add achievement</LinkButton>}
      />

      <form className="mb-4 flex flex-wrap gap-2">
        <Select name="faculty" defaultValue={faculty ?? ""} className="max-w-[220px]">
          <option value="">All faculty</option>
          {people.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </Select>
        <Select name="type" defaultValue={type ?? ""} className="max-w-[200px]">
          <option value="">Any type</option>
          <option value="PUBLICATION">Publication</option>
          <option value="AWARD">Award</option>
          <option value="CERTIFICATION">Certification</option>
          <option value="TRAINING">Training</option>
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
            action={<LinkButton href="/faculty-achievements/new">Add achievement</LinkButton>}
          />
        ) : (
          <Table head={["Faculty", "Type", "Title", "Issuing body", "Date", "Approval"]}>
            {achievements.map((a) => (
              <tr key={a.id}>
                <Td className="font-medium text-slate-900">{a.user.name}</Td>
                <Td>{humanize(a.type)}</Td>
                <Td>
                  <Link href={`/faculty-achievements/${a.id}`} className="hover:text-brand-600 hover:underline">
                    {a.title}
                  </Link>
                </Td>
                <Td className="text-slate-500">{a.issuingOrg ?? "—"}</Td>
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
