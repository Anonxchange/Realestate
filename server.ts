import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { handleAdminSendEmail } from './api/lib/adminEmail.js';
import { handleSimplyRetsImport } from './api/lib/simplyRetsImport.js';
import { handleRapidApiImport } from './api/lib/rapidApiImport.js';
import { handlePublicConfirmationEmail } from './api/lib/publicConfirmation.js';
import {
  applyApiSecurityHeaders,
  buildContentSecurityPolicy,
  checkSlidingWindowRateLimit,
  getClientIp,
  isSameOriginRequest,
} from './api/lib/httpSecurity.js';
import {
  cleanString,
  getAggregatedLuxuryListings,
} from './api/lib/luxuryProviders.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const EMAIL_REGEX =
  /^[^\s@,;<>()[\]\\]+@[^\s@,;<>()[\]\\]+\.[^\s@,;<>()[\]\\]{2,}$/;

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

const inquiries: InquiryRecord[] = [];

async function startServer() {
  const app = express();
  const isProd = process.env.NODE_ENV === 'production';

  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  app.use((_req, res, next) => {
    res.setHeader(
      'Content-Security-Policy',
      buildContentSecurityPolicy({
        allowIframeEmbedding: !isProd,
        upgradeInsecure: isProd,
      })
    );
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader(
      'Permissions-Policy',
      'camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()'
    );
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    res.setHeader('X-DNS-Prefetch-Control', 'off');
    res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
    if (isProd) {
      res.setHeader(
        'Strict-Transport-Security',
        'max-age=63072000; includeSubDomains; preload'
      );
      res.setHeader('X-Frame-Options', 'DENY');
    }
    next();
  });

  app.use('/assets/veloras/fonts', (_req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    next();
  });

  app.get('/api/listings', async (req, res) => {
    applyApiSecurityHeaders(res);
    const rawCity = typeof req.query.city === 'string' ? req.query.city : '';
    const city = cleanString(rawCity, 80).replace(/[^a-zA-Z0-9\s,.'-]/g, '');
    const wantsRefresh =
      req.query.refresh === '1' || req.query.refresh === 'true';
    const clientIp = getClientIp(req.headers);
    const forceRefresh =
      wantsRefresh &&
      checkSlidingWindowRateLimit(`listings-refresh:${clientIp}`, 1, 10 * 60 * 1000);
    const result = await getAggregatedLuxuryListings(city, { forceRefresh });
    res.setHeader(
      'Cache-Control',
      forceRefresh
        ? 'no-store, no-cache, must-revalidate, private'
        : 'public, s-maxage=1800, stale-while-revalidate=3600'
    );
    return res.json(result);
  });

  app.post('/api/admin/send-email', async (req, res) => {
    applyApiSecurityHeaders(res);
    if (!isSameOriginRequest(req.headers)) {
      return res
        .status(403)
        .json({ error: 'Cross-site requests are not allowed.' });
    }
    const clientIp = getClientIp(req.headers);
    if (!checkSlidingWindowRateLimit(`admin-email-ip:${clientIp}`, 30, 10 * 60 * 1000)) {
      res.setHeader('Retry-After', '600');
      return res.status(429).json({
        error: 'Too many requests from this network. Please wait a few minutes.',
      });
    }
    const body =
      req.body && typeof req.body === 'object' && !Array.isArray(req.body)
        ? (req.body as Record<string, unknown>)
        : {};
    const result = await handleAdminSendEmail(
      req.headers.authorization,
      body
    );
    return res.status(result.status).json(result.body);
  });

  app.post('/api/admin/simplyrets-import', async (req, res) => {
    applyApiSecurityHeaders(res);
    if (!isSameOriginRequest(req.headers)) {
      return res
        .status(403)
        .json({ error: 'Cross-site requests are not allowed.' });
    }
    const clientIp = getClientIp(req.headers);
    if (
      !checkSlidingWindowRateLimit(
        `admin-simplyrets-ip:${clientIp}`,
        20,
        10 * 60 * 1000
      )
    ) {
      res.setHeader('Retry-After', '600');
      return res.status(429).json({
        error: 'Too many import requests from this network. Please wait a few minutes.',
      });
    }
    const body =
      req.body && typeof req.body === 'object' && !Array.isArray(req.body)
        ? (req.body as Record<string, unknown>)
        : {};
    const result = await handleSimplyRetsImport(req.headers.authorization, body);
    return res.status(result.status).json(result.body);
  });

  app.post('/api/admin/rapidapi-import', async (req, res) => {
    applyApiSecurityHeaders(res);
    if (!isSameOriginRequest(req.headers)) {
      return res
        .status(403)
        .json({ error: 'Cross-site requests are not allowed.' });
    }
    const clientIp = getClientIp(req.headers);
    if (
      !checkSlidingWindowRateLimit(
        `admin-rapidapi-ip:${clientIp}`,
        25,
        10 * 60 * 1000
      )
    ) {
      res.setHeader('Retry-After', '600');
      return res.status(429).json({
        error: 'Too many import requests from this network. Please wait a few minutes.',
      });
    }
    const body =
      req.body && typeof req.body === 'object' && !Array.isArray(req.body)
        ? (req.body as Record<string, unknown>)
        : {};
    const result = await handleRapidApiImport(req.headers.authorization, body);
    return res.status(result.status).json(result.body);
  });

  app.post('/api/public/confirm-submission', async (req, res) => {
    applyApiSecurityHeaders(res);
    if (!isSameOriginRequest(req.headers)) {
      return res
        .status(403)
        .json({ sent: false, error: 'Cross-site requests are not allowed.' });
    }
    const clientIp = getClientIp(req.headers);
    if (
      !checkSlidingWindowRateLimit(
        `public-confirm-ip:${clientIp}`,
        5,
        10 * 60 * 1000
      )
    ) {
      return res.status(429).json({ sent: false, error: 'Rate limit exceeded.' });
    }
    const body =
      req.body && typeof req.body === 'object' && !Array.isArray(req.body)
        ? (req.body as Record<string, unknown>)
        : {};
    const recipient =
      typeof body.recipientEmail === 'string'
        ? body.recipientEmail.trim().toLowerCase()
        : '';
    if (
      recipient &&
      !checkSlidingWindowRateLimit(
        `public-confirm-rcpt:${recipient}`,
        3,
        10 * 60 * 1000
      )
    ) {
      return res.status(200).json({ sent: false, reason: 'throttled' });
    }
    const result = await handlePublicConfirmationEmail(body);
    return res.status(result.status).json(result.body);
  });

  app.post('/api/inquiries', (req, res) => {
    applyApiSecurityHeaders(res);
    if (!isSameOriginRequest(req.headers)) {
      return res
        .status(403)
        .json({ error: 'Cross-site requests are not allowed.' });
    }
    const clientIp = getClientIp(req.headers);
    if (!checkSlidingWindowRateLimit(`inquiries:${clientIp}`, 10, 10 * 60 * 1000)) {
      res.setHeader('Retry-After', '600');
      return res.status(429).json({
        error: 'Too many inquiries submitted. Please try again in a few minutes.',
      });
    }

    const body =
      req.body && typeof req.body === 'object' && !Array.isArray(req.body)
        ? (req.body as Record<string, unknown>)
        : {};
    const fullName = cleanString(body.fullName, 120);
    const email = cleanString(body.email, 160).toLowerCase();
    const service = cleanString(body.service, 80);
    const budget = cleanString(body.budget, 80);
    const location = cleanString(body.location, 80);
    const message = cleanString(body.message, 2000);

    if (!email || !EMAIL_REGEX.test(email)) {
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
