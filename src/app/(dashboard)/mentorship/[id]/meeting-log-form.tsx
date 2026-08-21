"use client";

import { useActionState } from "react";

import { addMeetingLog } from "@/lib/actions/mentorship";
import { toDateInput } from "@/lib/format";
import type { ActionState } from "@/lib/forms";
import { Card, Field, FormError, FormGrid, Input, Textarea } from "@/components/ui";
import { SubmitButton } from "@/components/form-shell";

export function MeetingLogForm({ assignmentId }: { assignmentId: string }) {
  const [state, formAction] = useActionState<ActionState, FormData>(addMeetingLog, {});

  return (
    <Card className="p-5">
      <h2 className="mb-4 text-sm font-semibold text-slate-800">Log a meeting</h2>
      <form action={formAction} className="space-y-4">
        <FormError message={state.error} />
        <input type="hidden" name="assignmentId" value={assignmentId} />

        <FormGrid>
          <Field label="Meeting date">
            <Input name="meetingDate" type="date" defaultValue={toDateInput(new Date())} required />
          </Field>
          <Field label="Next meeting" hint="Optional.">
            <Input name="nextMeetingDate" type="date" />
          </Field>
        </FormGrid>

        <Field label="What was discussed">
          <Textarea name="notes" rows={3} required />
        </Field>
        <FormGrid>
          <Field label="Progress summary">
            <Textarea name="progressSummary" rows={2} />
          </Field>
          <Field label="Action items">
            <Textarea name="actionItems" rows={2} />
          </Field>
        </FormGrid>

        <SubmitButton label="Save meeting log" />
      </form>
    </Card>
  );
}
