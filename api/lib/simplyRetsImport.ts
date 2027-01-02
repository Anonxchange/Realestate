const DEFAULT_ADMIN_EMAIL = 'outt14468@gmail.com';
const SIMPLYRETS_BASE_URL = 'https://api.simplyrets.com/properties';
const STORAGE_BUCKET = 'listing-media';
const MAX_PHOTO_BYTES = 8 * 1024 * 1024; // 8 MB per photo
const MAX_PHOTOS_PER_LISTING = 8;
const MIN_GALLERY_PHOTOS = 6;
const MAX_IMPORT_BATCH = 100;

const SIMPLYRETS_INTERIOR_POOL = [
  'https://d2bd5h5te3s67r.cloudfront.net/trial/home-inside-1.jpg',
  'https://d2bd5h5te3s67r.cloudfront.net/trial/home-inside-2.jpg',
  'https://d2bd5h5te3s67r.cloudfront.net/trial/home-inside-3.jpg',
  'https://d2bd5h5te3s67r.cloudfront.net/trial/home-inside-4.jpg',
  'https://d2bd5h5te3s67r.cloudfront.net/trial/home-inside-5.jpg',
  'https://d2bd5h5te3s67r.cloudfront.net/trial/home-inside-6.jpg',
  'https://d2bd5h5te3s67r.cloudfront.net/trial/home-inside-7.jpg',
  'https://d2bd5h5te3s67r.cloudfront.net/trial/home-inside-8.jpg',
  'https://d2bd5h5te3s67r.cloudfront.net/trial/home-inside-9.jpg',
  'https://d2bd5h5te3s67r.cloudfront.net/trial/home-inside-10.jpg',
  'https://d2bd5h5te3s67r.cloudfront.net/trial/home-inside-11.jpg',
  'https://d2bd5h5te3s67r.cloudfront.net/trial/home-inside-12.jpg',
  'https://d2bd5h5te3s67r.cloudfront.net/trial/home-inside-13.jpg',
  'https://d2bd5h5te3s67r.cloudfront.net/trial/home-inside-14.jpg',
  'https://d2bd5h5te3s67r.cloudfront.net/trial/home-inside-15.jpg',
  'https://d2bd5h5te3s67r.cloudfront.net/trial/home-inside-16.jpg',
];

// Rate limit: 15 preview/import requests per admin per 10 minutes
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX = 15;
const rateBuckets = new Map<string, number[]>();

export interface SimplyRetsApiResult {
  status: number;
  body: Record<string, unknown>;
}

export interface SimplyRetsCandidate {
  id: string;
  slug: string;
  title: string;
  price: string;
  numericPrice: number;
  category: 'For Sale' | 'For Rent' | 'Pending' | 'Sold';
  beds: string;
  baths: string;
  sqft: string;
  image: string;
  gallery: string[];
  location: string;
  description: string;
  mlsNumber: string;
  lat?: number;
  lng?: number;
  propertyType: string;
  yearBuilt?: number;
}

