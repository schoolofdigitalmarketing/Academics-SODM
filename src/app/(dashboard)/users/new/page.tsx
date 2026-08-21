import { createUser } from "@/lib/actions/users";
import { requireAdmin } from "@/lib/auth";
import { PageHeader } from "@/components/ui";

import { UserForm } from "../user-form";

export default async function NewUserPage() {
  await requireAdmin();
  return (
    <>
      <PageHeader title="Add user" description="Create a sign-in for a member of the department." />
      <UserForm action={createUser} />
    </>
  );
}
