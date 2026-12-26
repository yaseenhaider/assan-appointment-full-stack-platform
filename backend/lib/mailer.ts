import nodemailer from "nodemailer";

export interface SendResetEmailResult {
  delivered: boolean;
}

export function isSmtpConfigured(): boolean {
  return Boolean(process.env.SMTP_USER?.trim() && process.env.SMTP_PASS?.trim());
}

function createTransporter() {
  const host = process.env.SMTP_HOST?.trim() || "smtp.gmail.com";
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER!.trim();
  const pass = process.env.SMTP_PASS!.trim();
  const from = process.env.SMTP_FROM?.trim() || `"Assan Appointment" <${user}>`;

  return {
    from,
    transporter: nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      connectionTimeout: 6000,
      greetingTimeout: 6000,
      socketTimeout: 8000,
      auth: { user, pass },
    }),
  };
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function appUrl(): string {
  return (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "");
}

function isNonDeliverableTestEmail(address: string): boolean {
  const lower = address.trim().toLowerCase();
  return (
    lower.endsWith(".test") ||
    lower.endsWith(".example") ||
    lower.endsWith(".invalid") ||
    lower.endsWith("@example.com") ||
    lower.endsWith("@assan.com")
  );
}

async function sendEmailSafe(params: {
  to: string;
  subject: string;
  text: string;
  html: string;
}): Promise<void> {
  if (!isSmtpConfigured() || !params.to || isNonDeliverableTestEmail(params.to)) {
    return;
  }
  try {
    const { from, transporter } = createTransporter();
    await transporter.sendMail({ from, ...params });
    console.info(`Email delivered: "${params.subject}" -> ${params.to}`);
  } catch (error) {
    console.error("Notification email failed:", error);
  }
}

export async function sendPasswordResetEmail(
  to: string,
  name: string,
  resetUrl: string
): Promise<SendResetEmailResult> {
  if (!isSmtpConfigured()) {
    console.info(`\n[Password Reset Link for ${to}]: ${resetUrl}\n`);
    return { delivered: false };
  }

  const { from, transporter } = createTransporter();

  await transporter.sendMail({
    from,
    to,
    subject: "Reset your Assan Appointment password",
    text: `Hi ${name},\n\nWe received a request to reset your Assan Appointment password.\n\nOpen this link to choose a new password (valid for 15 minutes):\n${resetUrl}\n\nIf you did not request this, you can safely ignore this email.`,
    html: `
      <div style="font-family:'Segoe UI',Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;color:#0f172a;">
        <h2 style="margin:0 0 12px;color:#0f3d91;font-size:20px;">Assan Appointment</h2>
        <p style="margin:0 0 14px;font-size:14px;line-height:1.6;">Hi ${escapeHtml(name)},</p>
        <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#334155;">
          We received a request to reset your password. Click the button below to set a new password. This link expires in 15 minutes.
        </p>
        <p style="margin:0 0 24px;">
          <a href="${resetUrl}" style="display:inline-block;background:#2563eb;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;padding:11px 22px;border-radius:8px;">
            Reset password
          </a>
        </p>
        <p style="margin:0 0 8px;font-size:12px;color:#64748b;">Or copy and paste this URL into your browser:</p>
        <p style="margin:0 0 20px;font-size:12px;word-break:break-all;color:#1d4ed8;">${resetUrl}</p>
        <p style="margin:0;font-size:12px;color:#94a3b8;">If you did not request a password reset, you can safely ignore this email.</p>
      </div>
    `,
  });

  return { delivered: true };
}

export function sendNewBookingEmail(params: {
  to: string;
  doctorName: string;
  patientName: string;
  date: string;
  time: string;
  type: string;
}): Promise<void> {
  const link = `${appUrl()}/dashboard/doctor/appointments`;
  return sendEmailSafe({
    to: params.to,
    subject: `New Appointment Request — ${params.patientName}`,
    text: `Hi ${params.doctorName},\n\n${params.patientName} requested a ${params.type} appointment on ${params.date} at ${params.time}.\n\nReview and confirm: ${link}`,
    html: `
      <div style="font-family:'Segoe UI',Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;color:#0f172a;">
        <h2 style="margin:0 0 12px;color:#0f3d91;font-size:20px;">Assan Appointment</h2>
        <p style="margin:0 0 12px;font-size:14px;">Hi ${escapeHtml(params.doctorName)},</p>
        <p style="margin:0 0 16px;font-size:14px;color:#334155;line-height:1.6;">
          <strong>${escapeHtml(params.patientName)}</strong> has requested a <strong>${escapeHtml(params.type)}</strong> consultation.
        </p>
        <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:14px 16px;margin-bottom:20px;font-size:13px;">
          <div><strong>Date:</strong> ${escapeHtml(params.date)}</div>
          <div style="margin-top:4px;"><strong>Time:</strong> ${escapeHtml(params.time)}</div>
          <div style="margin-top:4px;"><strong>Visit Type:</strong> ${escapeHtml(params.type)}</div>
        </div>
        <a href="${link}" style="display:inline-block;background:#2563eb;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;padding:11px 22px;border-radius:8px;">
          Review Request
        </a>
      </div>
    `,
  });
}

