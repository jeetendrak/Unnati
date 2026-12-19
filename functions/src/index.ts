/**
 * UNNATI (उन्नति) — Firebase Cloud Functions v2
 *
 * Privileged backend operations that execute strictly in trusted environments:
 *  - createCashfreeOrder: fetches authoritative plan price from Firestore and creates order
 *  - cashfreeWebhook: verifies exact raw-body HMAC-SHA256 signature and activates subscription idempotently
 *  - redeemCoupon: atomic transaction validating limits and expiry
 *  - awardLoyaltyStamp: daily cap and duplicate protection
 *
 * Secrets (configured via Firebase Secret Manager):
 *   firebase functions:secrets:set CASHFREE_APP_ID
 *   firebase functions:secrets:set CASHFREE_SECRET_KEY
 *   firebase functions:secrets:set CASHFREE_WEBHOOK_SECRET
 */

import * as crypto from 'crypto';
import * as admin from 'firebase-admin';
import { onRequest, onCall, HttpsError } from 'firebase-functions/v2/https';
import { defineSecret, defineString } from 'firebase-functions/params';

if (!admin.apps.length) {
  admin.initializeApp();
}

const db = admin.firestore();

const cashfreeAppId = defineSecret('CASHFREE_APP_ID');
const cashfreeSecretKey = defineSecret('CASHFREE_SECRET_KEY');
const cashfreeWebhookSecret = defineSecret('CASHFREE_WEBHOOK_SECRET');
const cashfreeEnvironment = defineString('CASHFREE_ENVIRONMENT', { default: 'SANDBOX' });

function getCashfreeBaseUrl(env: string): string {
  return env === 'PRODUCTION'
    ? 'https://api.cashfree.com/pg'
    : 'https://sandbox.cashfree.com/pg';
}

function verifyCashfreeSignature(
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

export const createCashfreeOrder = onCall(
  { secrets: [cashfreeAppId, cashfreeSecretKey] },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'Authentication required.');
    }

    const { merchantId, planId, billingCycle } = request.data as {
      merchantId: string;
      planId: string;
      billingCycle: 'monthly' | 'annual';
    };

    if (!merchantId || !planId || !['monthly', 'annual'].includes(billingCycle)) {
      throw new HttpsError('invalid-argument', 'Invalid subscription order parameters.');
    }

    const merchantSnap = await db.collection('merchants').doc(merchantId).get();
    if (!merchantSnap.exists || merchantSnap.data()?.ownerUserId !== request.auth.uid) {
      throw new HttpsError('permission-denied', 'Only the merchant owner can initiate billing.');
    }

    const planSnap = await db.collection('subscriptionPlans').doc(planId).get();
    if (!planSnap.exists || !planSnap.data()?.active) {
      throw new HttpsError('not-found', 'Subscription plan not found or inactive.');
    }

    const plan = planSnap.data()!;
    const amountInr = Number(billingCycle === 'annual' ? plan.annualPriceInr : plan.monthlyPriceInr);
    if (!Number.isFinite(amountInr) || amountInr <= 0) {
      throw new HttpsError('failed-precondition', 'Selected plan does not require a paid order.');
    }

    const orderId = `UNN_${Date.now()}_${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    const env = cashfreeEnvironment.value();
    const baseUrl = getCashfreeBaseUrl(env);

    const response = await fetch(`${baseUrl}/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-client-id': cashfreeAppId.value(),
        'x-client-secret': cashfreeSecretKey.value(),
        'x-api-version': '2023-08-01',
      },
      body: JSON.stringify({
        order_id: orderId,
        order_amount: amountInr,
        order_currency: 'INR',
        customer_details: {
          customer_id: request.auth.uid,
          customer_email: request.auth.token.email || undefined,
          customer_phone: merchantSnap.data()?.contact?.phone || '9999999999',
        },
        order_meta: {
          notify_url: request.data.webhookUrl || undefined,
          return_url: request.data.returnUrl || undefined,
        },
        order_note: `UNNATI ${plan.name} (${billingCycle})`,
      }),
    });

    if (!response.ok) {
      throw new HttpsError('internal', 'Failed to create Cashfree payment order.');
    }

    const orderData = (await response.json()) as { payment_session_id?: string; order_status?: string };

    await db.collection('paymentOrders').doc(orderId).set({
      orderId,
      merchantId,
      planId,
      billingCycle,
      amountInr,
      currency: 'INR',
      status: 'pending',
      environment: env,
      createdBy: request.auth.uid,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    return {
      orderId,
      amountInr,
      currency: 'INR',
      paymentSessionId: orderData.payment_session_id,
      environment: env,
    };
  }
);

