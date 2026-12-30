interface VercelLikeRequest {
  method?: string;
  query?: Record<string, string | string[] | undefined>;
}

interface VercelLikeResponse {
  status: (code: number) => VercelLikeResponse;
  json: (body: unknown) => void;
  setHeader: (name: string, value: string) => void;
}

interface LuxuryListingDto {
  id: string;
  slug: string;
  title: string;
  price: string;
  numericPrice: number;
  category: 'For Sale' | 'New Arrival' | 'Active' | 'For Rent';
  beds: string;
  baths: string;
  sqft: string;
  image: string;
  gallery: string[];
  location: string;
  description: string;
  mlsNumber?: string;
  lat?: number;
  lng?: number;
}

interface RepliersRawListing {
  mlsNumber?: string;
  listPrice?: number | string;
  listDate?: string;
  images?: string[];
  map?: {
    latitude?: number | string;
    longitude?: number | string;
  };
  address?: {
    streetNumber?: string;
    streetName?: string;
    streetSuffix?: string;
    city?: string;
    state?: string;
  };
  details?: {
    numBedrooms?: number | string;
    numBathrooms?: number | string;
    sqft?: number | string;
    propertyType?: string;
    description?: string;
  };
}

const EXCLUDED_KEYWORDS = [
  'parking',
  'locker',
  'vacant land',
  'land',
  'lot',
  'commercial',
  'industrial',
  'office',
  'retail',
  'mobile',
  'trailer',
  'farm',
];

function cleanString(value: unknown, maxLen = 200): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, maxLen);
}

function toDisplayCase(text: string): string {
  if (!text) return '';
  const lettersOnly = text.replace(/[^a-zA-Z]/g, '');
  if (lettersOnly.length > 0 && lettersOnly === lettersOnly.toUpperCase()) {
    return text.toLowerCase().replace(/\b([a-z])/g, (m) => m.toUpperCase());
  }
  return text;
}

