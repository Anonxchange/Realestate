const DEFAULT_ADMIN_EMAIL = 'outt14468@gmail.com';
const DEFAULT_RAPIDAPI_HOST = 'real-time-real-estate-data.p.rapidapi.com';
const STORAGE_BUCKET = 'listing-media';
const MAX_PHOTO_BYTES = 10 * 1024 * 1024; // 10 MB per photo
const MAX_PHOTOS_PER_LISTING = 16;
const MAX_IMPORT_BATCH = 100;

// Rate limit: 20 preview/import calls per admin per 10 minutes
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX = 20;
const rateBuckets = new Map<string, number[]>();

export interface RapidApiImportResult {
  status: number;
  body: Record<string, unknown>;
}

export interface RapidListingCandidate {
  id: string;
  slug: string;
  title: string;
  price: string;
  numericPrice: number;
  category: 'For Sale' | 'For Rent';
  beds: string;
  baths: string;
  sqft: string;
  image: string;
  gallery: string[];
  location: string;
  description: string;
  mlsNumber?: string;
  zpid?: string;
  lat?: number;
  lng?: number;
  propertyType?: string;
  yearBuilt?: number;
}

interface LooseRecord {
  [key: string]: unknown;
}

function getSupabaseServerConfig(): { url: string; anonKey: string } {
  const url = (
    process.env.SUPABASE_URL ||
    process.env.VITE_SUPABASE_URL ||
    ''
  ).trim();
  const anonKey = (
    process.env.SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    ''
  ).trim();
  return { url, anonKey };
}

function getAuthorizedAdminEmails(): Set<string> {
  const envList = (
    process.env.ADMIN_EMAILS ||
    process.env.VITE_ADMIN_EMAILS ||
    ''
  )
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return new Set([DEFAULT_ADMIN_EMAIL, ...envList]);
}

async function verifySupabaseAccessToken(
  accessToken: string
): Promise<{ uid: string; email: string } | null> {
  const { url, anonKey } = getSupabaseServerConfig();
  if (!url || !anonKey || !accessToken) return null;

  try {
    const parsedUrl = new URL(url);
    const response = await fetch(`${parsedUrl.origin}/auth/v1/user`, {
      method: 'GET',
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${accessToken}`,
      },
    });
    if (!response.ok) return null;
    const data = (await response.json()) as { id?: string; email?: string };
    if (!data.id || !data.email) return null;
    return {
      uid: data.id,
      email: data.email.trim().toLowerCase(),
    };
  } catch {
    return null;
  }
}

async function isUserInSupabaseAdminsTable(
  uid: string,
  accessToken: string
): Promise<boolean> {
  const { url, anonKey } = getSupabaseServerConfig();
  if (!url || !anonKey) return false;

  try {
    const parsedUrl = new URL(url);
    const endpoint = `${parsedUrl.origin}/rest/v1/admins?user_id=eq.${encodeURIComponent(
      uid
    )}&select=user_id&limit=1`;
    const response = await fetch(endpoint, {
      method: 'GET',
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${accessToken}`,
      },
    });
    if (!response.ok) return false;
    const rows = (await response.json()) as Array<{ user_id?: string }>;
    return Array.isArray(rows) && rows.some((r) => r.user_id === uid);
  } catch {
    return false;
  }
}

function checkAdminRateLimit(uid: string): boolean {
  const now = Date.now();
  const recent = (rateBuckets.get(uid) || []).filter(
    (ts) => now - ts < RATE_WINDOW_MS
  );
  if (recent.length >= RATE_MAX) {
    rateBuckets.set(uid, recent);
    return false;
  }
  recent.push(now);
  rateBuckets.set(uid, recent);
  return true;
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

function isSafeHttpsUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw.trim());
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

