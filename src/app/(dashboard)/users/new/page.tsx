import { createUser } from "@/lib/actions/users";
import { requireAdmin } from "@/lib/auth";
import { listActiveSchools } from "@/lib/campus/school-options";
import { PageHeader } from "@/components/ui";

import { UserForm } from "../user-form";

export default async function NewUserPage() {
  await requireAdmin();
  const schools = await listActiveSchools();

  return (
    <>
      <PageHeader title="Add user" description="Create a sign-in for a member of the department." />
      <UserForm action={createUser} schools={schools} />
    </>
  );
}
