"use client";

import type { AlumniProfile } from "@prisma/client";

import { saveAlumniProfile } from "@/lib/actions/extras";
import { Field, FormGrid, Input, LinkButton } from "@/components/ui";
import { FormShell } from "@/components/form-shell";

export function AlumniForm({
  studentId,
  profile,
}: {
  studentId: string;
  profile: AlumniProfile | null;
}) {
  return (
    <FormShell
      action={saveAlumniProfile}
      footer={
        <LinkButton href="/alumni" variant="ghost">
          Cancel
        </LinkButton>
      }
    >
      <input type="hidden" name="studentId" value={studentId} />

      <FormGrid>
        <Field label="Current employer">
          <Input name="currentEmployer" defaultValue={profile?.currentEmployer ?? ""} />
        </Field>
        <Field label="Designation">
          <Input name="designation" defaultValue={profile?.designation ?? ""} />
        </Field>
        <Field label="Contact email">
          <Input name="contactEmail" type="email" defaultValue={profile?.contactEmail ?? ""} />
        </Field>
        <Field label="LinkedIn">
          <Input name="linkedIn" type="url" defaultValue={profile?.linkedIn ?? ""} />
        </Field>
        <Field label="Higher studies" hint="Course and institution, if they went on to study.">
          <Input name="higherStudies" defaultValue={profile?.higherStudies ?? ""} />
        </Field>
      </FormGrid>
    </FormShell>
  );
}
