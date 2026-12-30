export interface LuxuryListingDto {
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
  source?: 'rapidapi' | 'rentcast' | 'repliers' | 'veloras';
}

export interface RentCastValuationDto {
  configured: boolean;
  priceEstimate: number | null;
  priceLow: number | null;
  priceHigh: number | null;
  rentEstimate: number | null;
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

const LOCAL_LUXURY_FALLBACK_PHOTOS = [
  '/assets/veloras/images/img-014-6493545349.webp',
  '/assets/veloras/images/img-015-99402e0109.webp',
  '/assets/veloras/images/img-016-237d8be391.webp',
  '/assets/veloras/images/img-017-d77d484d39.webp',
  '/assets/veloras/images/img-018-a9d414cf33.webp',
  '/assets/veloras/images/img-019-943123dd32.webp',
  '/assets/veloras/images/img-020-3530270dc4.webp',
  '/assets/veloras/images/img-021-c1f765a3c6.webp',
  '/assets/veloras/images/img-022-4a2b346049.webp',
];

export function cleanString(value: unknown, maxLen = 200): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, maxLen);
}

function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function toDisplayCase(text: string): string {
  if (!text) return '';
  const lettersOnly = text.replace(/[^a-zA-Z]/g, '');
  if (lettersOnly.length > 0 && lettersOnly === lettersOnly.toUpperCase()) {
    return text.toLowerCase().replace(/\b([a-z])/g, (m) => m.toUpperCase());
  }
  return text;
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 120);
}

// ============================================================================
// 1. RapidAPI (Real-Time Real-Estate Data / Zillow-style luxury listings)
// ============================================================================
interface RapidApiHome {
  zpid?: string | number;
  id?: string | number;
  price?: number | string;
  unformattedPrice?: number;
  address?: string;
  streetAddress?: string;
  city?: string;
  state?: string;
  zipcode?: string;
  bedrooms?: number;
  beds?: number;
  bathrooms?: number;
  baths?: number;
  livingArea?: number;
  area?: number;
  sqft?: number;
  homeType?: string;
  propertyType?: string;
  homeStatus?: string;
  imgSrc?: string;
  photo?: string;
  photos?: string[];
  carouselPhotos?: Array<{ url?: string }>;
  latitude?: number;
  longitude?: number;
  latLong?: { latitude?: number; longitude?: number };
  description?: string;
}

