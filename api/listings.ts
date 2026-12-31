import {
  applyApiSecurityHeaders,
  checkSlidingWindowRateLimit,
  getClientIp,
  type HeaderMap,
} from './lib/httpSecurity.js';
import { cleanString, getAggregatedLuxuryListings } from './lib/luxuryProviders.js';

interface VercelLikeRequest {
  method?: string;
  headers?: HeaderMap;
  query?: Record<string, string | string[] | undefined>;
}

interface VercelLikeResponse {
  status: (code: number) => VercelLikeResponse;
  json: (body: unknown) => void;
  setHeader: (name: string, value: string) => void;
}

export default async function handler(
  req: VercelLikeRequest,
  res: VercelLikeResponse
) {
  applyApiSecurityHeaders(res);

  if (req.method && req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const rawCity = Array.isArray(req.query?.city)
    ? req.query?.city[0]
    : req.query?.city;
  const cityParam = cleanString(rawCity || '', 80).replace(/[^a-zA-Z0-9\s,.'-]/g, '');

  const refreshParam = Array.isArray(req.query?.refresh)
    ? req.query?.refresh[0]
    : req.query?.refresh;
  const wantsRefresh = refreshParam === '1' || refreshParam === 'true';

  const clientIp = getClientIp(req.headers);
  const forceRefresh =
    wantsRefresh &&
    checkSlidingWindowRateLimit(`listings-refresh:${clientIp}`, 1, 10 * 60 * 1000);

  const result = await getAggregatedLuxuryListings(cityParam, {
    forceRefresh,
  });

  res.setHeader(
    'Cache-Control',
    forceRefresh
      ? 'no-store, no-cache, must-revalidate, private'
      : 'public, s-maxage=1800, stale-while-revalidate=3600'
  );
  return res.status(200).json(result);
}
