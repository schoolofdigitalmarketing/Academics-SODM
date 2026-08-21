import Link from "next/link";

import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Card, EmptyState, LinkButton, PageHeader, Table, Td } from "@/components/ui";

/**
 * Alumni are graduated students, so the list is driven by the roster rather
 * than a separate table — anyone marked GRADUATED shows up here, with or
 * without a profile filled in yet.
 */
export default async function AlumniPage() {
  await requireUser();

  const alumni = await prisma.student.findMany({
    where: { status: "GRADUATED" },
    include: { batch: true, alumniProfile: true },
    orderBy: [{ batch: { endYear: "desc" } }, { name: "asc" }],
  });

  return (
    <>
      <PageHeader
        title="Alumni"
        description="Where graduated students went next. Mark a student as Graduated to add them here."
      />

      <Card>
        {alumni.length === 0 ? (
          <EmptyState
            message="No graduated students yet."
            action={<LinkButton href="/students">Go to the roster</LinkButton>}
          />
        ) : (
          <Table head={["Name", "Batch", "Employer", "Designation", "Higher studies", "Contact", ""]}>
            {alumni.map((student) => (
              <tr key={student.id}>
                <Td className="font-medium text-slate-900">
                  <Link href={`/students/${student.id}`} className="hover:text-brand-600 hover:underline">
                    {student.name}
                  </Link>
                  <span className="block font-mono text-xs font-normal text-slate-500">
                    {student.rollNo}
                  </span>
                </Td>
                <Td>{student.batch.name}</Td>
                <Td>{student.alumniProfile?.currentEmployer ?? "—"}</Td>
                <Td>{student.alumniProfile?.designation ?? "—"}</Td>
                <Td>{student.alumniProfile?.higherStudies ?? "—"}</Td>
                <Td className="text-slate-500">
                  {student.alumniProfile?.contactEmail ?? student.email ?? "—"}
                </Td>
                <Td>
                  <div className="flex justify-end">
                    <LinkButton href={`/alumni/${student.id}/edit`} variant="secondary">
                      {student.alumniProfile ? "Update" : "Add details"}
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
