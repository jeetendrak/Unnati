import crypto from 'crypto';
import dotenv from 'dotenv';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { z } from 'zod';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.set('trust proxy', 1);

// Capture rawBody specifically for Cashfree webhook HMAC-SHA256 signature verification
app.use(
  express.json({
    limit: '2mb',
    verify: (req: Request & { rawBody?: Buffer }, _res, buf) => {
      req.rawBody = buf;
    },
  })
);

// Basic in-memory sliding-window rate limiter for public scan endpoints
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
function checkRateLimit(key: string, maxRequests = 60, windowMs = 60_000): boolean {
  const now = Date.now();
  const entry = rateBuckets.get(key);
  if (!entry || entry.resetAt <= now) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= maxRequests) return false;
  entry.count += 1;
  return true;
}

// Authoritative Cashfree configuration (never expose secret keys to the client)
const CASHFREE_APP_ID = process.env.CASHFREE_APP_ID || '';
const CASHFREE_SECRET_KEY = process.env.CASHFREE_SECRET_KEY || '';
const CASHFREE_WEBHOOK_SECRET = process.env.CASHFREE_WEBHOOK_SECRET || '';
const CASHFREE_ENV = (process.env.CASHFREE_ENVIRONMENT || 'SANDBOX').toUpperCase() === 'PRODUCTION' ? 'PRODUCTION' : 'SANDBOX';
const isCashfreeConfigured = Boolean(CASHFREE_APP_ID && CASHFREE_SECRET_KEY);

// Idempotency log for processed Cashfree webhook event IDs
const processedWebhookEvents = new Set<string>();
const serverOrders = new Map<
  string,
  {
    orderId: string;
    merchantId: string;
    planId: string;
    billingCycle: 'monthly' | 'annual';
    amountInr: number;
    currency: 'INR';
    status: 'created' | 'pending' | 'successful' | 'failed' | 'cancelled' | 'refunded';
    environment: 'SANDBOX' | 'PRODUCTION';
    createdAt: string;
    verifiedAt?: string;
  }
>();

// Authoritative fallback plan pricing (synced via admin settings in production Firestore)
const AUTHORITATIVE_PLAN_PRICES: Record<string, { name: string; monthly: number; annual: number }> = {
  plan_free: { name: 'Starter Free', monthly: 0, annual: 0 },
  plan_growth: { name: 'Growth', monthly: 699, annual: 6990 },
  plan_pro: { name: 'Business Pro', monthly: 1499, annual: 14990 },
  plan_enterprise: { name: 'Multi-Location', monthly: 3499, annual: 34990 },
};

function getCashfreeBaseUrl(): string {
  return CASHFREE_ENV === 'PRODUCTION' ? 'https://api.cashfree.com/pg' : 'https://sandbox.cashfree.com/pg';
}

export function verifyCashfreeSignature(
  rawBody: Buffer,
  timestamp: string,
  signature: string,
  secret: string
): boolean {
  if (!timestamp || !signature || !secret) return false;
  const payload = Buffer.concat([Buffer.from(timestamp, 'utf8'), rawBody]);
  const expected = crypto.createHmac('sha256', secret).update(payload).digest('base64');
  const sigBuf = Buffer.from(signature, 'utf8');
  const expBuf = Buffer.from(expected, 'utf8');
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}

// Health & integration readiness endpoint (no secrets returned!)
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    service: 'unnati-api',
    cashfree: {
      configured: isCashfreeConfigured,
      webhookSecretConfigured: Boolean(CASHFREE_WEBHOOK_SECRET),
      environment: CASHFREE_ENV,
    },
    firebaseProjectId: process.env.VITE_FIREBASE_PROJECT_ID || 'unnati-qr-007',
  });
});

// Create Cashfree Order (strictly server-side, authoritative pricing, never fakes success)
const createOrderSchema = z.object({
  merchantId: z.string().min(2).max(128).regex(/^[a-zA-Z0-9_\-]+$/),
  planId: z.string().min(2).max(64),
  billingCycle: z.enum(['monthly', 'annual']),
  customerEmail: z.string().email().optional(),
  customerPhone: z.string().min(8).max(16).optional(),
});

