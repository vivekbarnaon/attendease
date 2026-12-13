import nodemailer from "nodemailer";
import { env } from "../config/env.js";
import { AppError } from "../utils/AppError.js";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function ensureEmailConfigured(): void {
  if (!env.SMTP_HOST || !env.SMTP_USER || !env.SMTP_PASS) {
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

  const safeName = escapeHtml(params.name);
  const safeRole = escapeHtml(params.role);
  const safeDepartment = escapeHtml(params.departmentName);
  const safeDesignation = escapeHtml(params.designation);
  const safeUrl = escapeHtml(params.inviteUrl);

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
    html: `
      <div style="font-family: Inter, Arial, sans-serif; color: #101828; max-width: 560px; margin: 0 auto; padding: 24px;">
        <h2 style="margin: 0 0 12px; color: #101828;">Welcome to AttendEase</h2>
        <p style="margin: 0 0 16px; color: #475467; line-height: 1.6;">
          Hello ${safeName}, an administrator has invited you to join <strong>AttendEase</strong> as
          <strong>${safeRole}</strong> (${safeDesignation} · ${safeDepartment}).
        </p>
        <p style="margin: 0 0 20px; color: #475467; line-height: 1.6;">
          Click the button below to set your password and activate your account. This one-time link expires in ${params.expiresInHours} hours.
        </p>
        <a href="${safeUrl}" style="display: inline-block; background-color: #2563EB; color: #FFFFFF; text-decoration: none; font-weight: 600; padding: 12px 20px; border-radius: 8px;">
          Set Password &amp; Activate Account
        </a>
        <p style="margin: 24px 0 0; font-size: 12px; color: #64748B;">
          If the button does not work, copy and paste this URL into your browser:<br />
          ${safeUrl}
        </p>
      </div>
    `,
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

  const safeName = escapeHtml(params.name);
  const safeUrl = escapeHtml(params.resetUrl);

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
    html: `
      <div style="font-family: Inter, Arial, sans-serif; color: #101828; max-width: 560px; margin: 0 auto; padding: 24px;">
        <h2 style="margin: 0 0 12px; color: #101828;">Reset your password</h2>
        <p style="margin: 0 0 16px; color: #475467; line-height: 1.6;">
          Hello ${safeName}, we received a request to reset your AttendEase account password.
        </p>
        <p style="margin: 0 0 20px; color: #475467; line-height: 1.6;">
          This one-time link is valid for ${params.expiresInMinutes} minutes.
        </p>
        <a href="${safeUrl}" style="display: inline-block; background-color: #2563EB; color: #FFFFFF; text-decoration: none; font-weight: 600; padding: 12px 20px; border-radius: 8px;">
          Reset Password
        </a>
        <p style="margin: 24px 0 0; font-size: 12px; color: #64748B;">
          If you did not request this, you can safely ignore this email.
        </p>
      </div>
    `,
  });
}