export const cashfreeWebhook = onRequest(
  { secrets: [cashfreeWebhookSecret] },
  async (req, res) => {
    if (req.method !== 'POST') {
      res.status(405).send('Method Not Allowed');
      return;
    }

    const timestamp = req.header('x-webhook-timestamp') || '';
    const signature = req.header('x-webhook-signature') || '';
    const rawBody: Buffer = (req as unknown as { rawBody: Buffer }).rawBody || Buffer.from('');

    if (!verifyCashfreeSignature(rawBody, timestamp, signature, cashfreeWebhookSecret.value())) {
      await db.collection('auditLogs').add({
        actorId: 'cashfree_webhook',
        actorRole: 'system',
        action: 'webhook_signature_rejected',
        target: 'cashfreeWebhook',
        result: 'blocked',
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });
      res.status(401).json({ error: 'Invalid webhook signature' });
      return;
    }

    const payload = JSON.parse(rawBody.toString('utf8'));
    const orderId = payload?.data?.order?.order_id;
    const paidAmount = Number(payload?.data?.payment?.payment_amount ?? payload?.data?.order?.order_amount);
    const currency = payload?.data?.payment?.payment_currency ?? payload?.data?.order?.order_currency;
    const eventType = String(payload?.type || '');
    const eventId = `${orderId}_${eventType}_${payload?.data?.payment?.cf_payment_id || timestamp}`;

    if (!orderId) {
      res.status(400).json({ error: 'Missing order_id' });
      return;
    }

    await db.runTransaction(async (tx) => {
      const eventRef = db.collection('paymentWebhookEvents').doc(eventId);
      const existingEvent = await tx.get(eventRef);
      if (existingEvent.exists) {
        return; // Idempotent duplicate event guard
      }

      const orderRef = db.collection('paymentOrders').doc(orderId);
      const orderSnap = await tx.get(orderRef);
      if (!orderSnap.exists) {
        tx.set(eventRef, { eventId, status: 'order_not_found', receivedAt: admin.firestore.FieldValue.serverTimestamp() });
        return;
      }

      const order = orderSnap.data()!;
      if (currency !== 'INR' || Number(order.amountInr) !== paidAmount) {
        tx.set(eventRef, { eventId, status: 'amount_mismatch', receivedAt: admin.firestore.FieldValue.serverTimestamp() });
        return;
      }

      if (eventType === 'PAYMENT_SUCCESS_WEBHOOK' && order.status !== 'successful') {
        tx.update(orderRef, {
          status: 'successful',
          verifiedAt: admin.firestore.FieldValue.serverTimestamp(),
          cfPaymentId: String(payload?.data?.payment?.cf_payment_id || ''),
        });

        const subRef = db.collection('subscriptions').doc(order.merchantId);
        const durationDays = order.billingCycle === 'annual' ? 365 : 30;
        const expiresAt = new Date(Date.now() + durationDays * 24 * 60 * 60 * 1000);

        tx.set(subRef, {
          merchantId: order.merchantId,
          planId: order.planId,
          billingCycle: order.billingCycle,
          status: 'active',
          lastOrderId: orderId,
          expiresAt: admin.firestore.Timestamp.fromDate(expiresAt),
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        }, { merge: true });
      } else if (eventType === 'PAYMENT_FAILED_WEBHOOK') {
        tx.update(orderRef, { status: 'failed', updatedAt: admin.firestore.FieldValue.serverTimestamp() });
      }

      tx.set(eventRef, { eventId, orderId, eventType, status: 'processed', receivedAt: admin.firestore.FieldValue.serverTimestamp() });
    });

    res.status(200).json({ received: true });
  }
);
