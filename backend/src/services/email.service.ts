import nodemailer from "nodemailer";
import { env } from "../config/env.js";
import { logger } from "../config/logger.js";
import { AppError } from "../utils/AppError.js";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function isEmailConfigured(): boolean {
  return Boolean(
    env.SMTP_HOST?.trim() && env.SMTP_USER?.trim() && env.SMTP_PASS?.trim()
  );
}

export function ensureEmailConfigured(): void {
  if (!isEmailConfigured()) {
    throw new AppError(
      "Email service is not configured. Set SMTP_HOST, SMTP_PORT, SMTP_USER, and SMTP_PASS in backend/.env.",
      503
    );
  }
}

function createTransporter() {
  ensureEmailConfigured();

  return nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_PORT === 465,
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
    auth: {
      user: env.SMTP_USER,
      pass: env.SMTP_PASS,
    },
  });
}

function getFromAddress(): string {
  return env.SMTP_FROM?.trim() || `"AttendEase" <${env.SMTP_USER}>`;
}

function renderBrandedEmailLayout(params: {
  badgeLabel: string;
  heading: string;
  greeting: string;
  paragraphs: string[];
  actionLabel?: string;
  actionUrl?: string;
  footerNote: string;
}): string {
  const safeBadge = escapeHtml(params.badgeLabel);
  const safeHeading = escapeHtml(params.heading);
  const safeGreeting = escapeHtml(params.greeting);
  const safeFooter = escapeHtml(params.footerNote);

  const bodyParagraphs = params.paragraphs
    .map(
      (line) =>
        `<p style="margin: 0 0 14px; font-size: 14px; line-height: 1.65; color: #3F3F46;">${escapeHtml(line)}</p>`
    )
    .join("");

  const safeActionUrl = params.actionUrl ? escapeHtml(params.actionUrl) : null;
  const safeActionLabel = params.actionLabel
    ? escapeHtml(params.actionLabel)
    : null;

  const ctaSection =
    safeActionUrl && safeActionLabel
      ? `
        <div style="margin: 22px 0 18px;">
          <a href="${safeActionUrl}" style="display: inline-block; background-color: #EA580C; color: #FFFFFF; text-decoration: none; font-size: 14px; font-weight: 600; padding: 12px 22px; border-radius: 10px;">
            ${safeActionLabel}
          </a>
        </div>
        <p style="margin: 0 0 16px; font-size: 12px; line-height: 1.5; color: #71717A; word-break: break-all;">
          Direct link: <a href="${safeActionUrl}" style="color: #EA580C; text-decoration: underline;">${safeActionUrl}</a>
        </p>
      `
      : "";

  return `
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>${safeHeading}</title>
      </head>
      <body style="margin: 0; padding: 24px 12px; background-color: #FAF7F2; font-family: Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif;">
        <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width: 580px; margin: 0 auto; background-color: #FFFFFF; border: 1px solid #E7E2D8; border-radius: 16px; overflow: hidden;">
          <tr>
            <td style="background-color: #09090B; padding: 20px 28px;">
              <span style="display: inline-block; font-size: 16px; font-weight: 700; color: #FFFFFF; letter-spacing: -0.02em;">
                AttendEase
              </span>
              <span style="float: right; display: inline-block; background-color: rgba(245, 158, 11, 0.16); color: #FBBF24; font-size: 11px; font-weight: 600; padding: 4px 10px; border-radius: 999px; border: 1px solid rgba(245, 158, 11, 0.35);">
                ${safeBadge}
              </span>
            </td>
          </tr>
          <tr>
            <td style="padding: 28px;">
              <h1 style="margin: 0 0 14px; font-size: 20px; font-weight: 700; color: #09090B; letter-spacing: -0.02em;">
                ${safeHeading}
              </h1>
              <p style="margin: 0 0 14px; font-size: 14px; font-weight: 600; color: #18181B;">
                ${safeGreeting}
              </p>
              ${bodyParagraphs}
              ${ctaSection}
              <hr style="border: 0; border-top: 1px solid #E7E2D8; margin: 22px 0 14px;" />
              <p style="margin: 0; font-size: 12px; line-height: 1.5; color: #71717A;">
                ${safeFooter}
              </p>
            </td>
          </tr>
        </table>
      </body>
    </html>
  `;
}

export interface SendInvitationEmailParams {
  to: string;
  name: string;
  role: string;
  departmentName: string;
  designation: string;
  inviteUrl: string;
  expiresInHours: number;
}

