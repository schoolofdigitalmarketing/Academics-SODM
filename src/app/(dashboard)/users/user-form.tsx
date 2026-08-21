"use client";

import { useState } from "react";
import type { User } from "@prisma/client";

import type { ActionState } from "@/lib/forms";
import { Field, FormGrid, Input, LinkButton, Select } from "@/components/ui";
import { FormShell } from "@/components/form-shell";

export function UserForm({
  action,
  user,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  user?: User;
}) {
  const [role, setRole] = useState<string>(user?.role ?? "FACULTY");

  return (
    <FormShell
      action={action}
      footer={
        <LinkButton href="/users" variant="ghost">
          Cancel
        </LinkButton>
      }
    >
      {user ? <input type="hidden" name="id" value={user.id} /> : null}

      <FormGrid>
        <Field label="Full name">
          <Input name="name" defaultValue={user?.name} required />
        </Field>
        <Field label="Email" hint="This is what they sign in with.">
          <Input name="email" type="email" defaultValue={user?.email} required />
        </Field>
        <Field label="Designation">
          <Input name="designation" defaultValue={user?.designation ?? ""} placeholder="Assistant Professor" />
        </Field>
        <Field label="Role">
          <Select name="role" value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="FACULTY">Faculty</option>
            <option value="ADMIN">HOD / Admin</option>
          </Select>
        </Field>
        {user ? null : (
          <Field label="Temporary password" hint="Share it with them; they can be reset later.">
            <Input name="password" type="text" minLength={8} required />
          </Field>
        )}
      </FormGrid>

      <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
        <label className="flex items-start gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            name="specialCareAccess"
            defaultChecked={user?.specialCareAccess}
            disabled={role === "ADMIN"}
            className="mt-0.5 h-4 w-4 rounded border-slate-300"
          />
          <span>
            Access to student special care records
            <span className="block text-xs text-slate-500">
              {role === "ADMIN"
                ? "Admins always have this access."
                : "Grant this only to counsellors — it exposes sensitive personal notes."}
            </span>
          </span>
        </label>

        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            name="isActive"
            defaultChecked={user?.isActive ?? true}
            className="h-4 w-4 rounded border-slate-300"
          />
          Account active
        </label>
      </div>
    </FormShell>
  );
}