function toRepliersImageUrl(imgPath: string): string {
  if (/^https?:\/\//i.test(imgPath)) return imgPath;
  return `https://cdn.repliers.io/${imgPath.replace(/^\/+/, '')}?class=large`;
}

function isLuxuryResidentialHouse(
  raw: RepliersRawListing,
  isLease: boolean
): boolean {
  const numericPrice = Number(raw.listPrice) || 0;
  if (numericPrice < (isLease ? 7500 : 1500000)) return false;

  const images = Array.isArray(raw.images) ? raw.images.filter(Boolean) : [];
  if (images.length === 0) return false;

  const propType = cleanString(raw.details?.propertyType || '', 80).toLowerCase();
  if (propType && EXCLUDED_KEYWORDS.some((kw) => propType.includes(kw))) {
    return false;
  }

  const beds = Number(raw.details?.numBedrooms) || 0;
  if (!isLease && beds < 3) return false;
  if (isLease && beds < 2) return false;

  return true;
}

function mapListing(
  raw: RepliersRawListing,
  index: number,
  isLease: boolean
): LuxuryListingDto {
  const mls = cleanString(raw.mlsNumber || `lux-${index}`, 40);
  const numericPrice = Number(raw.listPrice) || 0;
  const price = isLease
    ? `$${numericPrice.toLocaleString()}/mo`
    : `$${numericPrice.toLocaleString()}`;

  const addr = raw.address || {};
  const street = toDisplayCase(
    [addr.streetNumber, addr.streetName, addr.streetSuffix]
      .filter(Boolean)
      .join(' ')
      .trim()
  );
  const city = toDisplayCase(cleanString(addr.city || '', 80));
  const state = cleanString(addr.state || '', 40);
  const location = [city, state].filter(Boolean).join(', ') || 'Prime Residence';

  const rawPropType = cleanString(raw.details?.propertyType || '', 60);
  const propLabel =
    !rawPropType || /residential/i.test(rawPropType)
      ? isLease
        ? 'Luxury Estate'
        : 'Luxury Residence'
      : toDisplayCase(rawPropType);
  const title =
    street && city
      ? `${propLabel} in ${city}, ${street}`
      : street || `${propLabel} in ${location}`;

  const bedsNum = Number(raw.details?.numBedrooms) || 4;
  const bathsNum = Number(raw.details?.numBathrooms) || 4;
  const sqftRaw = cleanString(String(raw.details?.sqft ?? ''), 30);
  const sqftNum = Number(sqftRaw.replace(/[^0-9.]/g, ''));
  const sqft =
    sqftNum > 0
      ? `${Math.round(sqftNum).toLocaleString()} sq.ft`
      : sqftRaw
        ? `${sqftRaw} sq.ft`
        : '5,400 sq.ft';

  const gallery = (raw.images || [])
    .filter((img): img is string => typeof img === 'string' && img.length > 0)
    .slice(0, 8)
    .map(toRepliersImageUrl);

  let category: LuxuryListingDto['category'] = isLease ? 'For Rent' : 'For Sale';
  if (!isLease && raw.listDate) {
    const listedAt = Date.parse(raw.listDate);
    if (!Number.isNaN(listedAt) && (Date.now() - listedAt) / 86400000 <= 14) {
      category = 'New Arrival';
    }
  }

  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

  const rawLat = Number(raw.map?.latitude);
  const rawLng = Number(raw.map?.longitude);
  const hasCoords =
    Number.isFinite(rawLat) &&
    Number.isFinite(rawLng) &&
    (rawLat !== 0 || rawLng !== 0);

  return {
    id: `repliers-${mls}`,
    slug: `${slug}-${mls.toLowerCase()}`,
    title,
    price,
    numericPrice,
    category,
    beds: `${bedsNum} Beds`,
    baths: `${bathsNum} Full Baths`,
    sqft,
    image: gallery[0],
    gallery,
    location,
    description:
      cleanString(raw.details?.description || '', 500) ||
      `Distinguished luxury residence in ${location} featuring ${bedsNum} bedrooms, ${bathsNum} bathrooms, and expansive architectural living spaces.`,
    mlsNumber: mls,
    ...(hasCoords ? { lat: rawLat, lng: rawLng } : {}),
  };
}

async function fetchBatch(
  apiKey: string,
  baseUrl: string,
  params: Record<string, string>,
  isLease: boolean
): Promise<LuxuryListingDto[]> {
  const qs = new URLSearchParams(params);
  const res = await fetch(`${baseUrl.replace(/\/+$/, '')}/listings?${qs.toString()}`, {
    headers: {
      'REPLIERS-API-KEY': apiKey,
      Accept: 'application/json',
    },
    signal: AbortSignal.timeout(9000),
  });
  if (!res.ok) return [];
  const payload = (await res.json()) as { listings?: RepliersRawListing[] };
  const rows = Array.isArray(payload.listings) ? payload.listings : [];
  return rows
    .filter((item) => isLuxuryResidentialHouse(item, isLease))
    .map((item, idx) => mapListing(item, idx, isLease));
}

export default async function handler(
  req: VercelLikeRequest,
  res: VercelLikeResponse
) {
  if (req.method && req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = (process.env.REPLIERS_API_KEY || '').trim();
  const baseUrl = (
    process.env.REPLIERS_BASE_URL || 'https://api.repliers.io'
  ).trim();

  if (!apiKey) {
    return res.status(200).json({ configured: false, featured: [], premium: [] });
  }

  const cityParam = Array.isArray(req.query?.city)
    ? req.query?.city[0]
    : req.query?.city;
  const city = cleanString(cityParam || '', 60);

  try {
    const saleParams: Record<string, string> = {
      status: 'A',
      type: 'sale',
      class: 'residential',
      minPrice: '1500000',
      minBedrooms: '3',
      hasImages: 'true',
      sortBy: 'listPriceDesc',
      resultsPerPage: '24',
    };
    const leaseParams: Record<string, string> = {
      status: 'A',
      type: 'lease',
      class: 'residential',
      minPrice: '7500',
      minBedrooms: '2',
      hasImages: 'true',
      sortBy: 'listPriceDesc',
      resultsPerPage: '10',
    };
    if (city) {
      saleParams.city = city;
      leaseParams.city = city;
    }

    const [sales, leases] = await Promise.all([
      fetchBatch(apiKey, baseUrl, saleParams, false),
      fetchBatch(apiKey, baseUrl, leaseParams, true),
    ]);

    const seen = new Set<string>();
    const uniqueSales = sales.filter((i) => !seen.has(i.id) && Boolean(seen.add(i.id)));
    const uniqueLeases = leases.filter((i) => !seen.has(i.id) && Boolean(seen.add(i.id)));

    const featured = [...uniqueSales.slice(0, 7), ...uniqueLeases.slice(0, 2)].slice(0, 9);
    const usedIds = new Set(featured.map((i) => i.id));
    const premium = [...uniqueSales.slice(7), ...uniqueLeases.slice(2)]
      .filter((i) => !usedIds.has(i.id))
      .slice(0, 6);

    res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600');
    return res.status(200).json({ configured: true, featured, premium });
  } catch {
    return res.status(200).json({ configured: false, featured: [], premium: [] });
  }
}
