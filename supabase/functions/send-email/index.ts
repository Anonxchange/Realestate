// Supabase Edge Function: send-email (Deno)
// Deploy via CLI: supabase functions deploy send-email
// Or paste directly into Supabase Dashboard -> Edge Functions -> Create function ("send-email").
//
// Required Secrets (Supabase Dashboard -> Edge Functions -> Secrets):
//   RESEND_API_KEY   = re_xxxxxxxxx
// Optional Secrets:
//   EMAIL_FROM       = Aurelian Private Estates <advisory@yourdomain.com>
//   EMAIL_LOGO_URL   = https://realestate-indol-ten.vercel.app/assets/veloras/icons/icon-013-93e3dadf13.svg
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

type EmailTemplateId = 'advisory' | 'viewing' | 'off_market' | 'receipt';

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
    raw === 'receipt'
  ) {
    return raw;
  }
  return 'advisory';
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

  const siteUrl = sanitizeSafeHttpUrl(
    Deno.env.get('SITE_URL'),
    DEFAULT_SITE_URL
  ).replace(/\/+$/, '');
  const logoUrl = sanitizeSafeHttpUrl(
    Deno.env.get('EMAIL_LOGO_URL'),
    `${siteUrl}/assets/veloras/icons/icon-013-93e3dadf13.svg`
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
  });

  try {
    const resendRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: emailFrom,
        to: [to],
        reply_to: callerEmail,
        subject,
        text: message,
        html,
      }),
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
