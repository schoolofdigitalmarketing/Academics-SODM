import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/ui";

export default async function DashboardPage() {
  const user = await requireUser();
  return <PageHeader title={`Welcome, ${user.name}`} />;
}
