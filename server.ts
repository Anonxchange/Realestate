import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface InquiryRecord {
  id: string;
  fullName: string;
  email: string;
  service: string;
  budget: string;
  location: string;
  message: string;
  createdAt: string;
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
  type?: string;
  status?: string;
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
    neighborhood?: string;
  };
  details?: {
    numBedrooms?: number | string;
    numBathrooms?: number | string;
    sqft?: number | string;
    propertyType?: string;
    style?: string;
    description?: string;
  };
}

function cleanString(value: unknown, maxLen = 200): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, maxLen);
}

const EXCLUDED_PROPERTY_KEYWORDS = [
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

function isLuxuryResidentialHouse(
  raw: RepliersRawListing,
  isLease: boolean
): boolean {
  const numericPrice = Number(raw.listPrice) || 0;
  const minThreshold = isLease ? 7500 : 1500000;
  if (numericPrice < minThreshold) return false;

  const images = Array.isArray(raw.images) ? raw.images.filter(Boolean) : [];
  if (images.length === 0) return false;

  const propType = cleanString(raw.details?.propertyType || '', 80).toLowerCase();
  if (
    propType &&
    EXCLUDED_PROPERTY_KEYWORDS.some((kw) => propType.includes(kw))
  ) {
    return false;
  }

  const beds = Number(raw.details?.numBedrooms) || 0;
  if (!isLease && beds < 3) return false;
  if (isLease && beds < 2) return false;

  return true;
}

function toRepliersImageUrl(imgPath: string): string {
  if (/^https?:\/\//i.test(imgPath)) return imgPath;
  const normalized = imgPath.replace(/^\/+/, '');
  return `https://cdn.repliers.io/${normalized}?class=large`;
}

function toDisplayCase(text: string): string {
  if (!text) return '';
  const lettersOnly = text.replace(/[^a-zA-Z]/g, '');
  if (lettersOnly.length > 0 && lettersOnly === lettersOnly.toUpperCase()) {
    return text
      .toLowerCase()
      .replace(/\b([a-z])/g, (m) => m.toUpperCase());
  }
  return text;
}

function mapRepliersListing(
  raw: RepliersRawListing,
  index: number,
  isLease: boolean
): LuxuryListingDto {
  const mls = cleanString(raw.mlsNumber || `lux-${index}`, 40);
  const numericPrice = Number(raw.listPrice) || 0;
  const formattedPrice = isLease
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
    if (!Number.isNaN(listedAt)) {
      const daysOld = (Date.now() - listedAt) / (1000 * 60 * 60 * 24);
      if (daysOld <= 14) {
        category = 'New Arrival';
      }
    }
  }

  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

  const description =
    cleanString(raw.details?.description || '', 500) ||
    `Distinguished luxury residence in ${location} featuring ${bedsNum} bedrooms, ${bathsNum} bathrooms, and expansive architectural living spaces.`;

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
    price: formattedPrice,
    numericPrice,
    category,
    beds: `${bedsNum} Beds`,
    baths: `${bathsNum} Full Baths`,
    sqft,
    image: gallery[0],
    gallery,
    location,
    description,
    mlsNumber: mls,
    ...(hasCoords ? { lat: rawLat, lng: rawLng } : {}),
  };
}

const inquiries: InquiryRecord[] = [];

interface LuxuryCacheEntry {
  expiresAt: number;
  featured: LuxuryListingDto[];
  premium: LuxuryListingDto[];
}

const luxuryCache = new Map<string, LuxuryCacheEntry>();
const CACHE_TTL_MS = 5 * 60 * 1000;

async function fetchRepliersLuxuryBatch(
  apiKey: string,
  baseUrl: string,
  params: Record<string, string>,
  isLease: boolean
): Promise<LuxuryListingDto[]> {
  const qs = new URLSearchParams(params);
  const url = `${baseUrl.replace(/\/+$/, '')}/listings?${qs.toString()}`;
  const response = await fetch(url, {
    headers: {
      'REPLIERS-API-KEY': apiKey,
      Accept: 'application/json',
    },
    signal: AbortSignal.timeout(9000),
  });

  if (!response.ok) {
    return [];
  }

  const payload = (await response.json()) as {
    listings?: RepliersRawListing[];
  };
  const rows = Array.isArray(payload.listings) ? payload.listings : [];
  const filtered = rows.filter((item) => isLuxuryResidentialHouse(item, isLease));
  return filtered.map((item, idx) => mapRepliersListing(item, idx, isLease));
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '100kb' }));

  app.use('/assets/veloras/fonts', (_req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    next();
  });

  app.get('/api/listings', async (req, res) => {
    const apiKey = (process.env.REPLIERS_API_KEY || '').trim();
    const baseUrl = (
      process.env.REPLIERS_BASE_URL || 'https://api.repliers.io'
    ).trim();

    if (!apiKey) {
      return res.json({
        configured: false,
        featured: [],
        premium: [],
      });
    }

    const city = cleanString(
      typeof req.query.city === 'string' ? req.query.city : '',
      60
    );
    const cacheKey = city.toLowerCase() || '__all__';
    const cached = luxuryCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return res.json({
        configured: true,
        featured: cached.featured,
        premium: cached.premium,
      });
    }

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

      const [luxurySales, luxuryLeases] = await Promise.all([
        fetchRepliersLuxuryBatch(apiKey, baseUrl, saleParams, false),
        fetchRepliersLuxuryBatch(apiKey, baseUrl, leaseParams, true),
      ]);

      // Deduplicate by id and compose public luxury showcase:
      // Featured (up to 9: top luxury sales + top luxury rentals)
      // Premium Recent (up to 6: next tier of luxury estates)
      const seen = new Set<string>();
      const uniqueSales = luxurySales.filter((item) => {
        if (seen.has(item.id)) return false;
        seen.add(item.id);
        return true;
      });
      const uniqueLeases = luxuryLeases.filter((item) => {
        if (seen.has(item.id)) return false;
        seen.add(item.id);
        return true;
      });

      const featured = [
        ...uniqueSales.slice(0, 7),
        ...uniqueLeases.slice(0, 2),
      ].slice(0, 9);

      const premium = [
        ...uniqueSales.slice(7, 11),
        ...uniqueLeases.slice(2, 4),
      ].slice(0, 6);

      luxuryCache.set(cacheKey, {
        expiresAt: Date.now() + CACHE_TTL_MS,
        featured,
        premium,
      });

      return res.json({
        configured: true,
        featured,
        premium,
      });
    } catch {
      return res.json({
        configured: false,
        featured: [],
        premium: [],
      });
    }
  });

  app.post('/api/inquiries', (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const fullName = cleanString(body.fullName, 120);
    const email = cleanString(body.email, 160);
    const service = cleanString(body.service, 80);
    const budget = cleanString(body.budget, 80);
    const location = cleanString(body.location, 80);
    const message = cleanString(body.message, 2000);

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res
        .status(400)
        .json({ error: 'Please provide a valid email address.' });
    }

    const record: InquiryRecord = {
      id: `VLR-${Date.now().toString(36).toUpperCase()}`,
      fullName: fullName || 'Private Client',
      email,
      service,
      budget,
      location,
      message,
      createdAt: new Date().toISOString(),
    };

    inquiries.unshift(record);
    if (inquiries.length > 100) {
      inquiries.length = 100;
    }

    return res.status(201).json({ inquiry: record });
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });

    app.get('/@vite/client', (_req, res) => {
      res.type('application/javascript').send(`
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    document.head.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url) {
  return url;
}
`);
    });

    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build artifacts not found.');
      }
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Veloras server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
