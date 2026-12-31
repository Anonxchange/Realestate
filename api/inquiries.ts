import {
  applyApiSecurityHeaders,
  checkSlidingWindowRateLimit,
  getClientIp,
  isSameOriginRequest,
  parseJsonObjectBody,
  type HeaderMap,
} from './lib/httpSecurity.js';

interface VercelLikeRequest {
  method?: string;
  headers?: HeaderMap;
  body?: unknown;
}

interface VercelLikeResponse {
  status: (code: number) => VercelLikeResponse;
  json: (body: unknown) => void;
  setHeader: (name: string, value: string) => void;
}

const EMAIL_REGEX =
  /^[^\s@,;<>()[\]\\]+@[^\s@,;<>()[\]\\]+\.[^\s@,;<>()[\]\\]{2,}$/;

function cleanString(value: unknown, maxLen = 200): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, maxLen);
}

export default function handler(
  req: VercelLikeRequest,
  res: VercelLikeResponse
) {
  applyApiSecurityHeaders(res);

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  if (!isSameOriginRequest(req.headers)) {
    return res.status(403).json({ error: 'Cross-site requests are not allowed.' });
  }

  const clientIp = getClientIp(req.headers);
  if (!checkSlidingWindowRateLimit(`inquiries:${clientIp}`, 10, 10 * 60 * 1000)) {
    res.setHeader('Retry-After', '600');
    return res.status(429).json({
      error: 'Too many inquiries submitted. Please try again in a few minutes.',
    });
  }

  const parsed = parseJsonObjectBody(req.body, 16384);
  if (!parsed.ok) {
    return res.status(parsed.status).json({ error: parsed.error });
  }

  const body = parsed.data;
  const fullName = cleanString(body.fullName, 120);
  const email = cleanString(body.email, 160).toLowerCase();
  const service = cleanString(body.service, 80);
  const budget = cleanString(body.budget, 60);
  const location = cleanString(body.location, 80);
  const message = cleanString(body.message, 2000);

  if (!email || !EMAIL_REGEX.test(email)) {
    return res
      .status(400)
      .json({ error: 'Please provide a valid email address.' });
  }

  return res.status(201).json({
    inquiry: {
      id: `VLR-${Date.now().toString(36).toUpperCase()}`,
      fullName: fullName || 'Private Client',
      email,
      service,
      budget,
      location,
      message,
      createdAt: new Date().toISOString(),
    },
  });
}
