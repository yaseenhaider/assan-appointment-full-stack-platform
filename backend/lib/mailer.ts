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

export function sendAppointmentConfirmedEmail(params: {
  to: string;
  patientName: string;
  doctorName: string;
  date: string;
  time: string;
  type: string;
}): Promise<void> {
  const link = `${appUrl()}/dashboard/patient/appointments`;
  return sendEmailSafe({
    to: params.to,
    subject: `Appointment Confirmed — ${params.doctorName}`,
    text: `Hi ${params.patientName},\n\nYour ${params.type} appointment with ${params.doctorName} on ${params.date} at ${params.time} has been confirmed.\n\nView details: ${link}`,
    html: `
      <div style="font-family:'Segoe UI',Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;color:#0f172a;">
        <h2 style="margin:0 0 12px;color:#0f3d91;font-size:20px;">Assan Appointment</h2>
        <p style="margin:0 0 12px;font-size:14px;">Hi ${escapeHtml(params.patientName)},</p>
        <p style="margin:0 0 16px;font-size:14px;color:#334155;line-height:1.6;">
          Your <strong>${escapeHtml(params.type)}</strong> consultation with <strong>${escapeHtml(params.doctorName)}</strong> has been <strong>confirmed</strong>.
        </p>
        <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:14px 16px;margin-bottom:20px;font-size:13px;">
          <div><strong>Date:</strong> ${escapeHtml(params.date)}</div>
          <div style="margin-top:4px;"><strong>Time:</strong> ${escapeHtml(params.time)}</div>
          <div style="margin-top:4px;"><strong>Visit Type:</strong> ${escapeHtml(params.type)}</div>
        </div>
        <a href="${link}" style="display:inline-block;background:#14a38b;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;padding:11px 22px;border-radius:8px;">
          View Appointment
        </a>
      </div>
    `,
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
