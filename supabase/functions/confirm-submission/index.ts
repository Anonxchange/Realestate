// Supabase Edge Function: confirm-submission (Deno)
// Deploy via CLI: supabase functions deploy confirm-submission --no-verify-jwt
// Or paste into Supabase Dashboard -> Edge Functions -> Create function ("confirm-submission")
// and turn OFF "Verify JWT with legacy secret" so public Inquiry/Showing/Valuation forms can trigger it.
//
// Required Secrets (already shared with send-email):
//   RESEND_API_KEY   = re_xxxxxxxxx
// Optional Secrets:
//   EMAIL_FROM       = Aurelian Private Estates <advisory@yourdomain.com>
//   SITE_URL         = https://realestate-indol-ten.vercel.app
//   ALLOWED_ORIGINS  = https://realestate-indol-ten.vercel.app,https://yourdomain.com

const DEFAULT_SITE_URL = 'https://realestate-indol-ten.vercel.app';
const DEFAULT_ALLOWED_ORIGINS = [
  'https://realestate-indol-ten.vercel.app',
  'http://localhost:3000',
  'http://localhost:5173',
];

const EMAIL_REGEX =
  /^[^\s@,;<>()[\]\\]+@[^\s@,;<>()[\]\\]+\.[^\s@,;<>()[\]\\]{2,}$/;

const ALLOWED_KINDS = new Set(['inquiry', 'showing', 'valuation', 'offer']);

const ipRateMap = new Map<string, { count: number; resetAt: number }>();
const recipientRateMap = new Map<string, { count: number; resetAt: number }>();

const KIND_COPY: Record<
  string,
  { subjectPrefix: string; eyebrow: string; headline: string; closing: string }
