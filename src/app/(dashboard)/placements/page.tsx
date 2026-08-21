import Link from "next/link";

import { deletePlacement } from "@/lib/actions/extras";
import { requireUser } from "@/lib/auth";
import { formatDate, humanize } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { DeleteButton } from "@/components/delete-button";
import { Badge, Card, EmptyState, LinkButton, PageHeader, Table, Td } from "@/components/ui";

const STATUS_TONE = { OFFERED: "amber", JOINED: "green", DECLINED: "slate" } as const;

export default async function PlacementsPage() {
  await requireUser();

  const placements = await prisma.placementRecord.findMany({
    include: { student: { include: { batch: true } } },
    orderBy: { placementDate: "desc" },
  });

  return (
    <>
      <PageHeader
        title="Placements & internships"
        description="Offers, joins and internships across the department."
        action={<LinkButton href="/placements/new">Add placement</LinkButton>}
      />

      <Card>
        {placements.length === 0 ? (
          <EmptyState
            message="No placement records yet."
            action={<LinkButton href="/placements/new">Add placement</LinkButton>}
          />
        ) : (
          <Table head={["Student", "Batch", "Company", "Role", "Type", "Package", "Date", "Status", ""]}>
            {placements.map((p) => (
              <tr key={p.id}>
                <Td className="font-medium text-slate-900">
                  <Link href={`/students/${p.studentId}`} className="hover:text-brand-600 hover:underline">
                    {p.student.name}
                  </Link>
                </Td>
                <Td>{p.student.batch.name}</Td>
                <Td>{p.companyName}</Td>
                <Td>{p.role}</Td>
                <Td>{humanize(p.type)}</Td>
                <Td>{p.packageCTC ?? "—"}</Td>
                <Td className="whitespace-nowrap">{formatDate(p.placementDate)}</Td>
                <Td>
                  <Badge tone={STATUS_TONE[p.status]}>{humanize(p.status)}</Badge>
                </Td>
                <Td>
                  <div className="flex justify-end gap-2">
                    <LinkButton href={`/placements/${p.id}/edit`} variant="secondary">
                      Edit
                    </LinkButton>
                    <DeleteButton action={deletePlacement} id={p.id} />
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