function upgradeImageResolution(raw: string): string {
  const trimmed = raw.trim().replace(/^http:\/\//i, 'https://');
  if (!isSafeHttpsUrl(trimmed)) return '';
  // Upgrade Realtor.com thumbnails (rdcpix.com ...s.jpg -> ...od-w1024_h768.webp)
  if (/rdcpix\.com/i.test(trimmed) && /s\.jpg$/i.test(trimmed)) {
    return trimmed.replace(/s\.jpg$/i, 'od-w1024_h768_x2.webp');
  }
  // Upgrade Zillow small thumbnails (-p_e.jpg / -p_c.jpg -> -cc_ft_960.jpg)
  if (/zillowstatic\.com/i.test(trimmed) && /-p_[a-z]\.jpg$/i.test(trimmed)) {
    return trimmed.replace(/-p_[a-z]\.jpg$/i, '-cc_ft_960.jpg');
  }
  return trimmed;
}

function cleanText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function toNumber(raw: unknown): number {
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
  if (typeof raw === 'string') {
    const parsed = Number(raw.replace(/[^0-9.]/g, ''));
    return Number.isFinite(parsed) ? parsed : 0;
  }
  if (raw && typeof raw === 'object' && 'value' in (raw as LooseRecord)) {
    return toNumber((raw as LooseRecord).value);
  }
  return 0;
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 140);
}

function formatUsdPrice(amount: number, isRental: boolean): string {
  const safe = Math.max(0, Math.round(amount));
  const formatted = `$${safe.toLocaleString('en-US')}`;
  return isRental ? `${formatted}/mo` : formatted;
}

function resolveRapidConfig(): { apiKey: string; host: string } {
  const apiKey = (process.env.RAPIDAPI_KEY || '').trim();
  const rawHost = (process.env.RAPIDAPI_HOST || DEFAULT_RAPIDAPI_HOST)
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .split('/')[0];
  const host = /^[a-z0-9.-]+\.p\.rapidapi\.com$/i.test(rawHost)
    ? rawHost
    : DEFAULT_RAPIDAPI_HOST;
  return { apiKey, host };
}

function extractPhotosFromRecord(raw: LooseRecord): string[] {
  const urls: string[] = [];
  const push = (val: unknown) => {
    if (typeof val === 'string') {
      const upgraded = upgradeImageResolution(val);
      if (upgraded && !urls.includes(upgraded)) {
        urls.push(upgraded);
      }
      return;
    }
    if (val && typeof val === 'object') {
      const obj = val as LooseRecord;
      if (typeof obj.url === 'string') push(obj.url);
      if (typeof obj.href === 'string') push(obj.href);
      if (typeof obj.imgSrc === 'string') push(obj.imgSrc);
      const mixed = obj.mixedSources as LooseRecord | undefined;
      if (mixed && Array.isArray(mixed.jpeg) && mixed.jpeg.length > 0) {
        // Pick largest JPEG in Zillow mixedSources array
        const largest = mixed.jpeg[mixed.jpeg.length - 1] as LooseRecord | undefined;
        if (largest && typeof largest.url === 'string') push(largest.url);
      }
    }
  };

  for (const key of [
    'hi_res_image_link',
    'imgSrc',
    'img_src',
    'primary_photo',
    'photo',
    'image',
    'image_url',
  ]) {
    push(raw[key]);
  }

  for (const arrKey of [
    'photos',
    'carouselPhotos',
    'photo_urls',
    'image_urls',
    'images',
    'responsivePhotos',
  ]) {
    const arr = raw[arrKey];
    if (Array.isArray(arr)) {
      for (const item of arr) {
        push(item);
        if (urls.length >= MAX_PHOTOS_PER_LISTING) break;
      }
    }
  }

  return urls.slice(0, MAX_PHOTOS_PER_LISTING);
}

function extractHomeArrayFromPayload(payload: unknown): LooseRecord[] {
  if (Array.isArray(payload)) {
    return payload.filter((x): x is LooseRecord => Boolean(x && typeof x === 'object'));
  }
  if (!payload || typeof payload !== 'object') return [];
  const obj = payload as LooseRecord;

  // Realtor.com v3 shape: { data: { home_search: { results: [...] } } }
  const data = obj.data as LooseRecord | undefined;
  if (data && typeof data === 'object') {
    const homeSearch = data.home_search as LooseRecord | undefined;
    if (homeSearch && Array.isArray(homeSearch.results)) {
      return homeSearch.results as LooseRecord[];
    }
    if (Array.isArray(data.results)) return data.results as LooseRecord[];
    if (Array.isArray(data.properties)) return data.properties as LooseRecord[];
    if (Array.isArray(data.homes)) return data.homes as LooseRecord[];
    if (Array.isArray(data)) return data as LooseRecord[];
  }

  for (const key of ['props', 'results', 'properties', 'listings', 'homes', 'searchResults']) {
    if (Array.isArray(obj[key])) {
      return obj[key] as LooseRecord[];
    }
  }

  return [];
}

