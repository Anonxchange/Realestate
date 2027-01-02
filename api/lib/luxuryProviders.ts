import fs from 'fs';
import path from 'path';
import {
  fetchRapidApiListings,
  type RapidListingCandidate,
} from './rapidApiImport.js';
import {
  fetchSimplyRetsListings,
  type SimplyRetsCandidate,
} from './simplyRetsImport.js';

export interface LuxuryListingDto {
  id: string;
  slug: string;
  title: string;
  price: string;
  numericPrice: number;
  category: 'For Sale' | 'New Arrival' | 'Active' | 'For Rent' | 'Pending' | 'Sold';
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
  source?: 'rapidapi' | 'simplyrets';
}

export interface AggregatedListingsResponse {
  configured: boolean;
  primarySource: 'rapidapi' | 'simplyrets' | 'none';
  providers: string[];
  featured: LuxuryListingDto[];
  premium: LuxuryListingDto[];
  all: LuxuryListingDto[];
  cachedAt?: string;
}

interface CachedListingsResult extends AggregatedListingsResponse {
  expiresAt: number;
}

export function cleanString(value: unknown, maxLen = 200): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, maxLen);
}

const listingCache = new Map<string, CachedListingsResult>();
const inFlightRequests = new Map<string, Promise<AggregatedListingsResponse>>();
const PERSISTENT_CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

function getDiskCachePaths(): string[] {
  return [
    path.resolve(process.cwd(), '.cache', 'aurelian-live-listings.json'),
    '/tmp/veloras-aurelian-live-listings.json',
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
  return null;
}

function mapRapidToDto(item: RapidListingCandidate): LuxuryListingDto {
  return {
    id: item.id,
    slug: item.slug,
    title: item.title,
    price: item.price,
    numericPrice: item.numericPrice,
    category: item.category,
    beds: item.beds,
    baths: item.baths,
    sqft: item.sqft,
    image: item.image,
    gallery: item.gallery,
    location: item.location,
    description: item.description,
    mlsNumber: item.mlsNumber,
    lat: item.lat,
    lng: item.lng,
    source: 'rapidapi',
  };
}

function mapSimplyRetsToDto(item: SimplyRetsCandidate): LuxuryListingDto {
  return {
    id: item.id,
    slug: item.slug,
    title: item.title,
    price: item.price,
    numericPrice: item.numericPrice,
    category: item.category,
    beds: item.beds,
    baths: item.baths,
    sqft: item.sqft,
    image: item.image,
    gallery: item.gallery,
    location: item.location,
    description: item.description,
    mlsNumber: item.mlsNumber,
    lat: item.lat,
    lng: item.lng,
    source: 'simplyrets',
  };
}

export async function getAggregatedLuxuryListings(
  cityRaw: string,
  options?: { forceRefresh?: boolean }
): Promise<AggregatedListingsResponse> {
  const forceRefresh = Boolean(options?.forceRefresh);
  const city = cleanString(cityRaw, 80);
  const hasRapidKey = Boolean((process.env.RAPIDAPI_KEY || '').trim());
  const providerTag = hasRapidKey ? 'rapidapi-v1' : 'simplyrets-unique-v1';
  const cacheKey = `${providerTag}::${city.toLowerCase() || '__default__'}`;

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

  const existingInFlight = inFlightRequests.get(cacheKey);
  if (existingInFlight) {
    return existingInFlight;
  }

  const promise = (async (): Promise<AggregatedListingsResponse> => {
    let fetched: LuxuryListingDto[] = [];
    let primarySource: 'rapidapi' | 'simplyrets' | 'none' = 'none';

    if (hasRapidKey) {
      try {
        if (city) {
          const [saleRes, rentRes] = await Promise.all([
            fetchRapidApiListings({ city, mode: 'sale', limit: 40 }),
            fetchRapidApiListings({ city, mode: 'rent', limit: 20 }),
          ]);
          fetched = [
            ...saleRes.listings.map(mapRapidToDto),
            ...rentRes.listings.map(mapRapidToDto),
          ];
        } else {
          // Pull flagship luxury sales + rentals across top US markets once per 7-day cache window
          const [bhSale, miamiSale, nyRent] = await Promise.all([
            fetchRapidApiListings({
              city: 'Beverly Hills, CA',
              mode: 'sale',
              minPrice: 1500000,
              limit: 40,
            }).catch(() => ({ host: '', listings: [] })),
            fetchRapidApiListings({
              city: 'Miami Beach, FL',
              mode: 'sale',
              minPrice: 1200000,
              limit: 40,
            }).catch(() => ({ host: '', listings: [] })),
            fetchRapidApiListings({
              city: 'New York, NY',
              mode: 'rent',
              minPrice: 6000,
              limit: 25,
            }).catch(() => ({ host: '', listings: [] })),
          ]);
          fetched = [
            ...bhSale.listings.map(mapRapidToDto),
            ...miamiSale.listings.map(mapRapidToDto),
            ...nyRent.listings.map(mapRapidToDto),
          ];
        }
        if (fetched.length > 0) {
          primarySource = 'rapidapi';
        }
      } catch (err) {
        console.warn(
          `[Aurelian RapidAPI] fetch failed: ${err instanceof Error ? err.message : 'unknown error'}`
        );
      }
    }

    // Zero-duplicate fallback to SimplyRETS (strictly 1 house per unique cover photo) if RapidAPI is unset or empty
    if (fetched.length === 0) {
      try {
        const res = await fetchSimplyRetsListings({
          limit: 100,
          city: city || undefined,
          includeAllStatuses: true,
        });
        fetched = res.listings.map(mapSimplyRetsToDto);
        if (fetched.length > 0) {
          primarySource = 'simplyrets';
        }
      } catch (err) {
        console.warn(
          `[Aurelian SimplyRETS] fallback fetch failed: ${err instanceof Error ? err.message : 'unknown error'}`
        );
      }
    }

    const combined: LuxuryListingDto[] = [
      ...fetched,
      ...(activeCached?.all || []),
    ];

    const seenIds = new Set<string>();
    const seenCovers = new Set<string>();
    const deduped = combined.filter((item) => {
      if (seenIds.has(item.id) || seenCovers.has(item.image)) return false;
      seenIds.add(item.id);
      seenCovers.add(item.image);
      return true;
    });

    const sales = deduped.filter((item) => item.category !== 'For Rent');
    const rentals = deduped.filter((item) => item.category === 'For Rent');

    const featured = [...sales.slice(0, 7), ...rentals.slice(0, 2)].slice(0, 9);
    const used = new Set(featured.map((i) => i.id));
    const premium = [...sales.slice(7), ...rentals.slice(2)]
      .filter((i) => !used.has(i.id))
      .slice(0, 6);

    const cachedAt = new Date().toISOString();
    const result: AggregatedListingsResponse = {
      configured: deduped.length > 0,
      primarySource: deduped.length > 0 ? primarySource : 'none',
      providers: primarySource !== 'none' ? [primarySource] : [],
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
    }

    return result;
  })().finally(() => {
    inFlightRequests.delete(cacheKey);
  });

  inFlightRequests.set(cacheKey, promise);
  return promise;
}
