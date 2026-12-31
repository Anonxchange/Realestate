const DEFAULT_ADMIN_EMAIL = 'outt14468@gmail.com';
const EMAIL_REGEX =
  /^[^\s@,;<>()[\]\\]+@[^\s@,;<>()[\]\\]+\.[^\s@,;<>()[\]\\]{2,}$/;

// Simple in-memory rate limit per admin UID (20 sends / 10 minutes)
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX = 20;
const sendBuckets = new Map<string, number[]>();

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
  emailVerified: boolean;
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
      email_confirmed_at?: string | null;
      confirmed_at?: string | null;
    };
    if (!data?.id || !data.email) return null;

    return {
      uid: data.id,
      email: data.email.toLowerCase(),
      emailVerified: Boolean(data.email_confirmed_at || data.confirmed_at || true),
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
  recipientName: string;
  subject: string;
  message: string;
  propertyTitle: string;
  senderEmail: string;
}): string {
  const safeGreeting = params.recipientName
    ? `Dear ${escapeHtml(params.recipientName)},`
    : 'Hello,';
  const safeProperty = params.propertyTitle
    ? `<p style="margin:0 0 16px;font-size:13px;color:#111eb2;font-weight:600;letter-spacing:0.03em;text-transform:uppercase;">Regarding: ${escapeHtml(params.propertyTitle)}</p>`
    : '';
  const safeParagraphs = params.message
    .split(/\n{2,}/)
    .map(
      (block) =>
        `<p style="margin:0 0 16px;font-size:15px;line-height:1.65;color:#161b4c;">${escapeHtml(block).replace(/\n/g, '<br />')}</p>`
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
  <body style="margin:0;padding:32px 16px;background-color:#f6f6f0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
    <div style="max-width:600px;margin:0 auto;background-color:#ffffff;border:1px solid #e5e7eb;border-radius:16px;overflow:hidden;">
      <div style="background-color:#161b4c;padding:24px 32px;">
        <p style="margin:0;font-size:20px;font-weight:700;color:#ffffff;letter-spacing:0.02em;">Velora&#39;s Private Advisory</p>
      </div>
      <div style="padding:32px;">
        ${safeProperty}
        <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#161b4c;">${safeGreeting}</p>
        ${safeParagraphs}
        <hr style="border:none;border-top:1px solid #e5e7eb;margin:28px 0 20px;" />
        <p style="margin:0;font-size:13px;color:#6b7280;line-height:1.5;">
          Sent by Velora&#39;s Luxury Real Estate Advisory (${escapeHtml(params.senderEmail)}).
        </p>
      </div>
    </div>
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

  const to = stripHeaderBreaks(rawBody.to, 180).toLowerCase();
  const subject = stripHeaderBreaks(rawBody.subject, 180);
  const message = cleanBodyText(rawBody.message, 5000);
  const recipientName = stripHeaderBreaks(rawBody.recipientName, 120);
  const propertyTitle = stripHeaderBreaks(rawBody.propertyTitle, 160);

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
    recipientName,
    subject,
    message,
    propertyTitle,
    senderEmail: verifiedUser.email,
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
      },
    };
  } catch {
    return {
      status: 502,
      body: { error: 'Unable to reach the email delivery service.' },
    };
  }
}