function normalizeRapidItem(
  rawInput: LooseRecord,
  mode: 'sale' | 'rent'
): RapidListingCandidate | null {
  const raw =
    rawInput.property && typeof rawInput.property === 'object'
      ? ({ ...rawInput, ...(rawInput.property as LooseRecord) } as LooseRecord)
      : rawInput;

  const hdp = (raw.hdpData as LooseRecord | undefined)?.homeInfo as
    | LooseRecord
    | undefined;
  const locAddr = (raw.location as LooseRecord | undefined)?.address as
    | LooseRecord
    | undefined;
  const descObj =
    raw.description && typeof raw.description === 'object'
      ? (raw.description as LooseRecord)
      : undefined;
  const addrObj =
    raw.address && typeof raw.address === 'object'
      ? (raw.address as LooseRecord)
      : undefined;

  const rawId = cleanText(
    String(
      raw.zpid ||
        hdp?.zpid ||
        raw.property_id ||
        raw.listing_id ||
        raw.id ||
        ''
    ),
    64
  ).replace(/[^a-zA-Z0-9_-]/g, '');

  const zpidRaw = cleanText(String(raw.zpid || hdp?.zpid || ''), 40).replace(
    /[^0-9]/g,
    ''
  );

  const photos = extractPhotosFromRecord(raw);
  if (photos.length === 0) return null;

  const street =
    cleanText(raw.streetAddress, 120) ||
    cleanText(raw.street_address, 120) ||
    cleanText(hdp?.streetAddress, 120) ||
    cleanText(addrObj?.streetAddress, 120) ||
    cleanText(addrObj?.street_address, 120) ||
    cleanText(addrObj?.line, 120) ||
    cleanText(locAddr?.line, 120) ||
    (typeof raw.address === 'string' ? cleanText(raw.address.split(',')[0], 120) : '');

  const city =
    cleanText(raw.city, 60) ||
    cleanText(hdp?.city, 60) ||
    cleanText(addrObj?.city, 60) ||
    cleanText(locAddr?.city, 60) ||
    (typeof raw.address === 'string'
      ? cleanText(raw.address.split(',')[1] || '', 60)
      : '');

  const state =
    cleanText(raw.state, 30) ||
    cleanText(hdp?.state, 30) ||
    cleanText(addrObj?.state, 30) ||
    cleanText(addrObj?.state_code, 30) ||
    cleanText(locAddr?.state_code, 30) ||
    '';

  const location = [city, state].filter(Boolean).join(', ') || 'United States';
  const title = street || `Private Residence in ${location}`;

  const numericPrice = Math.round(
    toNumber(raw.price) ||
      toNumber(raw.list_price) ||
      toNumber(raw.unformattedPrice) ||
      toNumber(hdp?.price) ||
      toNumber(raw.list_price_max) ||
      toNumber(raw.list_price_min)
  );
  if (numericPrice <= 0) return null;

  const homeStatus = cleanText(
    String(raw.homeStatus || raw.listingStatus || hdp?.homeStatus || raw.status || ''),
    40
  ).toLowerCase();
  const isRental = mode === 'rent' || homeStatus.includes('rent');

  const bedsNum = Math.round(
    toNumber(raw.bedrooms) ||
      toNumber(raw.beds) ||
      toNumber(hdp?.bedrooms) ||
      toNumber(descObj?.beds) ||
      toNumber(descObj?.beds_max)
  );
  const bathsNum =
    toNumber(raw.bathrooms) ||
    toNumber(raw.baths) ||
    toNumber(hdp?.bathrooms) ||
    toNumber(descObj?.baths) ||
    toNumber(descObj?.baths_consolidated);
  const sqftNum = Math.round(
    toNumber(raw.livingArea) ||
      toNumber(raw.living_area) ||
      toNumber(raw.area) ||
      toNumber(raw.sqft) ||
      toNumber(hdp?.livingArea) ||
      toNumber(descObj?.sqft) ||
      toNumber(descObj?.sqft_max)
  );

  const homeType =
    cleanText(raw.propertyType, 40) ||
    cleanText(raw.homeType, 40) ||
    cleanText(hdp?.homeType, 40) ||
    cleanText(descObj?.type, 40) ||
    'Residence';

  if (
    /land|lot|parking|mobile|manufactured|commercial|industrial/i.test(homeType)
  ) {
    return null;
  }

  const rawDesc =
    typeof raw.description === 'string'
      ? cleanText(raw.description, 1800)
      : cleanText(descObj?.text, 1800);

  const description =
    rawDesc && rawDesc.length >= 30
      ? rawDesc
      : `Representing ${title} in ${location}. This ${homeType.toLowerCase().replace(/_/g, ' ')} offers ${
          bedsNum > 0 ? `${bedsNum} bedrooms, ` : ''
        }${bathsNum > 0 ? `${bathsNum} baths, ` : ''}${
          sqftNum > 0 ? `and ${sqftNum.toLocaleString('en-US')} sq.ft of living space.` : 'refined residential living.'
        }`;

  const lat =
    toNumber(raw.latitude) ||
    toNumber(hdp?.latitude) ||
    toNumber((raw.latLong as LooseRecord | undefined)?.latitude) ||
    toNumber((locAddr?.coordinate as LooseRecord | undefined)?.lat) ||
    undefined;
  const lng =
    toNumber(raw.longitude) ||
    toNumber(hdp?.longitude) ||
    toNumber((raw.latLong as LooseRecord | undefined)?.longitude) ||
    toNumber((locAddr?.coordinate as LooseRecord | undefined)?.lon) ||
    undefined;

  const uniqueKey = rawId || slugify(`${title}-${location}`).slice(0, 36);
  const id = `rapi-${uniqueKey}`;

  return {
    id,
    slug: `${slugify(title)}-${uniqueKey.toLowerCase()}`,
    title: title.slice(0, 170),
    price: formatUsdPrice(numericPrice, isRental),
    numericPrice,
    category: isRental ? 'For Rent' : 'For Sale',
    beds: `${Math.max(1, bedsNum || 3)} ${(bedsNum || 3) === 1 ? 'Bed' : 'Beds'}`,
    baths: `${Math.max(1, Math.round(bathsNum || 3))} Full Baths`,
    sqft: sqftNum > 0 ? `${sqftNum.toLocaleString('en-US')} sq.ft` : '3,400 sq.ft',
    image: photos[0],
    gallery: photos,
    location: location.slice(0, 150),
    description,
    mlsNumber: zpidRaw ? `MLS-${zpidRaw}` : `MLS-${uniqueKey.slice(0, 12).toUpperCase()}`,
    zpid: zpidRaw || undefined,
    lat: lat || undefined,
    lng: lng || undefined,
    propertyType: homeType,
  };
}

