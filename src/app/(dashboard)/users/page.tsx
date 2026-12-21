import type { Role } from "@prisma/client";

import { requireAdmin } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { Badge, Card, LinkButton, PageHeader, Table, Td } from "@/components/ui";

const ROLE_LABEL: Record<Role, string> = {
  DIRECTOR: "Director",
  ADMIN: "HOD / Admin",
  FACULTY: "Faculty",
};

const ROLE_TONE: Record<Role, "blue" | "slate" | "amber"> = {
  DIRECTOR: "amber",
  ADMIN: "blue",
  FACULTY: "slate",
};

export default async function UsersPage() {
  await requireAdmin();

  const users = await prisma.user.findMany({
    orderBy: [{ isActive: "desc" }, { role: "asc" }, { name: "asc" }],
    include: { school: { select: { code: true } } },
  });

  return (
    <>
      <PageHeader
        title="Users & access"
        description="Who can sign in, and what they are allowed to see."
        action={<LinkButton href="/users/new">Add user</LinkButton>}
      />

      <Card>
        <Table head={["Name", "Email", "Role", "Special care", "Status", "Added", ""]}>
          {users.map((user) => (
            <tr key={user.id}>
              <Td className="font-medium text-slate-900">
                {user.name}
                {user.designation ? (
                  <span className="block text-xs font-normal text-slate-500">{user.designation}</span>
                ) : null}
              </Td>
              <Td className="text-slate-500">{user.email}</Td>
              <Td>
                <Badge tone={ROLE_TONE[user.role]}>{ROLE_LABEL[user.role]}</Badge>
                {user.school ? (
                  <span className="ml-1.5 text-xs text-slate-500">{user.school.code}</span>
                ) : null}
              </Td>
              <Td>{user.specialCareAccess ? <Badge tone="amber">Granted</Badge> : "—"}</Td>
              <Td>{user.isActive ? <Badge tone="green">Active</Badge> : <Badge tone="red">Disabled</Badge>}</Td>
              <Td className="text-slate-500">{formatDate(user.createdAt)}</Td>
              <Td>
                <div className="flex justify-end">
                  <LinkButton href={`/users/${user.id}/edit`} variant="secondary">
                    Manage
                  </LinkButton>
                </div>
              </Td>
            </tr>
          ))}
        </Table>
      </Card>
    </>
  );
}
