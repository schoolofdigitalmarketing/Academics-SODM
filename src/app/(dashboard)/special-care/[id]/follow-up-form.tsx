"use client";

import { useActionState } from "react";

import { addFollowUp } from "@/lib/actions/specialCare";
import { toDateInput } from "@/lib/format";
import type { ActionState } from "@/lib/forms";
import { Card, Field, FormError, FormGrid, Input, Textarea } from "@/components/ui";
import { SubmitButton } from "@/components/form-shell";

export function FollowUpForm({ careRecordId }: { careRecordId: string }) {
  const [state, formAction] = useActionState<ActionState, FormData>(addFollowUp, {});

  return (
    <Card className="p-5">
      <h2 className="mb-4 text-sm font-semibold text-slate-800">Record a follow-up</h2>
      <form action={formAction} className="space-y-4">
        <FormError message={state.error} />
        <input type="hidden" name="careRecordId" value={careRecordId} />

        <FormGrid>
          <Field label="Date">
            <Input name="actionDate" type="date" defaultValue={toDateInput(new Date())} required />
          </Field>
        </FormGrid>

        <Field label="Action taken">
          <Textarea name="actionTaken" rows={3} required />
        </Field>
        <Field label="Next steps">
          <Textarea name="nextSteps" rows={2} />
        </Field>

        <SubmitButton label="Save follow-up" />
      </form>
    </Card>
  );
}