function splitCityState(rawCity: string): { city: string; stateCode: string } {
  const parts = rawCity.split(',').map((s) => s.trim()).filter(Boolean);
  return {
    city: parts[0] || 'Beverly Hills',
    stateCode: (parts[1] || 'CA').slice(0, 2).toUpperCase(),
  };
}

async function callRapidApiSearchPage(params: {
  apiKey: string;
  host: string;
  city: string;
  mode: 'sale' | 'rent';
  minPrice: number;
  page: number;
  limit: number;
}): Promise<LooseRecord[]> {
  const { apiKey, host, city, mode, minPrice, page, limit } = params;
  const headers: Record<string, string> = {
    'x-rapidapi-key': apiKey,
    'x-rapidapi-host': host,
    Accept: 'application/json',
  };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 16000);

  try {
    let response: Response;

    if (host.includes('realty-in-us')) {
      const { city: cityName, stateCode } = splitCityState(city);
      const bodyPayload: LooseRecord = {
        limit: Math.min(42, limit),
        offset: (page - 1) * Math.min(42, limit),
        city: cityName,
        state_code: stateCode,
        status: [mode === 'rent' ? 'for_rent' : 'for_sale'],
        type: ['single_family', 'condos', 'townhomes'],
        sort: { direction: 'desc', field: 'list_price' },
      };
      if (minPrice > 0) {
        bodyPayload.list_price = { min: minPrice };
      }
      response = await fetch(`https://${host}/properties/v3/list`, {
        method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyPayload),
        signal: controller.signal,
      });
    } else if (host.includes('real-time-real-estate-data')) {
      const qs = new URLSearchParams({
        location: city,
        status: mode === 'rent' ? 'forRent' : 'forSale',
        page: String(page),
        limit: String(Math.min(40, limit)),
      });
      if (minPrice > 0) qs.set('min_price', String(minPrice));
      response = await fetch(`https://${host}/search?${qs.toString()}`, {
        method: 'GET',
        headers,
        signal: controller.signal,
      });
    } else {
      // Zillow RapidAPI wrappers (zillow-com1, zillow56, zillow-working-api, zillow69, etc.)
      const pathName =
        host.includes('zillow56') || host.includes('zillow-working')
          ? '/search'
          : '/propertyExtendedSearch';
      const qs = new URLSearchParams({
        location: city,
        status_type: mode === 'rent' ? 'ForRent' : 'ForSale',
        home_type: 'Houses',
        page: String(page),
      });
      if (minPrice > 0) qs.set('minPrice', String(minPrice));
      response = await fetch(`https://${host}${pathName}?${qs.toString()}`, {
        method: 'GET',
        headers,
        signal: controller.signal,
      });
    }

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      throw new Error(
        `RapidAPI (${host}) HTTP ${response.status}${errText ? `: ${errText.slice(0, 140)}` : ''}`
      );
    }

    const json = (await response.json()) as unknown;
    return extractHomeArrayFromPayload(json);
  } finally {
    clearTimeout(timer);
  }
}

