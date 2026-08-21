"use client";

import { useActionState } from "react";

import { recordDelivery } from "@/lib/actions/academics";
import { toDateInput } from "@/lib/format";
import type { ActionState } from "@/lib/forms";
import { FormError, Input } from "@/components/ui";
import { SubmitButton } from "@/components/form-shell";

/**
 * Inline logging next to each planned session — the variance status is derived
 * from the two dates on the server, never typed in here.
 */
export function DeliveryRowForm({
  sessionPlanId,
  plannedDate,
  plannedTopic,
  actualDate,
  topicCovered,
  remarks,
}: {
  sessionPlanId: string;
  plannedDate: Date;
  plannedTopic: string;
  actualDate?: Date | null;
  topicCovered?: string | null;
  remarks?: string | null;
}) {
  const [state, formAction] = useActionState<ActionState, FormData>(recordDelivery, {});

  return (
    <form action={formAction} className="space-y-2">
      <FormError message={state.error} />
      <input type="hidden" name="sessionPlanId" value={sessionPlanId} />
      <div className="flex flex-wrap items-end gap-2">
        <Input
          name="actualDate"
          type="date"
          defaultValue={toDateInput(actualDate ?? plannedDate)}
          required
          className="max-w-[150px]"
          aria-label="Actual date"
        />
        <Input
          name="topicCovered"
          defaultValue={topicCovered ?? plannedTopic}
          required
          placeholder="Topic covered"
          className="max-w-[240px]"
          aria-label="Topic covered"
        />
        <Input
          name="remarks"
          defaultValue={remarks ?? ""}
          placeholder="Remarks"
          className="max-w-[200px]"
          aria-label="Remarks"
        />
        <SubmitButton label={actualDate ? "Update" : "Log"} />
      </div>
    </form>
  );
}
