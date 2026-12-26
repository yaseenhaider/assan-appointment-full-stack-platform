"use client";

import { useEffect, useState } from "react";
import { Download, FileText } from "lucide-react";
import { Modal } from "@/frontend/components/ui/Modal";
import { Notice } from "@/frontend/components/ui/Notice";
import { Spinner } from "@/frontend/components/ui/Spinner";
import { api } from "@/frontend/lib/api";
import type { AttachmentDTO } from "@/shared/types";

export function AttachmentModal({
  appointmentId,
  attachment,
  patientName,
  onClose,
}: {
  appointmentId?: string | null;
  attachment: AttachmentDTO | null;
  patientName?: string;
  onClose: () => void;
}) {
  const [dataUrl, setDataUrl] = useState<string | null>(attachment?.dataUrl ?? null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!attachment) {
      setDataUrl(null);
      setError("");
      setLoading(false);
      return;
    }
    if (attachment.dataUrl) {
      setDataUrl(attachment.dataUrl);
      setError("");
      setLoading(false);
      return;
    }
    if (!appointmentId) return;

    let cancelled = false;
    setLoading(true);
    setError("");
    setDataUrl(null);

    api<{ attachment: AttachmentDTO }>(`/api/appointments/${appointmentId}/attachment`).then(
      (res) => {
        if (cancelled) return;
        setLoading(false);
        if (!res.ok || !res.data.attachment.dataUrl) {
          setError(res.ok ? "Report file could not be loaded." : res.error);
          return;
        }
        setDataUrl(res.data.attachment.dataUrl);
      }
    );

    return () => {
      cancelled = true;
    };
  }, [appointmentId, attachment]);

  const isPdf = Boolean(dataUrl?.startsWith("data:application/pdf"));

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
          {error && <Notice type="error">{error}</Notice>}

          <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
            {loading ? (
              <div className="flex h-64 items-center justify-center gap-2 text-sm text-slate-500">
                <Spinner />
                Loading report...
              </div>
            ) : dataUrl ? (
              isPdf ? (
                <iframe
                  src={dataUrl}
                  title={attachment.name}
                  className="h-[60vh] min-h-[420px] w-full border-0"
                />
              ) : (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={dataUrl}
                  alt={attachment.name}
                  className="max-h-[60vh] w-full object-contain"
                />
              )
            ) : (
              <div className="flex h-48 items-center justify-center text-sm text-slate-500">
                Preview unavailable.
              </div>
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
              {dataUrl && (
                <a
                  href={dataUrl}
                  download={attachment.name}
                  className="btn btn-primary btn-sm"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
