/**
 * GITHUB UPLOAD PATH: Open 'api' folder -> Open 'contact.js' -> Replace all code
 *
 * ASVIRO Studio — Hardened Contact Enquiry Serverless Endpoint (/api/contact)
 */

const ALLOWED_ORIGINS_DEFAULT = [
  'https://asviro-studio.vercel.app',
  'http://localhost:3000',
  'http://127.0.0.1:5500'
];

const ALLOWED_SERVICES = new Set([
  'Business Website Development',
  'Educational Technology',
  'Web Application Development',
  'AI Product Development',
  'Website Audit & Redesign',
  'Product Feedback / Collaboration'
]);

const memoryRateStore = new Map();
const RATE_WINDOW_MS = 15 * 60 * 1000;
const RATE_MAX_REQUESTS = 5;

function getAllowedOrigins() {
  const extra = (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  return new Set([...ALLOWED_ORIGINS_DEFAULT, ...extra]);
}

function getClientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim().slice(0, 64);
  }
  const realIp = req.headers['x-real-ip'];
  if (typeof realIp === 'string' && realIp.length > 0) {
    return realIp.trim().slice(0, 64);
  }
  return 'unknown';
}

async function checkRateLimit(ip) {
  const redisUrl = process.env.UPSTASH_REDIS_REST_URL;
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;
  const windowSec = Math.floor(RATE_WINDOW_MS / 1000);
  const key = `asviro:contact:rl:${ip}`;

  if (redisUrl && redisToken) {
    try {
      const pipelineRes = await fetch(`${redisUrl.replace(/\/$/, '')}/pipeline`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${redisToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify([
          ['INCR', key],
          ['EXPIRE', key, windowSec, 'NX'],
          ['TTL', key]
        ])
      });

      if (pipelineRes.ok) {
        const data = await pipelineRes.json();
        const count = Number(data?.[0]?.result || 1);
        const ttl = Number(data?.[2]?.result || windowSec);
        return {
          allowed: count <= RATE_MAX_REQUESTS,
          remaining: Math.max(0, RATE_MAX_REQUESTS - count),
          retryAfterSec: ttl > 0 ? ttl : windowSec
        };
      }
    } catch (_) {
      // Fall back to in-memory limiter
    }
  }

  const now = Date.now();
  if (memoryRateStore.size > 5000) {
    const oldestKey = memoryRateStore.keys().next().value;
    memoryRateStore.delete(oldestKey);
  }

  const timestamps = (memoryRateStore.get(ip) || []).filter((ts) => now - ts < RATE_WINDOW_MS);
  if (timestamps.length >= RATE_MAX_REQUESTS) {
    const oldest = timestamps[0];
    const retryAfterSec = Math.max(1, Math.ceil((RATE_WINDOW_MS - (now - oldest)) / 1000));
    memoryRateStore.set(ip, timestamps);
    return { allowed: false, remaining: 0, retryAfterSec };
  }

  timestamps.push(now);
  memoryRateStore.set(ip, timestamps);
  return {
    allowed: true,
    remaining: Math.max(0, RATE_MAX_REQUESTS - timestamps.length),
    retryAfterSec: windowSec
  };
}

function sanitizeText(value, maxLen) {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLen);
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function generateReferenceId() {
  const rand = Math.random().toString(36).substring(2, 7).toUpperCase();
  const stamp = Date.now().toString(36).slice(-4).toUpperCase();
  return `ASV-${stamp}-${rand}`;
}

