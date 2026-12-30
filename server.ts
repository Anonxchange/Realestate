import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { handleAdminSendEmail } from './api/lib/adminEmail.js';
import {
  cleanString,
  getAggregatedLuxuryListings,
  getRentCastValuation,
} from './api/lib/luxuryProviders.js';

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

const inquiries: InquiryRecord[] = [];

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '100kb' }));

  app.use('/assets/veloras/fonts', (_req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    next();
  });

  app.get('/api/listings', async (req, res) => {
    const city = typeof req.query.city === 'string' ? req.query.city : '';
    const result = await getAggregatedLuxuryListings(city);
    return res.json(result);
  });

  app.get('/api/valuation', async (req, res) => {
    const address =
      typeof req.query.address === 'string' ? req.query.address : '';
    const result = await getRentCastValuation(address);
    return res.json(result);
  });

  app.post('/api/admin/send-email', async (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const result = await handleAdminSendEmail(
      req.headers.authorization,
      body
    );
    return res.status(result.status).json(result.body);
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
