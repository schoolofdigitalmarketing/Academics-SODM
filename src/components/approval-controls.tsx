import { Badge, Button } from "@/components/ui";
import { APPROVAL_TONE, humanize } from "@/lib/format";

/**
 * HOD sign-off strip, shared by events and both achievement modules — these
 * are the records that feed department and accreditation reporting.
 */
export function ApprovalControls({
  id,
  status,
  action,
  canApprove,
}: {
  id: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  action: (formData: FormData) => Promise<void>;
  canApprove: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
      <span className="text-sm text-slate-600">Approval</span>
      <Badge tone={APPROVAL_TONE[status]}>{humanize(status)}</Badge>

      {canApprove ? (
        <div className="ml-auto flex gap-2">
          {status !== "APPROVED" ? (
            <form action={action}>
              <input type="hidden" name="id" value={id} />
              <input type="hidden" name="approvalStatus" value="APPROVED" />
              <Button type="submit" variant="secondary">
                Approve
              </Button>
            </form>
          ) : null}
          {status !== "REJECTED" ? (
            <form action={action}>
              <input type="hidden" name="id" value={id} />
              <input type="hidden" name="approvalStatus" value="REJECTED" />
              <Button type="submit" variant="danger">
                Reject
              </Button>
            </form>
          ) : null}
        </div>
      ) : (
        <span className="ml-auto text-xs text-slate-400">Awaiting the HOD</span>
      )}
    </div>
  );
}