> = {
  inquiry: {
    subjectPrefix: 'Private Inquiry Received',
    eyebrow: 'PRIVATE CLIENT ADVISORY',
    headline: 'Your Private Inquiry Has Been Logged',
    closing:
      'A senior Aurelian advisor is reviewing your brief and will respond directly to your email and Client Portal Inbox.',
  },
  showing: {
    subjectPrefix: 'Private Viewing Request Logged',
    eyebrow: 'PRIVATE SHOWING CONCIERGE',
    headline: 'Your Private Showing Request Is Confirmed in Queue',
    closing:
      'Our managing director will confirm gate access, viewing itinerary, or encrypted video tour details shortly.',
  },
  valuation: {
    subjectPrefix: 'Confidential Valuation Mandate Logged',
    eyebrow: 'PRIVATE SELLER ADVISORY',
    headline: 'Your Confidential Property Valuation Request Is Received',
    closing:
      'All property details remain strictly off-market and confidential while our valuation desk prepares comparable market data.',
  },
  offer: {
    subjectPrefix: 'Confidential Offer / LOI Logged',
    eyebrow: 'TRANSACTION DESK',
    headline: 'Your Confidential Letter of Intent Has Been Recorded',
    closing:
      'Your executed LOI is archived in your Client Portal Deal Room. You may track closing milestones and advisor notes in real time.',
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

function checkRateLimit(
  store: Map<string, { count: number; resetAt: number }>,
  key: string,
  maxRequests: number,
  windowMs: number
): boolean {
  const now = Date.now();
  const existing = store.get(key);
  if (!existing || existing.resetAt <= now) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (existing.count >= maxRequests) return false;
  existing.count += 1;
  return true;
}

function cleanString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[\r\n]+/g, ' ').trim().slice(0, maxLen);
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get('Origin');
  const corsHeaders = buildCorsHeaders(origin);

  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  if (req.method !== 'POST') {
    return jsonResponse({ sent: false, error: 'Method not allowed.' }, 405, corsHeaders);
  }
  if (origin && !corsHeaders['Access-Control-Allow-Origin']) {
    return jsonResponse({ sent: false, error: 'Origin not allowed.' }, 403, corsHeaders);
  }

  const clientIp =
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  if (!checkRateLimit(ipRateMap, clientIp, 5, 10 * 60 * 1000)) {
    return jsonResponse({ sent: false, error: 'Too many requests.' }, 429, corsHeaders);
  }

  let rawBody: Record<string, unknown>;
  try {
    rawBody = (await req.json()) as Record<string, unknown>;
  } catch {
    return jsonResponse({ sent: false, error: 'Malformed JSON body.' }, 400, corsHeaders);
  }

  const kind = cleanString(rawBody.kind, 24).toLowerCase();
  const recipientEmail = cleanString(rawBody.recipientEmail, 160).toLowerCase();
  const recipientName =
    cleanString(rawBody.recipientName, 120) || 'Private Client';
  const propertyTitle = cleanString(rawBody.propertyTitle, 180);
  const referenceNumber = cleanString(rawBody.referenceNumber, 80);
  const summary = cleanString(rawBody.summary, 400);

  if (!ALLOWED_KINDS.has(kind)) {
    return jsonResponse({ sent: false, error: 'Unsupported event type.' }, 400, corsHeaders);
  }
  if (!recipientEmail || !EMAIL_REGEX.test(recipientEmail)) {
    return jsonResponse({ sent: false, error: 'Valid email required.' }, 400, corsHeaders);
  }
  if (!checkRateLimit(recipientRateMap, recipientEmail, 3, 10 * 60 * 1000)) {
    return jsonResponse({ sent: false, error: 'Rate limit reached.' }, 429, corsHeaders);
  }

  const resendApiKey = (Deno.env.get('RESEND_API_KEY') || '').trim();
  if (!resendApiKey) {
    return jsonResponse(
      { sent: false, reason: 'email_not_configured' },
      200,
      corsHeaders
    );
  }

  const fromEmail =
    (Deno.env.get('EMAIL_FROM') || '').trim() ||
    'Aurelian Private Estates <onboarding@resend.dev>';
  const siteUrl = (
    Deno.env.get('SITE_URL') || DEFAULT_SITE_URL
  )
    .trim()
    .replace(/\/+$/, '');
  const copy = KIND_COPY[kind] || KIND_COPY.inquiry;
  const subject = propertyTitle
    ? `${copy.subjectPrefix}: ${propertyTitle} — Aurelian Private Estates`
    : `${copy.subjectPrefix} — Aurelian Private Estates`;

  const html = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8" /></head>
<body style="margin:0;padding:32px 16px;background:#f5f5f3;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#111111;">
  <div style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e5e5e0;">
    <div style="padding:28px 32px;background:#0d0d0d;color:#ffffff;">
      <div style="font-size:11px;letter-spacing:0.18em;text-transform:uppercase;color:#c9a96e;margin-bottom:8px;">${escapeHtml(copy.eyebrow)}</div>
      <div style="font-size:20px;font-weight:500;letter-spacing:0.14em;text-transform:uppercase;">AURELIAN PRIVATE ESTATES</div>
    </div>
    <div style="padding:32px;">
      <h1 style="margin:0 0 12px;font-size:20px;font-weight:600;color:#111111;">${escapeHtml(copy.headline)}</h1>
      <p style="margin:0 0 18px;font-size:15px;line-height:1.65;color:#333333;">Dear ${escapeHtml(recipientName)},</p>
      <p style="margin:0 0 18px;font-size:15px;line-height:1.65;color:#333333;">Thank you for contacting Aurelian Private Estates. We have securely recorded your request with our advisory desk.</p>
      ${
        referenceNumber || propertyTitle || summary
          ? `<div style="background:#faf9f6;border-left:3px solid #111111;padding:16px 18px;margin:0 0 20px;font-size:14px;line-height:1.6;color:#222222;">
              ${referenceNumber ? `<div><strong>Reference:</strong> ${escapeHtml(referenceNumber)}</div>` : ''}
              ${propertyTitle ? `<div><strong>Residence / Subject:</strong> ${escapeHtml(propertyTitle)}</div>` : ''}
              ${summary ? `<div style="margin-top:6px;">${escapeHtml(summary)}</div>` : ''}
            </div>`
          : ''
      }
      <p style="margin:0 0 22px;font-size:14px;line-height:1.65;color:#444444;">${escapeHtml(copy.closing)}</p>
      <p style="margin:0 0 24px;"><a href="${escapeHtml(siteUrl)}/dashboard" style="display:inline-block;padding:11px 22px;background:#161b4c;color:#ffffff;text-decoration:none;font-size:13px;font-weight:600;border-radius:999px;">Open Client Portal &rarr;</a></p>
      <p style="margin:0;font-size:14px;color:#111111;">Warm regards,<br /><strong>Aurelian Private Estates Advisory</strong><br /><span style="font-size:12px;color:#666666;">New York &middot; Beverly Hills &middot; London &middot; Toronto</span></p>
    </div>
  </div>
</body>
</html>`;

  try {
    const resp = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [recipientEmail],
        subject: subject.slice(0, 200),
        html,
      }),
    });
    if (!resp.ok) {
      return jsonResponse({ sent: false }, 200, corsHeaders);
    }
    const json = (await resp.json().catch(() => ({}))) as { id?: string };
    return jsonResponse({ sent: true, id: json.id || '' }, 200, corsHeaders);
  } catch {
    return jsonResponse({ sent: false }, 200, corsHeaders);
  }
});
