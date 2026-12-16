import crypto from 'node:crypto';

export function getRazorpayConfig() {
  const keyId = String(process.env.RAZORPAY_KEY_ID || '').trim();
  const keySecret = String(process.env.RAZORPAY_KEY_SECRET || '').trim();
  const webhookSecret = String(process.env.RAZORPAY_WEBHOOK_SECRET || '').trim();
  return {
    keyId,
    keySecret,
    webhookSecret,
    configured: Boolean(keyId && keySecret),
    webhookConfigured: Boolean(webhookSecret)
  };
}

function timingSafeHexEqual(expectedHex, providedHex) {
  const a = Buffer.from(String(expectedHex || '').trim().toLowerCase(), 'utf8');
  const b = Buffer.from(String(providedHex || '').trim().toLowerCase(), 'utf8');
  if (!a.length || a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function verifyRazorpayPaymentSignature({ orderId, paymentId, signature }, keySecret = getRazorpayConfig().keySecret) {
  if (!keySecret || !orderId || !paymentId || !signature) return false;
  const expected = crypto
    .createHmac('sha256', keySecret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');
  return timingSafeHexEqual(expected, signature);
}

export function verifyRazorpayWebhookSignature({ rawBody, signature }, webhookSecret = getRazorpayConfig().webhookSecret) {
  if (!webhookSecret || !rawBody || !signature) return false;
  const payloadBuffer = Buffer.isBuffer(rawBody) ? rawBody : Buffer.from(String(rawBody), 'utf8');
  const expected = crypto
    .createHmac('sha256', webhookSecret)
    .update(payloadBuffer)
    .digest('hex');
  return timingSafeHexEqual(expected, signature);
}

export async function createRazorpayOrder({ amountPaise, currency = 'INR', receipt, notes = {} }) {
  const { keyId, keySecret, configured } = getRazorpayConfig();
  if (!configured) {
    const err = new Error('Payment provider is not configured on the server. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.');
    err.status = 503;
    throw err;
  }
  const apiBase = String(process.env.RAZORPAY_API_BASE || 'https://api.razorpay.com/v1').replace(/\/+$/, '');
  const authHeader = `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString('base64')}`;
  const response = await fetch(`${apiBase}/orders`, {
    method: 'POST',
    headers: {
      Authorization: authHeader,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      amount: Math.round(Number(amountPaise)),
      currency,
      receipt: String(receipt).slice(0, 40),
      notes
    })
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = data?.error?.description || data?.error?.reason || `Payment gateway rejected order (${response.status})`;
    const err = new Error(message);
    err.status = 502;
    throw err;
  }
  return data;
}

export async function fetchRazorpayPayment(paymentId) {
  const { keyId, keySecret, configured } = getRazorpayConfig();
  if (!configured || !paymentId) return null;
  const apiBase = String(process.env.RAZORPAY_API_BASE || 'https://api.razorpay.com/v1').replace(/\/+$/, '');
  const authHeader = `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString('base64')}`;
  const response = await fetch(`${apiBase}/payments/${encodeURIComponent(paymentId)}`, {
    headers: { Authorization: authHeader }
  });
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    const err = new Error(data?.error?.description || `Could not verify payment with gateway (${response.status})`);
    err.status = 502;
    throw err;
  }
  return response.json();
}