app.post('/api/cashfree/create-order', async (req: Request, res: Response) => {
  const parsed = createOrderSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid payment order request.', details: parsed.error.flatten() });
    return;
  }

  const { merchantId, planId, billingCycle, customerEmail, customerPhone } = parsed.data;
  const plan = AUTHORITATIVE_PLAN_PRICES[planId];
  if (!plan) {
    res.status(404).json({ error: 'Selected subscription plan not found.' });
    return;
  }

  const amountInr = billingCycle === 'annual' ? plan.annual : plan.monthly;
  if (amountInr <= 0) {
    res.status(400).json({ error: 'Free plans do not require a payment gateway order.' });
    return;
  }

  if (!isCashfreeConfigured) {
    res.status(503).json({
      error: 'Cashfree gateway credentials are not configured on the server.',
      code: 'CASHFREE_NOT_CONFIGURED',
      requiredEnvVars: ['CASHFREE_APP_ID', 'CASHFREE_SECRET_KEY', 'CASHFREE_WEBHOOK_SECRET'],
      environment: CASHFREE_ENV,
      authoritativeAmountInr: amountInr,
      currency: 'INR',
      note: 'Configure your Cashfree sandbox or production credentials in environment variables or Firebase Secret Manager. Payments are never simulated as successful.',
    });
    return;
  }

  const orderId = `UNN_${Date.now()}_${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
  const appUrl = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;

  try {
    const cfRes = await fetch(`${getCashfreeBaseUrl()}/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-client-id': CASHFREE_APP_ID,
        'x-client-secret': CASHFREE_SECRET_KEY,
        'x-api-version': '2023-08-01',
      },
      body: JSON.stringify({
        order_id: orderId,
        order_amount: amountInr,
        order_currency: 'INR',
        customer_details: {
          customer_id: merchantId,
          customer_email: customerEmail || undefined,
          customer_phone: customerPhone || '9999999999',
        },
        order_meta: {
          return_url: `${appUrl}/merchant/subscription?order_id=${orderId}`,
          notify_url: `${appUrl}/api/cashfree/webhook`,
        },
        order_note: `UNNATI ${plan.name} (${billingCycle})`,
      }),
    });

    if (!cfRes.ok) {
      const errText = await cfRes.text();
      console.error('[Cashfree] Create order failed:', cfRes.status, errText.slice(0, 200));
      res.status(502).json({ error: 'Cashfree rejected order creation. Verify credentials and environment.' });
      return;
    }

    const cfData = (await cfRes.json()) as { payment_session_id?: string; order_status?: string };

    serverOrders.set(orderId, {
      orderId,
      merchantId,
      planId,
      billingCycle,
      amountInr,
      currency: 'INR',
      status: 'pending',
      environment: CASHFREE_ENV,
      createdAt: new Date().toISOString(),
    });

    res.status(201).json({
      orderId,
      paymentSessionId: cfData.payment_session_id,
      amountInr,
      currency: 'INR',
      environment: CASHFREE_ENV,
      status: 'pending',
    });
  } catch (err) {
    console.error('[Cashfree] Network error:', err);
    res.status(500).json({ error: 'Unable to reach Cashfree API right now.' });
  }
});

// Verify Cashfree order status from trusted server
app.get('/api/cashfree/orders/:orderId/status', async (req: Request, res: Response) => {
  const orderId = String(req.params.orderId || '');
  if (!/^[a-zA-Z0-9_\-]{6,64}$/.test(orderId)) {
    res.status(400).json({ error: 'Invalid order ID format.' });
    return;
  }

  const order = serverOrders.get(orderId);
  if (!isCashfreeConfigured) {
    res.status(503).json({ error: 'Cashfree is not configured on this server.', code: 'CASHFREE_NOT_CONFIGURED' });
    return;
  }

  try {
    const cfRes = await fetch(`${getCashfreeBaseUrl()}/orders/${encodeURIComponent(orderId)}`, {
      headers: {
        'x-client-id': CASHFREE_APP_ID,
        'x-client-secret': CASHFREE_SECRET_KEY,
        'x-api-version': '2023-08-01',
      },
    });
    if (!cfRes.ok) {
      res.status(cfRes.status).json({ error: 'Could not verify order with Cashfree.' });
      return;
    }
    const cfData = (await cfRes.json()) as { order_status?: string; order_amount?: number; order_currency?: string };
    res.json({
      orderId,
      status: cfData.order_status,
      amountInr: cfData.order_amount,
      currency: cfData.order_currency,
      localStatus: order?.status || 'unknown',
      environment: CASHFREE_ENV,
    });
  } catch {
    res.status(500).json({ error: 'Error verifying order status.' });
  }
});

