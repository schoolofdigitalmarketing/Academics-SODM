"use client";

import type { MentorshipAssignment } from "@prisma/client";

import { toDateInput } from "@/lib/format";
import type { ActionState } from "@/lib/forms";
import { Field, FormGrid, Input, LinkButton, Select } from "@/components/ui";
import { FormShell } from "@/components/form-shell";

export function AssignmentForm({
  action,
  mentors,
  students,
  currentUserId,
  canAssignOthers,
  assignment,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  mentors: { id: string; name: string }[];
  students: { id: string; name: string; rollNo: string; batch: { name: string } }[];
  currentUserId: string;
  canAssignOthers: boolean;
  assignment?: MentorshipAssignment;
}) {
  return (
    <FormShell
      action={action}
      footer={
        <LinkButton
          href={assignment ? `/mentorship/${assignment.id}` : "/mentorship"}
          variant="ghost"
        >
          Cancel
        </LinkButton>
      }
    >
      {assignment ? <input type="hidden" name="id" value={assignment.id} /> : null}

      <FormGrid>
        <Field
          label="Mentor"
          hint={canAssignOthers ? undefined : "Faculty can only take on their own mentees."}
        >
          {canAssignOthers ? (
            <Select name="mentorId" defaultValue={assignment?.mentorId ?? currentUserId} required>
              {mentors.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </Select>
          ) : (
            <>
              <input type="hidden" name="mentorId" value={currentUserId} />
              <Input value={mentors.find((m) => m.id === currentUserId)?.name ?? ""} disabled />
            </>
          )}
        </Field>
        <Field label="Student">
          <Select name="studentId" defaultValue={assignment?.studentId} required>
            <option value="">Select a student…</option>
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.rollNo} — {s.name} ({s.batch.name})
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Start date">
          <Input
            name="startDate"
            type="date"
            defaultValue={toDateInput(assignment?.startDate ?? new Date())}
            required
          />
        </Field>
        <Field label="End date" hint="Leave blank while the mentorship is ongoing.">
          <Input name="endDate" type="date" defaultValue={toDateInput(assignment?.endDate)} />
        </Field>
      </FormGrid>

      <label className="flex items-center gap-2 text-sm text-slate-700">
        <input
          type="checkbox"
          name="isActive"
          defaultChecked={assignment?.isActive ?? true}
          className="h-4 w-4 rounded border-slate-300"
        />
        Currently active
      </label>
    </FormShell>
  );
}