async function fetchRapidApiLuxury(
  apiKey: string,
  hostRaw: string,
  city: string
): Promise<LuxuryListingDto[]> {
  // Strict allowlist check on RapidAPI host to prevent SSRF
  const host = /^[a-z0-9\-]+\.p\.rapidapi\.com$/i.test(hostRaw)
    ? hostRaw.toLowerCase()
    : 'real-time-real-estate-data.p.rapidapi.com';

  const locationQuery = city || 'Beverly Hills, CA';
  const qs = new URLSearchParams({
    location: locationQuery,
    status: 'forSale',
    min_price: '1500000',
    min_bedrooms: '3',
    sort: 'price_high_low',
    limit: '16',
  });

  const url = `https://${host}/search?${qs.toString()}`;
  try {
    const res = await fetch(url, {
      headers: {
        'X-RapidAPI-Key': apiKey,
        'X-RapidAPI-Host': host,
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(9000),
    });
    if (!res.ok) return [];
    const payload = (await res.json()) as {
      data?: RapidApiHome[] | { home_search?: { results?: RapidApiHome[] } };
      results?: RapidApiHome[];
      props?: RapidApiHome[];
    };

    const rawList: RapidApiHome[] = Array.isArray(payload.data)
      ? payload.data
      : Array.isArray(payload.results)
        ? payload.results
        : Array.isArray(payload.props)
          ? payload.props
          : Array.isArray(payload.data?.home_search?.results)
            ? payload.data.home_search.results
            : [];

    const results: LuxuryListingDto[] = [];
    rawList.forEach((raw, idx) => {
      const numericPrice =
        Number(raw.unformattedPrice ?? String(raw.price ?? '').replace(/[^0-9.]/g, '')) ||
        0;
      if (numericPrice < 1000000) return;

      const propType = cleanString(raw.homeType || raw.propertyType || '', 60).toLowerCase();
      if (propType && EXCLUDED_KEYWORDS.some((kw) => propType.includes(kw))) {
        return;
      }

      const photoCandidates: string[] = [];
      if (raw.imgSrc && isSafeHttpUrl(raw.imgSrc)) photoCandidates.push(raw.imgSrc);
      if (raw.photo && isSafeHttpUrl(raw.photo)) photoCandidates.push(raw.photo);
      if (Array.isArray(raw.photos)) {
        for (const p of raw.photos) {
          if (typeof p === 'string' && isSafeHttpUrl(p) && !photoCandidates.includes(p)) {
            photoCandidates.push(p);
          }
        }
      }
      if (Array.isArray(raw.carouselPhotos)) {
        for (const c of raw.carouselPhotos) {
          if (c?.url && isSafeHttpUrl(c.url) && !photoCandidates.includes(c.url)) {
            photoCandidates.push(c.url);
          }
        }
      }
      if (photoCandidates.length === 0) {
        photoCandidates.push(
          LOCAL_LUXURY_FALLBACK_PHOTOS[idx % LOCAL_LUXURY_FALLBACK_PHOTOS.length]
        );
      }

      const bedsNum = Number(raw.bedrooms ?? raw.beds) || 4;
      const bathsNum = Number(raw.bathrooms ?? raw.baths) || 4;
      const sqftNum = Number(raw.livingArea ?? raw.area ?? raw.sqft) || 4800;
      const street = cleanString(raw.streetAddress || raw.address || '', 120);
      const cityLabel = toDisplayCase(cleanString(raw.city || locationQuery.split(',')[0], 60));
      const stateLabel = cleanString(raw.state || '', 30);
      const location = [cityLabel, stateLabel].filter(Boolean).join(', ') || locationQuery;
      const title = street
        ? `${toDisplayCase(raw.homeType || 'Luxury Residence')} in ${cityLabel}, ${street}`
        : `Luxury Residence in ${location}`;
      const extId = cleanString(String(raw.zpid ?? raw.id ?? `r${idx}`), 40);
      const isRent = String(raw.homeStatus || '').toLowerCase().includes('rent');
      const lat = Number(raw.latitude ?? raw.latLong?.latitude);
      const lng = Number(raw.longitude ?? raw.latLong?.longitude);
      const hasCoords = Number.isFinite(lat) && Number.isFinite(lng) && (lat !== 0 || lng !== 0);

      results.push({
        id: `rapid-${extId}`,
        slug: `${slugify(title)}-${slugify(extId)}`,
        title,
        price: isRent
          ? `$${Math.round(numericPrice).toLocaleString()}/mo`
          : `$${Math.round(numericPrice).toLocaleString()}`,
        numericPrice: Math.round(numericPrice),
        category: isRent ? 'For Rent' : 'For Sale',
        beds: `${bedsNum} Beds`,
        baths: `${bathsNum} Full Baths`,
        sqft: `${Math.round(sqftNum).toLocaleString()} sq.ft`,
        image: photoCandidates[0],
        gallery: photoCandidates.slice(0, 8),
        location,
        description:
          cleanString(raw.description || '', 500) ||
          `Signature luxury estate in ${location} featuring ${bedsNum} bedrooms, ${bathsNum} bathrooms, and ${Math.round(sqftNum).toLocaleString()} sq.ft of refined living space.`,
        mlsNumber: extId,
        source: 'rapidapi',
        ...(hasCoords ? { lat, lng } : {}),
      });
    });

    return results;
  } catch {
    return [];
  }
}

// ============================================================================
// 2. RentCast API (Official US Sale & Rental Listings + Valuations)
// ============================================================================
interface RentCastListingRaw {
  id?: string;
  formattedAddress?: string;
  addressLine1?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  propertyType?: string;
  bedrooms?: number;
  bathrooms?: number;
  squareFootage?: number;
  price?: number;
  listedDate?: string;
  latitude?: number;
  longitude?: number;
  mlsNumber?: string;
}

async function fetchRentCastBatch(
  apiKey: string,
  endpoint: 'sale' | 'rental/long-term',
  city: string
): Promise<LuxuryListingDto[]> {
  const isLease = endpoint !== 'sale';
  const qs = new URLSearchParams({
    status: 'Active',
    price: isLease ? '7500:*' : '1500000:*',
    limit: isLease ? '6' : '12',
  });
  if (city) {
    qs.set('city', city);
  } else {
    qs.set('state', 'CA');
  }

  try {
    const res = await fetch(
      `https://api.rentcast.io/v1/listings/${endpoint}?${qs.toString()}`,
      {
        headers: {
          'X-Api-Key': apiKey,
          Accept: 'application/json',
        },
        signal: AbortSignal.timeout(9000),
      }
    );
    if (!res.ok) return [];
    const rows = (await res.json()) as RentCastListingRaw[];
    if (!Array.isArray(rows)) return [];

    const mapped: LuxuryListingDto[] = [];
    rows.forEach((raw, idx) => {
      const numericPrice = Number(raw.price) || 0;
      if (numericPrice < (isLease ? 7500 : 1500000)) return;
      const propType = cleanString(raw.propertyType || '', 60).toLowerCase();
      if (propType && EXCLUDED_KEYWORDS.some((kw) => propType.includes(kw))) {
        return;
      }

      const bedsNum = Number(raw.bedrooms) || 4;
      const bathsNum = Number(raw.bathrooms) || 4;
      const sqftNum = Number(raw.squareFootage) || 4600;
      const cityLabel = toDisplayCase(cleanString(raw.city || '', 60));
      const stateLabel = cleanString(raw.state || '', 20);
      const street = cleanString(raw.addressLine1 || raw.formattedAddress || '', 120);
      const location = [cityLabel, stateLabel].filter(Boolean).join(', ') || 'California';
      const label = propType ? toDisplayCase(propType) : 'Luxury Residence';
      const title = street
        ? `${label} in ${cityLabel || 'Prime Enclave'}, ${street}`
        : `${label} in ${location}`;

      const fallbackIdx = (idx + (isLease ? 4 : 0)) % LOCAL_LUXURY_FALLBACK_PHOTOS.length;
      const primaryImg = LOCAL_LUXURY_FALLBACK_PHOTOS[fallbackIdx];
      const gallery = [
        primaryImg,
        LOCAL_LUXURY_FALLBACK_PHOTOS[(fallbackIdx + 1) % LOCAL_LUXURY_FALLBACK_PHOTOS.length],
        LOCAL_LUXURY_FALLBACK_PHOTOS[(fallbackIdx + 2) % LOCAL_LUXURY_FALLBACK_PHOTOS.length],
        LOCAL_LUXURY_FALLBACK_PHOTOS[(fallbackIdx + 3) % LOCAL_LUXURY_FALLBACK_PHOTOS.length],
        LOCAL_LUXURY_FALLBACK_PHOTOS[(fallbackIdx + 4) % LOCAL_LUXURY_FALLBACK_PHOTOS.length],
      ];

      const idSeed = cleanString(raw.mlsNumber || raw.id || `rc-${idx}`, 40);
      const lat = Number(raw.latitude);
      const lng = Number(raw.longitude);
      const hasCoords = Number.isFinite(lat) && Number.isFinite(lng) && (lat !== 0 || lng !== 0);

      mapped.push({
        id: `rentcast-${slugify(idSeed)}`,
        slug: `${slugify(title)}-${slugify(idSeed)}`,
        title,
        price: isLease
          ? `$${Math.round(numericPrice).toLocaleString()}/mo`
          : `$${Math.round(numericPrice).toLocaleString()}`,
        numericPrice: Math.round(numericPrice),
        category: isLease ? 'For Rent' : 'For Sale',
        beds: `${bedsNum} Beds`,
        baths: `${bathsNum} Full Baths`,
        sqft: `${Math.round(sqftNum).toLocaleString()} sq.ft`,
        image: primaryImg,
        gallery,
        location,
        description: `Verified luxury ${label.toLowerCase()} at ${raw.formattedAddress || location} offering ${bedsNum} bedrooms, ${bathsNum} bathrooms, and ${Math.round(sqftNum).toLocaleString()} sq.ft of tailored interior volume.`,
        mlsNumber: raw.mlsNumber || undefined,
        source: 'rentcast',
        ...(hasCoords ? { lat, lng } : {}),
      });
    });

    return mapped;
  } catch {
    return [];
  }
}

// ============================================================================
// 3. Repliers MLS API (Existing luxury connector preserved)
// ============================================================================
interface RepliersRawListing {
  mlsNumber?: string;
  listPrice?: number | string;
  listDate?: string;
  images?: string[];
  map?: { latitude?: number | string; longitude?: number | string };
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

async function fetchRepliersBatch(
  apiKey: string,
  baseUrl: string,
  params: Record<string, string>,
  isLease: boolean
): Promise<LuxuryListingDto[]> {
  const qs = new URLSearchParams(params);
  const safeBase = /^https:\/\/[a-z0-9.\-]+$/i.test(baseUrl.replace(/\/+$/, ''))
    ? baseUrl.replace(/\/+$/, '')
    : 'https://api.repliers.io';

  try {
    const response = await fetch(`${safeBase}/listings?${qs.toString()}`, {
      headers: {
        'REPLIERS-API-KEY': apiKey,
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(9000),
    });
    if (!response.ok) return [];
    const payload = (await response.json()) as { listings?: RepliersRawListing[] };
    const rows = Array.isArray(payload.listings) ? payload.listings : [];
    return rows
      .filter((raw) => {
        const numericPrice = Number(raw.listPrice) || 0;
        if (numericPrice < (isLease ? 7500 : 1500000)) return false;
        const images = Array.isArray(raw.images) ? raw.images.filter(Boolean) : [];
        if (images.length === 0) return false;
        const propType = cleanString(raw.details?.propertyType || '', 80).toLowerCase();
        if (propType && EXCLUDED_KEYWORDS.some((kw) => propType.includes(kw))) return false;
        const beds = Number(raw.details?.numBedrooms) || 0;
        return isLease ? beds >= 2 : beds >= 3;
      })
      .map((raw, idx) => {
        const mls = cleanString(raw.mlsNumber || `lux-${idx}`, 40);
        const numericPrice = Number(raw.listPrice) || 0;
        const addr = raw.address || {};
        const street = toDisplayCase(
          [addr.streetNumber, addr.streetName, addr.streetSuffix].filter(Boolean).join(' ').trim()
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
          .map((img) =>
            /^https?:\/\//i.test(img)
              ? img
              : `https://cdn.repliers.io/${img.replace(/^\/+/, '')}?class=large`
          );
        const rawLat = Number(raw.map?.latitude);
        const rawLng = Number(raw.map?.longitude);
        const hasCoords =
          Number.isFinite(rawLat) && Number.isFinite(rawLng) && (rawLat !== 0 || rawLng !== 0);

        return {
          id: `repliers-${mls}`,
          slug: `${slugify(title)}-${slugify(mls)}`,
          title,
          price: isLease
            ? `$${numericPrice.toLocaleString()}/mo`
            : `$${numericPrice.toLocaleString()}`,
          numericPrice,
          category: isLease ? 'For Rent' : 'For Sale',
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
          source: 'repliers',
          ...(hasCoords ? { lat: rawLat, lng: rawLng } : {}),
        };
      });
  } catch {
    return [];
  }
}

// ============================================================================
// Unified Cached Aggregator (6-hour TTL to conserve RapidAPI/RentCast quota)
// ============================================================================
interface CachedListingsResult {
  expiresAt: number;
  configured: boolean;
  providers: string[];
  featured: LuxuryListingDto[];
  premium: LuxuryListingDto[];
}

const listingCache = new Map<string, CachedListingsResult>();
const CACHE_TTL_MS = 6 * 60 * 60 * 1000;

export async function getAggregatedLuxuryListings(cityRaw: string): Promise<{
  configured: boolean;
  providers: string[];
  featured: LuxuryListingDto[];
  premium: LuxuryListingDto[];
}> {
  const rapidKey = (process.env.RAPIDAPI_KEY || '').trim();
  const rapidHost = (
    process.env.RAPIDAPI_HOST || 'real-time-real-estate-data.p.rapidapi.com'
  ).trim();
  const rentCastKey = (process.env.RENTCAST_API_KEY || '').trim();
  const repliersKey = (process.env.REPLIERS_API_KEY || '').trim();
  const repliersBase = (
    process.env.REPLIERS_BASE_URL || 'https://api.repliers.io'
  ).trim();

  const providers: string[] = [];
  if (rapidKey) providers.push('rapidapi');
  if (rentCastKey) providers.push('rentcast');
  if (repliersKey) providers.push('repliers');

  if (providers.length === 0) {
    return { configured: false, providers: [], featured: [], premium: [] };
  }

  const city = cleanString(cityRaw, 60);
  const cacheKey = `${providers.join('+')}::${city.toLowerCase() || '__all__'}`;
  const cached = listingCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return {
      configured: cached.configured,
      providers: cached.providers,
      featured: cached.featured,
      premium: cached.premium,
    };
  }

  const tasks: Array<Promise<LuxuryListingDto[]>> = [];
  if (rapidKey) {
    tasks.push(fetchRapidApiLuxury(rapidKey, rapidHost, city));
  }
  if (rentCastKey) {
    tasks.push(fetchRentCastBatch(rentCastKey, 'sale', city));
    tasks.push(fetchRentCastBatch(rentCastKey, 'rental/long-term', city));
  }
  if (repliersKey) {
    const saleParams: Record<string, string> = {
      status: 'A',
      type: 'sale',
      class: 'residential',
      minPrice: '1500000',
      minBedrooms: '3',
      hasImages: 'true',
      sortBy: 'listPriceDesc',
      resultsPerPage: '18',
    };
    const leaseParams: Record<string, string> = {
      status: 'A',
      type: 'lease',
      class: 'residential',
      minPrice: '7500',
      minBedrooms: '2',
      hasImages: 'true',
      sortBy: 'listPriceDesc',
      resultsPerPage: '8',
    };
    if (city) {
      saleParams.city = city;
      leaseParams.city = city;
    }
    tasks.push(fetchRepliersBatch(repliersKey, repliersBase, saleParams, false));
    tasks.push(fetchRepliersBatch(repliersKey, repliersBase, leaseParams, true));
  }

  const batches = await Promise.all(tasks);
  const combined = batches.flat();

  const seen = new Set<string>();
  const deduped = combined.filter((item) => {
    if (seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });

  const sales = deduped.filter((item) => item.category !== 'For Rent');
  const rentals = deduped.filter((item) => item.category === 'For Rent');

  const featured = [...sales.slice(0, 7), ...rentals.slice(0, 2)].slice(0, 9);
  const used = new Set(featured.map((i) => i.id));
  const premium = [...sales.slice(7), ...rentals.slice(2)]
    .filter((i) => !used.has(i.id))
    .slice(0, 6);

  listingCache.set(cacheKey, {
    expiresAt: Date.now() + CACHE_TTL_MS,
    configured: true,
    providers,
    featured,
    premium,
  });

  return { configured: true, providers, featured, premium };
}

// ============================================================================
// RentCast AVM Valuation & Rent Estimate (24-hour cache)
// ============================================================================
interface ValuationCacheEntry {
  expiresAt: number;
  data: RentCastValuationDto;
}

const valuationCache = new Map<string, ValuationCacheEntry>();
const VALUATION_TTL_MS = 24 * 60 * 60 * 1000;

export async function getRentCastValuation(
  addressRaw: string
): Promise<RentCastValuationDto> {
  const apiKey = (process.env.RENTCAST_API_KEY || '').trim();
  const address = cleanString(addressRaw, 180);

  if (!apiKey || !address) {
    return {
      configured: Boolean(apiKey),
      priceEstimate: null,
      priceLow: null,
      priceHigh: null,
      rentEstimate: null,
    };
  }

  const key = address.toLowerCase();
  const cached = valuationCache.get(key);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  try {
    const qs = new URLSearchParams({ address });
    const [valRes, rentRes] = await Promise.all([
      fetch(`https://api.rentcast.io/v1/avm/value?${qs.toString()}`, {
        headers: { 'X-Api-Key': apiKey, Accept: 'application/json' },
        signal: AbortSignal.timeout(8000),
      }),
      fetch(`https://api.rentcast.io/v1/avm/rent/long-term?${qs.toString()}`, {
        headers: { 'X-Api-Key': apiKey, Accept: 'application/json' },
        signal: AbortSignal.timeout(8000),
      }),
    ]);

    const valJson = valRes.ok
      ? ((await valRes.json()) as {
          price?: number;
          priceRangeLow?: number;
          priceRangeHigh?: number;
        })
      : {};
    const rentJson = rentRes.ok
      ? ((await rentRes.json()) as { rent?: number })
      : {};

    const data: RentCastValuationDto = {
      configured: true,
      priceEstimate: Number.isFinite(Number(valJson.price))
        ? Math.round(Number(valJson.price))
        : null,
      priceLow: Number.isFinite(Number(valJson.priceRangeLow))
        ? Math.round(Number(valJson.priceRangeLow))
        : null,
      priceHigh: Number.isFinite(Number(valJson.priceRangeHigh))
        ? Math.round(Number(valJson.priceRangeHigh))
        : null,
      rentEstimate: Number.isFinite(Number(rentJson.rent))
        ? Math.round(Number(rentJson.rent))
        : null,
    };

    valuationCache.set(key, { expiresAt: Date.now() + VALUATION_TTL_MS, data });
    return data;
  } catch {
    return {
      configured: true,
      priceEstimate: null,
      priceLow: null,
      priceHigh: null,
      rentEstimate: null,
    };
  }
}
