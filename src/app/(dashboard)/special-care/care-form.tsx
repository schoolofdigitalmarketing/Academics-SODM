"use client";

import type { StudentSpecialCare } from "@prisma/client";

import type { ActionState } from "@/lib/forms";
import { Field, FormGrid, Input, LinkButton, Select, Textarea } from "@/components/ui";
import { FormShell } from "@/components/form-shell";

export function CareForm({
  action,
  students,
  record,
  studentLabel,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  students?: { id: string; name: string; rollNo: string; batch: { name: string } }[];
  record?: StudentSpecialCare;
  studentLabel?: string;
}) {
  return (
    <FormShell
      action={action}
      footer={
        <LinkButton
          href={record ? `/special-care/${record.id}` : "/special-care"}
          variant="ghost"
        >
          Cancel
        </LinkButton>
      }
    >
      {record ? <input type="hidden" name="id" value={record.id} /> : null}

      <FormGrid>
        <Field label="Student">
          {students ? (
            <Select name="studentId" defaultValue={record?.studentId} required>
              <option value="">Select a student…</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.rollNo} — {s.name} ({s.batch.name})
                </option>
              ))}
            </Select>
          ) : (
            <>
              {/* The student on an existing record is fixed; raise a new one instead. */}
              <input type="hidden" name="studentId" value={record?.studentId ?? ""} />
              <Input value={studentLabel ?? ""} disabled />
            </>
          )}
        </Field>
        <Field label="Category">
          <Select name="category" defaultValue={record?.category ?? "ACADEMIC"}>
            <option value="ACADEMIC">Academic</option>
            <option value="HEALTH">Health</option>
            <option value="PERSONAL">Personal</option>
            <option value="FINANCIAL">Financial</option>
            <option value="OTHER">Other</option>
          </Select>
        </Field>
        <Field label="Severity">
          <Select name="severity" defaultValue={record?.severity ?? "MEDIUM"}>
            <option value="LOW">Low</option>
            <option value="MEDIUM">Medium</option>
            <option value="HIGH">High</option>
          </Select>
        </Field>
        <Field label="Status">
          <Select name="status" defaultValue={record?.status ?? "OPEN"}>
            <option value="OPEN">Open</option>
            <option value="MONITORING">Monitoring</option>
            <option value="RESOLVED">Resolved</option>
          </Select>
        </Field>
      </FormGrid>

      <Field
        label="Concern"
        hint="Visible only to the HOD and staff granted special-care access."
      >
        <Textarea name="description" defaultValue={record?.description} rows={5} required />
      </Field>
    </FormShell>
  );
}
