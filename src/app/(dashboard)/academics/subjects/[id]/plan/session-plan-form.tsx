"use client";

import { useActionState } from "react";

import { addSessionPlan } from "@/lib/actions/academics";
import { toDateInput } from "@/lib/format";
import type { ActionState } from "@/lib/forms";
import { Card, Field, FormError, Input } from "@/components/ui";
import { SubmitButton } from "@/components/form-shell";

export function SessionPlanForm({
  subjectId,
  nextSessionNumber,
}: {
  subjectId: string;
  nextSessionNumber: number;
}) {
  const [state, formAction] = useActionState<ActionState, FormData>(addSessionPlan, {});

  return (
    <Card className="p-5">
      <h2 className="mb-4 text-sm font-semibold text-slate-800">Add a planned session</h2>
      <form action={formAction} className="space-y-4">
        <FormError message={state.error} />
        <input type="hidden" name="subjectId" value={subjectId} />

        <div className="grid gap-4 sm:grid-cols-4">
          <Field label="Session #">
            <Input name="sessionNumber" type="number" min={1} defaultValue={nextSessionNumber} required />
          </Field>
          <Field label="Topic">
            <Input name="topic" required />
          </Field>
          <Field label="Unit">
            <Input name="unit" placeholder="Unit 1" />
          </Field>
          <Field label="Planned date">
            <Input name="plannedDate" type="date" defaultValue={toDateInput(new Date())} required />
          </Field>
        </div>

        <SubmitButton label="Add session" />
      </form>
    </Card>
  );
}
