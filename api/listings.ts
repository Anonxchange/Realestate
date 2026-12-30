import { getAggregatedLuxuryListings } from './lib/luxuryProviders';

interface VercelLikeRequest {
  method?: string;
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
  if (req.method && req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const cityParam = Array.isArray(req.query?.city)
    ? req.query?.city[0]
    : req.query?.city;
  const refreshParam = Array.isArray(req.query?.refresh)
    ? req.query?.refresh[0]
    : req.query?.refresh;
  const forceRefresh = refreshParam === '1' || refreshParam === 'true';
  const result = await getAggregatedLuxuryListings(cityParam || '', {
    forceRefresh,
  });
  res.setHeader(
    'Cache-Control',
    forceRefresh ? 'no-store' : 's-maxage=1800, stale-while-revalidate=3600'
  );
  return res.status(200).json(result);
}
