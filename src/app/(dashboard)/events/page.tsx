import Link from "next/link";

import { requireUser } from "@/lib/auth";
import { APPROVAL_TONE, formatDate, humanize } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { Badge, Card, EmptyState, LinkButton, PageHeader, Select, Table, Td } from "@/components/ui";

export default async function EventsPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string; status?: string }>;
}) {
  await requireUser();
  const { type, status } = await searchParams;

  const events = await prisma.event.findMany({
    where: {
      type: (type as "DEPARTMENTAL" | "CAMPUS" | "EXTERNAL") || undefined,
      status: (status as "PLANNED" | "COMPLETED" | "CANCELLED") || undefined,
    },
    include: {
      organizers: { include: { user: { select: { name: true } } } },
      _count: { select: { achievements: true } },
    },
    orderBy: { startDate: "desc" },
  });

  return (
    <>
      <PageHeader
        title="Events"
        description="Departmental and campus events, workshops and competitions."
        action={<LinkButton href="/events/new">Add event</LinkButton>}
      />

      <form className="mb-4 flex flex-wrap gap-2">
        <Select name="type" defaultValue={type ?? ""} className="max-w-[180px]">
          <option value="">All types</option>
          <option value="DEPARTMENTAL">Departmental</option>
          <option value="CAMPUS">Campus</option>
          <option value="EXTERNAL">External</option>
        </Select>
        <Select name="status" defaultValue={status ?? ""} className="max-w-[180px]">
          <option value="">Any status</option>
          <option value="PLANNED">Planned</option>
          <option value="COMPLETED">Completed</option>
          <option value="CANCELLED">Cancelled</option>
        </Select>
        <button
          type="submit"
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Filter
        </button>
      </form>

      <Card>
        {events.length === 0 ? (
          <EmptyState
            message="No events recorded yet."
            action={<LinkButton href="/events/new">Add event</LinkButton>}
          />
        ) : (
          <Table head={["Event", "Type", "Date", "Organisers", "Achievements", "Status", "Approval"]}>
            {events.map((event) => (
              <tr key={event.id}>
                <Td className="font-medium text-slate-900">
                  <Link href={`/events/${event.id}`} className="hover:text-brand-600 hover:underline">
                    {event.name}
                  </Link>
                  {event.category ? (
                    <span className="block text-xs font-normal text-slate-500">{event.category}</span>
                  ) : null}
                </Td>
                <Td>{humanize(event.type)}</Td>
                <Td className="whitespace-nowrap">{formatDate(event.startDate)}</Td>
                <Td className="text-slate-500">
                  {event.organizers.map((o) => o.user.name).join(", ") || "—"}
                </Td>
                <Td>{event._count.achievements}</Td>
                <Td>
                  <Badge tone={event.status === "COMPLETED" ? "green" : event.status === "CANCELLED" ? "red" : "blue"}>
                    {humanize(event.status)}
                  </Badge>
                </Td>
                <Td>
                  <Badge tone={APPROVAL_TONE[event.approvalStatus]}>{humanize(event.approvalStatus)}</Badge>
                </Td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
    </>
  );
}
