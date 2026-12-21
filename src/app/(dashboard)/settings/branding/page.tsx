import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { canManageBranding } from "@/lib/rbac";
import { Card, EmptyState, PageHeader } from "@/components/ui";
import { BrandingForm } from "@/components/deck/branding-form";

export default async function BrandingPage() {
  const user = await requireUser();
  if (!canManageBranding(user)) {
    return (
      <>
        <PageHeader title="Branding" />
        <Card>
          <EmptyState message="Only the HOD and the Director can change campus branding." />
        </Card>
      </>
    );
  }

  const brand = await prisma.brandSettings.findUnique({ where: { id: "singleton" } });

  return (
    <>
      <PageHeader
        title="Branding"
        description="The logo and names the Director's monthly deck is built with."
      />
      <BrandingForm
        directorName={brand?.directorName ?? ""}
        campusLabel={brand?.campusLabel ?? ""}
        logoUrl={brand?.logoBlobUrl ?? null}
      />
    </>
  );
}
