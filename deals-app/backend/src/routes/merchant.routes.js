const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { authenticate } = require('../middleware/auth.middleware');
const { requireRole } = require('../middleware/role.middleware');

const router = express.Router();
const prisma = new PrismaClient();

// Public merchant signup
router.post('/signup', async (req, res) => {
  try {
    const { businessName, category, address, postalCode, contactEmail, phone, website, hours } = req.body;
    const slug = businessName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

    const existing = await prisma.merchant.findUnique({ where: { slug } });
    const finalSlug = existing ? `${slug}-${Date.now()}` : slug;

    const merchant = await prisma.merchant.create({
      data: {
        businessName, slug: finalSlug, category, address, postalCode,
        contactEmail, phone, website: website || null,
        hours: hours || {},
        photos: [],
        status: 'PENDING'
      }
    });

    res.status(201).json({ merchant, message: 'Application submitted. You will hear from us within 2 business days.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Merchant signup failed' });
  }
});

router.use(authenticate);
router.use(requireRole('MERCHANT', 'ADMIN'));

router.get('/me', async (req, res) => {
  // For merchant users, return their merchant profile
  // In a real app, merchant users would have a merchantId on their user record
  res.json({ message: 'Merchant profile endpoint' });
});

router.get('/dashboard', async (req, res) => {
  // merchantId would come from req.user.merchantId in production
  const { merchantId } = req.query;
  if (!merchantId) return res.status(400).json({ error: 'merchantId required' });

  const merchant = await prisma.merchant.findUnique({
    where: { id: merchantId },
    include: {
      deals: { include: { _count: { select: { redemptions: true } } } }
    }
  });
  if (!merchant) return res.status(404).json({ error: 'Merchant not found' });

  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);

  const [totalRedemptions, monthlyRedemptions, uniqueSubscribers] = await Promise.all([
    prisma.redemption.count({ where: { merchantId } }),
    prisma.redemption.count({ where: { merchantId, createdAt: { gte: monthStart } } }),
    prisma.redemption.groupBy({ by: ['userId'], where: { merchantId } })
  ]);

  res.json({
    merchant,
    stats: {
      totalRedemptions,
      monthlyRedemptions,
      uniqueSubscribers: uniqueSubscribers.length,
      activeDeals: merchant.deals.filter((d) => d.isActive).length
    }
  });
});

router.get('/deals', async (req, res) => {
  const { merchantId } = req.query;
  const deals = await prisma.deal.findMany({
    where: { merchantId },
    include: { _count: { select: { redemptions: true } } },
    orderBy: { createdAt: 'desc' }
  });
  res.json(deals);
});

router.post('/deals', async (req, res) => {
  try {
    const {
      merchantId, type, headline, description, terms, estimatedSavings,
      redemptionLimit, validDays, blackoutDates, validFrom, validUntil
    } = req.body;

    const deal = await prisma.deal.create({
      data: {
        merchantId, type, headline, description, terms: terms || [],
        estimatedSavings: parseFloat(estimatedSavings),
        redemptionLimit: redemptionLimit ? parseInt(redemptionLimit) : null,
        validDays: validDays || [0, 1, 2, 3, 4, 5, 6],
        blackoutDates: blackoutDates ? blackoutDates.map((d) => new Date(d)) : [],
        validFrom: new Date(validFrom),
        validUntil: validUntil ? new Date(validUntil) : null
      }
    });
    res.status(201).json(deal);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create deal' });
  }
});

router.patch('/deals/:id', async (req, res) => {
  const deal = await prisma.deal.update({
    where: { id: req.params.id },
    data: req.body
  });
  res.json(deal);
});

router.delete('/deals/:id', async (req, res) => {
  await prisma.deal.update({ where: { id: req.params.id }, data: { isActive: false } });
  res.json({ success: true });
});

router.get('/redemptions', async (req, res) => {
  const { merchantId, page = 1, limit = 50 } = req.query;
  const skip = (parseInt(page) - 1) * parseInt(limit);

  const redemptions = await prisma.redemption.findMany({
    where: { merchantId },
    include: {
      deal: { select: { headline: true } },
      user: { select: { firstName: true, lastName: true } }
    },
    orderBy: { createdAt: 'desc' },
    skip,
    take: parseInt(limit)
  });

  const formatted = redemptions.map((r) => ({
    id: r.id,
    date: r.createdAt,
    dealHeadline: r.deal.headline,
    subscriber: `${r.user.firstName} ${r.user.lastName[0]}.`
  }));

  res.json(formatted);
});

router.get('/analytics', async (req, res) => {
  const { merchantId } = req.query;

  const deals = await prisma.deal.findMany({
    where: { merchantId },
    include: {
      _count: { select: { redemptions: true, favourites: true } }
    }
  });

  const analytics = deals.map((d) => ({
    id: d.id,
    headline: d.headline,
    views: d.views,
    redemptions: d._count.redemptions,
    favourites: d._count.favourites,
    conversionRate: d.views > 0 ? ((d._count.redemptions / d.views) * 100).toFixed(1) : '0'
  }));

  res.json(analytics);
});

module.exports = router;
