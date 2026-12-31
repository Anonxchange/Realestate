export interface HeaderMap {
  [key: string]: string | string[] | undefined;
}

export interface HeaderSetter {
  setHeader: (name: string, value: string) => unknown;
}

const MAX_RATE_BUCKETS = 2000;
const rateBuckets = new Map<string, number[]>();

export function buildContentSecurityPolicy(options?: {
  allowIframeEmbedding?: boolean;
  upgradeInsecure?: boolean;
}): string {
  const directives = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' https://apis.google.com https://www.gstatic.com https://maps.googleapis.com https://maps.gstatic.com",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data: https://fonts.gstatic.com",
    "media-src 'self' blob:",
    "connect-src 'self' https://*.googleapis.com https://*.firebaseio.com wss://*.firebaseio.com https://*.firebaseapp.com https://*.gstatic.com https://apis.google.com",
    "frame-src 'self' https://lyrical-glass-761wv.firebaseapp.com https://*.firebaseapp.com https://accounts.google.com https://apis.google.com",
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ];

  if (!options?.allowIframeEmbedding) {
    directives.push("frame-ancestors 'none'");
  }
  if (options?.upgradeInsecure) {
    directives.push('upgrade-insecure-requests');
  }

  return directives.join('; ');
}

export function applyApiSecurityHeaders(
  res: HeaderSetter,
  options?: { cacheControl?: string }
): void {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  res.setHeader(
    'Cache-Control',
    options?.cacheControl || 'no-store, no-cache, must-revalidate, private'
  );
}

export function getHeaderValue(
  headers: HeaderMap | undefined,
  name: string
): string {
  if (!headers) return '';
  const target = name.toLowerCase();
  for (const [key, value] of Object.entries(headers)) {
    if (key.toLowerCase() === target) {
      if (Array.isArray(value)) return (value[0] || '').trim();
      return typeof value === 'string' ? value.trim() : '';
    }
  }
  return '';
}

export function getClientIp(headers: HeaderMap | undefined): string {
  const forwarded =
    getHeaderValue(headers, 'x-vercel-forwarded-for') ||
    getHeaderValue(headers, 'x-forwarded-for') ||
    getHeaderValue(headers, 'x-real-ip');

  if (!forwarded) return 'unknown';
  const first = forwarded.split(',')[0]?.trim() || 'unknown';
  return first.slice(0, 64);
}

function normalizeHost(raw: string): string {
  return raw.trim().toLowerCase().replace(/^https?:\/\//, '').split('/')[0] || '';
}

function extractHostFromUrl(urlStr: string): string {
  try {
    return new URL(urlStr).host.toLowerCase();
  } catch {
    return '';
  }
}

export function isSameOriginRequest(headers: HeaderMap | undefined): boolean {
  const secFetchSite = getHeaderValue(headers, 'sec-fetch-site').toLowerCase();
  if (secFetchSite === 'cross-site') {
    return false;
  }

  const origin = getHeaderValue(headers, 'origin');
  const referer = getHeaderValue(headers, 'referer');
  if (!origin && !referer) {
    return true;
  }

  const allowedHosts = new Set<string>();
  const forwardedHost = getHeaderValue(headers, 'x-forwarded-host');
  const directHost = getHeaderValue(headers, 'host');

  for (const candidate of [
    forwardedHost,
    directHost,
    process.env.VERCEL_URL || '',
    process.env.VERCEL_PROJECT_PRODUCTION_URL || '',
    process.env.APP_URL || '',
  ]) {
    const normalized = normalizeHost(candidate);
    if (normalized) {
      allowedHosts.add(normalized);
      const hostnameOnly = normalized.split(':')[0];
      if (hostnameOnly) allowedHosts.add(hostnameOnly);
    }
  }

  if (allowedHosts.size === 0) {
    return true;
  }

  const requestHost = origin
    ? extractHostFromUrl(origin)
    : extractHostFromUrl(referer);
  if (!requestHost) return false;

  const requestHostname = requestHost.split(':')[0] || '';
  return allowedHosts.has(requestHost) || allowedHosts.has(requestHostname);
}

export function checkSlidingWindowRateLimit(
  bucketKey: string,
  maxRequests: number,
  windowMs: number
): boolean {
  const now = Date.now();
  if (rateBuckets.size > MAX_RATE_BUCKETS) {
    for (const [key, timestamps] of rateBuckets.entries()) {
      const active = timestamps.filter((ts) => now - ts < windowMs);
      if (active.length === 0) {
        rateBuckets.delete(key);
      } else {
        rateBuckets.set(key, active);
      }
    }
  }

  const recent = (rateBuckets.get(bucketKey) || []).filter(
    (ts) => now - ts < windowMs
  );
  if (recent.length >= maxRequests) {
    rateBuckets.set(bucketKey, recent);
    return false;
  }

  recent.push(now);
  rateBuckets.set(bucketKey, recent);
  return true;
}

export function parseJsonObjectBody(
  rawBody: unknown,
  maxBytes = 32768
): { ok: true; data: Record<string, unknown> } | { ok: false; status: number; error: string } {
  if (typeof rawBody === 'string') {
    if (Buffer.byteLength(rawBody, 'utf8') > maxBytes) {
      return { ok: false, status: 413, error: 'Request payload is too large.' };
    }
    try {
      const parsed = JSON.parse(rawBody);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return { ok: false, status: 400, error: 'Invalid JSON request body.' };
      }
      return { ok: true, data: parsed as Record<string, unknown> };
    } catch {
      return { ok: false, status: 400, error: 'Malformed JSON request body.' };
    }
  }

  if (rawBody && typeof rawBody === 'object' && !Array.isArray(rawBody)) {
    try {
      const serialized = JSON.stringify(rawBody);
      if (Buffer.byteLength(serialized, 'utf8') > maxBytes) {
        return { ok: false, status: 413, error: 'Request payload is too large.' };
      }
    } catch {
      return { ok: false, status: 400, error: 'Invalid request payload.' };
    }
    return { ok: true, data: rawBody as Record<string, unknown> };
  }

  return { ok: true, data: {} };
}
