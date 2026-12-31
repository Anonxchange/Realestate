import fs from 'fs';
import path from 'path';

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
  source?: 'rapidapi' | 'veloras';
}

const EXCLUDED_KEYWORDS = [
  'parking',
  'locker',
  'vacant land',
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
  '/assets/veloras/images/img-017-d77d8be391.webp',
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

function isPrivateOrLocalHostname(hostname: string): boolean {
  const lower = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (
    lower === 'localhost' ||
    lower === '0.0.0.0' ||
    lower === '::1' ||
    lower.endsWith('.local') ||
    lower.endsWith('.internal')
  ) {
    return true;
  }
  const ipv4Match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(lower);
  if (ipv4Match) {
    const a = Number(ipv4Match[1]);
    const b = Number(ipv4Match[2]);
    if (
      a === 10 ||
      a === 127 ||
      a === 0 ||
      (a === 169 && b === 254) ||
      (a === 192 && b === 168) ||
      (a === 172 && b >= 16 && b <= 31)
    ) {
      return true;
    }
  }
  return false;
}

function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:') return false;
    if (parsed.username || parsed.password) return false;
    if (!parsed.hostname || isPrivateOrLocalHostname(parsed.hostname)) {
      return false;
    }
    return true;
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
// RapidAPI — Dedicated Live Source for Luxury Sale & Rental Listings
// ============================================================================
interface RapidApiHome {
  property?: RapidApiHome;
  zpid?: string | number;
  property_id?: string | number;
  listing_id?: string | number;
  id?: string | number;
  price?: number | string | { value?: number };
  list_price?: number;
  list_price_max?: number;
  list_price_min?: number;
  unformattedPrice?: number;
  hdpData?: {
    homeInfo?: {
      zpid?: string | number;
      price?: number;
      streetAddress?: string;
      city?: string;
      state?: string;
      bedrooms?: number;
      bathrooms?: number;
      livingArea?: number;
      homeType?: string;
      homeStatus?: string;
      latitude?: number;
      longitude?: number;
    };
  };
  address?:
    | string
    | {
        streetAddress?: string;
        street_address?: string;
        line?: string;
        city?: string;
        state?: string;
        state_code?: string;
        zipcode?: string;
      };
  streetAddress?: string;
  street_address?: string;
  city?: string;
  state?: string;
  zipcode?: string;
  bedrooms?: number;
  beds?: number;
  bathrooms?: number;
  baths?: number;
  livingArea?: number;
  living_area?: number;
  area?: number;
  sqft?: number;
  homeType?: string;
  propertyType?: string;
  property_type?: string;
  homeStatus?: string;
  home_status?: string;
  listingStatus?: string;
  imgSrc?: string;
  img_src?: string;
  photo?: string;
  image?: string;
  image_url?: string;
  hi_res_image_link?: string;
  primary_photo?: string | { href?: string; url?: string };
  photos?: Array<string | { href?: string; url?: string; mixedSources?: { jpeg?: Array<{ url?: string }> } }>;
  images?: Array<string | { href?: string; url?: string }>;
  photo_urls?: string[];
  image_urls?: string[];
  carouselPhotos?: Array<{ url?: string }>;
  latitude?: number;
  longitude?: number;
  latLong?: { latitude?: number; longitude?: number };
  location?: {
    address?: {
      line?: string;
      city?: string;
      state_code?: string;
      coordinate?: { lat?: number; lon?: number };
    };
  };
  description?:
    | string
    | {
        beds?: number;
        beds_max?: number;
        baths?: number;
        baths_consolidated?: string | number;
        sqft?: number;
        sqft_max?: number;
        type?: string;
        text?: string;
      };
}

interface RapidRequestSpec {
  url: string;
  method?: 'GET' | 'POST';
  body?: string;
}

const ZILLOW_RAPIDAPI_HOSTS = [
  'zillow-com1.p.rapidapi.com',
  'zillow56.p.rapidapi.com',
  'zillow-working-api.p.rapidapi.com',
  'zillow-com4.p.rapidapi.com',
  'real-time-zillow-data.p.rapidapi.com',
  'zillow69.p.rapidapi.com',
  'private-zillow.p.rapidapi.com',
  'real-time-real-estate-data.p.rapidapi.com',
];

let resolvedRapidHostCache: string | null = null;

function resolveRapidApiHostCandidates(hostRaw: string): string[] {
  const cleaned = hostRaw.trim().toLowerCase();
  if (/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.p\.rapidapi\.com$/i.test(cleaned)) {
    return [cleaned];
  }
  if (resolvedRapidHostCache) {
    return [
      resolvedRapidHostCache,
      ...ZILLOW_RAPIDAPI_HOSTS.filter((h) => h !== resolvedRapidHostCache),
    ];
  }
  if (cleaned.includes('zillow')) {
    return ZILLOW_RAPIDAPI_HOSTS;
  }
  return [
    'real-time-real-estate-data.p.rapidapi.com',
    ...ZILLOW_RAPIDAPI_HOSTS.filter(
      (h) => h !== 'real-time-real-estate-data.p.rapidapi.com'
    ),
  ];
}

function buildRapidApiRequestSpecs(
  host: string,
  locationQuery: string,
  mode: 'sale' | 'rent'
): RapidRequestSpec[] {
  const isRent = mode === 'rent';
  const [rawCity, rawState] = locationQuery.split(',').map((s) => s.trim());
  const cityPart = rawCity || 'Beverly Hills';
  const statePart = rawState || 'CA';

  if (
    host.includes('real-time-real-estate-data') ||
    host.includes('real-time-zillow-data')
  ) {
    const statusEnum = isRent ? 'FOR_RENT' : 'FOR_SALE';
    const qsHomeStatus = new URLSearchParams({
      location: locationQuery,
      home_status: statusEnum,
      sort: 'PRICE_HIGH_TO_LOW',
      limit: isRent ? '60' : '200',
    });
    const qsSimple = new URLSearchParams({
      location: locationQuery,
      status: isRent ? 'forRent' : 'forSale',
      limit: isRent ? '60' : '200',
    });
    return [
      { url: `https://${host}/search?${qsHomeStatus.toString()}` },
      { url: `https://${host}/zillow/search?${qsHomeStatus.toString()}` },
      { url: `https://${host}/search?${qsSimple.toString()}` },
    ];
  }

  if (host.includes('zillow-working-api')) {
    const qsByAddr = new URLSearchParams({
      location: locationQuery,
      listingStatus: isRent ? 'For_Rent' : 'For_Sale',
      sortOrder: 'Homes_for_you',
    });
    return [
      { url: `https://${host}/search/byaddress?${qsByAddr.toString()}` },
      {
        url: `https://${host}/search?${new URLSearchParams({
          location: locationQuery,
          status: isRent ? 'forRent' : 'forSale',
        }).toString()}`,
      },
    ];
  }

  if (host.includes('zillow-com4')) {
    const qs = new URLSearchParams({
      location: locationQuery,
      status: isRent ? 'forRent' : 'forSale',
    });
    return [{ url: `https://${host}/properties/search?${qs.toString()}` }];
  }

  if (host.includes('zillow56') || host.includes('zillow69')) {
    const qs = new URLSearchParams({
      location: locationQuery,
      status: isRent ? 'forRent' : 'forSale',
    });
    return [
      { url: `https://${host}/search?${qs.toString()}` },
      {
        url: `https://${host}/propertyExtendedSearch?${new URLSearchParams({
          location: locationQuery,
          status_type: isRent ? 'ForRent' : 'ForSale',
        }).toString()}`,
      },
    ];
  }

  if (host.includes('zillow')) {
    const qsExtended = new URLSearchParams({
      location: locationQuery,
      status_type: isRent ? 'ForRent' : 'ForSale',
      sort: 'Price_High_Low',
    });
    const qsSearch = new URLSearchParams({
      location: locationQuery,
      status: isRent ? 'forRent' : 'forSale',
    });
    return [
      { url: `https://${host}/propertyExtendedSearch?${qsExtended.toString()}` },
      { url: `https://${host}/search?${qsSearch.toString()}` },
    ];
  }

  if (host.includes('realty-in-us') || host.includes('realtor')) {
    const postBody = JSON.stringify({
      limit: isRent ? 60 : 200,
      offset: 0,
      city: cityPart,
      state_code: statePart,
      status: [isRent ? 'for_rent' : 'for_sale'],
      sort: { direction: 'desc', field: 'list_price' },
    });
    const qsV3 = new URLSearchParams({
      city: cityPart,
      state_code: statePart,
      limit: isRent ? '60' : '200',
      sort: 'highest_price',
    });
    return [
      {
        url: `https://${host}/properties/v3/list`,
        method: 'POST',
        body: postBody,
      },
      {
        url: `https://${host}/v3/${isRent ? 'for-rent' : 'for-sale'}?${qsV3.toString()}`,
      },
    ];
  }

  if (host.includes('us-real-estate')) {
    const qs = new URLSearchParams({
      city: cityPart,
      state_code: statePart,
      limit: isRent ? '60' : '200',
      sort: 'highest_price',
    });
    return [
      {
        url: `https://${host}/v3/${isRent ? 'for-rent' : 'for-sale'}?${qs.toString()}`,
      },
    ];
  }

  // Generic RapidAPI real estate host fallback
  const qsGeneric = new URLSearchParams({
    location: locationQuery,
    home_status: isRent ? 'FOR_RENT' : 'FOR_SALE',
    limit: isRent ? '60' : '200',
  });
  return [
    { url: `https://${host}/search?${qsGeneric.toString()}` },
    {
      url: `https://${host}/propertyExtendedSearch?${new URLSearchParams({
        location: locationQuery,
        status_type: isRent ? 'ForRent' : 'ForSale',
      }).toString()}`,
    },
  ];
}

function extractRapidRawList(payload: Record<string, unknown>): RapidApiHome[] {
  const data = payload.data as
    | RapidApiHome[]
    | {
        home_search?: { results?: RapidApiHome[] };
        results?: RapidApiHome[];
        properties?: RapidApiHome[];
        props?: RapidApiHome[];
        listings?: RapidApiHome[];
        homes?: RapidApiHome[];
        data?: RapidApiHome[];
      }
    | undefined;

  if (Array.isArray(data)) return data;
  if (Array.isArray(payload.results)) return payload.results as RapidApiHome[];
  if (Array.isArray(payload.props)) return payload.props as RapidApiHome[];
  if (Array.isArray(payload.properties)) {
    return payload.properties as RapidApiHome[];
  }
  if (Array.isArray(payload.listings)) {
    return payload.listings as RapidApiHome[];
  }
  if (Array.isArray(payload.homes)) return payload.homes as RapidApiHome[];
  if (Array.isArray(payload.searchResults)) {
    return payload.searchResults as RapidApiHome[];
  }
  if (Array.isArray(data?.results)) return data.results;
  if (Array.isArray(data?.properties)) return data.properties;
  if (Array.isArray(data?.props)) return data.props;
  if (Array.isArray(data?.listings)) return data.listings;
  if (Array.isArray(data?.homes)) return data.homes;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.home_search?.results)) {
    return data.home_search.results;
  }
  return [];
}

