import { deleteBatch } from "@/lib/actions/batches";
import { requireUser } from "@/lib/auth";
import { isAdmin } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";
import {
  Badge,
  Card,
  EmptyState,
  LinkButton,
  PageHeader,
  Table,
  Td,
} from "@/components/ui";
import { DeleteButton } from "@/components/delete-button";
import { FormError } from "@/components/ui";

export default async function BatchesPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const user = await requireUser();
  const { error } = await searchParams;

  const batches = await prisma.batch.findMany({
    include: { _count: { select: { students: true, subjects: true } } },
    orderBy: [{ isActive: "desc" }, { startYear: "desc" }],
  });

  return (
    <>
      <PageHeader
        title="Batches"
        description="Cohorts the department is running. Every student and subject belongs to one."
        action={<LinkButton href="/batches/new">Add batch</LinkButton>}
      />

      {error ? <div className="mb-4"><FormError message={error} /></div> : null}

      <Card>
        {batches.length === 0 ? (
          <EmptyState
            message="No batches yet. Add the first cohort to start building the roster."
            action={<LinkButton href="/batches/new">Add batch</LinkButton>}
          />
        ) : (
          <Table head={["Batch", "Programme", "Years", "Students", "Subjects", "Status", ""]}>
            {batches.map((batch) => (
              <tr key={batch.id}>
                <Td className="font-medium text-slate-900">{batch.name}</Td>
                <Td>{batch.program}</Td>
                <Td>
                  {batch.startYear}–{batch.endYear}
                </Td>
                <Td>{batch._count.students}</Td>
                <Td>{batch._count.subjects}</Td>
                <Td>
                  {batch.isActive ? (
                    <Badge tone="green">Active</Badge>
                  ) : (
                    <Badge>Archived</Badge>
                  )}
                </Td>
                <Td>
                  <div className="flex justify-end gap-2">
                    <LinkButton href={`/batches/${batch.id}/edit`} variant="secondary">
                      Edit
                    </LinkButton>
                    {isAdmin(user) ? (
                      <DeleteButton
                        action={deleteBatch}
                        id={batch.id}
                        confirmMessage={`Delete ${batch.name}?`}
                      />
                    ) : null}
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