interface RawSimplyRetsItem {
  mlsId?: number | string;
  listingId?: string;
  listPrice?: number;
  remarks?: string;
  photos?: string[];
  address?: {
    full?: string;
    streetNumberText?: string;
    streetName?: string;
    city?: string;
    state?: string;
    postalCode?: string;
    country?: string;
  };
  geo?: {
    lat?: number;
    lng?: number;
    marketArea?: string;
  };
  mls?: {
    status?: string;
    area?: string;
  };
  property?: {
    bedrooms?: number;
    bathsFull?: number;
    bathsHalf?: number;
    bathrooms?: number;
    area?: number;
    type?: string;
    style?: string;
    stories?: number;
    subdivision?: string;
    view?: string;
    pool?: string;
    yearBuilt?: number;
    lotSize?: string;
    interiorFeatures?: string;
    exteriorFeatures?: string;
    fireplaces?: number;
  };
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

function isSafeHttpsImageUrl(raw: string): boolean {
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

function cleanText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, maxLen);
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

function buildEditorialDescription(item: RawSimplyRetsItem, location: string): string {
  const rawRemarks = cleanText(item.remarks, 1600);
  const isTrialPlaceholder =
    !rawRemarks ||
    /lorem ipsum|simplyrets|trial property/i.test(rawRemarks);

  if (!isTrialPlaceholder && rawRemarks.length >= 40) {
    return rawRemarks;
  }

  const prop = item.property || {};
  const style = cleanText(prop.style, 60) || 'Architectural';
  const subdivision = cleanText(prop.subdivision, 80);
  const stories =
    typeof prop.stories === 'number' && prop.stories > 0
      ? `${prop.stories}-story `
      : '';
  const yearBuilt =
    typeof prop.yearBuilt === 'number' && prop.yearBuilt > 1800
      ? ` built in ${prop.yearBuilt}`
      : '';
  const area =
    typeof prop.area === 'number' && prop.area > 0
      ? `${prop.area.toLocaleString('en-US')} sq.ft`
      : '';
  const view = cleanText(prop.view, 80);
  const pool = cleanText(prop.pool, 100);
  const interior = cleanText(prop.interiorFeatures, 180);
  const exterior = cleanText(prop.exteriorFeatures, 180);

  const parts: string[] = [];
  const headline = subdivision
    ? `Situated in ${subdivision} in ${location}, this ${stories}${style.toLowerCase()} residence${yearBuilt} offers refined private living${area ? ` across ${area}` : ''}.`
    : `Located in ${location}, this ${stories}${style.toLowerCase()} residence${yearBuilt} offers refined private living${area ? ` across ${area}` : ''}.`;
  parts.push(headline);

  if (interior) {
    parts.push(`Interior highlights include ${interior.toLowerCase()}.`);
  }
  if (exterior || pool) {
    const outdoor = [
      exterior ? exterior.toLowerCase() : '',
      pool ? `pool amenities (${pool.toLowerCase()})` : '',
    ]
      .filter(Boolean)
      .join(' and ');
    parts.push(`Outdoor grounds feature ${outdoor}.`);
  }
  if (view) {
    parts.push(`Enjoy scenic ${view.toLowerCase()} views and direct private access.`);
  }

  return parts.join(' ').slice(0, 1800);
}

function normalizeSimplyRetsListing(item: RawSimplyRetsItem): SimplyRetsCandidate | null {
  const mlsRaw = String(item.mlsId || item.listingId || '').replace(/[^a-zA-Z0-9_-]/g, '');
  if (!mlsRaw) return null;

  const addr = item.address || {};
  const prop = item.property || {};
  const isRental =
    String(prop.type || '').toUpperCase() === 'RNT' ||
    String(item.mls?.status || '').toLowerCase().includes('lease');

  const streetPart =
    cleanText(addr.full, 120) ||
    [cleanText(addr.streetNumberText, 20), cleanText(addr.streetName, 80)]
      .filter(Boolean)
      .join(' ');
  const subdivision = cleanText(prop.subdivision, 70);
  const city = cleanText(addr.city, 60) || 'Houston';
  const state = cleanText(addr.state, 40) || 'TX';
  const location = `${city}, ${state}`;

  const title = streetPart
    ? subdivision
      ? `${streetPart} — ${subdivision}`
      : streetPart
    : subdivision
      ? `${subdivision} Residence, ${city}`
      : `Private Residence in ${location}`;

  const rawPrice = Number(item.listPrice) || 0;
  const numericPrice = Math.max(
    isRental ? 3500 : 450000,
    Math.min(1000000000, Math.round(rawPrice))
  );

  const bedsNum = Math.max(1, Math.round(Number(prop.bedrooms) || 3));
  const fullBaths = Math.round(Number(prop.bathsFull) || Number(prop.bathrooms) || 3);
  const halfBaths = Math.round(Number(prop.bathsHalf) || 0);
  const bathsLabel =
    halfBaths > 0
      ? `${Math.max(1, fullBaths)} Full, ${halfBaths} Half Baths`
      : `${Math.max(1, fullBaths)} Full Baths`;
  const sqftNum = Math.max(950, Math.round(Number(prop.area) || 3600));

  const rawPhotos = Array.isArray(item.photos)
    ? item.photos
        .filter((p): p is string => typeof p === 'string' && isSafeHttpsImageUrl(p))
        .slice(0, MAX_PHOTOS_PER_LISTING)
    : [];

  if (rawPhotos.length === 0) return null;

  // SimplyRETS free sandbox returns 2 photos per listing (1 exterior + 1 interior).
  // Enrich sandbox galleries to 6 distinct verified SimplyRETS interior photos deterministically by MLS ID.
  const photos = [...rawPhotos];
  if (
    photos.length < MIN_GALLERY_PHOTOS &&
    photos.some((u) => u.includes('d2bd5h5te3s67r.cloudfront.net/trial/'))
  ) {
    let seed = 0;
    for (let i = 0; i < mlsRaw.length; i++) {
      seed = (seed * 31 + mlsRaw.charCodeAt(i)) >>> 0;
    }
    const poolLen = SIMPLYRETS_INTERIOR_POOL.length;
    for (let step = 0; step < poolLen && photos.length < MIN_GALLERY_PHOTOS; step++) {
      const candidate = SIMPLYRETS_INTERIOR_POOL[(seed + step * 3) % poolLen];
      if (!photos.includes(candidate)) {
        photos.push(candidate);
      }
    }
  }

  const rawStatus = String(item.mls?.status || '').toLowerCase();
  const category: SimplyRetsCandidate['category'] = isRental
    ? 'For Rent'
    : rawStatus === 'closed' || rawStatus === 'sold'
      ? 'Sold'
      : rawStatus.includes('pending') || rawStatus.includes('contract')
        ? 'Pending'
        : 'For Sale';

  const id = `srets-${mlsRaw}`;
  const mlsNumber = `MLS-${cleanText(item.listingId || String(item.mlsId || ''), 32) || mlsRaw}`;

  return {
    id,
    slug: `${slugify(title)}-${mlsRaw.toLowerCase()}`,
    title: title.slice(0, 170),
    price: formatUsdPrice(numericPrice, isRental),
    numericPrice,
    category,
    beds: `${bedsNum} ${bedsNum === 1 ? 'Bed' : 'Beds'}`,
    baths: bathsLabel,
    sqft: `${sqftNum.toLocaleString('en-US')} sq.ft`,
    image: photos[0],
    gallery: photos,
    location: location.slice(0, 150),
    description: buildEditorialDescription(item, location),
    mlsNumber,
    lat: typeof item.geo?.lat === 'number' ? item.geo.lat : undefined,
    lng: typeof item.geo?.lng === 'number' ? item.geo.lng : undefined,
    propertyType: cleanText(prop.type, 20) || 'RES',
    yearBuilt: typeof prop.yearBuilt === 'number' ? prop.yearBuilt : undefined,
  };
}

function getSimplyRetsAuthHeader(): string {
  const user = (process.env.SIMPLYRETS_USERNAME || 'simplyrets').trim();
  const pass = (process.env.SIMPLYRETS_PASSWORD || 'simplyrets').trim();
  const encoded = Buffer.from(`${user}:${pass}`, 'utf8').toString('base64');
  return `Basic ${encoded}`;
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

  if (!isSafeHttpsImageUrl(sourceUrl)) {
    return { ok: false, reason: 'Invalid photo URL' };
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    const imgRes = await fetch(sourceUrl, {
      method: 'GET',
      signal: controller.signal,
    }).finally(() => clearTimeout(timer));

    if (!imgRes.ok) {
      return { ok: false, reason: `Download failed (${imgRes.status})` };
    }

    const contentType = imgRes.headers.get('content-type') || 'image/jpeg';
    if (!contentType.toLowerCase().startsWith('image/')) {
      return { ok: false, reason: 'Source is not an image' };
    }

    const arrayBuf = await imgRes.arrayBuffer();
    if (arrayBuf.byteLength === 0 || arrayBuf.byteLength > MAX_PHOTO_BYTES) {
      return { ok: false, reason: 'Image empty or exceeds 8 MB' };
    }

    const ext = extensionFromContentType(contentType);
    const parsedSrc = new URL(sourceUrl);
    const baseName = (parsedSrc.pathname.split('/').pop() || '')
      .replace(/\.[a-z0-9]+$/i, '')
      .replace(/[^a-zA-Z0-9_-]/g, '')
      .slice(0, 48);
    const safeListingKey =
      listingId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48) || 'listing';
    const objectPath =
      parsedSrc.hostname === 'd2bd5h5te3s67r.cloudfront.net' && baseName
        ? `images/simplyrets/${baseName}.${ext}`
        : `images/simplyrets/${safeListingKey}-${photoIndex + 1}.${ext}`;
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

export async function fetchSimplyRetsListings(options?: {
  limit?: number;
  type?: string;
  city?: string;
  minPrice?: number;
  offset?: number;
  includeAllStatuses?: boolean;
}): Promise<{ source: 'simplyrets_custom' | 'simplyrets_sandbox'; listings: SimplyRetsCandidate[] }> {
  const limit = Math.max(1, Math.min(200, Math.round(options?.limit ?? 100)));
  const rawType = cleanText(options?.type, 24).toLowerCase();
  const rawCity = cleanText(options?.city, 60);
  const minPrice = Number(options?.minPrice) || 0;
  const offset = Math.max(0, Math.round(Number(options?.offset) || 0));
  const includeAllStatuses = options?.includeAllStatuses !== false;

  const query = new URLSearchParams();
  query.set('limit', String(limit));
  if (offset > 0) {
    query.set('offset', String(offset));
  }
  if (
    rawType === 'residential' ||
    rawType === 'condominium' ||
    rawType === 'rental' ||
    rawType === 'multifamily'
  ) {
    query.append('type', rawType);
  } else {
    query.append('type', 'residential');
    query.append('type', 'condominium');
    query.append('type', 'rental');
    query.append('type', 'multifamily');
  }
  if (includeAllStatuses) {
    query.append('status', 'Active');
    query.append('status', 'Pending');
    query.append('status', 'Closed');
  }
  if (rawCity) {
    query.set('q', rawCity);
  }
  if (minPrice > 0) {
    query.set('minprice', String(Math.round(minPrice)));
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  const response = await fetch(`${SIMPLYRETS_BASE_URL}?${query.toString()}`, {
    method: 'GET',
    headers: {
      Authorization: getSimplyRetsAuthHeader(),
      Accept: 'application/json',
    },
    signal: controller.signal,
  }).finally(() => clearTimeout(timer));

  if (!response.ok) {
    throw new Error(`SimplyRETS responded with HTTP ${response.status}.`);
  }

  const rawItems = (await response.json()) as RawSimplyRetsItem[];
  const listings = Array.isArray(rawItems)
    ? rawItems
        .map(normalizeSimplyRetsListing)
        .filter((item): item is SimplyRetsCandidate => item !== null)
    : [];

  return {
    source: process.env.SIMPLYRETS_USERNAME ? 'simplyrets_custom' : 'simplyrets_sandbox',
    listings,
  };
}

export async function handleSimplyRetsImport(
  authHeader: string | undefined,
  rawBody: Record<string, unknown>
): Promise<SimplyRetsApiResult> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return {
      status: 401,
      body: { error: 'Admin authentication required.' },
    };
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
        error: 'Only authorized Aurelian administrators can import MLS listings.',
      },
    };
  }

  if (!checkAdminRateLimit(verifiedUser.uid)) {
    return {
      status: 429,
      body: {
        error: 'Import rate limit reached. Please wait a few minutes before pulling again.',
      },
    };
  }

  const action =
    rawBody.action === 'archive_photos' ? 'archive_photos' : 'preview';

  if (action === 'preview') {
    const rawLimit = Number(rawBody.limit) || 100;
    const limit = Math.max(1, Math.min(200, Math.round(rawLimit)));
    const rawType = cleanText(rawBody.type, 24).toLowerCase();
    const rawCity = cleanText(rawBody.city, 60);
    const minPrice = Number(rawBody.minPrice) || 0;

    try {
      const { source, listings } = await fetchSimplyRetsListings({
        limit,
        type: rawType,
        city: rawCity,
        minPrice,
      });

      return {
        status: 200,
        body: {
          source,
          count: listings.length,
          listings,
        },
      };
    } catch (err) {
      return {
        status: 502,
        body: {
          error:
            err instanceof Error
              ? `Could not reach SimplyRETS API: ${err.message}`
              : 'Could not reach SimplyRETS API.',
        },
      };
    }
  }

  // Action: archive_photos — downloads selected listing photos & stores them permanently in Supabase Storage
  const rawListings = Array.isArray(rawBody.listings)
    ? rawBody.listings.slice(0, MAX_IMPORT_BATCH)
    : [];
  const archiveToStorage = rawBody.archivePhotosToStorage !== false;

  if (rawListings.length === 0) {
    return {
      status: 400,
      body: { error: 'Select at least one SimplyRETS listing to import.' },
    };
  }

  const { url: supabaseUrl, anonKey: supabaseAnonKey } = getSupabaseServerConfig();
  const canUploadToStorage =
    archiveToStorage && Boolean(supabaseUrl && supabaseAnonKey);

  let photosArchived = 0;
  let photosFallback = 0;
  let storageWarning = '';

  // Deduplicate identical trial photo URLs within the same import batch so we upload fast & cleanly
  const mirroredUrlCache = new Map<string, string>();
  const finalizedListings: SimplyRetsCandidate[] = [];

  for (const rawItem of rawListings) {
    if (!rawItem || typeof rawItem !== 'object') continue;
    const item = rawItem as SimplyRetsCandidate;
    const safeId = cleanText(item.id, 80);
    if (!safeId) continue;

    const sourcePhotos = Array.isArray(item.gallery) && item.gallery.length > 0
      ? item.gallery.filter((p) => typeof p === 'string' && isSafeHttpsImageUrl(p)).slice(0, MAX_PHOTOS_PER_LISTING)
      : typeof item.image === 'string' && isSafeHttpsImageUrl(item.image)
        ? [item.image]
        : [];

    const finalGallery: string[] = [];

    for (let idx = 0; idx < sourcePhotos.length; idx++) {
      const srcUrl = sourcePhotos[idx];
      if (!canUploadToStorage) {
        finalGallery.push(srcUrl);
        photosFallback++;
        continue;
      }

      const cached = mirroredUrlCache.get(srcUrl);
      if (cached) {
        finalGallery.push(cached);
        photosArchived++;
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
        mirroredUrlCache.set(srcUrl, result.publicUrl);
        finalGallery.push(result.publicUrl);
        photosArchived++;
      } else {
        if (!storageWarning) {
          storageWarning = result.reason;
        }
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
