// Supabase Edge Function: send-email (Deno)
// Deploy via CLI: supabase functions deploy send-email
// Or paste directly into Supabase Dashboard -> Edge Functions -> Create function ("send-email").
//
// Required Secrets (Supabase Dashboard -> Edge Functions -> Secrets):
//   RESEND_API_KEY   = re_xxxxxxxxx
// Optional Secrets:
//   EMAIL_FROM       = Aurelian Private Estates <advisory@yourdomain.com>
//   EMAIL_LOGO_URL   = https://realestate-indol-ten.vercel.app/assets/aurelian-logo.svg
//   SITE_URL         = https://realestate-indol-ten.vercel.app
//   ADMIN_EMAILS     = admin1@yourdomain.com,admin2@yourdomain.com
//   ALLOWED_ORIGINS  = https://realestate-indol-ten.vercel.app,https://yourdomain.com

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const DEFAULT_ADMIN_EMAIL = 'outt14468@gmail.com';
const DEFAULT_SITE_URL = 'https://realestate-indol-ten.vercel.app';
const DEFAULT_ALLOWED_ORIGINS = [
  'https://realestate-indol-ten.vercel.app',
  'http://localhost:3000',
  'http://localhost:5173',
];

const EMAIL_REGEX =
  /^[^\s@,;<>()[\]\\]+@[^\s@,;<>()[\]\\]+\.[^\s@,;<>()[\]\\]{2,}$/;

type EmailTemplateId =
  | 'advisory'
  | 'viewing'
  | 'off_market'
  | 'receipt'
  | 'legal_package';

interface SanitizedLegalDocument {
  docNumber: string;
  title: string;
  subtitle: string;
  principalName: string;
  principalEmail: string;
  agentOrCounterparty: string;
  propertyReference: string;
  jurisdiction: string;
  effectiveDate: string;
  expirationDate: string;
  monetaryTerms: string;
  body: string;
  includeWitnessBlock: boolean;
  includeNotaryBlock: boolean;
  letterheadMode: 'brokerage' | 'legal_counsel' | 'third_party' | 'neutral';
  issuerName: string;
  issuerSubtitle: string;
  issuerLicense: string;
}

const TEMPLATE_META: Record<
  EmailTemplateId,
  { badge: string; accent: string; defaultCtaLabel: string; defaultCtaPath: string }
> = {
  advisory: {
    badge: 'PRIVATE ADVISORY',
    accent: '#111eb2',
    defaultCtaLabel: 'Open Private Client Portal',
    defaultCtaPath: '/dashboard',
  },
  viewing: {
    badge: 'PRIVATE VIEWING INVITATION',
    accent: '#161b4c',
    defaultCtaLabel: 'View Property & Itinerary',
    defaultCtaPath: '/buy',
  },
  off_market: {
    badge: 'CONFIDENTIAL OFF-MARKET DOSSIER',
    accent: '#111eb2',
    defaultCtaLabel: 'Access Off-Market Vault',
    defaultCtaPath: '/dashboard',
  },
  receipt: {
    badge: 'OFFICIAL BROKERAGE RECEIPT NOTICE',
    accent: '#0f766e',
    defaultCtaLabel: 'View Official Receipt in Portal',
    defaultCtaPath: '/dashboard',
  },
  legal_package: {
    badge: 'CONFIDENTIAL LEGAL INSTRUMENT PACKAGE',
    accent: '#161b4c',
    defaultCtaLabel: 'Open Private Client Portal',
    defaultCtaPath: '/dashboard',
  },
};

function getAllowedOrigins(): Set<string> {
  const allowed = new Set<string>(DEFAULT_ALLOWED_ORIGINS);
  const raw = Deno.env.get('ALLOWED_ORIGINS') || '';
  for (const entry of raw.split(',')) {
    const cleaned = entry.trim().replace(/\/+$/, '');
    if (cleaned) allowed.add(cleaned);
  }
  return allowed;
}

