"use client";

import type { Batch, Subject } from "@prisma/client";

import type { ActionState } from "@/lib/forms";
import { Field, FormGrid, Input, LinkButton, Select } from "@/components/ui";
import { FormShell } from "@/components/form-shell";

export function SubjectForm({
  action,
  batches,
  faculty,
  subject,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  batches: Batch[];
  faculty: { id: string; name: string }[];
  subject?: Subject;
}) {
  return (
    <FormShell
      action={action}
      footer={
        <LinkButton
          href={subject ? `/academics/subjects/${subject.id}` : "/academics/subjects"}
          variant="ghost"
        >
          Cancel
        </LinkButton>
      }
    >
      {subject ? <input type="hidden" name="id" value={subject.id} /> : null}

      <FormGrid>
        <Field label="Subject name">
          <Input name="name" defaultValue={subject?.name} required />
        </Field>
        <Field label="Subject code">
          <Input name="code" defaultValue={subject?.code} required />
        </Field>
        <Field label="Batch">
          <Select name="batchId" defaultValue={subject?.batchId} required>
            <option value="">Select a batch…</option>
            {batches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Semester">
          <Input name="semester" type="number" min={1} max={12} defaultValue={subject?.semester ?? 1} required />
        </Field>
        <Field label="Faculty" hint="Whoever teaches it can log its delivery.">
          <Select name="facultyId" defaultValue={subject?.facultyId ?? ""}>
            <option value="">Unassigned</option>
            {faculty.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </Select>
        </Field>
      </FormGrid>
    </FormShell>
  );
}
