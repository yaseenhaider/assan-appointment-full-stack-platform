"use client";

import { Download, FileText } from "lucide-react";
import { Modal } from "@/frontend/components/ui/Modal";
import type { AttachmentDTO } from "@/shared/types";

export function AttachmentModal({
  attachment,
  patientName,
  onClose,
}: {
  attachment: AttachmentDTO | null;
  patientName?: string;
  onClose: () => void;
}) {
  const isPdf = attachment?.dataUrl.startsWith("data:application/pdf");

  return (
    <Modal
      open={attachment !== null}
      onClose={onClose}
      title="Medical Report / Attachment"
      description={
        attachment
          ? `${attachment.name}${patientName ? ` · ${patientName}` : ""}`
          : undefined
      }
      wide
    >
      {attachment && (
        <div className="space-y-4">
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
            {isPdf ? (
              <iframe
                src={attachment.dataUrl}
                title={attachment.name}
                className="h-[60vh] min-h-[420px] w-full border-0"
              />
            ) : (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={attachment.dataUrl}
                alt={attachment.name}
                className="max-h-[60vh] w-full object-contain"
              />
            )}
          </div>

          <div className="flex items-center justify-between gap-3 pt-1">
            <span className="flex items-center gap-1.5 text-xs text-slate-500">
              <FileText className="h-3.5 w-3.5" />
              Uploaded {new Date(attachment.uploadedAt).toLocaleDateString("en-US", { dateStyle: "medium" })}
            </span>
            <div className="flex items-center gap-2">
              <button type="button" onClick={onClose} className="btn btn-secondary btn-sm">
                Close
              </button>
              <a
                href={attachment.dataUrl}
                download={attachment.name}
                className="btn btn-primary btn-sm"
              >
                <Download className="h-3.5 w-3.5" />
                Download
              </a>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