function receiptCode(appointmentId: string): string {
  return `ASN-${appointmentId.slice(-6).toUpperCase()}`;
}

function formatReadableTime(hhmm: string): string {
  const [hStr, mStr] = hhmm.split(":");
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
  const suffix = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 || 12;
  return `${h12}:${String(m).padStart(2, "0")} ${suffix}`;
}

function buildReceiptHtml(params: {
  heading: string;
  badgeText: string;
  badgeBg: string;
  badgeColor: string;
  intro: string;
  appointmentId: string;
  patientName: string;
  doctorName: string;
  specialty: string;
  hospital: string;
  date: string;
  time: string;
  slotMinutes: number;
  type: string;
  fee: number;
  extraNoteHtml?: string;
  ctaLabel: string;
  ctaUrl: string;
}): string {
  const token = receiptCode(params.appointmentId);
  const readableTime = formatReadableTime(params.time);
  const feeText = params.fee > 0 ? `PKR ${params.fee.toLocaleString("en-US")}` : "Free";
  const visitLabel = params.type === "In-Person" ? "In-Person Clinic Visit" : "Online Video Consultation";
  const receptionHint =
    params.type === "In-Person"
      ? `<p style="margin:0 0 18px;font-size:12px;color:#475569;background:#eff6ff;border:1px solid #bfdbfe;border-radius:8px;padding:10px 12px;">
           <strong>Physical Visit Note:</strong> Please show this email receipt (Token <strong>${escapeHtml(token)}</strong>) at the clinic reception desk on arrival.
         </p>`
      : "";

  return `
    <div style="font-family:'Segoe UI',Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#0f172a;background:#ffffff;">
      <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #2563eb;padding-bottom:14px;margin-bottom:18px;">
        <div>
          <h2 style="margin:0;color:#0f3d91;font-size:20px;">Assan Appointment</h2>
          <p style="margin:2px 0 0;font-size:12px;color:#64748b;">Official Appointment Receipt</p>
        </div>
        <span style="display:inline-block;background:${params.badgeBg};color:${params.badgeColor};font-size:12px;font-weight:600;padding:5px 12px;border-radius:999px;">
          ${escapeHtml(params.badgeText)}
        </span>
      </div>

      <p style="margin:0 0 10px;font-size:14px;">Hi ${escapeHtml(params.patientName)},</p>
      <p style="margin:0 0 18px;font-size:14px;color:#334155;line-height:1.6;">${params.intro}</p>

      ${params.extraNoteHtml ?? ""}

      <table style="width:100%;border-collapse:collapse;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;margin-bottom:18px;font-size:13px;">
        <tr>
          <td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;color:#64748b;width:40%;">Receipt / Token No.</td>
          <td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;font-weight:700;color:#0f3d91;font-family:monospace;font-size:14px;">${escapeHtml(token)}</td>
        </tr>
        <tr>
          <td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;color:#64748b;">Doctor</td>
          <td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;font-weight:600;color:#0f172a;">${escapeHtml(params.doctorName)} <span style="font-weight:400;color:#64748b;">(${escapeHtml(params.specialty)})</span></td>
        </tr>
        ${
          params.hospital
            ? `<tr>
                 <td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;color:#64748b;">Clinic / Hospital</td>
                 <td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;color:#0f172a;">${escapeHtml(params.hospital)}</td>
               </tr>`
            : ""
        }
        <tr>
          <td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;color:#64748b;">Date</td>
          <td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;font-weight:600;color:#0f172a;">${escapeHtml(params.date)}</td>
        </tr>
        <tr>
          <td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;color:#64748b;">Time Slot</td>
          <td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;font-weight:600;color:#0f172a;">${escapeHtml(readableTime)} (${params.slotMinutes} min slot)</td>
        </tr>
        <tr>
          <td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;color:#64748b;">Visit Type</td>
          <td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;color:#0f172a;">${escapeHtml(visitLabel)}</td>
        </tr>
        <tr>
          <td style="padding:10px 14px;color:#64748b;">Consultation Fee</td>
          <td style="padding:10px 14px;font-weight:700;color:#0f172a;">${escapeHtml(feeText)}</td>
        </tr>
      </table>

      ${receptionHint}

      <p style="margin:0 0 20px;">
        <a href="${params.ctaUrl}" style="display:inline-block;background:#14a38b;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;padding:11px 22px;border-radius:8px;">
          ${escapeHtml(params.ctaLabel)}
        </a>
      </p>

      <p style="margin:0;font-size:11px;color:#94a3b8;border-top:1px solid #e2e8f0;padding-top:12px;">
        Assan Appointment · Digital Clinic Booking Receipt (${escapeHtml(token)})
      </p>
    </div>
  `;
}

