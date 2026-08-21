"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";

import type { ActionState } from "@/lib/forms";
import { Button, Card, FormError } from "@/components/ui";

export function SubmitButton({ label = "Save" }: { label?: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      {pending ? "Saving…" : label}
    </Button>
  );
}

/**
 * Shared wrapper for every create/edit form: runs the server action through
 * useActionState so validation and permission errors render inline.
 */
export function FormShell({
  action,
  children,
  submitLabel,
  footer,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  children: React.ReactNode;
  submitLabel?: string;
  footer?: React.ReactNode;
}) {
  const [state, formAction] = useActionState<ActionState, FormData>(action, {});

  return (
    <Card className="p-6">
      <form action={formAction} className="space-y-5">
        <FormError message={state.error} />
        {children}
        <div className="flex items-center gap-3 border-t border-slate-100 pt-4">
          <SubmitButton label={submitLabel} />
          {footer}
        </div>
      </form>
    </Card>
  );
}
