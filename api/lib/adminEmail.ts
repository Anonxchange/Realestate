import fs from 'fs';
import path from 'path';

const DEFAULT_ADMIN_EMAIL = 'outt14468@gmail.com';
const EMAIL_REGEX = /^[^\s@,;<>()[\]\\]+@[^\s@,;<>()[\]\\]+\.[^\s@,;<>()[\]\\]{2,}$/;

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

function loadFirebaseWebApiKey(): string {
  const fromEnv =
    process.env.FIREBASE_WEB_API_KEY?.trim() ||
    process.env.VITE_FIREBASE_API_KEY?.trim();
  if (fromEnv) return fromEnv;

  const candidatePaths = [
    path.resolve(process.cwd(), 'firebase-applet-config.json'),
  ];
  for (const filePath of candidatePaths) {
    try {
      if (fs.existsSync(filePath)) {
        const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8')) as {
          apiKey?: string;
        };
        if (parsed.apiKey) return parsed.apiKey;
      }
    } catch {
      // Ignore unreadable file
    }
  }
  return '';
}

function getAuthorizedAdminEmails(): Set<string> {
  const allowed = new Set<string>([DEFAULT_ADMIN_EMAIL.toLowerCase()]);
  const raw = process.env.ADMIN_EMAILS || '';
  for (const entry of raw.split(',')) {
    const cleaned = entry.trim().toLowerCase();
    if (cleaned && EMAIL_REGEX.test(cleaned)) {
      allowed.add(cleaned);
    }
  }
  return allowed;
}

interface VerifiedFirebaseUser {
  uid: string;
  email: string;
  emailVerified: boolean;
}

async function verifyFirebaseIdToken(
  idToken: string
): Promise<VerifiedFirebaseUser | null> {
  const apiKey = loadFirebaseWebApiKey();
  if (!apiKey || !idToken || idToken.length > 8192) return null;

  try {
    const response = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!response.ok) return null;

    const data = (await response.json()) as {
      users?: Array<{
        localId?: string;
        email?: string;
        emailVerified?: boolean;
      }>;
    };
    const user = data.users?.[0];
    if (!user?.localId || !user.email) return null;

    return {
      uid: user.localId,
      email: user.email.toLowerCase(),
      emailVerified: Boolean(user.emailVerified),
    };
  } catch {
    return null;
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

  const idToken = authHeader.slice('Bearer '.length).trim();
  const verifiedUser = await verifyFirebaseIdToken(idToken);
  if (!verifiedUser || !verifiedUser.emailVerified) {
    return {
      status: 401,
      body: { error: 'Invalid or expired admin session. Please sign in again.' },
    };
  }

  const allowedAdmins = getAuthorizedAdminEmails();
  if (!allowedAdmins.has(verifiedUser.email)) {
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