module.exports = async function handler(req, res) {
  const allowedOrigins = getAllowedOrigins();
  const origin = req.headers.origin;

  if (origin && allowedOrigins.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Accept');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'OPTIONS') {
    if (origin && !allowedOrigins.has(origin)) {
      return res.status(403).json({ ok: false, error: 'Origin not allowed.' });
    }
    return res.status(204).end();
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST, OPTIONS');
    return res.status(405).json({ ok: false, error: 'Method not allowed.' });
  }

  if (origin && !allowedOrigins.has(origin)) {
    return res.status(403).json({ ok: false, error: 'Cross-origin request blocked.' });
  }

  const clientIp = getClientIp(req);
  const rate = await checkRateLimit(clientIp);
  res.setHeader('X-RateLimit-Limit', String(RATE_MAX_REQUESTS));
  res.setHeader('X-RateLimit-Remaining', String(rate.remaining));

  if (!rate.allowed) {
    res.setHeader('Retry-After', String(rate.retryAfterSec));
    return res.status(429).json({
      ok: false,
      error: 'Too many enquiries submitted recently. Please wait a few minutes before trying again.'
    });
  }

  let body = req.body;
  if (typeof body === 'string') {
    if (body.length > 16384) {
      return res.status(413).json({ ok: false, error: 'Payload too large.' });
    }
    try {
      body = JSON.parse(body);
    } catch (_) {
      return res.status(400).json({ ok: false, error: 'Invalid JSON request body.' });
    }
  }

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return res.status(400).json({ ok: false, error: 'Malformed enquiry payload.' });
  }

  const honeypot = sanitizeText(body.website || body.company_url || '', 120);
  if (honeypot.length > 0) {
    return res.status(200).json({ ok: true, id: generateReferenceId() });
  }

  const renderedAt = Number(body._ts || 0);
  if (renderedAt > 0 && Date.now() - renderedAt < 1500) {
    return res.status(400).json({
      ok: false,
      error: 'Submission was sent too quickly. Please review your details and submit again.'
    });
  }

  const name = sanitizeText(body.name, 100);
  const email = sanitizeText(body.email, 160).toLowerCase();
  const rawService = sanitizeText(body.service || body.projectType || 'Business Website Development', 80);
  const service = ALLOWED_SERVICES.has(rawService) ? rawService : 'Custom Project Enquiry';
  const message = sanitizeText(body.message, 2500);

  if (name.length < 2) {
    return res.status(400).json({ ok: false, error: 'Please provide your name (2 to 100 characters).' });
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return res.status(400).json({ ok: false, error: 'Please provide a valid email address.' });
  }

  if (message.length < 15) {
    return res.status(400).json({
      ok: false,
      error: 'Please include at least 15 characters describing your project requirements.'
    });
  }

  const linkMatches = message.match(/https?:\/\//gi);
  if (linkMatches && linkMatches.length > 4) {
    return res.status(400).json({
      ok: false,
      error: 'Please limit external links in your message to 4 or fewer.'
    });
  }

  const refId = generateReferenceId();
  const toEmail = process.env.CONTACT_TO_EMAIL || 'asvirostudio@gmail.com';
  const resendApiKey = process.env.RESEND_API_KEY;
  const webhookUrl = process.env.CONTACT_WEBHOOK_URL;

  try {
    if (resendApiKey) {
      const fromEmail = process.env.CONTACT_FROM_EMAIL || 'ASVIRO Studio <onboarding@resend.dev>';
      const mailRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [toEmail],
          reply_to: email,
          subject: `[ASVIRO Enquiry ${refId}] ${service} — ${name}`,
          text: [
            `Reference: ${refId}`,
            `Name: ${name}`,
            `Email: ${email}`,
            `Service: ${service}`,
            `Submitted: ${new Date().toISOString()}`,
            '',
            'Project Details:',
            message
          ].join('\n'),
          html: `
            <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 600px; color: #0f172a;">
              <h2 style="margin-bottom: 4px;">New ASVIRO Studio Project Enquiry</h2>
              <p style="color: #475569; margin-top: 0;">Reference ID: <strong>${escapeHtml(refId)}</strong></p>
              <table style="width: 100%; border-collapse: collapse; margin: 16px 0;">
                <tr><td style="padding: 8px; border-bottom: 1px solid #e2e8f0; font-weight: 600;">Name</td><td style="padding: 8px; border-bottom: 1px solid #e2e8f0;">${escapeHtml(name)}</td></tr>
                <tr><td style="padding: 8px; border-bottom: 1px solid #e2e8f0; font-weight: 600;">Email</td><td style="padding: 8px; border-bottom: 1px solid #e2e8f0;">${escapeHtml(email)}</td></tr>
                <tr><td style="padding: 8px; border-bottom: 1px solid #e2e8f0; font-weight: 600;">Service</td><td style="padding: 8px; border-bottom: 1px solid #e2e8f0;">${escapeHtml(service)}</td></tr>
              </table>
              <h3 style="margin-bottom: 8px;">Project Details</h3>
              <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 14px; white-space: pre-wrap;">${escapeHtml(message)}</div>
            </div>
          `
        })
      });

      if (!mailRes.ok) {
        console.error('[contact] Email provider rejected request:', mailRes.status);
        return res.status(502).json({
          ok: false,
          error: 'Email delivery service is temporarily unavailable.'
        });
      }
    } else if (webhookUrl) {
      const hookRes = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: refId,
          name,
          email,
          service,
          message,
          submittedAt: new Date().toISOString()
        })
      });

      if (!hookRes.ok) {
        console.error('[contact] Webhook delivery failed:', hookRes.status);
        return res.status(502).json({
          ok: false,
          error: 'Enquiry forwarding service is temporarily unavailable.'
        });
      }
    } else {
      console.info(
        JSON.stringify({
          event: 'asviro_contact_enquiry',
          id: refId,
          service,
          name,
          email,
          messageLength: message.length,
          timestamp: new Date().toISOString()
        })
      );
    }

    return res.status(200).json({
      ok: true,
      id: refId,
      message: 'Enquiry received successfully.'
    });
  } catch (err) {
    console.error('[contact] Unexpected handler error:', err && err.message ? err.message : 'unknown');
    return res.status(500).json({
      ok: false,
      error: 'An unexpected server error occurred while sending your enquiry.'
    });
  }
};
