"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  FileText,
  Mic,
  MicOff,
  Paperclip,
  PhoneOff,
  ShieldCheck,
  Video,
  VideoOff,
} from "lucide-react";
import { Avatar } from "@/frontend/components/ui/Avatar";
import { AttachmentModal } from "@/frontend/components/dashboard/AttachmentModal";
import { PrescriptionModal } from "@/frontend/components/dashboard/PrescriptionModal";
import { Notice } from "@/frontend/components/ui/Notice";
import { Spinner } from "@/frontend/components/ui/Spinner";
import { api } from "@/frontend/lib/api";
import { doctorTitle, formatDate, formatTime } from "@/frontend/lib/format";
import type { AppointmentDTO, UserRole } from "@/shared/types";

export function VideoCallRoom({
  provider,
  embedUrl,
  appointment,
  roomName,
  jitsiDomain,
  displayName,
  endsAt,
  role,
}: {
  provider: "daily" | "jitsi";
  embedUrl?: string;
  appointment: AppointmentDTO;
  roomName: string;
  jitsiDomain: string;
  displayName: string;
  endsAt: string;
  role: UserRole;
}) {
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [camOn, setCamOn] = useState(true);
  const [micOn, setMicOn] = useState(true);
  const [mediaReady, setMediaReady] = useState(false);
  const [mediaNote, setMediaNote] = useState("");
  const [inCall, setInCall] = useState(false);
  const [copied, setCopied] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [expired, setExpired] = useState(() => Date.now() > new Date(endsAt).getTime());
  const [rxOpen, setRxOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [currentAppt, setCurrentAppt] = useState(appointment);
  const [error, setError] = useState("");

  const backHref = `/dashboard/${role}/appointments`;
  const counterpart =
    role === "doctor"
      ? { name: appointment.patient.name, sub: appointment.patient.email, avatar: appointment.patient.avatar }
      : {
          name: doctorTitle(appointment.doctor.name),
          sub: appointment.doctor.specialty,
          avatar: appointment.doctor.avatar,
        };

  const isDailyEmbedded = provider === "daily" && Boolean(embedUrl);

  const jitsiHashParams = [
    `userInfo.displayName=${encodeURIComponent(JSON.stringify(displayName))}`,
    `config.startWithAudioMuted=${!micOn}`,
    `config.startWithVideoMuted=${!camOn}`,
    "config.prejoinPageEnabled=false",
    "config.disableDeepLinking=true",
  ].join("&");

  const fallbackCallUrl = `https://${jitsiDomain}/${roomName}#${jitsiHashParams}`;

  // Start local camera/mic preview while in the pre-call lobby
  useEffect(() => {
    if (inCall || expired) return;
    let active = true;

    async function startPreview() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setMediaNote("Camera preview unavailable in this browser.");
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
        setMediaReady(true);
      } catch {
        setMediaNote("Camera or microphone permission not granted yet. You can allow it when joining the call.");
        setCamOn(false);
      }
    }

    void startPreview();

    return () => {
      active = false;
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };
  }, [inCall, expired]);

  // Live expiry monitor: closes call automatically once slot + 30-min grace window ends
  useEffect(() => {
    const endMs = new Date(endsAt).getTime();
    if (Date.now() > endMs) {
      setExpired(true);
      setInCall(false);
      return;
    }
    const timer = window.setInterval(() => {
      if (Date.now() > endMs) {
        setExpired(true);
        setInCall(false);
        streamRef.current?.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
        setMediaReady(false);
        window.clearInterval(timer);
      }
    }, 10_000);
    return () => window.clearInterval(timer);
  }, [endsAt]);

  function toggleCamera() {
    const next = !camOn;
    setCamOn(next);
    streamRef.current?.getVideoTracks().forEach((t) => {
      t.enabled = next;
    });
  }

  function toggleMic() {
    const next = !micOn;
    setMicOn(next);
    streamRef.current?.getAudioTracks().forEach((t) => {
      t.enabled = next;
    });
  }

  function handleJoinCall() {
    // Release preview tracks so the live embedded room can claim camera/mic cleanly
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setMediaReady(false);

    if (isDailyEmbedded) {
      setInCall(true);
    } else {
      setInCall(true);
      window.open(fallbackCallUrl, "_blank", "noopener,noreferrer");
    }
  }

  async function copyLink() {
    try {
      const shareUrl = isDailyEmbedded && embedUrl ? embedUrl.split("?")[0] : `https://${jitsiDomain}/${roomName}`;
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  }

  async function markCompleted() {
    setCompleting(true);
    setError("");
    const result = await api(`/api/appointments/${appointment.id}`, {
      method: "PATCH",
      body: { status: "Completed" },
    });
    setCompleting(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    router.push(backHref);
    router.refresh();
  }

  return (
    <div className="space-y-5">
      {/* Top Bar */}
      <div className="card flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Link href={backHref} className="btn btn-secondary btn-sm" aria-label="Back to appointments">
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <Avatar name={counterpart.name} src={counterpart.avatar} size={42} />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-sm font-semibold text-slate-900">{counterpart.name}</h1>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
                <Video className="h-3 w-3" />
                {inCall && isDailyEmbedded ? "Live call" : "Video consultation"}
              </span>
            </div>
            <p className="truncate text-xs text-slate-500">
              {counterpart.sub} · {formatDate(appointment.date)} at {formatTime(appointment.time)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {inCall && isDailyEmbedded && embedUrl && (
            <a
              href={embedUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-secondary btn-sm"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Pop out
            </a>
          )}
          {currentAppt.attachment && (
            <button
              type="button"
              onClick={() => setReportOpen(true)}
              className="btn btn-secondary btn-sm"
            >
              <Paperclip className="h-3.5 w-3.5" />
              Lab report
            </button>
          )}
          {role === "doctor" && (
            <>
              <button
                type="button"
                onClick={() => setRxOpen(true)}
                className="btn btn-secondary btn-sm"
              >
                <FileText className="h-3.5 w-3.5" />
                {currentAppt.prescription ? "Edit Rx" : "Write Rx"}
              </button>
              <button
                type="button"
                disabled={completing}
                onClick={markCompleted}
                className="btn btn-primary btn-sm"
              >
                {completing ? <Spinner className="h-3.5 w-3.5" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                Complete visit
              </button>
            </>
          )}
          {inCall && isDailyEmbedded ? (
            <button
              type="button"
              onClick={() => setInCall(false)}
              className="btn btn-danger btn-sm"
            >
              <PhoneOff className="h-3.5 w-3.5" />
              End call
            </button>
          ) : (
            <Link href={backHref} className="btn btn-danger btn-sm">
              <PhoneOff className="h-3.5 w-3.5" />
              Leave
            </Link>
          )}
        </div>
      </div>

      {error && <Notice type="error">{error}</Notice>}

      {expired ? (
        <div className="card p-8 text-center">
          <Notice type="error">Consultation time has ended. This video room is now closed.</Notice>
          <div className="mt-5">
            <Link href={backHref} className="btn btn-primary btn-sm">
              Back to appointments
            </Link>
          </div>
        </div>
      ) : inCall && isDailyEmbedded && embedUrl ? (
        /* Embedded Live Daily.co Consultation Room inside Dashboard */
        <div className="card overflow-hidden bg-slate-950">
          <iframe
            src={embedUrl}
            title={`Video consultation with ${counterpart.name}`}
            allow="camera; microphone; fullscreen; speaker; display-capture; autoplay"
            className="h-[72vh] min-h-[540px] w-full border-0"
          />
        </div>
      ) : (
        /* Pre-Call Lobby Grid */
        <div className="grid gap-6 lg:grid-cols-5">
          {/* Camera Preview Card */}
          <div className="card overflow-hidden lg:col-span-3">
            <div className="relative flex aspect-video items-center justify-center bg-slate-900">
              <video
                ref={videoRef}
                autoPlay
                muted
                playsInline
                className={`h-full w-full object-cover ${mediaReady && camOn ? "block" : "hidden"}`}
              />

              {(!mediaReady || !camOn) && (
                <div className="flex flex-col items-center gap-3 px-6 text-center">
                  <Avatar name={displayName} size={76} />
                  <p className="text-sm font-medium text-white">{displayName}</p>
                  <p className="max-w-xs text-xs text-slate-400">
                    {inCall && !isDailyEmbedded
                      ? "Call opened in a separate tab. Click Join Video Call again if you need to rejoin."
                      : mediaNote || "Camera is turned off"}
                  </p>
                </div>
              )}

              {/* Preview Controls */}
              <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-2.5 rounded-full bg-slate-950/75 px-3 py-2 backdrop-blur">
                <button
                  type="button"
                  onClick={toggleMic}
                  aria-label={micOn ? "Mute microphone" : "Unmute microphone"}
                  className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors ${
                    micOn
                      ? "bg-slate-800 text-white hover:bg-slate-700"
                      : "bg-red-600 text-white hover:bg-red-700"
                  }`}
                >
                  {micOn ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
                </button>
                <button
                  type="button"
                  onClick={toggleCamera}
                  aria-label={camOn ? "Turn camera off" : "Turn camera on"}
                  className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors ${
                    camOn
                      ? "bg-slate-800 text-white hover:bg-slate-700"
                      : "bg-red-600 text-white hover:bg-red-700"
                  }`}
                >
                  {camOn ? <Video className="h-4 w-4" /> : <VideoOff className="h-4 w-4" />}
                </button>
              </div>
            </div>
          </div>

          {/* Ready to Join Card */}
          <div className="card flex flex-col justify-between p-6 lg:col-span-2">
            <div className="space-y-5">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Ready to join?</h2>
                <p className="mt-1 text-sm text-slate-500">
                  {isDailyEmbedded
                    ? `Your encrypted video room with ${counterpart.name} will open right inside this page.`
                    : `Join the private video consultation room with ${counterpart.name}.`}
                </p>
              </div>

              <div className="space-y-2.5 rounded-xl bg-slate-50 p-4 text-sm">
                <div className="flex items-center gap-2.5 text-slate-700">
                  <CalendarDays className="h-4 w-4 text-blue-600" />
                  <span>{formatDate(appointment.date)}</span>
                </div>
                <div className="flex items-center gap-2.5 text-slate-700">
                  <Clock className="h-4 w-4 text-brand-teal" />
                  <span>{formatTime(appointment.time)}</span>
                </div>
                <div className="flex items-center gap-2.5 text-slate-700">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  <span className="truncate font-mono text-xs text-slate-500">{roomName}</span>
                </div>
              </div>
            </div>

            <div className="mt-6 space-y-2.5">
              <button
                type="button"
                onClick={handleJoinCall}
                className="btn w-full bg-brand-teal py-3 text-white shadow-sm hover:bg-[#108d78]"
              >
                <Video className="h-4 w-4" />
                Join Video Call
              </button>

              <button type="button" onClick={copyLink} className="btn btn-secondary w-full">
                {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
                {copied ? "Room link copied" : "Copy call link"}
              </button>
            </div>
          </div>
        </div>
      )}

      <PrescriptionModal
        appointment={rxOpen ? currentAppt : null}
        mode="edit"
        onClose={() => setRxOpen(false)}
        onSaved={(updated) => setCurrentAppt(updated)}
      />

      <AttachmentModal
        appointmentId={reportOpen ? currentAppt.id : null}
        attachment={reportOpen ? currentAppt.attachment ?? null : null}
        patientName={currentAppt.patient.name}
        onClose={() => setReportOpen(false)}
      />
    </div>
  );
}