export function sendBookingReceiptEmail(params: {
  to: string;
  appointmentId: string;
  patientName: string;
  doctorName: string;
  specialty: string;
  hospital: string;
  date: string;
  time: string;
  slotMinutes: number;
  type: string;
  fee: number;
}): Promise<void> {
  const token = receiptCode(params.appointmentId);
  const link = `${appUrl()}/dashboard/patient/appointments`;
  return sendEmailSafe({
    to: params.to,
    subject: `Appointment Receipt (${token}) — ${params.doctorName}`,
    text: `Hi ${params.patientName},\n\nYour appointment booking receipt (${token}):\nDoctor: ${params.doctorName} (${params.specialty})\nClinic: ${params.hospital || "Clinic"}\nDate: ${params.date}\nTime Slot: ${formatReadableTime(params.time)} (${params.slotMinutes} min)\nVisit Type: ${params.type}\nFee: PKR ${params.fee}\nStatus: Booking Requested\n\nView receipt: ${link}`,
    html: buildReceiptHtml({
      heading: "Booking Receipt",
      badgeText: "Booking Received",
      badgeBg: "#eff6ff",
      badgeColor: "#1d4ed8",
      intro: `Thank you for booking online with <strong>Assan Appointment</strong>. Here is your appointment receipt (Token <strong>${escapeHtml(token)}</strong>).`,
      ...params,
      ctaLabel: "View Appointment & Receipt",
      ctaUrl: link,
    }),
  });
}

export function sendAppointmentConfirmedEmail(params: {
  to: string;
  appointmentId: string;
  patientName: string;
  doctorName: string;
  specialty: string;
  hospital: string;
  date: string;
  time: string;
  slotMinutes: number;
  type: string;
  fee: number;
}): Promise<void> {
  const token = receiptCode(params.appointmentId);
  const link = `${appUrl()}/dashboard/patient/appointments`;
  return sendEmailSafe({
    to: params.to,
    subject: `Confirmed Appointment Receipt (${token}) — ${params.doctorName}`,
    text: `Hi ${params.patientName},\n\nYour ${params.type} appointment (${token}) with ${params.doctorName} on ${params.date} at ${formatReadableTime(params.time)} has been CONFIRMED.\nClinic: ${params.hospital || "Clinic"}\nFee: PKR ${params.fee}\n\nView details: ${link}`,
    html: buildReceiptHtml({
      heading: "Confirmed Receipt",
      badgeText: "Confirmed",
      badgeBg: "#ecfdf5",
      badgeColor: "#047857",
      intro: `Good news! <strong>${escapeHtml(params.doctorName)}</strong> has <strong>confirmed</strong> your appointment.`,
      ...params,
      ctaLabel: "Open Appointment Slip",
      ctaUrl: link,
    }),
  });
}