export async function sendInvitationEmail(
  params: SendInvitationEmailParams
): Promise<void> {
  const transporter = createTransporter();

  const html = renderBrandedEmailLayout({
    badgeLabel: "Account Invitation",
    heading: "Welcome to AttendEase",
    greeting: `Hello ${params.name},`,
    paragraphs: [
      `An administrator has created your AttendEase workspace account as ${params.role} (${params.designation} · ${params.departmentName}).`,
      `Use the secure button below to set your password and activate your account. This one-time invitation link expires in ${params.expiresInHours} hours.`,
    ],
    actionLabel: "Set Password & Activate Account",
    actionUrl: params.inviteUrl,
    footerNote:
      "If you did not expect this invitation, please ignore this message. Do not share your setup link with anyone.",
  });

  await transporter.sendMail({
    from: getFromAddress(),
    to: params.to,
    subject: "You are invited to AttendEase — Set up your password",
    text: [
      `Hello ${params.name},`,
      "",
      `An administrator has created your AttendEase account (${params.role} · ${params.designation} · ${params.departmentName}).`,
      "",
      `Set up your password and activate your account using this one-time link (valid for ${params.expiresInHours} hours):`,
      params.inviteUrl,
      "",
      "If you did not expect this invitation, please ignore this email.",
    ].join("\n"),
    html,
  });
}

export interface SendPasswordResetEmailParams {
  to: string;
  name: string;
  resetUrl: string;
  expiresInMinutes: number;
}

export async function sendPasswordResetEmail(
  params: SendPasswordResetEmailParams
): Promise<void> {
  const transporter = createTransporter();

  const html = renderBrandedEmailLayout({
    badgeLabel: "Security",
    heading: "Reset your password",
    greeting: `Hello ${params.name},`,
    paragraphs: [
      "We received a request to reset the password for your AttendEase account.",
      `This one-time reset link is valid for ${params.expiresInMinutes} minutes.`,
    ],
    actionLabel: "Reset Password",
    actionUrl: params.resetUrl,
    footerNote:
      "If you did not request a password reset, you can safely ignore this email.",
  });

  await transporter.sendMail({
    from: getFromAddress(),
    to: params.to,
    subject: "AttendEase — Password Reset Request",
    text: [
      `Hello ${params.name},`,
      "",
      `We received a request to reset your AttendEase password. Use this one-time link within ${params.expiresInMinutes} minutes:`,
      params.resetUrl,
      "",
      "If you did not request a password reset, you can safely ignore this email.",
    ].join("\n"),
    html,
  });
}

export interface SendWorkflowNotificationEmailParams {
  to: string;
  recipientName: string;
  subject: string;
  badgeLabel: string;
  heading: string;
  bodyLines: string[];
  actionLabel?: string;
  actionUrl?: string;
}

/**
 * Sends a non-sensitive workflow alert email when SMTP is configured.
 * Throws when SMTP delivery fails so callers using direct await can inspect/test failures.
 */
export async function sendWorkflowNotificationEmail(
  params: SendWorkflowNotificationEmailParams
): Promise<{ sent: boolean; skippedReason?: string }> {
  if (!isEmailConfigured()) {
    logger.info(
      { subject: params.subject, recipient: params.to },
      "Skipping workflow notification email because SMTP credentials are not configured"
    );
    return { sent: false, skippedReason: "SMTP_NOT_CONFIGURED" };
  }

  const transporter = createTransporter();
  const html = renderBrandedEmailLayout({
    badgeLabel: params.badgeLabel,
    heading: params.heading,
    greeting: `Hello ${params.recipientName},`,
    paragraphs: params.bodyLines,
    actionLabel: params.actionLabel,
    actionUrl: params.actionUrl,
    footerNote:
      "This automated notification was sent by AttendEase. Sign in to view full details in your Notification Center.",
  });

  await transporter.sendMail({
    from: getFromAddress(),
    to: params.to,
    subject: params.subject,
    text: [
      `Hello ${params.recipientName},`,
      "",
      ...params.bodyLines,
      ...(params.actionUrl ? ["", `Open AttendEase: ${params.actionUrl}`] : []),
      "",
      "This automated notification was sent by AttendEase.",
    ].join("\n"),
    html,
  });

  return { sent: true };
}

/**
 * Dispatches workflow emails strictly asynchronously without blocking the HTTP response or DB transaction.
 */
export function dispatchWorkflowEmailsNonBlocking(
  emails: SendWorkflowNotificationEmailParams[]
): void {
  if (emails.length === 0 || !isEmailConfigured()) {
    return;
  }

  setImmediate(() => {
    void Promise.allSettled(
      emails.map((email) => sendWorkflowNotificationEmail(email))
    ).then((results) => {
      results.forEach((result, idx) => {
        if (result.status === "rejected") {
          logger.warn(
            {
              subject: emails[idx]?.subject,
              error:
                result.reason instanceof Error
                  ? result.reason.message
                  : "Unknown email delivery error",
            },
            "Non-blocking workflow email delivery failed"
          );
        }
      });
    });
  });
}
