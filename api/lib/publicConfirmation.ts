import { cleanString } from './luxuryProviders.js';

const EMAIL_REGEX =
  /^[^\s@,;<>()[\]\\]+@[^\s@,;<>()[\]\\]+\.[^\s@,;<>()[\]\\]{2,}$/;

const ALLOWED_KINDS = new Set(['inquiry', 'showing', 'valuation', 'offer']);

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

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

export async function handlePublicConfirmationEmail(
  rawBody: Record<string, unknown>
): Promise<{ status: number; body: Record<string, unknown> }> {
  const kind = cleanString(rawBody.kind, 24).toLowerCase();
  const recipientEmail = cleanString(rawBody.recipientEmail, 160).toLowerCase();
  const recipientName =
    cleanString(rawBody.recipientName, 120) || 'Private Client';
  const propertyTitle = cleanString(rawBody.propertyTitle, 180);
  const referenceNumber = cleanString(rawBody.referenceNumber, 80);
  const summary = cleanString(rawBody.summary, 400);

  if (!ALLOWED_KINDS.has(kind)) {
    return { status: 400, body: { sent: false, error: 'Unsupported event type.' } };
  }
  if (!recipientEmail || !EMAIL_REGEX.test(recipientEmail)) {
    return { status: 400, body: { sent: false, error: 'Valid email required.' } };
  }

  const resendApiKey = process.env.RESEND_API_KEY?.trim();
  if (!resendApiKey) {
    return { status: 200, body: { sent: false, reason: 'email_not_configured' } };
  }

  const fromEmail =
    process.env.RESEND_FROM_EMAIL?.trim() ||
    'Aurelian Private Estates <onboarding@resend.dev>';
  const copy = KIND_COPY[kind] || KIND_COPY.inquiry;
  const subject = propertyTitle
    ? `${copy.subjectPrefix}: ${propertyTitle} — Aurelian Private Estates`
    : `${copy.subjectPrefix} — Aurelian Private Estates`;

  const html = `<!doctype html>
<html>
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
      <p style="margin:0 0 24px;font-size:14px;line-height:1.65;color:#444444;">${escapeHtml(copy.closing)}</p>
      <p style="margin:0;font-size:14px;color:#111111;">Warm regards,<br /><strong>Aurelian Private Estates Advisory</strong><br /><span style="font-size:12px;color:#666666;">New York · Beverly Hills · London · Toronto</span></p>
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
      return { status: 200, body: { sent: false } };
    }
    const json = (await resp.json().catch(() => ({}))) as { id?: string };
    return { status: 200, body: { sent: true, id: json.id || '' } };
  } catch {
    return { status: 200, body: { sent: false } };
  }
}
