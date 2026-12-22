import { notFound } from "next/navigation";

import { updateUser } from "@/lib/actions/users";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { listActiveSchools } from "@/lib/campus/school-options";
import { PageHeader } from "@/components/ui";

import { UserForm } from "../../user-form";
import { ResetPasswordForm } from "./reset-password-form";

export default async function EditUserPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;

  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) notFound();

  const schools = await listActiveSchools();

  return (
    <>
      <PageHeader title="Manage user" description={user.email} />
      <div className="space-y-5">
        <UserForm action={updateUser} user={user} schools={schools} />
        <ResetPasswordForm userId={user.id} />
      </div>
    </>
  );
}