// Cashfree Webhook endpoint with exact rawBody HMAC-SHA256 verification & idempotency
app.post('/api/cashfree/webhook', (req: Request & { rawBody?: Buffer }, res: Response) => {
  const timestamp = req.header('x-webhook-timestamp') || '';
  const signature = req.header('x-webhook-signature') || '';
  const rawBody = req.rawBody || Buffer.from('');

  if (!CASHFREE_WEBHOOK_SECRET) {
    res.status(503).json({ error: 'CASHFREE_WEBHOOK_SECRET is not configured.' });
    return;
  }

  if (!verifyCashfreeSignature(rawBody, timestamp, signature, CASHFREE_WEBHOOK_SECRET)) {
    console.warn('[Cashfree Webhook] Signature verification failed.');
    res.status(401).json({ error: 'Invalid webhook signature.' });
    return;
  }

  let payload: Record<string, any>;
  try {
    payload = JSON.parse(rawBody.toString('utf8'));
  } catch {
    res.status(400).json({ error: 'Malformed webhook payload.' });
    return;
  }

  const orderId = String(payload?.data?.order?.order_id || '');
  const eventType = String(payload?.type || '');
  const paymentId = String(payload?.data?.payment?.cf_payment_id || timestamp);
  const eventKey = `${orderId}:${eventType}:${paymentId}`;

  if (processedWebhookEvents.has(eventKey)) {
    res.status(200).json({ received: true, duplicate: true });
    return;
  }

  const order = serverOrders.get(orderId);
  const paidAmount = Number(payload?.data?.payment?.payment_amount ?? payload?.data?.order?.order_amount);
  const currency = String(payload?.data?.payment?.payment_currency ?? payload?.data?.order?.order_currency ?? '');

  if (order) {
    if (currency !== 'INR' || paidAmount !== order.amountInr) {
      res.status(400).json({ error: 'Amount or currency mismatch.' });
      return;
    }
    if (eventType === 'PAYMENT_SUCCESS_WEBHOOK') {
      order.status = 'successful';
      order.verifiedAt = new Date().toISOString();
    } else if (eventType === 'PAYMENT_FAILED_WEBHOOK') {
      order.status = 'failed';
    }
  }

  processedWebhookEvents.add(eventKey);
  res.status(200).json({ received: true, verified: true });
});

// Rate-limited public QR event tracking endpoint (privacy-conscious: no PII logged)
const eventSchema = z.object({
  slug: z.string().min(2).max(64).regex(/^[a-z0-9\-]+$/),
  eventType: z.enum([
    'qr_scan',
    'landing_open',
    'google_review_click',
    'instagram_click',
    'whatsapp_click',
    'website_click',
    'maps_click',
    'upi_initiated',
    'lead_submitted',
    'coupon_claimed',
    'loyalty_enrolled',
  ]),
  device: z.enum(['mobile', 'tablet', 'desktop']).optional(),
});

app.post('/api/qr/events', (req: Request, res: Response) => {
  const clientIp = req.ip || 'unknown';
  if (!checkRateLimit(`ev:${clientIp}`, 120, 60_000)) {
    res.status(429).json({ error: 'Rate limit exceeded. Please try again shortly.' });
    return;
  }
  const parsed = eventSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid event payload.' });
    return;
  }
  res.status(202).json({ accepted: true, recordedAt: new Date().toISOString() });
});

// Coupon validation helper endpoint
const couponValidateSchema = z.object({
  code: z.string().min(2).max(40),
  orderValue: z.number().nonnegative().optional(),
  expiryDate: z.string().optional(),
  totalLimit: z.number().int().positive().optional(),
  redemptionCount: z.number().int().nonnegative().optional(),
  minOrderValue: z.number().nonnegative().optional(),
});

app.post('/api/coupons/validate', (req: Request, res: Response) => {
  const parsed = couponValidateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ valid: false, reason: 'Invalid coupon payload.' });
    return;
  }
  const { expiryDate, totalLimit, redemptionCount = 0, minOrderValue = 0, orderValue = 0 } = parsed.data;
  if (expiryDate && new Date(expiryDate) < new Date(new Date().toDateString())) {
    res.json({ valid: false, reason: 'This coupon has expired.' });
    return;
  }
  if (totalLimit && redemptionCount >= totalLimit) {
    res.json({ valid: false, reason: 'Total redemption limit reached.' });
    return;
  }
  if (minOrderValue && orderValue > 0 && orderValue < minOrderValue) {
    res.json({ valid: false, reason: `Minimum order value is ₹${minOrderValue}.` });
    return;
  }
  res.json({ valid: true, checkedAt: new Date().toISOString() });
});

// Vite dev middleware vs production static assets
const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (req: Request, res: Response) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'API endpoint not found' });
        return;
      }
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(503).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`UNNATI server listening on http://localhost:${PORT} (Cashfree: ${isCashfreeConfigured ? CASHFREE_ENV : 'not configured'})`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start UNNATI server:', err);
  process.exit(1);
});