function mapRapidHomeToDto(
  inputRaw: RapidApiHome,
  idx: number,
  locationQuery: string,
  mode: 'sale' | 'rent'
): LuxuryListingDto | null {
  const raw: RapidApiHome =
    inputRaw.property && typeof inputRaw.property === 'object'
      ? { ...inputRaw, ...inputRaw.property }
      : inputRaw;

  const hdp = raw.hdpData?.homeInfo;
  const isRent =
    mode === 'rent' ||
    String(
      raw.homeStatus ||
        raw.home_status ||
        raw.listingStatus ||
        hdp?.homeStatus ||
        ''
    )
      .toLowerCase()
      .includes('rent');

  const rawPriceVal =
    raw.unformattedPrice ??
    hdp?.price ??
    raw.list_price ??
    raw.list_price_max ??
    raw.list_price_min ??
    (typeof raw.price === 'object' && raw.price !== null
      ? raw.price.value
      : raw.price);
  const numericPrice =
    Number(
      typeof rawPriceVal === 'number'
        ? rawPriceVal
        : String(rawPriceVal ?? '').replace(/[^0-9.]/g, '')
    ) || 0;

  if (numericPrice <= 0) return null;

  const descObj =
    typeof raw.description === 'object' && raw.description !== null
      ? raw.description
      : null;

  const propTypeRaw = cleanString(
    raw.homeType ||
      raw.propertyType ||
      raw.property_type ||
      hdp?.homeType ||
      descObj?.type ||
      '',
    60
  );
  const propTypeLower = propTypeRaw.toLowerCase();
  if (
    propTypeLower &&
    EXCLUDED_KEYWORDS.some((kw) => propTypeLower.includes(kw))
  ) {
    return null;
  }

  const photoCandidates: string[] = [];
  const pushPhoto = (candidate?: string) => {
    if (
      candidate &&
      isSafeHttpUrl(candidate) &&
      !photoCandidates.includes(candidate)
    ) {
      const upgraded = candidate.replace(/s\.jpg$/i, 'l.jpg');
      photoCandidates.push(upgraded);
    }
  };

  pushPhoto(raw.hi_res_image_link);
  pushPhoto(raw.imgSrc);
  pushPhoto(raw.img_src);
  pushPhoto(raw.image_url);
  pushPhoto(raw.photo);
  pushPhoto(raw.image);
  if (typeof raw.primary_photo === 'string') {
    pushPhoto(raw.primary_photo);
  } else {
    pushPhoto(raw.primary_photo?.href || raw.primary_photo?.url);
  }

  if (Array.isArray(raw.photo_urls)) {
    raw.photo_urls.forEach((p) => pushPhoto(p));
  }
  if (Array.isArray(raw.image_urls)) {
    raw.image_urls.forEach((p) => pushPhoto(p));
  }
  if (Array.isArray(raw.images)) {
    for (const p of raw.images) {
      if (typeof p === 'string') {
        pushPhoto(p);
      } else if (p && typeof p === 'object') {
        pushPhoto(p.href || p.url);
      }
    }
  }
  if (Array.isArray(raw.photos)) {
    for (const p of raw.photos) {
      if (typeof p === 'string') {
        pushPhoto(p);
      } else if (p && typeof p === 'object') {
        pushPhoto(p.href || p.url);
        const jpegs = p.mixedSources?.jpeg;
        if (Array.isArray(jpegs) && jpegs.length > 0) {
          pushPhoto(jpegs[jpegs.length - 1]?.url || jpegs[0]?.url);
        }
      }
    }
  }
  if (Array.isArray(raw.carouselPhotos)) {
    for (const c of raw.carouselPhotos) {
      pushPhoto(c?.url);
    }
  }
  if (photoCandidates.length === 0) {
    photoCandidates.push(
      LOCAL_LUXURY_FALLBACK_PHOTOS[idx % LOCAL_LUXURY_FALLBACK_PHOTOS.length]
    );
  }

  const bedsNum =
    Number(
      raw.bedrooms ??
        raw.beds ??
        hdp?.bedrooms ??
        descObj?.beds ??
        descObj?.beds_max
    ) || 4;
  const bathsNum =
    Number(
      raw.bathrooms ??
        raw.baths ??
        hdp?.bathrooms ??
        descObj?.baths ??
        descObj?.baths_consolidated
    ) || 3;
  const sqftNum =
    Number(
      raw.livingArea ??
        raw.living_area ??
        raw.area ??
        raw.sqft ??
        hdp?.livingArea ??
        descObj?.sqft ??
        descObj?.sqft_max
    ) || 3800;

  const addrObj =
    typeof raw.address === 'object' && raw.address !== null
      ? raw.address
      : null;
  const nestedAddr = raw.location?.address;
  const street = cleanString(
    raw.streetAddress ||
      raw.street_address ||
      hdp?.streetAddress ||
      (typeof raw.address === 'string' ? raw.address : '') ||
      addrObj?.streetAddress ||
      addrObj?.street_address ||
      addrObj?.line ||
      nestedAddr?.line ||
      '',
    120
  );
  const cityLabel = toDisplayCase(
    cleanString(
      raw.city ||
        hdp?.city ||
        addrObj?.city ||
        nestedAddr?.city ||
        locationQuery.split(',')[0] ||
        '',
      60
    )
  );
  const stateLabel = cleanString(
    raw.state ||
      hdp?.state ||
      addrObj?.state ||
      addrObj?.state_code ||
      nestedAddr?.state_code ||
      '',
    30
  );
  const location =
    [cityLabel, stateLabel].filter(Boolean).join(', ') || locationQuery;

  const cleanTypeLabel = propTypeRaw
    ? toDisplayCase(propTypeRaw.replace(/_/g, ' '))
    : 'Luxury Residence';
  const title = street
    ? street.toLowerCase().includes(cityLabel.toLowerCase())
      ? street
      : `${cleanTypeLabel} in ${cityLabel}, ${street}`
    : `${cleanTypeLabel} in ${location}`;

  const extId = cleanString(
    String(
      raw.zpid ??
        hdp?.zpid ??
        raw.property_id ??
        raw.listing_id ??
        raw.id ??
        `r${mode[0]}${idx}`
    ),
    40
  );

  const lat = Number(
    raw.latitude ??
      hdp?.latitude ??
      raw.latLong?.latitude ??
      nestedAddr?.coordinate?.lat
  );
  const lng = Number(
    raw.longitude ??
      hdp?.longitude ??
      raw.latLong?.longitude ??
      nestedAddr?.coordinate?.lon
  );
  const hasCoords =
    Number.isFinite(lat) && Number.isFinite(lng) && (lat !== 0 || lng !== 0);

  const descriptionText =
    typeof raw.description === 'string'
      ? cleanString(raw.description, 500)
      : cleanString(descObj?.text || '', 500);

  return {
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
    gallery: photoCandidates.slice(0, 10),
    location,
    description:
      descriptionText ||
      `Signature luxury residence in ${location} offering ${bedsNum} bedrooms, ${bathsNum} bathrooms, and ${Math.round(sqftNum).toLocaleString()} sq.ft of architectural living space.`,
    mlsNumber: extId,
    source: 'rapidapi',
    ...(hasCoords ? { lat, lng } : {}),
  };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchZillowPropertyDataJob(
  apiKey: string,
  host: string,
  locationQuery: string,
  mode: 'sale' | 'rent'
): Promise<{
  items: LuxuryListingDto[];
  resolvedHost?: string;
  lastStatus?: number;
  lastError?: string;
}> {
  const headers: Record<string, string> = {
    'X-RapidAPI-Key': apiKey,
    'X-RapidAPI-Host': host,
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };

  const payloadBody = JSON.stringify({
    search: locationQuery,
    type: mode === 'rent' ? 'rent' : 'sale',
    max_items: mode === 'rent' ? 60 : 200,
  });

  try {
    const startRes = await fetch(`https://${host}/v1/properties`, {
      method: 'POST',
      headers,
      body: payloadBody,
      signal: AbortSignal.timeout(12000),
    });
    const startText = await startRes.text().catch(() => '');

    if (!startRes.ok) {
      return {
        items: [],
        resolvedHost: host,
        lastStatus: startRes.status,
        lastError: `${host} POST /v1/properties: ${cleanString(startText, 160)}`,
      };
    }

    const startJson = JSON.parse(startText) as Record<string, unknown>;
    const immediateList = extractRapidRawList(startJson);
    if (immediateList.length > 0) {
      const mapped = immediateList
        .map((raw, idx) => mapRapidHomeToDto(raw, idx, locationQuery, mode))
        .filter((x): x is LuxuryListingDto => Boolean(x));
      if (mapped.length > 0) {
        resolvedRapidHostCache = host;
        return { items: mapped, resolvedHost: host, lastStatus: startRes.status };
      }
    }

    const jobId = cleanString(
      String(
        startJson.job_id ??
          startJson.jobId ??
          (startJson.data as Record<string, unknown> | undefined)?.job_id ??
          ''
      ),
      120
    );

    if (!jobId) {
      return {
        items: [],
        resolvedHost: host,
        lastStatus: startRes.status,
        lastError: `${host}: no job_id in response (${Object.keys(startJson).join(', ')})`,
      };
    }

    // Poll /v1/results/{job_id} conservatively (every 8s, max 4 polls) to protect Basic monthly quota
    for (let attempt = 0; attempt < 4; attempt++) {
      await sleep(8000);
      const pollRes = await fetch(
        `https://${host}/v1/results/${encodeURIComponent(jobId)}`,
        {
          method: 'GET',
          headers: {
            'X-RapidAPI-Key': apiKey,
            'X-RapidAPI-Host': host,
            Accept: 'application/json',
          },
          signal: AbortSignal.timeout(10000),
        }
      );
      const pollText = await pollRes.text().catch(() => '');

      if (!pollRes.ok) {
        if (pollRes.status === 404) {
          continue;
        }
        return {
          items: [],
          resolvedHost: host,
          lastStatus: pollRes.status,
          lastError: `${host} poll ${pollRes.status}: ${cleanString(pollText, 160)}`,
        };
      }

      const pollJson = JSON.parse(pollText) as Record<string, unknown>;
      const rawList = extractRapidRawList(pollJson);
      if (rawList.length > 0) {
        const mapped = rawList
          .map((raw, idx) => mapRapidHomeToDto(raw, idx, locationQuery, mode))
          .filter((x): x is LuxuryListingDto => Boolean(x));
        if (mapped.length > 0) {
          resolvedRapidHostCache = host;
          return { items: mapped, resolvedHost: host, lastStatus: 200 };
        }
      }

      const jobStatus = String(pollJson.status || '').toLowerCase();
      if (
        jobStatus === 'failed' ||
        jobStatus === 'error' ||
        jobStatus === 'complete' ||
        jobStatus === 'completed' ||
        jobStatus === 'done'
      ) {
        return {
          items: [],
          resolvedHost: host,
          lastStatus: 200,
          lastError: `${host} job ${jobStatus} with 0 mapped items`,
        };
      }
    }

    return {
      items: [],
      resolvedHost: host,
      lastStatus: 202,
      lastError: `${host} job ${jobId} timed out while processing`,
    };
  } catch (err) {
    return {
      items: [],
      resolvedHost: host,
      lastError: `${host}: ${err instanceof Error ? err.message : 'Request failed'}`,
    };
  }
}

async function fetchRapidApiBatch(
  apiKey: string,
  hostRaw: string,
  city: string,
  mode: 'sale' | 'rent',
  forcedHost?: string
): Promise<{
  items: LuxuryListingDto[];
  resolvedHost?: string;
  lastStatus?: number;
  lastError?: string;
}> {
  const candidates = forcedHost
    ? [forcedHost]
    : resolveRapidApiHostCandidates(hostRaw);
  const locationQuery = city || 'Beverly Hills, CA';

  let lastStatus: number | undefined;
  let lastError: string | undefined;
  const hostStatuses: string[] = [];

  for (const host of candidates) {
    if (host.includes('zillow-property-data')) {
      return fetchZillowPropertyDataJob(apiKey, host, locationQuery, mode);
    }

    const specs = buildRapidApiRequestSpecs(host, locationQuery, mode);
    for (const spec of specs) {
      try {
        const headers: Record<string, string> = {
          'X-RapidAPI-Key': apiKey,
          'X-RapidAPI-Host': host,
          Accept: 'application/json',
        };
        if (spec.method === 'POST') {
          headers['Content-Type'] = 'application/json';
        }

        let res = await fetch(spec.url, {
          method: spec.method || 'GET',
          headers,
          ...(spec.body ? { body: spec.body } : {}),
          signal: AbortSignal.timeout(9000),
        });

        if (res.status === 429 && candidates.length === 1) {
          await sleep(1200);
          res = await fetch(spec.url, {
            method: spec.method || 'GET',
            headers,
            ...(spec.body ? { body: spec.body } : {}),
            signal: AbortSignal.timeout(9000),
          });
        }

        lastStatus = res.status;
        const rawText = await res.text().catch(() => '');

        if (!res.ok) {
          lastError = `${host}: ${cleanString(rawText, 120)}`;
          hostStatuses.push(`${host}=${res.status}`);
          if (res.status === 401 || res.status === 403 || res.status === 429) {
            break;
          }
          continue;
        }

        const payload = JSON.parse(rawText) as Record<string, unknown>;
        const rawList = extractRapidRawList(payload);
        const mapped: LuxuryListingDto[] = [];
        rawList.forEach((raw, idx) => {
          const dto = mapRapidHomeToDto(raw, idx, locationQuery, mode);
          if (dto) mapped.push(dto);
        });

        if (mapped.length > 0) {
          resolvedRapidHostCache = host;
          return { items: mapped, resolvedHost: host, lastStatus };
        }
        hostStatuses.push(`${host}=200(0)`);
        lastError = `${host}: 200 OK but 0 mapped listings (keys: ${Object.keys(payload).slice(0, 6).join(', ')})`;
      } catch (err) {
        hostStatuses.push(`${host}=err`);
        lastError = `${host}: ${err instanceof Error ? err.message : 'Request failed'}`;
      }
    }
  }

  return {
    items: [],
    lastStatus,
    lastError: hostStatuses.length > 0 ? hostStatuses.join(', ') : lastError,
  };
}

// ============================================================================
// Unified Persistent + In-Memory Cached Provider (200+ Listings, 7-day Disk Cache)
// ============================================================================
export interface AggregatedListingsResponse {
  configured: boolean;
  primarySource: 'rapidapi' | 'none';
  providers: string[];
  featured: LuxuryListingDto[];
  premium: LuxuryListingDto[];
  all: LuxuryListingDto[];
  cachedAt?: string;
}

interface CachedListingsResult extends AggregatedListingsResponse {
  expiresAt: number;
}

const listingCache = new Map<string, CachedListingsResult>();
const inFlightRequests = new Map<string, Promise<AggregatedListingsResponse>>();
const PERSISTENT_CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

function getDiskCachePaths(): string[] {
  return [
    path.resolve(process.cwd(), '.cache', 'rapidapi-listings.json'),
    '/tmp/veloras-rapidapi-listings.json',
  ];
}

function readDiskCacheMap(): Record<string, CachedListingsResult> {
  for (const filePath of getDiskCachePaths()) {
    try {
      if (fs.existsSync(filePath)) {
        const raw = fs.readFileSync(filePath, 'utf8');
        const parsed = JSON.parse(raw) as Record<string, CachedListingsResult>;
        if (parsed && typeof parsed === 'object') {
          return parsed;
        }
      }
    } catch {
      // Try next path
    }
  }
  return {};
}

function writeDiskCacheEntry(cacheKey: string, entry: CachedListingsResult): void {
  const existing = readDiskCacheMap();
  existing[cacheKey] = entry;
  // Keep at most 12 city cache buckets on disk
  const keys = Object.keys(existing);
  if (keys.length > 12) {
    keys.sort((a, b) => (existing[b].expiresAt || 0) - (existing[a].expiresAt || 0));
    for (const staleKey of keys.slice(12)) {
      delete existing[staleKey];
    }
  }
  const serialized = JSON.stringify(existing);
  for (const filePath of getDiskCachePaths()) {
    try {
      fs.mkdirSync(path.dirname(filePath), { recursive: true });
      fs.writeFileSync(filePath, serialized, 'utf8');
      return;
    } catch {
      // Fall through to /tmp if workspace dir is read-only
    }
  }
}

function hydrateDiskCacheForKey(cacheKey: string): CachedListingsResult | null {
  const diskMap = readDiskCacheMap();
  const entry = diskMap[cacheKey];
  if (entry && Array.isArray(entry.all) && entry.all.length > 0) {
    listingCache.set(cacheKey, entry);
    return entry;
  }
  // If searching default bucket, also check if any saved RapidAPI bucket exists
  if (cacheKey.endsWith('::__default__')) {
    const anySaved = Object.values(diskMap).find(
      (e) => Array.isArray(e?.all) && e.all.length > 0
    );
    if (anySaved) {
      listingCache.set(cacheKey, anySaved);
      return anySaved;
    }
  }
  return null;
}

export async function getAggregatedLuxuryListings(
  cityRaw: string,
  options?: { forceRefresh?: boolean }
): Promise<AggregatedListingsResponse> {
  const rapidKey = (process.env.RAPIDAPI_KEY || '').trim();
  const rapidHost = (
    process.env.RAPIDAPI_HOST || 'real-time-real-estate-data.p.rapidapi.com'
  ).trim();
  const forceRefresh = Boolean(options?.forceRefresh);

  const city = cleanString(cityRaw, 80);
  const cacheKey = `rapidapi::${rapidHost}::${city.toLowerCase() || '__default__'}`;

  const memCached = listingCache.get(cacheKey);
  const diskCached = !memCached ? hydrateDiskCacheForKey(cacheKey) : null;
  const activeCached = memCached || diskCached;

  if (
    !forceRefresh &&
    activeCached &&
    activeCached.all.length > 0 &&
    activeCached.expiresAt > Date.now()
  ) {
    return {
      configured: activeCached.configured,
      primarySource: activeCached.primarySource,
      providers: activeCached.providers,
      featured: activeCached.featured,
      premium: activeCached.premium,
      all: activeCached.all,
      cachedAt: activeCached.cachedAt,
    };
  }

  if (!rapidKey) {
    if (activeCached && activeCached.all.length > 0) {
      return {
        configured: true,
        primarySource: 'rapidapi',
        providers: ['rapidapi'],
        featured: activeCached.featured,
        premium: activeCached.premium,
        all: activeCached.all,
        cachedAt: activeCached.cachedAt,
      };
    }
    return {
      configured: false,
      primarySource: 'none',
      providers: [],
      featured: [],
      premium: [],
      all: [],
    };
  }

  if (!forceRefresh && memCached && memCached.expiresAt > Date.now()) {
    return {
      configured: memCached.configured,
      primarySource: memCached.primarySource,
      providers: memCached.providers,
      featured: memCached.featured,
      premium: memCached.premium,
      all: memCached.all,
      cachedAt: memCached.cachedAt,
    };
  }

  const providers = ['rapidapi'];
  const existingInFlight = inFlightRequests.get(cacheKey);
  if (existingInFlight) {
    return existingInFlight;
  }

  const promise = (async (): Promise<AggregatedListingsResponse> => {
    let rapidSale: {
      items: LuxuryListingDto[];
      resolvedHost?: string;
      lastStatus?: number;
      lastError?: string;
    };
    let rapidRent: {
      items: LuxuryListingDto[];
      resolvedHost?: string;
      lastStatus?: number;
      lastError?: string;
    } = { items: [] };
    let extraCityItems: LuxuryListingDto[] = [];

    if (rapidHost.toLowerCase().includes('zillow-property-data')) {
      // Single job on async scraper APIs to protect Basic plan monthly quota
      rapidSale = await fetchRapidApiBatch(rapidKey, rapidHost, city, 'sale');
    } else {
      rapidSale = await fetchRapidApiBatch(rapidKey, rapidHost, city, 'sale');
      if (rapidSale.resolvedHost) {
        await sleep(1100);
        rapidRent = await fetchRapidApiBatch(
          rapidKey,
          rapidHost,
          city,
          'rent',
          rapidSale.resolvedHost
        );

        // If default catalog has fewer than 160 listings on a fast sync host,
        // pull one additional luxury hub so we cross 200+ cached listings
        if (!city && rapidSale.items.length + rapidRent.items.length < 160) {
          await sleep(1100);
          const secondHub = await fetchRapidApiBatch(
            rapidKey,
            rapidHost,
            'Miami, FL',
            'sale',
            rapidSale.resolvedHost
          );
          extraCityItems = secondHub.items;
        }
      }
    }

    const combined = [
      ...rapidSale.items,
      ...rapidRent.items,
      ...extraCityItems,
      // Keep previously saved cached listings if fresh pull returned fewer or failed
      ...(activeCached?.all || []),
    ];
    const seen = new Set<string>();
    const deduped = combined.filter((item) => {
      if (seen.has(item.id)) return false;
      seen.add(item.id);
      return true;
    });

    const primarySource: 'rapidapi' | 'none' =
      deduped.length > 0 ? 'rapidapi' : 'none';

    const sales = deduped.filter((item) => item.category !== 'For Rent');
    const rentals = deduped.filter((item) => item.category === 'For Rent');

    const featured = [...sales.slice(0, 7), ...rentals.slice(0, 2)].slice(0, 9);
    const used = new Set(featured.map((i) => i.id));
    const premium = [...sales.slice(7), ...rentals.slice(2)]
      .filter((i) => !used.has(i.id))
      .slice(0, 6);

    const cachedAt = new Date().toISOString();
    const result: AggregatedListingsResponse = {
      configured: true,
      primarySource,
      providers,
      featured,
      premium,
      all: deduped,
      cachedAt,
    };

    const cacheEntry: CachedListingsResult = {
      ...result,
      expiresAt:
        Date.now() + (deduped.length > 0 ? PERSISTENT_CACHE_TTL_MS : 5 * 60 * 1000),
    };

    listingCache.set(cacheKey, cacheEntry);
    if (deduped.length > 0) {
      writeDiskCacheEntry(cacheKey, cacheEntry);
    } else {
      console.warn(
        `[Veloras RapidAPI] host=${rapidHost} saleStatus=${rapidSale.lastStatus ?? 'err'} detail=${rapidSale.lastError || 'none'}`
      );
    }

    return result;
  })().finally(() => {
    inFlightRequests.delete(cacheKey);
  });

  inFlightRequests.set(cacheKey, promise);
  return promise;
}
