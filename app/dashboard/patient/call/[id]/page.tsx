import Link from "next/link";
import { VideoOff } from "lucide-react";
import { requirePageUser } from "@/backend/lib/auth";
import { getVideoCallSession } from "@/backend/services/call.service";
import { EmptyState } from "@/frontend/components/ui/EmptyState";
import { VideoCallRoom } from "@/frontend/components/call/VideoCallRoom";

const MESSAGES = {
  not_found: { title: "Appointment not found", description: "This consultation could not be located." },
  forbidden: { title: "Access denied", description: "Only the assigned patient and doctor can join this call." },
  not_video: { title: "In-person visit", description: "Video calls are only available for Video appointments." },
  not_confirmed: {
    title: "Call not available yet",
    description: "The doctor must confirm this appointment before the video call can start.",
  },
  too_early: {
    title: "Call not open yet",
    description: "Video consultations open 10 minutes before the scheduled appointment time.",
  },
  expired: {
    title: "Consultation time ended",
    description: "This appointment's video call window has closed.",
  },
  provider_error: {
    title: "Video room unavailable",
    description: "Could not initialize the video consultation room. Please refresh and try again.",
  },
};

export default async function PatientCallPage({ params }: { params: { id: string } }) {
  const user = await requirePageUser("patient");
  const result = await getVideoCallSession(params.id, user);

  if (!result.ok) {
    const info = MESSAGES[result.reason];
    return (
      <div className="card">
        <EmptyState
          icon={VideoOff}
          title={info.title}
          description={info.description}
          action={
            <Link href="/dashboard/patient/appointments" className="btn btn-primary btn-sm">
              Back to appointments
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <VideoCallRoom
      provider={result.session.provider}
      embedUrl={result.session.embedUrl}
      appointment={result.session.appointment}
      roomName={result.session.roomName}
      jitsiDomain={result.session.jitsiDomain}
      displayName={result.session.displayName}
      endsAt={result.session.endsAt}
      role="patient"
    />
  );
}
