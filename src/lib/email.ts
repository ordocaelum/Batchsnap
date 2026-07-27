import { Resend } from "resend";
import type { PourLog } from "@/lib/types";

interface DispatchEmailInput {
  log: PourLog;
  siteLabel: string;
  pdf: Buffer;
}

/**
 * Module D — transactional router. Delivers the compiled Municipal Pour Log
 * PDF to the city inspector via Resend.
 */
export async function dispatchPourLogEmail({
  log,
  siteLabel,
  pdf,
}: DispatchEmailInput): Promise<void> {
  const resend = new Resend(process.env.RESEND_API_KEY!);
  const capturedAt = new Date(log.created_at).toUTCString();
  const conditions = log.weather_snapshot?.conditions;

  const { error } = await resend.emails.send({
    from: process.env.RESEND_FROM_EMAIL!,
    to: [log.inspector_email],
    subject: `Municipal Pour Log — ${siteLabel} — Mix ${log.mix_code}`,
    attachments: [
      {
        filename: `municipal-pour-log-${log.id}.pdf`,
        content: pdf,
      },
    ],
    html: `
      <div style="font-family: Arial, Helvetica, sans-serif; max-width: 560px; margin: 0 auto; color: #111827;">
        <div style="background: #111827; color: #ffffff; padding: 20px 24px;">
          <p style="margin: 0; font-size: 11px; letter-spacing: 1px; color: #fbbf24;">BATCHSNAP COMPLIANCE ENGINE v1.0</p>
          <h1 style="margin: 6px 0 0; font-size: 18px;">Official Municipal Pour Record &amp; Field Compliance Log</h1>
        </div>
        <div style="padding: 24px; border: 1px solid #e5e7eb; border-top: 0;">
          <p style="margin: 0 0 16px;">A locked, non-editable pour compliance record has been dispatched to you for inspection review. The full certified report is attached as a PDF.</p>
          <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
            <tr><td style="padding: 6px 0; color: #6b7280;">Job Site</td><td style="padding: 6px 0; text-align: right; font-weight: bold;">${escapeHtml(siteLabel)}</td></tr>
            <tr><td style="padding: 6px 0; color: #6b7280;">Design Mix Code</td><td style="padding: 6px 0; text-align: right; font-weight: bold;">${escapeHtml(log.mix_code)}</td></tr>
            <tr><td style="padding: 6px 0; color: #6b7280;">On-Site Water Added</td><td style="padding: 6px 0; text-align: right; font-weight: bold;">${log.water_added} gal</td></tr>
            ${
              conditions
                ? `<tr><td style="padding: 6px 0; color: #6b7280;">Ambient Conditions</td><td style="padding: 6px 0; text-align: right; font-weight: bold;">${escapeHtml(conditions.temperature_f)}&deg;F &middot; ${escapeHtml(conditions.relative_humidity_pct)}% RH &middot; ${escapeHtml(conditions.wind_speed_mph)} mph wind</td></tr>`
                : ""
            }
            <tr><td style="padding: 6px 0; color: #6b7280;">Captured (UTC)</td><td style="padding: 6px 0; text-align: right; font-weight: bold;">${capturedAt}</td></tr>
            <tr><td style="padding: 6px 0; color: #6b7280;">Record ID</td><td style="padding: 6px 0; text-align: right; font-weight: bold; font-family: monospace;">${log.id}</td></tr>
          </table>
          <p style="margin: 20px 0 0; font-size: 11px; color: #6b7280;">This record was machine-generated at the moment of dispatch and cannot be edited by the submitting contractor.</p>
        </div>
      </div>
    `,
  });

  if (error) {
    throw new Error(`Resend dispatch failed: ${error.message}`);
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
