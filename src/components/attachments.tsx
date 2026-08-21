import { Paperclip } from "lucide-react";

import { removeAttachment } from "@/lib/actions/attachments";
import { listAttachments } from "@/lib/attachments";
import { requireUser } from "@/lib/auth";
import { formatBytes, formatDate } from "@/lib/format";
import { Badge } from "@/components/ui";
import { DeleteButton } from "@/components/delete-button";

import { UploadForm } from "./upload-form";

/**
 * Files panel shared by every module. Downloads go through /api/files/[id]
 * rather than linking the blob URL directly, so restricted records stay
 * restricted even for someone holding the raw link.
 */
export async function Attachments({
  entityType,
  entityId,
  returnTo,
}: {
  entityType: string;
  entityId: string;
  returnTo: string;
}) {
  const user = await requireUser();
  const files = await listAttachments(user, entityType, entityId);

  return (
    <section className="space-y-3">
      <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-800">
        <Paperclip className="h-4 w-4" strokeWidth={1.8} />
        Attachments
      </h2>

      {files.length === 0 ? (
        <p className="text-sm text-slate-500">No files attached yet.</p>
      ) : (
        <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
          {files.map((file) => (
            <li key={file.id} className="flex flex-wrap items-center gap-3 px-3 py-2.5">
              <a
                href={`/api/files/${file.id}`}
                className="text-sm font-medium text-brand-600 hover:underline"
              >
                {file.fileName}
              </a>
              <span className="text-xs text-slate-400">
                {formatBytes(file.sizeBytes)} · {file.uploadedBy.name} · {formatDate(file.createdAt)}
              </span>
              {file.driveBackedUpAt ? (
                <Badge tone="green">Backed up to Drive</Badge>
              ) : (
                <Badge tone="amber" >Drive backup pending</Badge>
              )}
              <div className="ml-auto">
                <DeleteButton
                  action={removeAttachment}
                  id={file.id}
                  label="Remove"
                  confirmMessage="Remove this file from the platform? The Google Drive backup copy is kept."
                />
              </div>
            </li>
          ))}
        </ul>
      )}

      <UploadForm entityType={entityType} entityId={entityId} returnTo={returnTo} />
    </section>
  );
}
