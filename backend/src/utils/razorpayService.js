import Razorpay from 'razorpay';
import crypto from 'crypto';

export const isRazorpayConfigured = () => {
  const keyId = process.env.RAZORPAY_KEY_ID || '';
  const keySecret = process.env.RAZORPAY_KEY_SECRET || '';
  return (
    keyId.length > 10 &&
    keySecret.length > 10 &&
    !keyId.includes('placeholder') &&
    !keySecret.includes('placeholder')
  );
};

export const getRazorpayInstance = () => {
  if (!isRazorpayConfigured()) {
    return null;
  }
  return new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });
};

export const createRazorpayOrder = async ({ amountInRupees, receipt, notes = {} }) => {
  const amountInPaise = Math.round(Number(amountInRupees) * 100);
  const instance = getRazorpayInstance();

  if (!instance) {
    // Sandbox / Demo fallback when live/test Razorpay credentials are not yet configured
    return {
      id: `order_demo_${crypto.randomBytes(6).toString('hex')}`,
      amount: amountInPaise,
      currency: 'INR',
      receipt,
      isDemoMode: true,
    };
  }

  const order = await instance.orders.create({
    amount: amountInPaise,
    currency: 'INR',
    receipt,
    notes,
  });

  return { ...order, isDemoMode: false };
};

export const verifyRazorpaySignature = ({ razorpayOrderId, razorpayPaymentId, razorpaySignature }) => {
  if (!isRazorpayConfigured() && razorpayOrderId?.startsWith('order_demo_')) {
    const demoSecret = process.env.JWT_SECRET || 'demo_secret';
    const expected = crypto
      .createHmac('sha256', demoSecret)
      .update(`${razorpayOrderId}|${razorpayPaymentId}`)
      .digest('hex');
    return razorpaySignature === expected;
  }

  const body = `${razorpayOrderId}|${razorpayPaymentId}`;
  const expectedSignature = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET || '')
    .update(body)
    .digest('hex');

  return expectedSignature === razorpaySignature;
};

export const verifyWebhookSignature = (rawBody, signature) => {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET || '';
  if (!secret || !signature) return false;
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  return expected === signature;
};

export const fetchRazorpayPayment = async (paymentId) => {
  const instance = getRazorpayInstance();
  if (!instance || !paymentId || paymentId.startsWith('pay_demo_')) {
    return null;
  }
  try {
    return await instance.payments.fetch(paymentId);
  } catch (err) {
    console.error('Failed to fetch Razorpay payment details:', err.message);
    return null;
  }
};

export const createRazorpayRefund = async (paymentId, amountInRupees) => {
  const instance = getRazorpayInstance();
  if (!instance || paymentId?.startsWith('pay_demo_')) {
    return {
      id: `rfnd_demo_${crypto.randomBytes(5).toString('hex')}`,
      payment_id: paymentId,
      amount: Math.round(Number(amountInRupees) * 100),
      status: 'processed',
      isDemoMode: true,
    };
  }
  return instance.payments.refund(paymentId, {
    amount: Math.round(Number(amountInRupees) * 100),
  });
};
