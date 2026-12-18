import { Router } from 'express';
import { requireAuth, AuthRequest } from '../middlewares/auth';
import { Payment } from '../models/Payment';
import { Subscription } from '../models/Subscription';
import { User } from '../models/User';
import Razorpay from 'razorpay';
import crypto from 'crypto';
import { PLANS, getPlan } from '@xtutiraiseup/shared';

const router = Router();

const RAZORPAY_KEY_ID = process.env.RAZORPAY_KEY_ID || 'mock_key_id';
const RAZORPAY_KEY_SECRET = process.env.RAZORPAY_KEY_SECRET || 'mock_key_secret';

let razorpay: any = null;
if (RAZORPAY_KEY_ID !== 'mock_key_id') {
  try {
    razorpay = new Razorpay({
      key_id: RAZORPAY_KEY_ID,
      key_secret: RAZORPAY_KEY_SECRET
    });
  } catch (err) {
    console.warn('Razorpay failed to initialize. Running in mock payment mode.');
  }
}

// Create Razorpay Order
const createOrderHandler = async (req: AuthRequest, res: any) => {
  try {
    if (!req.user) {
       res.status(401).json({ message: 'Unauthorized' });
       return;
    }
    const { plan } = req.body;
    const planDef = getPlan(plan);
    if (!planDef) {
       res.status(400).json({ message: 'A valid plan is required' });
       return;
    }

    // Use the plan price from the catalog, not the value sent by the client.
    const orderAmount = planDef.price;
    
    if (razorpay) {
      const options = {
        amount: orderAmount * 100, // paise
        currency: 'INR',
        receipt: `receipt_${Date.now()}`
      };
      const order = await razorpay.orders.create(options);
      
      const payment = new Payment({
        userId: req.user.id,
        planName: plan,
        amount: orderAmount,
        currency: 'INR',
        razorpayOrderId: order.id,
        status: 'created'
      });
      await payment.save();

      res.json({ orderId: order.id, amount: orderAmount, currency: 'INR', key: RAZORPAY_KEY_ID });
    } else {
      // Mock payment mode
      const mockOrderId = `order_mock_${Date.now()}`;
      const payment = new Payment({
        userId: req.user.id,
        planName: plan,
        amount: orderAmount,
        currency: 'INR',
        razorpayOrderId: mockOrderId,
        status: 'created'
      });
      await payment.save();

      res.json({ orderId: mockOrderId, amount: orderAmount, currency: 'INR', key: 'mock_key_id' });
    }
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
};

router.post('/orders', requireAuth, createOrderHandler);
router.post('/create-order', requireAuth, createOrderHandler);

// Verify Signature and Active Subscription
const verifyHandler = async (req: AuthRequest, res: any) => {
  try {
    if (!req.user) {
       res.status(401).json({ message: 'Unauthorized' });
       return;
    }
    const { orderId, paymentId, signature, failed } = req.body;
    if (!orderId) {
       res.status(400).json({ message: 'OrderId is required' });
       return;
    }

    const payment = await Payment.findOne({ razorpayOrderId: orderId });
    if (!payment) {
       res.status(404).json({ message: 'Order record not found' });
       return;
    }

    if (failed) {
      payment.status = 'failed';
      await payment.save();
      res.json({ message: 'Payment marked as failed', status: 'failed' });
      return;
    }

    let isVerified = false;

    if (razorpay && signature && paymentId) {
      const hmac = crypto.createHmac('sha256', RAZORPAY_KEY_SECRET);
      hmac.update(orderId + '|' + paymentId);
      const generatedSignature = hmac.digest('hex');
      isVerified = generatedSignature === signature;
    } else {
      // Automatic pass in mock/test mode if no signature is provided
      isVerified = true;
    }

    if (isVerified) {
      payment.status = 'paid';
      payment.razorpayPaymentId = paymentId || `pay_mock_${Math.random().toString(36).substring(2, 10)}`;
      payment.razorpaySignature = signature;
      payment.paidAt = new Date();
      await payment.save();

      // Upgrade student user subscription status
      const user = await User.findById(req.user.id);
      if (user) {
        user.subscription = payment.planName as any;
        await user.save();
      }

      // Create/Update active Subscription model document in DB
      const featuresMap: Record<string, string[]> = {
        'Free': ['Beginner lessons', 'Public vocabulary notes'],
        ...Object.fromEntries(PLANS.map((p) => [p.name, [...p.features]])),
      };

      const durationMs = 30 * 24 * 3600 * 1000; // 30 days
      const subscription = await Subscription.findOneAndUpdate(
        { userId: req.user.id },
        {
          planName: payment.planName,
          status: 'active',
          startDate: new Date(),
          endDate: new Date(Date.now() + durationMs),
          paymentId: payment._id.toString(),
          features: featuresMap[payment.planName] || []
        },
        { upsert: true, new: true }
      );

      res.json({ message: 'Payment successfully completed and verified!', planName: payment.planName, subscription });
    } else {
      payment.status = 'failed';
      await payment.save();
      res.status(400).json({ message: 'Invalid payment signature validation' });
    }
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
};

router.post('/verify', requireAuth, verifyHandler);

// Get User Payment History
router.get('/history', requireAuth, async (req: AuthRequest, res) => {
  try {
    if (!req.user) {
       res.status(401).json({ message: 'Unauthorized' });
       return;
    }
    const history = await Payment.find({ userId: req.user.id }).sort({ createdAt: -1 });
    res.json(history);
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
});

// Razorpay Webhook listener
router.post('/webhook', async (req, res) => {
  try {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET || 'mock_webhook_secret';
    const shasum = crypto.createHmac('sha256', webhookSecret);
    shasum.update(JSON.stringify(req.body));
    const digest = shasum.digest('hex');

    const signature = req.headers['x-razorpay-signature'];
    if (digest === signature) {
      const event = req.body.event;
      if (event === 'payment.captured') {
        const { order_id, id: payment_id, method } = req.body.payload.payment.entity;
        const payment = await Payment.findOne({ razorpayOrderId: order_id });
        if (payment && payment.status !== 'paid') {
          payment.status = 'paid';
          payment.razorpayPaymentId = payment_id;
          payment.paymentMethod = method;
          payment.paidAt = new Date();
          await payment.save();

          // Upgrade user subscription status
          const user = await User.findById(payment.userId);
          if (user) {
            user.subscription = payment.planName as any;
            await user.save();
          }
        }
      }
      res.json({ status: 'ok' });
    } else {
      res.status(400).send('Invalid webhook signature');
    }
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
