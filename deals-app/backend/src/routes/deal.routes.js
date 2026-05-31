const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { authenticate, requireSubscription } = require('../middleware/auth.middleware');
const { filterDealsByRadius, sortDealsByDistance } = require('../services/geo.service');

const router = express.Router();
const prisma = new PrismaClient();

const dealInclude = {
  merchant: {
    select: {
      id: true, businessName: true, slug: true, category: true,
      address: true, postalCode: true, lat: true, lng: true,
      logoUrl: true, photos: true, hours: true, phone: true, website: true
    }
  },
  _count: { select: { redemptions: true, favourites: true } }
};

router.get('/', authenticate, requireSubscription, async (req, res) => {
  try {
    const {
      category, neighbourhood, type, sort = 'createdAt',
      search, page = 1, limit = 20
    } = req.query;

    const where = {
      isActive: true,
      isFlagged: false,
      merchant: { status: 'ACTIVE' }
    };

    if (category) where.merchant = { ...where.merchant, category };
    if (type) where.type = type;
    if (search) {
      where.OR = [
        { headline: { contains: search, mode: 'insensitive' } },
        { merchant: { businessName: { contains: search, mode: 'insensitive' } } }
      ];
    }
    if (neighbourhood) {
      where.merchant = {
        ...where.merchant,
        address: { contains: neighbourhood, mode: 'insensitive' }
      };
    }

    const orderBy = {
      createdAt: { createdAt: 'desc' },
      savings: { estimatedSavings: 'desc' },
      popular: { redemptions: { _count: 'desc' } }
    }[sort] || { createdAt: 'desc' };

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [deals, total] = await Promise.all([
      prisma.deal.findMany({ where, include: dealInclude, orderBy, skip, take: parseInt(limit) }),
      prisma.deal.count({ where })
    ]);

    res.json({ deals, total, page: parseInt(page), pages: Math.ceil(total / parseInt(limit)) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch deals' });
  }
});

router.get('/featured', authenticate, requireSubscription, async (req, res) => {
  const deals = await prisma.deal.findMany({
    where: { isActive: true, isFlagged: false, isFeatured: true, merchant: { status: 'ACTIVE' } },
    include: dealInclude,
    take: 10
  });
  res.json(deals);
});

router.get('/trending', authenticate, requireSubscription, async (req, res) => {
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const deals = await prisma.deal.findMany({
    where: { isActive: true, isFlagged: false, merchant: { status: 'ACTIVE' } },
    include: {
      ...dealInclude,
      redemptions: { where: { createdAt: { gte: weekAgo } }, select: { id: true } }
    },
    take: 20
  });
  const sorted = deals.sort((a, b) => b.redemptions.length - a.redemptions.length).slice(0, 10);
  res.json(sorted);
});

router.get('/expiring-soon', authenticate, requireSubscription, async (req, res) => {
  const sevenDays = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const deals = await prisma.deal.findMany({
    where: {
      isActive: true,
      isFlagged: false,
      merchant: { status: 'ACTIVE' },
      validUntil: { lte: sevenDays, gte: new Date() }
    },
    include: dealInclude,
    orderBy: { validUntil: 'asc' },
    take: 10
  });
  res.json(deals);
});

router.get('/nearby', authenticate, requireSubscription, async (req, res) => {
  const { lat, lng, radius = 5 } = req.query;
  if (!lat || !lng) return res.status(400).json({ error: 'lat and lng required' });

  const deals = await prisma.deal.findMany({
    where: { isActive: true, isFlagged: false, merchant: { status: 'ACTIVE' } },
    include: dealInclude
  });

  const nearby = filterDealsByRadius(deals, parseFloat(lat), parseFloat(lng), parseFloat(radius));
  const sorted = sortDealsByDistance(nearby, parseFloat(lat), parseFloat(lng));
  res.json(sorted.slice(0, 20));
});

router.get('/:id', authenticate, requireSubscription, async (req, res) => {
  const deal = await prisma.deal.findUnique({
    where: { id: req.params.id },
    include: dealInclude
  });
  if (!deal) return res.status(404).json({ error: 'Deal not found' });

  // Get user's redemption count for this deal this month
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);

  const userRedemptionCount = await prisma.redemption.count({
    where: { userId: req.user.id, dealId: deal.id, createdAt: { gte: monthStart } }
  });

  const isFavourited = await prisma.favourite.findUnique({
    where: { userId_dealId: { userId: req.user.id, dealId: deal.id } }
  });

  // Increment view count
  await prisma.deal.update({ where: { id: deal.id }, data: { views: { increment: 1 } } });

  res.json({ ...deal, userRedemptionCount, isFavourited: !!isFavourited });
});

module.exports = router;
