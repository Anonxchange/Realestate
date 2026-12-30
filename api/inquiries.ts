interface VercelLikeRequest {
  method?: string;
  body?: Record<string, unknown>;
}

interface VercelLikeResponse {
  status: (code: number) => VercelLikeResponse;
  json: (body: unknown) => void;
}

function cleanString(value: unknown, maxLen = 200): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, maxLen);
}

export default function handler(
  req: VercelLikeRequest,
  res: VercelLikeResponse
) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const fullName = cleanString(body.fullName, 120);
  const email = cleanString(body.email, 160);
  const service = cleanString(body.service, 80);
  const budget = cleanString(body.budget, 60);
  const location = cleanString(body.location, 80);
  const message = cleanString(body.message, 2000);

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res
      .status(400)
      .json({ error: 'Please provide a valid email address.' });
  }

  return res.status(201).json({
    inquiry: {
      id: `VLR-${Date.now().toString(36).toUpperCase()}`,
      fullName: fullName || 'Private Client',
      email,
      service,
      budget,
      location,
      message,
      createdAt: new Date().toISOString(),
    },
  });
}
