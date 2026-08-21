"use client";

import { useActionState } from "react";

import { resetPassword } from "@/lib/actions/users";
import type { ActionState } from "@/lib/forms";
import { Card, Field, FormError, Input } from "@/components/ui";
import { SubmitButton } from "@/components/form-shell";

export function ResetPasswordForm({ userId }: { userId: string }) {
  const [state, formAction] = useActionState<ActionState, FormData>(resetPassword, {});

  return (
    <Card className="p-6">
      <h2 className="text-sm font-semibold text-slate-800">Reset password</h2>
      <p className="mt-1 mb-4 text-sm text-slate-500">
        Sets a new password and signs this person out everywhere. Share the new password with them
        directly.
      </p>
      <form action={formAction} className="space-y-4">
        <FormError message={state.error} />
        {state.ok ? (
          <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
            Password updated. They will need to sign in again.
          </p>
        ) : null}
        <input type="hidden" name="id" value={userId} />
        <Field label="New password">
          <Input name="password" type="text" minLength={8} required className="max-w-xs" />
        </Field>
        <SubmitButton label="Reset password" />
      </form>
    </Card>
  );
}
