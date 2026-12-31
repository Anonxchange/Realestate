const DEFAULT_ADMIN_EMAIL = 'outt14468@gmail.com';
const DEFAULT_SITE_URL = 'https://realestate-indol-ten.vercel.app';
const EMAIL_REGEX =
  /^[^\s@,;<>()[\]\\]+@[^\s@,;<>()[\]\\]+\.[^\s@,;<>()[\]\\]{2,}$/;

// Simple in-memory rate limit per admin UID (20 sends / 10 minutes)
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX = 20;
const sendBuckets = new Map<string, number[]>();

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

export interface AdminSendEmailResult {
  status: number;
  body: Record<string, unknown>;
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

function getSupabaseServerConfig(): { url: string; anonKey: string } {
  const url = (
    process.env.SUPABASE_URL ||
    process.env.VITE_SUPABASE_URL ||
    ''
  )
    .trim()
    .replace(/\/+$/, '');
  const anonKey = (
    process.env.SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    ''
  ).trim();
  return { url, anonKey };
}

function getAuthorizedAdminEmails(): Set<string> {
  const allowed = new Set<string>([DEFAULT_ADMIN_EMAIL.toLowerCase()]);
  const raw =
    process.env.ADMIN_EMAILS || process.env.VITE_ADMIN_EMAILS || '';
  for (const entry of raw.split(',')) {
    const cleaned = entry.trim().toLowerCase();
    if (cleaned && EMAIL_REGEX.test(cleaned)) {
      allowed.add(cleaned);
    }
  }
  return allowed;
}

interface VerifiedSupabaseUser {
  uid: string;
  email: string;
}

async function verifySupabaseAccessToken(
  accessToken: string
): Promise<VerifiedSupabaseUser | null> {
  const { url, anonKey } = getSupabaseServerConfig();
  if (!url || !anonKey || !accessToken || accessToken.length > 8192) {
    return null;
  }

  try {
    const parsedUrl = new URL(url);
    if (parsedUrl.protocol !== 'https:' && parsedUrl.protocol !== 'http:') {
      return null;
    }

    const response = await fetch(`${parsedUrl.origin}/auth/v1/user`, {
      method: 'GET',
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${accessToken}`,
      },
    });
    if (!response.ok) return null;

    const data = (await response.json()) as {
      id?: string;
      email?: string;
    };
    if (!data?.id || !data.email) return null;

    return {
      uid: data.id,
      email: data.email.toLowerCase(),
    };
  } catch {
    return null;
  }
}

async function isUserInSupabaseAdminsTable(
  uid: string,
  accessToken: string
): Promise<boolean> {
  const { url, anonKey } = getSupabaseServerConfig();
  if (!url || !anonKey) return false;

  try {
    const parsedUrl = new URL(url);
    const endpoint = `${parsedUrl.origin}/rest/v1/admins?user_id=eq.${encodeURIComponent(
      uid
    )}&select=user_id&limit=1`;
    const response = await fetch(endpoint, {
      method: 'GET',
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${accessToken}`,
      },
    });
    if (!response.ok) return false;
    const rows = (await response.json()) as Array<{ user_id?: string }>;
    return Array.isArray(rows) && rows.some((r) => r.user_id === uid);
  } catch {
    return false;
  }
}