async function fetchFullGalleryForZpid(params: {
  apiKey: string;
  host: string;
  zpid: string;
}): Promise<string[]> {
  const { apiKey, host, zpid } = params;
  if (!zpid || host.includes('realty-in-us')) return [];

  const endpoint = host.includes('real-time-real-estate-data')
    ? `https://${host}/property-details?zpid=${encodeURIComponent(zpid)}`
    : `https://${host}/images?zpid=${encodeURIComponent(zpid)}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetch(endpoint, {
      method: 'GET',
      headers: {
        'x-rapidapi-key': apiKey,
        'x-rapidapi-host': host,
        Accept: 'application/json',
      },
      signal: controller.signal,
    });
    if (!res.ok) return [];
    const payload = (await res.json()) as LooseRecord;
    const root =
      payload.data && typeof payload.data === 'object'
        ? (payload.data as LooseRecord)
        : payload;
    return extractPhotosFromRecord(root);
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchRapidApiListings(options?: {
  city?: string;
  mode?: 'sale' | 'rent';
  minPrice?: number;
  limit?: number;
}): Promise<{ host: string; listings: RapidListingCandidate[] }> {
  const { apiKey, host } = resolveRapidConfig();
  if (!apiKey) {
    throw new Error(
      'RAPIDAPI_KEY is not configured yet. Add RAPIDAPI_KEY in AI Studio Secrets (or Vercel Environment Variables) and retry.'
    );
  }

  const city = cleanText(options?.city, 80) || 'Beverly Hills, CA';
  const mode: 'sale' | 'rent' = options?.mode === 'rent' ? 'rent' : 'sale';
  const minPrice = Math.max(0, Math.round(Number(options?.minPrice) || 0));
  const targetLimit = Math.max(1, Math.min(MAX_IMPORT_BATCH, Math.round(options?.limit ?? 40)));
  const maxPages = targetLimit > 40 ? 3 : targetLimit > 20 ? 2 : 1;

  const seenIds = new Set<string>();
  const seenCovers = new Set<string>();
  const results: RapidListingCandidate[] = [];

  for (let page = 1; page <= maxPages && results.length < targetLimit; page++) {
    const rawItems = await callRapidApiSearchPage({
      apiKey,
      host,
      city,
      mode,
      minPrice,
      page,
      limit: targetLimit,
    });
    if (rawItems.length === 0) break;

    for (const rawItem of rawItems) {
      const normalized = normalizeRapidItem(rawItem, mode);
      if (!normalized) continue;
      // Enforce strictly unique listings AND zero repeated cover images!
      if (seenIds.has(normalized.id) || seenCovers.has(normalized.image)) {
        continue;
      }
      seenIds.add(normalized.id);
      seenCovers.add(normalized.image);
      results.push(normalized);
      if (results.length >= targetLimit) break;
    }

    if (rawItems.length < 10) break;
  }

  return { host, listings: results };
}

function extensionFromContentType(contentType: string): string {
  const lower = contentType.toLowerCase().split(';')[0].trim();
  if (lower === 'image/png') return 'png';
  if (lower === 'image/webp') return 'webp';
  if (lower === 'image/avif') return 'avif';
  return 'jpg';
}

async function mirrorPhotoToSupabaseStorage(params: {
  sourceUrl: string;
  listingId: string;
  photoIndex: number;
  supabaseUrl: string;
  supabaseAnonKey: string;
  accessToken: string;
}): Promise<{ ok: true; publicUrl: string } | { ok: false; reason: string }> {
  const {
    sourceUrl,
    listingId,
    photoIndex,
    supabaseUrl,
    supabaseAnonKey,
    accessToken,
  } = params;

  if (!isSafeHttpsUrl(sourceUrl)) {
    return { ok: false, reason: 'Invalid image URL' };
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    const imgRes = await fetch(sourceUrl, {
      method: 'GET',
      signal: controller.signal,
    }).finally(() => clearTimeout(timer));

    if (!imgRes.ok) {
      return { ok: false, reason: `Image download failed (${imgRes.status})` };
    }

    const contentType = imgRes.headers.get('content-type') || 'image/jpeg';
    if (!contentType.toLowerCase().startsWith('image/')) {
      return { ok: false, reason: 'Source is not an image' };
    }

    const arrayBuf = await imgRes.arrayBuffer();
    if (arrayBuf.byteLength === 0 || arrayBuf.byteLength > MAX_PHOTO_BYTES) {
      return { ok: false, reason: 'Image empty or exceeds 10 MB' };
    }

    const ext = extensionFromContentType(contentType);
    const safeListingKey =
      listingId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48) || 'listing';
    const objectPath = `images/rapidapi/${safeListingKey}-${photoIndex + 1}.${ext}`;
    const origin = new URL(supabaseUrl).origin;
    const uploadUrl = `${origin}/storage/v1/object/${STORAGE_BUCKET}/${objectPath}`;

    const uploadRes = await fetch(uploadUrl, {
      method: 'POST',
      headers: {
        apikey: supabaseAnonKey,
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': contentType.split(';')[0].trim(),
        'cache-control': '31536000',
        'x-upsert': 'true',
      },
      body: Buffer.from(arrayBuf),
    });

    if (!uploadRes.ok) {
      const errText = await uploadRes.text().catch(() => '');
      return {
        ok: false,
        reason: errText.slice(0, 160) || `Storage upload failed (${uploadRes.status})`,
      };
    }

    const publicUrl = `${origin}/storage/v1/object/public/${STORAGE_BUCKET}/${objectPath}`;
    return { ok: true, publicUrl };
  } catch (err) {
    return {
      ok: false,
      reason: err instanceof Error ? err.message : 'Photo mirror failed',
    };
  }
}

export async function handleRapidApiImport(
  authHeader: string | undefined,
  rawBody: Record<string, unknown>
): Promise<RapidApiImportResult> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return { status: 401, body: { error: 'Admin authentication required.' } };
  }

  const accessToken = authHeader.slice('Bearer '.length).trim();
  const verifiedUser = await verifySupabaseAccessToken(accessToken);
  if (!verifiedUser) {
    return {
      status: 401,
      body: { error: 'Invalid or expired admin session. Please sign in again.' },
    };
  }

  const allowedAdmins = getAuthorizedAdminEmails();
  const isAuthorizedAdmin =
    allowedAdmins.has(verifiedUser.email) ||
    (await isUserInSupabaseAdminsTable(verifiedUser.uid, accessToken));

  if (!isAuthorizedAdmin) {
    return {
      status: 403,
      body: {
        error: 'Only authorized Aurelian administrators can import RapidAPI listings.',
      },
    };
  }

  const { apiKey, host } = resolveRapidConfig();
  const action = cleanText(rawBody.action, 32) || 'preview';

  if (action === 'status') {
    return {
      status: 200,
      body: {
        configured: Boolean(apiKey),
        host,
      },
    };
  }

  if (!checkAdminRateLimit(verifiedUser.uid)) {
    return {
      status: 429,
      body: {
        error: 'Import rate limit reached. Please wait a few minutes.',
      },
    };
  }

  if (!apiKey) {
    return {
      status: 400,
      body: {
        configured: false,
        host,
        error:
          'RAPIDAPI_KEY is not set yet. Add RAPIDAPI_KEY (and optional RAPIDAPI_HOST) in Secrets / Environment Variables, then retry.',
      },
    };
  }

  if (action === 'preview') {
    const city = cleanText(rawBody.city, 80) || 'Beverly Hills, CA';
    const mode = rawBody.mode === 'rent' ? 'rent' : 'sale';
    const minPrice = Math.max(0, Math.round(Number(rawBody.minPrice) || 0));
    const limit = Math.max(
      1,
      Math.min(MAX_IMPORT_BATCH, Math.round(Number(rawBody.limit) || 40))
    );

    try {
      const { host: usedHost, listings } = await fetchRapidApiListings({
        city,
        mode,
        minPrice,
        limit,
      });
      return {
        status: 200,
        body: {
          configured: true,
          host: usedHost,
          count: listings.length,
          listings,
        },
      };
    } catch (err) {
      return {
        status: 502,
        body: {
          configured: true,
          host,
          error:
            err instanceof Error
              ? err.message
              : 'Failed to fetch listings from RapidAPI.',
        },
      };
    }
  }

  // Action: archive_photos — optionally fetches full 10-16 photo gallery per house and archives permanently into Supabase Storage
  const rawListings = Array.isArray(rawBody.listings)
    ? rawBody.listings.slice(0, MAX_IMPORT_BATCH)
    : [];
  const archiveToStorage = rawBody.archivePhotosToStorage !== false;
  const enrichGalleries = rawBody.enrichGalleries !== false;

  if (rawListings.length === 0) {
    return {
      status: 400,
      body: { error: 'Select at least one listing to import.' },
    };
  }

  const { url: supabaseUrl, anonKey: supabaseAnonKey } = getSupabaseServerConfig();
  const canUploadToStorage =
    archiveToStorage && Boolean(supabaseUrl && supabaseAnonKey);

  let photosArchived = 0;
  let photosFallback = 0;
  let storageWarning = '';
  const finalizedListings: RapidListingCandidate[] = [];

  for (const rawItem of rawListings) {
    if (!rawItem || typeof rawItem !== 'object') continue;
    const item = rawItem as RapidListingCandidate;
    const safeId = cleanText(item.id, 80);
    if (!safeId) continue;

    let sourcePhotos = Array.isArray(item.gallery)
      ? item.gallery
          .filter((p): p is string => typeof p === 'string' && isSafeHttpsUrl(p))
          .slice(0, MAX_PHOTOS_PER_LISTING)
      : [];

    if (sourcePhotos.length === 0 && typeof item.image === 'string' && isSafeHttpsUrl(item.image)) {
      sourcePhotos = [item.image];
    }

    // If search results only gave 1-3 photos and listing has a ZPID, fetch full HD gallery (up to 16 photos)
    if (enrichGalleries && sourcePhotos.length < 6 && item.zpid) {
      const extraPhotos = await fetchFullGalleryForZpid({
        apiKey,
        host,
        zpid: item.zpid,
      });
      for (const extra of extraPhotos) {
        if (!sourcePhotos.includes(extra)) {
          sourcePhotos.push(extra);
        }
        if (sourcePhotos.length >= MAX_PHOTOS_PER_LISTING) break;
      }
    }

    const finalGallery: string[] = [];
    for (let idx = 0; idx < sourcePhotos.length; idx++) {
      const srcUrl = sourcePhotos[idx];
      if (!canUploadToStorage) {
        finalGallery.push(srcUrl);
        photosFallback++;
        continue;
      }

      const result = await mirrorPhotoToSupabaseStorage({
        sourceUrl: srcUrl,
        listingId: safeId,
        photoIndex: idx,
        supabaseUrl,
        supabaseAnonKey,
        accessToken,
      });
      if (result.ok) {
        finalGallery.push(result.publicUrl);
        photosArchived++;
      } else {
        if (!storageWarning) storageWarning = result.reason;
        finalGallery.push(srcUrl);
        photosFallback++;
      }
    }

    if (finalGallery.length === 0) continue;

    finalizedListings.push({
      ...item,
      id: safeId,
      image: finalGallery[0],
      gallery: finalGallery,
    });
  }

  return {
    status: 200,
    body: {
      listings: finalizedListings,
      photosArchived,
      photosFallback,
      storageWarning: storageWarning || undefined,
    },
  };
}
