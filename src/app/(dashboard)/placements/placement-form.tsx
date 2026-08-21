"use client";

import type { PlacementRecord } from "@prisma/client";

import { toDateInput } from "@/lib/format";
import type { ActionState } from "@/lib/forms";
import { Field, FormGrid, Input, LinkButton, Select } from "@/components/ui";
import { FormShell } from "@/components/form-shell";

export function PlacementForm({
  action,
  students,
  placement,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  students: { id: string; name: string; rollNo: string; batch: { name: string } }[];
  placement?: PlacementRecord;
}) {
  return (
    <FormShell
      action={action}
      footer={
        <LinkButton href="/placements" variant="ghost">
          Cancel
        </LinkButton>
      }
    >
      {placement ? <input type="hidden" name="id" value={placement.id} /> : null}

      <FormGrid>
        <Field label="Student">
          <Select name="studentId" defaultValue={placement?.studentId} required>
            <option value="">Select a student…</option>
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.rollNo} — {s.name} ({s.batch.name})
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Company">
          <Input name="companyName" defaultValue={placement?.companyName} required />
        </Field>
        <Field label="Role">
          <Input name="role" defaultValue={placement?.role} required />
        </Field>
        <Field label="Type">
          <Select name="type" defaultValue={placement?.type ?? "FULL_TIME"}>
            <option value="FULL_TIME">Full time</option>
            <option value="INTERNSHIP">Internship</option>
          </Select>
        </Field>
        <Field label="Package / stipend" hint="Free text, e.g. 6 LPA or ₹20,000/month.">
          <Input name="packageCTC" defaultValue={placement?.packageCTC ?? ""} />
        </Field>
        <Field label="Date">
          <Input name="placementDate" type="date" defaultValue={toDateInput(placement?.placementDate)} required />
        </Field>
        <Field label="Status">
          <Select name="status" defaultValue={placement?.status ?? "OFFERED"}>
            <option value="OFFERED">Offered</option>
            <option value="JOINED">Joined</option>
            <option value="DECLINED">Declined</option>
          </Select>
        </Field>
      </FormGrid>
    </FormShell>
  );
}