function buildCorsHeaders(origin: string | null): Record<string, string> {
  const headers: Record<string, string> = {
    'Access-Control-Allow-Headers':
      'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  };
  if (origin) {
    const normalized = origin.trim().replace(/\/+$/, '');
    if (getAllowedOrigins().has(normalized)) {
      headers['Access-Control-Allow-Origin'] = normalized;
    }
  }
  return headers;
}

function jsonResponse(
  body: Record<string, unknown>,
  status: number,
  corsHeaders: Record<string, string>
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
  });
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function stripHeaderBreaks(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[\r\n]+/g, ' ').trim().slice(0, maxLen);
}

function cleanBodyText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function sanitizeSafeHttpUrl(value: unknown, fallback: string): string {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim().slice(0, 500);
  if (/^https?:\/\/[^\s"'<>]+$/i.test(trimmed)) {
    return trimmed;
  }
  return fallback;
}

function normalizeTemplate(raw: unknown): EmailTemplateId {
  if (
    raw === 'advisory' ||
    raw === 'viewing' ||
    raw === 'off_market' ||
    raw === 'receipt' ||
    raw === 'legal_package'
  ) {
    return raw;
  }
  return 'advisory';
}

function encodeUtf8Base64(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function sanitizeAttachedDocuments(raw: unknown): SanitizedLegalDocument[] {
  if (!Array.isArray(raw)) return [];
  const sanitized: SanitizedLegalDocument[] = [];
  for (const item of raw.slice(0, 5)) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const title = stripHeaderBreaks(rec.title, 140);
    const body = cleanBodyText(rec.body, 14000);
    if (!title || !body) continue;
    const rawNum = stripHeaderBreaks(rec.docNumber, 40).replace(
      /[^A-Za-z0-9_-]/g,
      ''
    );
    sanitized.push({
      docNumber: rawNum || `DOC-${sanitized.length + 1}`,
      title,
      subtitle: stripHeaderBreaks(rec.subtitle, 160),
      principalName: stripHeaderBreaks(rec.principalName, 140),
      principalEmail: stripHeaderBreaks(rec.principalEmail, 160),
      agentOrCounterparty: stripHeaderBreaks(rec.agentOrCounterparty, 140),
      propertyReference: stripHeaderBreaks(rec.propertyReference, 200),
      jurisdiction: stripHeaderBreaks(rec.jurisdiction, 140),
      effectiveDate: stripHeaderBreaks(rec.effectiveDate, 40),
      expirationDate: stripHeaderBreaks(rec.expirationDate, 40),
      monetaryTerms: stripHeaderBreaks(rec.monetaryTerms, 180),
      body,
      includeWitnessBlock: rec.includeWitnessBlock === true,
      includeNotaryBlock: rec.includeNotaryBlock === true,
      letterheadMode:
        rec.letterheadMode === 'brokerage' ||
        rec.letterheadMode === 'legal_counsel' ||
        rec.letterheadMode === 'third_party' ||
        rec.letterheadMode === 'neutral'
          ? rec.letterheadMode
          : 'brokerage',
      issuerName: stripHeaderBreaks(rec.issuerName, 160),
      issuerSubtitle: stripHeaderBreaks(rec.issuerSubtitle, 200),
      issuerLicense: stripHeaderBreaks(rec.issuerLicense, 140),
    });
  }
  return sanitized;
}

function buildPrintableLegalDocumentHtml(
  doc: SanitizedLegalDocument,
  senderEmail: string,
  siteUrl: string
): string {
  const paragraphs = doc.body
    .split(/\n{2,}/)
    .filter(Boolean)
    .map((block) => {
      const trimmed = block.trim();
      const isHeading =
        trimmed.length < 90 &&
        !trimmed.includes('\n') &&
        /^[0-9A-Z\s.,&/():'-]+$/.test(trimmed);
      if (isHeading) {
        return `<h3 style="margin:20px 0 8px;font-size:13px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:#161b4c;">${escapeHtml(trimmed)}</h3>`;
      }
      return `<p style="margin:0 0 12px;font-size:13.5px;line-height:1.72;color:#1f2433;">${escapeHtml(trimmed).replace(/\n/g, '<br />')}</p>`;
    })
    .join('');

  const witnessHtml = doc.includeWitnessBlock
    ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-top:26px;">
        <tr>
          <td width="48%" valign="top" style="padding-right:16px;">
            <p style="margin:0 0 34px;font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#626a6e;">Witness #1</p>
            <div style="border-bottom:1px solid #161b4c;height:1px;margin-bottom:6px;"></div>
            <p style="margin:0;font-size:11px;color:#626a6e;">Signature &amp; Printed Name / Date</p>
          </td>
          <td width="4%"></td>
          <td width="48%" valign="top" style="padding-left:16px;">
            <p style="margin:0 0 34px;font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#626a6e;">Witness #2</p>
            <div style="border-bottom:1px solid #161b4c;height:1px;margin-bottom:6px;"></div>
            <p style="margin:0;font-size:11px;color:#626a6e;">Signature &amp; Printed Name / Date</p>
          </td>
        </tr>
      </table>`
    : '';

  const notaryHtml = doc.includeNotaryBlock
    ? `<div style="margin-top:26px;padding:18px 20px;border:1px solid rgba(22,27,76,0.22);border-radius:10px;background-color:#fafaf7;">
        <p style="margin:0 0 8px;font-size:11px;font-weight:700;letter-spacing:0.09em;text-transform:uppercase;color:#161b4c;">Notary Public Acknowledgment</p>
        <p style="margin:0 0 12px;font-size:12px;line-height:1.65;color:#2c3345;">
          Jurisdiction / State / County of ________________________________________. On this ____ day of __________________, 20____, before me personally appeared <strong>${escapeHtml(doc.principalName || 'the Principal')}</strong>, proved to me on the basis of satisfactory evidence to be the person whose name is subscribed to this instrument, and acknowledged that they executed the same for the purposes therein contained.
        </p>
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-top:18px;">
          <tr>
            <td width="55%" valign="bottom">
              <div style="border-bottom:1px solid #161b4c;height:22px;margin-bottom:6px;"></div>
              <p style="margin:0;font-size:11px;color:#626a6e;">Notary Public Signature &amp; Commission Expiration</p>
            </td>
            <td width="10%"></td>
            <td width="35%" align="center" valign="middle" style="border:1px dashed rgba(22,27,76,0.35);padding:14px 10px;border-radius:6px;font-size:10px;letter-spacing:0.08em;text-transform:uppercase;color:#626a6e;">
              Official Notary Seal
            </td>
          </tr>
        </table>
      </div>`
    : '';

  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>${escapeHtml(doc.title)} — ${escapeHtml(doc.docNumber)}</title>
    <style>
      @media print {
        body { background: #ffffff !important; padding: 0 !important; }
        .doc-sheet { box-shadow: none !important; border: none !important; max-width: none !important; padding: 18px 24px !important; }
      }
    </style>
  </head>
  <body style="margin:0;padding:28px 16px;background-color:#f4f4ee;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#161b4c;">
    <div class="doc-sheet" style="max-width:780px;margin:0 auto;background:#ffffff;border:1px solid rgba(22,27,76,0.14);border-radius:12px;padding:42px 48px;box-shadow:0 16px 40px rgba(22,27,76,0.08);">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:16px;padding-bottom:18px;border-bottom:2px solid #161b4c;margin-bottom:24px;">
        <div>
          ${
            doc.letterheadMode === 'brokerage'
              ? `<p style="margin:0;font-size:26px;font-weight:700;letter-spacing:-0.02em;color:#161b4c;line-height:1;">Aurelian</p>
                 <p style="margin:4px 0 0;font-size:10px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:#626a6e;">${escapeHtml(doc.issuerSubtitle || 'Aurelian Private Estates · Transaction Advisory Desk')}</p>`
              : `<p style="margin:0 0 4px;font-size:10px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#626a6e;">Unbranded Coordination Draft &middot; No Brokerage Logo</p>
                 <p style="margin:0;font-size:20px;font-weight:700;color:#161b4c;line-height:1.2;font-family:Georgia,'Times New Roman',serif;">${escapeHtml(doc.issuerName || 'UNBRANDED COORDINATION DRAFT')}</p>
                 <p style="margin:4px 0 0;font-size:11px;color:#626a6e;">${escapeHtml(doc.issuerSubtitle || 'For Independent Legal Counsel Review & Statutory Notarization Only')}</p>`
          }
          ${doc.issuerLicense ? `<p style="margin:3px 0 0;font-size:10.5px;color:#5b6080;">${escapeHtml(doc.issuerLicense)}</p>` : ''}
        </div>
        <div style="text-align:right;">
          <p style="margin:0;font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#111eb2;">Document Ref: ${escapeHtml(doc.docNumber)}</p>
          ${doc.effectiveDate ? `<p style="margin:4px 0 0;font-size:12px;color:#626a6e;">Effective Date: ${escapeHtml(doc.effectiveDate)}</p>` : ''}
          ${doc.expirationDate ? `<p style="margin:2px 0 0;font-size:12px;color:#626a6e;">Expires: ${escapeHtml(doc.expirationDate)}</p>` : ''}
        </div>
      </div>

      <div style="text-align:center;margin-bottom:22px;">
        <h1 style="margin:0 0 6px;font-size:20px;font-weight:700;letter-spacing:0.03em;text-transform:uppercase;color:#161b4c;">${escapeHtml(doc.title)}</h1>
        ${doc.subtitle ? `<p style="margin:0;font-size:13px;color:#626a6e;">${escapeHtml(doc.subtitle)}</p>` : ''}
      </div>

      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-bottom:22px;border:1px solid rgba(22,27,76,0.12);border-radius:8px;background-color:#fafaf8;">
        <tr>
          <td width="50%" style="padding:12px 14px;border-bottom:1px solid rgba(22,27,76,0.08);border-right:1px solid rgba(22,27,76,0.08);">
            <span style="display:block;font-size:10px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#626a6e;">Principal / Client</span>
            <strong style="font-size:13px;color:#161b4c;">${escapeHtml(doc.principalName || '______________________________')}</strong>
          </td>
          <td width="50%" style="padding:12px 14px;border-bottom:1px solid rgba(22,27,76,0.08);">
            <span style="display:block;font-size:10px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#626a6e;">Attorney-in-Fact / Counterparty</span>
            <strong style="font-size:13px;color:#161b4c;">${escapeHtml(doc.agentOrCounterparty || '______________________________')}</strong>
          </td>
        </tr>
        <tr>
          <td width="50%" style="padding:12px 14px;border-right:1px solid rgba(22,27,76,0.08);">
            <span style="display:block;font-size:10px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#626a6e;">Property Reference</span>
            <strong style="font-size:13px;color:#161b4c;">${escapeHtml(doc.propertyReference || 'As Designated in Schedule')}</strong>
          </td>
          <td width="50%" style="padding:12px 14px;">
            <span style="display:block;font-size:10px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#626a6e;">Governing Jurisdiction</span>
            <strong style="font-size:13px;color:#161b4c;">${escapeHtml(doc.jurisdiction || 'State of California, United States')}</strong>
          </td>
        </tr>
        ${doc.monetaryTerms ? `<tr><td colspan="2" style="padding:12px 14px;border-top:1px solid rgba(22,27,76,0.08);"><span style="display:block;font-size:10px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#626a6e;">Financial / Consideration Terms</span><strong style="font-size:13px;color:#161b4c;">${escapeHtml(doc.monetaryTerms)}</strong></td></tr>` : ''}
      </table>

      <div style="margin-bottom:28px;">
        ${paragraphs}
      </div>

      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-top:34px;padding-top:20px;border-top:1px solid rgba(22,27,76,0.16);">
        <tr>
          <td width="48%" valign="top" style="padding-right:16px;">
            <p style="margin:0 0 36px;font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#626a6e;">Principal / Client Signature</p>
            <div style="border-bottom:1px solid #161b4c;height:1px;margin-bottom:6px;"></div>
            <p style="margin:0;font-size:12px;font-weight:600;color:#161b4c;">${escapeHtml(doc.principalName || 'Printed Name')}</p>
            <p style="margin:3px 0 0;font-size:11px;color:#626a6e;">Date: ________________________</p>
          </td>
          <td width="4%"></td>
          <td width="48%" valign="top" style="padding-left:16px;">
            <p style="margin:0 0 36px;font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#626a6e;">Attorney-in-Fact / Authorized Signatory</p>
            <div style="border-bottom:1px solid #161b4c;height:1px;margin-bottom:6px;"></div>
            <p style="margin:0;font-size:12px;font-weight:600;color:#161b4c;">${escapeHtml(doc.agentOrCounterparty || 'Authorized Representative')}</p>
            <p style="margin:3px 0 0;font-size:11px;color:#626a6e;">Date: ________________________</p>
          </td>
        </tr>
      </table>

      ${witnessHtml}
      ${notaryHtml}

      <div style="margin-top:30px;padding-top:14px;border-top:1px solid rgba(22,27,76,0.1);font-size:10.5px;line-height:1.6;color:#626a6e;">
        <p style="margin:0 0 4px;">Prepared via Aurelian Private Estates Advisory Desk (${escapeHtml(senderEmail)}) &middot; ${escapeHtml(siteUrl.replace(/^https?:\/\//, ''))}</p>
        <p style="margin:0;">Notice: This template instrument is provided for transaction coordination and administrative convenience and does not constitute independent legal advice. Parties are advised to have qualified local counsel review prior to execution.</p>
      </div>
    </div>
  </body>
</html>`;
}

function getAuthorizedAdminEmails(): Set<string> {
  const allowed = new Set<string>([DEFAULT_ADMIN_EMAIL.toLowerCase()]);
  const raw = Deno.env.get('ADMIN_EMAILS') || '';
  for (const entry of raw.split(',')) {
    const cleaned = entry.trim().toLowerCase();
    if (cleaned && EMAIL_REGEX.test(cleaned)) {
      allowed.add(cleaned);
    }
  }
  return allowed;
}

function buildLuxuryEmailHtml(params: {
  template: EmailTemplateId;
  recipientName: string;
  subject: string;
  message: string;
  propertyTitle: string;
  senderEmail: string;
  ctaLabel: string;
  ctaUrl: string;
  siteUrl: string;
  logoUrl: string;
  attachedDocuments: SanitizedLegalDocument[];
}): string {
  const meta = TEMPLATE_META[params.template];
  const safeGreeting = params.recipientName
    ? `Dear ${escapeHtml(params.recipientName)},`
    : 'Hello,';
  const safePropertyBlock = params.propertyTitle
    ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 22px;background-color:#f6f7fb;border-left:3px solid ${meta.accent};border-radius:0 10px 10px 0;">
        <tr>
          <td style="padding:14px 18px;">
            <p style="margin:0 0 4px;font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#626a6e;">Property Reference</p>
            <p style="margin:0;font-size:15px;font-weight:600;color:#161b4c;">${escapeHtml(params.propertyTitle)}</p>
          </td>
        </tr>
      </table>`
    : '';

  const safeParagraphs = params.message
    .split(/\n{2,}/)
    .map(
      (block) =>
        `<p style="margin:0 0 16px;font-size:15px;line-height:1.7;color:#161b4c;">${escapeHtml(block).replace(/\n/g, '<br />')}</p>`
    )
    .join('');

  const safeDocsBlock =
    params.attachedDocuments.length > 0
      ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:22px 0 12px;border:1px solid rgba(22,27,76,0.14);border-radius:12px;background-color:#f8f9fc;overflow:hidden;">
          <tr>
            <td style="padding:12px 18px;background-color:#eef1fb;border-bottom:1px solid rgba(22,27,76,0.1);">
              <p style="margin:0;font-size:11px;font-weight:700;letter-spacing:0.09em;text-transform:uppercase;color:#161b4c;">
                Enclosed Legal Document Package (${params.attachedDocuments.length})
              </p>
            </td>
          </tr>
          ${params.attachedDocuments
            .map(
              (doc, idx) => `<tr>
            <td style="padding:12px 18px;${
              idx < params.attachedDocuments.length - 1
                ? 'border-bottom:1px solid rgba(22,27,76,0.08);'
                : ''
            }">
              <p style="margin:0 0 3px;font-size:14px;font-weight:700;color:#161b4c;">${escapeHtml(doc.title)}</p>
              <p style="margin:0;font-size:12px;color:#626a6e;">
                Ref: ${escapeHtml(doc.docNumber)}${doc.jurisdiction ? ` &middot; ${escapeHtml(doc.jurisdiction)}` : ''}${doc.effectiveDate ? ` &middot; Effective ${escapeHtml(doc.effectiveDate)}` : ''}
              </p>
              <p style="margin:4px 0 0;font-size:11.5px;color:#111eb2;font-weight:600;">
                Attached printable file: Aurelian-${escapeHtml(doc.docNumber)}.html
              </p>
            </td>
          </tr>`
            )
            .join('')}
        </table>`
      : '';

  const safeCtaBlock =
    params.ctaLabel && params.ctaUrl
      ? `<table role="presentation" cellspacing="0" cellpadding="0" style="margin:26px 0 8px;">
          <tr>
            <td style="border-radius:999px;background-color:${meta.accent};">
              <a href="${escapeHtml(params.ctaUrl)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:13px 26px;font-size:14px;font-weight:600;color:#ffffff;text-decoration:none;letter-spacing:0.02em;">
                ${escapeHtml(params.ctaLabel)} &rarr;
              </a>
            </td>
          </tr>
        </table>`
      : '';

  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>${escapeHtml(params.subject)}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#f6f6f0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;-webkit-font-smoothing:antialiased;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f6f6f0;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:620px;background-color:#ffffff;border:1px solid rgba(22,27,76,0.1);border-radius:16px;overflow:hidden;box-shadow:0 12px 32px rgba(22,27,76,0.06);">
            <!-- Top Accent Rule -->
            <tr>
              <td style="height:4px;background-color:${meta.accent};font-size:0;line-height:0;">&nbsp;</td>
            </tr>

            <!-- Brand Logo Header -->
            <tr>
              <td style="padding:26px 34px 22px;border-bottom:1px solid rgba(22,27,76,0.08);background-color:#ffffff;">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                  <tr>
                    <td align="left" valign="middle">
                      <a href="${escapeHtml(params.siteUrl)}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;display:inline-block;">
                        <img
                          src="${escapeHtml(params.logoUrl)}"
                          alt="AURELIAN PRIVATE ESTATES"
                          height="26"
                          style="display:block;height:26px;width:auto;border:0;font-size:20px;font-weight:800;letter-spacing:0.12em;color:#161b4c;"
                        />
                      </a>
                    </td>
                    <td align="right" valign="middle">
                      <span style="display:inline-block;padding:5px 11px;border-radius:999px;background-color:#f2f4ff;color:${meta.accent};font-size:10px;font-weight:700;letter-spacing:0.09em;text-transform:uppercase;">
                        ${meta.badge}
                      </span>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- Subject Banner -->
            <tr>
              <td style="padding:28px 34px 0;">
                <h1 style="margin:0 0 18px;font-size:22px;line-height:1.3;font-weight:700;color:#161b4c;letter-spacing:-0.01em;">
                  ${escapeHtml(params.subject)}
                </h1>
              </td>
            </tr>

            <!-- Main Content -->
            <tr>
              <td style="padding:4px 34px 30px;">
                ${safePropertyBlock}
                <p style="margin:0 0 16px;font-size:15px;line-height:1.6;font-weight:600;color:#161b4c;">${safeGreeting}</p>
                ${safeParagraphs}
                ${safeDocsBlock}
                ${safeCtaBlock}

                <!-- Advisor Signature -->
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-top:32px;padding-top:22px;border-top:1px solid rgba(22,27,76,0.1);">
                  <tr>
                    <td>
                      <p style="margin:0 0 4px;font-size:14px;font-weight:700;color:#161b4c;">Aurelian Private Advisory Desk</p>
                      <p style="margin:0 0 4px;font-size:13px;color:#626a6e;">
                        Direct Advisor: <a href="mailto:${escapeHtml(params.senderEmail)}" style="color:#111eb2;text-decoration:none;">${escapeHtml(params.senderEmail)}</a> &middot; +1 645 219 1559
                      </p>
                      <p style="margin:0;font-size:13px;color:#626a6e;">
                        <a href="${escapeHtml(params.siteUrl)}" style="color:#111eb2;text-decoration:none;">${escapeHtml(params.siteUrl.replace(/^https?:\/\//, ''))}</a>
                      </p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- Legal Footer -->
            <tr>
              <td style="padding:20px 34px 24px;background-color:#fafaf6;border-top:1px solid rgba(22,27,76,0.08);">
                <p style="margin:0 0 8px;font-size:11px;line-height:1.6;color:#626a6e;">
                  &copy; ${new Date().getFullYear()} Aurelian Private Estates, Inc. Confidential client correspondence intended solely for the named recipient.
                </p>
                <p style="margin:0;font-size:10px;line-height:1.55;color:#7b8287;">
                  For listings in Canada, the trademarks REALTOR&reg;, REALTORS&reg;, and the REALTOR&reg; logo are controlled by The Canadian Real Estate Association (CREA). The trademarks MLS&reg;, Multiple Listing Service&reg; and the associated logos are owned by CREA. Used under license.
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get('Origin');
  const corsHeaders = buildCorsHeaders(origin);

  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed.' }, 405, corsHeaders);
  }
  if (origin && !corsHeaders['Access-Control-Allow-Origin']) {
    return jsonResponse({ error: 'Origin not allowed.' }, 403, corsHeaders);
  }

  const authHeader = req.headers.get('Authorization') || '';
  if (!authHeader.startsWith('Bearer ')) {
    return jsonResponse(
      { error: 'Admin authentication required.' },
      401,
      corsHeaders
    );
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
  const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') || '';
  if (!supabaseUrl || !supabaseAnonKey) {
    return jsonResponse(
      { error: 'Supabase runtime environment is not configured.' },
      500,
      corsHeaders
    );
  }

  const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authHeader } },
  });

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user || !user.email) {
    return jsonResponse(
      { error: 'Invalid or expired admin session. Please sign in again.' },
      401,
      corsHeaders
    );
  }

  const callerEmail = user.email.toLowerCase();
  let isAuthorizedAdmin = getAuthorizedAdminEmails().has(callerEmail);

  if (!isAuthorizedAdmin) {
    const { data: adminRow } = await supabase
      .from('admins')
      .select('user_id')
      .eq('user_id', user.id)
      .maybeSingle();
    isAuthorizedAdmin = Boolean(adminRow?.user_id);
  }

  if (!isAuthorizedAdmin) {
    return jsonResponse(
      { error: 'Only authorized Aurelian Private Estates administrators can send emails.' },
      403,
      corsHeaders
    );
  }

  let rawBody: Record<string, unknown>;
  try {
    rawBody = (await req.json()) as Record<string, unknown>;
  } catch {
    return jsonResponse({ error: 'Malformed JSON body.' }, 400, corsHeaders);
  }

  const template = normalizeTemplate(rawBody.template);
  const meta = TEMPLATE_META[template];
  const to = stripHeaderBreaks(rawBody.to, 180).toLowerCase();
  const subject = stripHeaderBreaks(rawBody.subject, 180);
  const message = cleanBodyText(rawBody.message, 5000);
  const recipientName = stripHeaderBreaks(rawBody.recipientName, 120);
  const propertyTitle = stripHeaderBreaks(rawBody.propertyTitle, 160);
  const includeCta = rawBody.includeCta !== false;
  const attachedDocuments = sanitizeAttachedDocuments(rawBody.attachedDocuments);

  const siteUrl = sanitizeSafeHttpUrl(
    Deno.env.get('SITE_URL'),
    DEFAULT_SITE_URL
  ).replace(/\/+$/, '');
  const logoUrl = sanitizeSafeHttpUrl(
    Deno.env.get('EMAIL_LOGO_URL'),
    `${siteUrl}/assets/aurelian-logo.svg`
  );
  const ctaLabel = includeCta
    ? stripHeaderBreaks(rawBody.ctaLabel, 80) || meta.defaultCtaLabel
    : '';
  const ctaUrl = includeCta
    ? sanitizeSafeHttpUrl(rawBody.ctaUrl, `${siteUrl}${meta.defaultCtaPath}`)
    : '';

  if (!to || !EMAIL_REGEX.test(to)) {
    return jsonResponse(
      { error: 'Please enter a valid recipient email address.' },
      400,
      corsHeaders
    );
  }
  if (!subject) {
    return jsonResponse(
      { error: 'Please enter an email subject.' },
      400,
      corsHeaders
    );
  }
  if (!message) {
    return jsonResponse(
      { error: 'Please enter a message body.' },
      400,
      corsHeaders
    );
  }

  const resendApiKey = (Deno.env.get('RESEND_API_KEY') || '').trim();
  const emailFrom =
    (Deno.env.get('EMAIL_FROM') || '').trim() ||
    'Aurelian Private Estates <onboarding@resend.dev>';

  if (!resendApiKey) {
    return jsonResponse(
      {
        error:
          'RESEND_API_KEY is not configured. Add it in Supabase Dashboard -> Edge Functions -> Secrets.',
      },
      503,
      corsHeaders
    );
  }

  const html = buildLuxuryEmailHtml({
    template,
    recipientName,
    subject,
    message,
    propertyTitle,
    senderEmail: callerEmail,
    ctaLabel,
    ctaUrl,
    siteUrl,
    logoUrl,
    attachedDocuments,
  });

  const attachments = attachedDocuments.map((doc) => {
    const docHtml = buildPrintableLegalDocumentHtml(doc, callerEmail, siteUrl);
    return {
      filename: `Aurelian-${doc.docNumber}.html`,
      content: encodeUtf8Base64(docHtml),
    };
  });

  const textBody =
    attachedDocuments.length > 0
      ? `${message}\n\n---\nENCLOSED LEGAL DOCUMENTS (${attachedDocuments.length}):\n${attachedDocuments
          .map(
            (doc, i) =>
              `${i + 1}. ${doc.title} (Ref: ${doc.docNumber}) — Attached as Aurelian-${doc.docNumber}.html`
          )
          .join('\n')}`
      : message;

  try {
    const resendPayload: Record<string, unknown> = {
      from: emailFrom,
      to: [to],
      reply_to: callerEmail,
      subject,
      text: textBody,
      html,
    };
    if (attachments.length > 0) {
      resendPayload.attachments = attachments;
    }

    const resendRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(resendPayload),
    });

    const resendData = (await resendRes.json().catch(() => ({}))) as {
      id?: string;
      message?: string;
      error?: { message?: string };
    };

    if (!resendRes.ok) {
      return jsonResponse(
        {
          error:
            resendData.message ||
            resendData.error?.message ||
            'Resend rejected the email. Verify your EMAIL_FROM domain in Resend.',
        },
        502,
        corsHeaders
      );
    }

    return jsonResponse(
      {
        sent: true,
        id: resendData.id || `email-${Date.now()}`,
        to,
        subject,
        template,
        attachmentsCount: attachments.length,
        sentAt: new Date().toISOString(),
      },
      200,
      corsHeaders
    );
  } catch {
    return jsonResponse(
      { error: 'Unable to reach Resend email service.' },
      502,
      corsHeaders
    );
  }
});
