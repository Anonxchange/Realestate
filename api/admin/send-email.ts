import { handleAdminSendEmail } from '../lib/adminEmail.js';
import {
  applyApiSecurityHeaders,
  checkSlidingWindowRateLimit,
  getClientIp,
  getHeaderValue,
  isSameOriginRequest,
  parseJsonObjectBody,
  type HeaderMap,
} from '../lib/httpSecurity.js';

interface VercelRequestLike {
  method?: string;
  headers: HeaderMap;
  body?: unknown;
}

interface VercelResponseLike {
  status: (code: number) => VercelResponseLike;
  json: (payload: unknown) => void;
  setHeader: (name: string, value: string) => void;
}

export default async function handler(
  req: VercelRequestLike,
  res: VercelResponseLike
) {
  applyApiSecurityHeaders(res);

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  if (!isSameOriginRequest(req.headers)) {
    res.status(403).json({ error: 'Cross-site requests are not allowed.' });
    return;
  }

  const clientIp = getClientIp(req.headers);
  if (!checkSlidingWindowRateLimit(`admin-email-ip:${clientIp}`, 30, 10 * 60 * 1000)) {
    res.setHeader('Retry-After', '600');
    res.status(429).json({
      error: 'Too many requests from this network. Please wait a few minutes.',
    });
    return;
  }

  const authHeader = getHeaderValue(req.headers, 'authorization') || undefined;
  const parsed = parseJsonObjectBody(req.body, 32768);
  if (!parsed.ok) {
    res.status(parsed.status).json({ error: parsed.error });
    return;
  }

  const result = await handleAdminSendEmail(authHeader, parsed.data);
  res.status(result.status).json(result.body);
}