function checkRateLimit(uid: string): boolean {
  const now = Date.now();
  const recent = (sendBuckets.get(uid) || []).filter(
    (ts) => now - ts < RATE_WINDOW_MS
  );
  if (recent.length >= RATE_MAX) {
    sendBuckets.set(uid, recent);
    return false;
  }
  recent.push(now);
  sendBuckets.set(uid, recent);
  return true;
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
            <tr>
              <td style="height:4px;background-color:${meta.accent};font-size:0;line-height:0;">&nbsp;</td>
            </tr>
            <tr>
              <td style="padding:26px 34px 22px;border-bottom:1px solid rgba(22,27,76,0.08);background-color:#ffffff;">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                  <tr>
                    <td align="left" valign="middle">
                      <a href="${escapeHtml(params.siteUrl)}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;display:inline-block;">
                        <img
                          src="${escapeHtml(params.logoUrl)}"
                          alt="VELORA'S"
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
            <tr>
              <td style="padding:28px 34px 0;">
                <h1 style="margin:0 0 18px;font-size:22px;line-height:1.3;font-weight:700;color:#161b4c;letter-spacing:-0.01em;">
                  ${escapeHtml(params.subject)}
                </h1>
              </td>
            </tr>
            <tr>
              <td style="padding:4px 34px 30px;">
                ${safePropertyBlock}
                <p style="margin:0 0 16px;font-size:15px;line-height:1.6;font-weight:600;color:#161b4c;">${safeGreeting}</p>
                ${safeParagraphs}
                ${safeCtaBlock}
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-top:32px;padding-top:22px;border-top:1px solid rgba(22,27,76,0.1);">
                  <tr>
                    <td>
                      <p style="margin:0 0 4px;font-size:14px;font-weight:700;color:#161b4c;">Velora&#39;s Private Advisory Desk</p>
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
            <tr>
              <td style="padding:20px 34px 24px;background-color:#fafaf6;border-top:1px solid rgba(22,27,76,0.08);">
                <p style="margin:0 0 8px;font-size:11px;line-height:1.6;color:#626a6e;">
                  &copy; ${new Date().getFullYear()} Velora&#39;s Real Estate, Inc. Confidential client correspondence intended solely for the named recipient.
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

export async function handleAdminSendEmail(
  authHeader: string | undefined,
  rawBody: Record<string, unknown>
): Promise<AdminSendEmailResult> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return {
      status: 401,
      body: { error: 'Admin authentication required.' },
    };
  }

  const accessToken = authHeader.slice('Bearer '.length).trim();
  const verifiedUser = await verifySupabaseAccessToken(accessToken);
  if (!verifiedUser) {
    return {
      status: 401,
      body: { error: 'Invalid or expired admin session. Please sign in again.' },
    };
  }

  const allowedAdmins = getAuthorizedAdminEmails();
  const isAuthorizedAdmin =
    allowedAdmins.has(verifiedUser.email) ||
    (await isUserInSupabaseAdminsTable(verifiedUser.uid, accessToken));

  if (!isAuthorizedAdmin) {
    return {
      status: 403,
      body: { error: 'Only authorized Velora’s administrators can send emails.' },
    };
  }

  if (!checkRateLimit(verifiedUser.uid)) {
    return {
      status: 429,
      body: { error: 'Email rate limit reached. Please wait a few minutes.' },
    };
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
    process.env.SITE_URL || process.env.APP_URL,
    DEFAULT_SITE_URL
  ).replace(/\/+$/, '');
  const logoUrl = sanitizeSafeHttpUrl(
    process.env.EMAIL_LOGO_URL,
    `${siteUrl}/assets/veloras/icons/icon-013-93e3dadf13.svg`
  );
  const ctaLabel = includeCta
    ? stripHeaderBreaks(rawBody.ctaLabel, 80) || meta.defaultCtaLabel
    : '';
  const ctaUrl = includeCta
    ? sanitizeSafeHttpUrl(rawBody.ctaUrl, `${siteUrl}${meta.defaultCtaPath}`)
    : '';

  if (!to || !EMAIL_REGEX.test(to)) {
    return {
      status: 400,
      body: { error: 'Please enter a valid recipient email address.' },
    };
  }
  if (!subject) {
    return {
      status: 400,
      body: { error: 'Please enter an email subject.' },
    };
  }
  if (!message) {
    return {
      status: 400,
      body: { error: 'Please enter a message body.' },
    };
  }

  const resendApiKey = process.env.RESEND_API_KEY?.trim();
  const emailFrom =
    process.env.EMAIL_FROM?.trim() || "Velora's Advisory <onboarding@resend.dev>";

  if (!resendApiKey) {
    return {
      status: 503,
      body: {
        error:
          'Email delivery is not configured yet. Add RESEND_API_KEY (and optional EMAIL_FROM) in Settings -> Secrets or Vercel Environment Variables.',
      },
    };
  }

  const html = buildLuxuryEmailHtml({
    template,
    recipientName,
    subject,
    message,
    propertyTitle,
    senderEmail: verifiedUser.email,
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
        reply_to: verifiedUser.email,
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
      return {
        status: 502,
        body: {
          error:
            resendData.message ||
            resendData.error?.message ||
            'Email provider rejected the message. Verify your EMAIL_FROM domain in Resend.',
        },
      };
    }

    return {
      status: 200,
      body: {
        sent: true,
        id: resendData.id || `email-${Date.now()}`,
        to,
        subject,
        template,
        sentAt: new Date().toISOString(),
      },
    };
  } catch {
    return {
      status: 502,
      body: { error: 'Unable to reach the email delivery service.' },
    };
  }
}
