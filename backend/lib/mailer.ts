import nodemailer from "nodemailer";

export interface SendResetEmailResult {
  delivered: boolean;
}

export function isSmtpConfigured(): boolean {
  return Boolean(process.env.SMTP_USER?.trim() && process.env.SMTP_PASS?.trim());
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

  const host = process.env.SMTP_HOST?.trim() || "smtp.gmail.com";
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER!.trim();
  const pass = process.env.SMTP_PASS!.trim();
  const from = process.env.SMTP_FROM?.trim() || `"Assan Appointment" <${user}>`;

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });

  await transporter.sendMail({
    from,
    to,
    subject: "Reset your Assan Appointment password",
    text: `Hi ${name},\n\nWe received a request to reset your Assan Appointment password.\n\nOpen this link to choose a new password (valid for 15 minutes):\n${resetUrl}\n\nIf you did not request this, you can safely ignore this email.`,
    html: `
      <div style="font-family:'Segoe UI',Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;color:#0f172a;">
        <h2 style="margin:0 0 12px;color:#0f3d91;font-size:20px;">Assan Appointment</h2>
        <p style="margin:0 0 14px;font-size:14px;line-height:1.6;">Hi ${name},</p>
        <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#334155;">
          We received a request to reset your password. Click the button below to set a new password. This link expires in 15 minutes.
        </p>
        <p style="margin:0 0 24px;">
          <a href="${resetUrl}" style="display:inline-block;background:#2563eb;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;padding:11px 22px;border-radius:8px;">
            Reset password
          </a>
        </p>
        <p style="margin:0 0 8px;font-size:12px;color:#64748b;">
          Or copy and paste this URL into your browser:
        </p>
        <p style="margin:0 0 20px;font-size:12px;word-break:break-all;color:#1d4ed8;">${resetUrl}</p>
        <p style="margin:0;font-size:12px;color:#94a3b8;">
          If you did not request a password reset, you can safely ignore this email.
        </p>
      </div>
    `,
  });

  return { delivered: true };
}
