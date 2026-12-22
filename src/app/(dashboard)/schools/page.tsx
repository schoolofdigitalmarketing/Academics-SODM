import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { canManageBranding } from "@/lib/rbac";
import { Card, EmptyState, PageHeader } from "@/components/ui";
import { SchoolRowForm } from "@/components/campus/school-row-form";

export default async function SchoolsPage() {
  const user = await requireUser();
  if (!canManageBranding(user)) {
    return (
      <>
        <PageHeader title="Schools" />
        <Card>
          <EmptyState message="Only the HOD and the Director can edit the school list." />
        </Card>
      </>
    );
  }

  const schools = await prisma.school.findMany({ orderBy: { deckOrder: "asc" } });

  return (
    <>
      <PageHeader
        title="Schools"
        description="The schools that appear in the Director's monthly deck, in slide order."
      />

      <Card className="p-5">
        <p className="mb-4 text-sm text-slate-500">
          <strong className="font-medium text-slate-700">Slide tag</strong> is what prints on the red
          block — &ldquo;SOC &amp; SODA&rdquo; for a shared slide.{" "}
          <strong className="font-medium text-slate-700">Slide group</strong> is how two schools come
          to share one: give them the same group. Codes are fixed; everything else is editable.
        </p>

        {schools.length === 0 ? (
          <EmptyState message="No schools yet. Run the seed to create them." />
        ) : (
          <div className="space-y-2">
            <div className="hidden gap-3 px-1 text-xs font-medium uppercase tracking-wide text-slate-400 sm:grid sm:grid-cols-[4rem_1.8fr_1fr_1fr_4.5rem_5rem_5rem]">
              <span>Code</span>
              <span>Full name</span>
              <span>Slide tag</span>
              <span>Slide group</span>
              <span>Order</span>
              <span>Status</span>
              <span />
            </div>
            {schools.map((school) => (
              <SchoolRowForm key={school.id} school={school} />
            ))}
          </div>
        )}
      </Card>
    </>
  );
}
