const express = require('express');
const { authenticate } = require('../middleware/auth.middleware');
const { createSubscription, cancelSubscription, getInvoices, handleWebhook } = require('../services/stripe.service');

const router = express.Router();

const PLAN_INFO = [
  { id: 'INDIVIDUAL_MONTHLY', name: 'Individual', billing: 'monthly', price: 9.99, currency: 'CAD', description: 'Full access to all DEALS' },
  { id: 'INDIVIDUAL_ANNUAL', name: 'Individual', billing: 'annual', price: 95.99, currency: 'CAD', description: 'Save 20% vs monthly', savings: '20%' },
  { id: 'FAMILY_MONTHLY', name: 'Family', billing: 'monthly', price: 14.99, currency: 'CAD', description: 'Up to 3 accounts', maxMembers: 3 },
  { id: 'FAMILY_ANNUAL', name: 'Family', billing: 'annual', price: 143.99, currency: 'CAD', description: 'Save 20% — family plan', savings: '20%', maxMembers: 3 },
  { id: 'FOUNDING_MEMBER', name: 'Founding Member', billing: 'monthly', price: 6.99, currency: 'CAD', description: 'Locked-in early bird rate', badge: 'Limited' }
];

router.get('/plans', (req, res) => res.json(PLAN_INFO));

router.post('/create', authenticate, async (req, res) => {
  try {
    const { planType } = req.body;
    if (!planType) return res.status(400).json({ error: 'planType required' });

    const result = await createSubscription(req.user.id, planType);
    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message || 'Subscription creation failed' });
  }
});

router.post('/cancel', authenticate, async (req, res) => {
  try {
    const result = await cancelSubscription(req.user.id);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/invoices', authenticate, async (req, res) => {
  try {
    const invoices = await getInvoices(req.user.id);
    res.json(invoices);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// This route is mounted separately in app.js with raw body
router.post('/webhooks/stripe', async (req, res) => {
  try {
    const signature = req.headers['stripe-signature'];
    const result = await handleWebhook(req.body, signature);
    res.json(result);
  } catch (err) {
    console.error('Webhook error:', err.message);
    res.status(400).json({ error: err.message });
  }
});

module.exports = router;
