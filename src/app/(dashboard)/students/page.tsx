import Link from "next/link";

import { requireUser } from "@/lib/auth";
import { humanize } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { Badge, Card, EmptyState, LinkButton, PageHeader, Select, Table, Td } from "@/components/ui";

const STATUS_TONE = { ACTIVE: "green", GRADUATED: "blue", DROPPED: "slate" } as const;

export default async function StudentsPage({
  searchParams,
}: {
  searchParams: Promise<{ batch?: string; q?: string }>;
}) {
  await requireUser();
  const { batch, q } = await searchParams;

  const [batches, students] = await Promise.all([
    prisma.batch.findMany({ orderBy: { startYear: "desc" } }),
    prisma.student.findMany({
      where: {
        batchId: batch || undefined,
        ...(q
          ? {
              OR: [
                { name: { contains: q, mode: "insensitive" as const } },
                { rollNo: { contains: q, mode: "insensitive" as const } },
              ],
            }
          : {}),
      },
      include: { batch: true },
      orderBy: [{ batch: { startYear: "desc" } }, { rollNo: "asc" }],
    }),
  ]);

  return (
    <>
      <PageHeader
        title="Students"
        description="The department roster, batch by batch."
        action={<LinkButton href="/students/new">Add student</LinkButton>}
      />

      <form className="mb-4 flex flex-wrap gap-2">
        <input
          name="q"
          defaultValue={q ?? ""}
          placeholder="Search name or roll number…"
          className="w-full max-w-xs rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
        />
        <Select name="batch" defaultValue={batch ?? ""} className="max-w-xs">
          <option value="">All batches</option>
          {batches.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </Select>
        <button
          type="submit"
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Filter
        </button>
      </form>

      <Card>
        {students.length === 0 ? (
          <EmptyState
            message={
              batch || q
                ? "No students match that filter."
                : "No students yet. Add a batch first, then build its roster."
            }
            action={<LinkButton href="/students/new">Add student</LinkButton>}
          />
        ) : (
          <Table head={["Roll no", "Name", "Batch", "Semester", "Status", ""]}>
            {students.map((student) => (
              <tr key={student.id}>
                <Td className="font-mono text-xs">{student.rollNo}</Td>
                <Td className="font-medium text-slate-900">
                  <Link href={`/students/${student.id}`} className="hover:text-brand-600 hover:underline">
                    {student.name}
                  </Link>
                </Td>
                <Td>{student.batch.name}</Td>
                <Td>{student.currentSemester ?? "—"}</Td>
                <Td>
                  <Badge tone={STATUS_TONE[student.status]}>{humanize(student.status)}</Badge>
                </Td>
                <Td>
                  <div className="flex justify-end">
                    <LinkButton href={`/students/${student.id}`} variant="secondary">
                      View
                    </LinkButton>
                  </div>
                </Td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
    </>
  );
}
