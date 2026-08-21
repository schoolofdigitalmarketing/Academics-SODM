"use client";

import type { Batch, Student } from "@prisma/client";

import type { ActionState } from "@/lib/forms";
import { Field, FormGrid, Input, LinkButton, Select } from "@/components/ui";
import { FormShell } from "@/components/form-shell";

export function StudentForm({
  action,
  batches,
  student,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  batches: Batch[];
  student?: Student;
}) {
  return (
    <FormShell
      action={action}
      footer={
        <LinkButton href={student ? `/students/${student.id}` : "/students"} variant="ghost">
          Cancel
        </LinkButton>
      }
    >
      {student ? <input type="hidden" name="id" value={student.id} /> : null}

      <FormGrid>
        <Field label="Roll number">
          <Input name="rollNo" defaultValue={student?.rollNo} required />
        </Field>
        <Field label="Full name">
          <Input name="name" defaultValue={student?.name} required />
        </Field>
        <Field label="Email">
          <Input name="email" type="email" defaultValue={student?.email ?? ""} />
        </Field>
        <Field label="Phone">
          <Input name="phone" defaultValue={student?.phone ?? ""} />
        </Field>
        <Field label="Batch">
          <Select name="batchId" defaultValue={student?.batchId} required>
            <option value="">Select a batch…</option>
            {batches.map((batch) => (
              <option key={batch.id} value={batch.id}>
                {batch.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Current semester">
          <Input name="currentSemester" type="number" min={1} max={12} defaultValue={student?.currentSemester ?? ""} />
        </Field>
        <Field label="Admission year">
          <Input
            name="admissionYear"
            type="number"
            defaultValue={student?.admissionYear ?? new Date().getFullYear()}
            required
          />
        </Field>
        <Field label="Status">
          <Select name="status" defaultValue={student?.status ?? "ACTIVE"}>
            <option value="ACTIVE">Active</option>
            <option value="GRADUATED">Graduated</option>
            <option value="DROPPED">Dropped</option>
          </Select>
        </Field>
      </FormGrid>
    </FormShell>
  );
}