export function sendAppointmentRescheduledEmail(params: {
  to: string;
  appointmentId: string;
  patientName: string;
  doctorName: string;
  specialty: string;
  hospital: string;
  fromDate: string;
  fromTime: string;
  date: string;
  time: string;
  slotMinutes: number;
  type: string;
  fee: number;
  reason: string;
}): Promise<void> {
  const token = receiptCode(params.appointmentId);
  const link = `${appUrl()}/dashboard/patient/appointments`;
  const extraNoteHtml = `
    <div style="background:#fffbeb;border:1px solid #fde68a;border-radius:10px;padding:12px 14px;margin-bottom:16px;font-size:13px;color:#92400e;">
      <div><strong>Previous Slot:</strong> <span style="text-decoration:line-through;">${escapeHtml(params.fromDate)} at ${escapeHtml(formatReadableTime(params.fromTime))}</span></div>
      <div style="margin-top:4px;"><strong>Doctor's Reason:</strong> ${escapeHtml(params.reason)}</div>
    </div>
  `;

  return sendEmailSafe({
    to: params.to,
    subject: `Appointment Rescheduled (${token}) — New Slot ${params.date} at ${formatReadableTime(params.time)}`,
    text: `Hi ${params.patientName},\n\nYour appointment (${token}) with ${params.doctorName} was rescheduled.\nPrevious: ${params.fromDate} at ${formatReadableTime(params.fromTime)}\nNew Slot: ${params.date} at ${formatReadableTime(params.time)}\nReason: ${params.reason}\n\nView or cancel in dashboard: ${link}`,
    html: buildReceiptHtml({
      heading: "Rescheduled Receipt",
      badgeText: "Rescheduled",
      badgeBg: "#fffbeb",
      badgeColor: "#b45309",
      intro: `<strong>${escapeHtml(params.doctorName)}</strong> has postponed your appointment to a new time slot. Your updated receipt is below (if this time does not suit you, you can cancel anytime from your dashboard).`,
      ...params,
      extraNoteHtml,
      ctaLabel: "View Updated Appointment",
      ctaUrl: link,
    }),
  });
}

export function sendAppointmentCancelledEmail(params: {
  to: string;
  recipientName: string;
  counterpartName: string;
  cancelledBy: string;
  date: string;
  time: string;
  dashboardHref: string;
}): Promise<void> {
  const link = `${appUrl()}${params.dashboardHref}`;
  return sendEmailSafe({
    to: params.to,
    subject: `Appointment Cancelled — ${params.date} at ${params.time}`,
    text: `Hi ${params.recipientName},\n\nYour appointment with ${params.counterpartName} on ${params.date} at ${params.time} was cancelled by ${params.cancelledBy}.\n\nView dashboard: ${link}`,
    html: `
      <div style="font-family:'Segoe UI',Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;color:#0f172a;">
        <h2 style="margin:0 0 12px;color:#0f3d91;font-size:20px;">Assan Appointment</h2>
        <p style="margin:0 0 12px;font-size:14px;">Hi ${escapeHtml(params.recipientName)},</p>
        <p style="margin:0 0 16px;font-size:14px;color:#334155;line-height:1.6;">
          Your appointment with <strong>${escapeHtml(params.counterpartName)}</strong> on <strong>${escapeHtml(params.date)}</strong> at <strong>${escapeHtml(params.time)}</strong> was cancelled by <strong>${escapeHtml(params.cancelledBy)}</strong>.
        </p>
        <a href="${link}" style="display:inline-block;background:#2563eb;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;padding:11px 22px;border-radius:8px;">
          Open Dashboard
        </a>
      </div>
    `,
  });
}

export function sendPrescriptionIssuedEmail(params: {
  to: string;
  patientName: string;
  doctorName: string;
  diagnosis: string;
  medicineCount: number;
}): Promise<void> {
  const link = `${appUrl()}/dashboard/patient/appointments`;
  return sendEmailSafe({
    to: params.to,
    subject: `Digital Prescription Ready — ${params.doctorName}`,
    text: `Hi ${params.patientName},\n\n${params.doctorName} has issued your digital prescription (${params.diagnosis}, ${params.medicineCount} medicine(s)).\n\nView & print your prescription: ${link}`,
    html: `
      <div style="font-family:'Segoe UI',Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;color:#0f172a;">
        <h2 style="margin:0 0 12px;color:#0f3d91;font-size:20px;">Assan Appointment</h2>
        <p style="margin:0 0 12px;font-size:14px;">Hi ${escapeHtml(params.patientName)},</p>
        <p style="margin:0 0 16px;font-size:14px;color:#334155;line-height:1.6;">
          <strong>${escapeHtml(params.doctorName)}</strong> has issued your digital prescription (Rx).
        </p>
        <div style="background:#f0fdfa;border:1px solid #99f6e4;border-radius:10px;padding:14px 16px;margin-bottom:20px;font-size:13px;">
          <div><strong>Diagnosis:</strong> ${escapeHtml(params.diagnosis)}</div>
          <div style="margin-top:4px;"><strong>Medicines Prescribed:</strong> ${params.medicineCount}</div>
        </div>
        <a href="${link}" style="display:inline-block;background:#14a38b;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;padding:11px 22px;border-radius:8px;">
          View &amp; Print Prescription
        </a>
      </div>
    `,
  });
}
