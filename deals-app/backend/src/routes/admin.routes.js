const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { authenticate } = require('../middleware/auth.middleware');
const { requireRole } = require('../middleware/role.middleware');
const { sendMerchantApprovalEmail } = require('../services/email.service');

const router = express.Router();
const prisma = new PrismaClient();

router.use(authenticate);
router.use(requireRole('ADMIN'));

router.get('/dashboard', async (req, res) => {
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);

  const [
    totalSubscribers, activeSubscribers, totalMerchants, pendingMerchants,
    totalRedemptionsToday, totalRedemptionsMonth, recentRedemptions
  ] = await Promise.all([
    prisma.user.count({ where: { role: 'SUBSCRIBER' } }),
    prisma.user.count({ where: { role: 'SUBSCRIBER', subscriptionStatus: 'ACTIVE' } }),
    prisma.merchant.count({ where: { status: 'ACTIVE' } }),
    prisma.merchant.count({ where: { status: 'PENDING' } }),
    prisma.redemption.count({ where: { createdAt: { gte: new Date(new Date().setHours(0, 0, 0, 0)) } } }),
    prisma.redemption.count({ where: { createdAt: { gte: monthStart } } }),
    prisma.redemption.findMany({ take: 5, orderBy: { createdAt: 'desc' }, include: { merchant: { select: { businessName: true } } } })
  ]);

  // MRR estimate
  const individualSubs = await prisma.user.count({
    where: { subscriptionStatus: 'ACTIVE', subscriptionPlan: { in: ['INDIVIDUAL_MONTHLY', 'FOUNDING_MEMBER'] } }
  });
  const familySubs = await prisma.user.count({
    where: { subscriptionStatus: 'ACTIVE', subscriptionPlan: 'FAMILY_MONTHLY' }
  });
  const mrr = (individualSubs * 9.99 + familySubs * 14.99).toFixed(2);

  res.json({
    totalSubscribers, activeSubscribers, totalMerchants, pendingMerchants,
    totalRedemptionsToday, totalRedemptionsMonth,
    mrr: parseFloat(mrr),
    recentActivity: recentRedemptions
  });
});

router.get('/users', async (req, res) => {
  const { search, status, page = 1, limit = 20 } = req.query;
  const where = { role: 'SUBSCRIBER' };
  if (status) where.subscriptionStatus = status;
  if (search) {
    where.OR = [
      { email: { contains: search, mode: 'insensitive' } },
      { firstName: { contains: search, mode: 'insensitive' } },
      { lastName: { contains: search, mode: 'insensitive' } }
    ];
  }

  const skip = (parseInt(page) - 1) * parseInt(limit);
  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where, skip, take: parseInt(limit),
      orderBy: { createdAt: 'desc' },
      select: {
        id: true, email: true, firstName: true, lastName: true,
        subscriptionStatus: true, subscriptionPlan: true, createdAt: true,
        _count: { select: { redemptions: true } }
      }
    }),
    prisma.user.count({ where })
  ]);

  res.json({ users, total, pages: Math.ceil(total / parseInt(limit)) });
});

router.get('/users/:id', async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.params.id },
    include: {
      redemptions: {
        take: 20,
        orderBy: { createdAt: 'desc' },
        include: { deal: { select: { headline: true } }, merchant: { select: { businessName: true } } }
      }
    }
  });
  if (!user) return res.status(404).json({ error: 'User not found' });
  const { passwordHash, ...safe } = user;
  res.json(safe);
});

router.patch('/users/:id', async (req, res) => {
  const { subscriptionStatus, subscriptionEnds } = req.body;
  const user = await prisma.user.update({
    where: { id: req.params.id },
    data: {
      ...(subscriptionStatus && { subscriptionStatus }),
      ...(subscriptionEnds && { subscriptionEnds: new Date(subscriptionEnds) })
    }
  });
  res.json(user);
});

router.get('/merchants', async (req, res) => {
  const { status, page = 1, limit = 20 } = req.query;
  const where = status ? { status } : {};
  const skip = (parseInt(page) - 1) * parseInt(limit);

  const [merchants, total] = await Promise.all([
    prisma.merchant.findMany({
      where, skip, take: parseInt(limit),
      orderBy: { createdAt: 'desc' },
      include: { _count: { select: { deals: true, redemptions: true } } }
    }),
    prisma.merchant.count({ where })
  ]);

  res.json({ merchants, total, pages: Math.ceil(total / parseInt(limit)) });
});

router.get('/merchants/pending', async (req, res) => {
  const merchants = await prisma.merchant.findMany({
    where: { status: 'PENDING' },
    orderBy: { createdAt: 'asc' }
  });
  res.json(merchants);
});

router.patch('/merchants/:id/approve', async (req, res) => {
  const merchant = await prisma.merchant.update({
    where: { id: req.params.id },
    data: { status: 'ACTIVE' }
  });
  sendMerchantApprovalEmail(merchant).catch(console.error);
  res.json(merchant);
});

router.patch('/merchants/:id/reject', async (req, res) => {
  const merchant = await prisma.merchant.update({
    where: { id: req.params.id },
    data: { status: 'REJECTED' }
  });
  res.json(merchant);
});

router.patch('/merchants/:id/suspend', async (req, res) => {
  const merchant = await prisma.merchant.update({
    where: { id: req.params.id },
    data: { status: 'SUSPENDED' }
  });
  res.json(merchant);
});

router.get('/deals', async (req, res) => {
  const { page = 1, limit = 20 } = req.query;
  const skip = (parseInt(page) - 1) * parseInt(limit);

  const [deals, total] = await Promise.all([
    prisma.deal.findMany({
      skip, take: parseInt(limit),
      orderBy: { createdAt: 'desc' },
      include: {
        merchant: { select: { businessName: true, status: true } },
        _count: { select: { redemptions: true } }
      }
    }),
    prisma.deal.count()
  ]);

  res.json({ deals, total, pages: Math.ceil(total / parseInt(limit)) });
});

router.patch('/deals/:id/flag', async (req, res) => {
  const { flagged } = req.body;
  const deal = await prisma.deal.update({
    where: { id: req.params.id },
    data: { isFlagged: flagged !== false }
  });
  res.json(deal);
});

router.patch('/deals/:id/feature', async (req, res) => {
  const { featured } = req.body;
  const deal = await prisma.deal.update({
    where: { id: req.params.id },
    data: { isFeatured: featured !== false }
  });
  res.json(deal);
});

router.get('/fraud-log', async (req, res) => {
  const logs = await prisma.fraudLog.findMany({
    orderBy: { createdAt: 'desc' },
    take: 100
  });
  res.json(logs);
});

router.get('/revenue', async (req, res) => {
  // Monthly revenue trend (estimated from subscription counts)
  const months = [];
  for (let i = 5; i >= 0; i--) {
    const date = new Date();
    date.setMonth(date.getMonth() - i, 1);
    date.setHours(0, 0, 0, 0);
    const nextMonth = new Date(date);
    nextMonth.setMonth(nextMonth.getMonth() + 1);

    const subs = await prisma.user.count({
      where: {
        subscriptionStatus: { in: ['ACTIVE', 'TRIALING'] },
        createdAt: { lte: nextMonth }
      }
    });

    months.push({
      month: date.toLocaleString('default', { month: 'short' }),
      mrr: (subs * 9.99).toFixed(2)
    });
  }
  res.json(months);
});

router.post('/push-notification', async (req, res) => {
  const { title, body, segment } = req.body;

  const where = segment === 'active'
    ? { subscriptionStatus: 'ACTIVE' }
    : { role: 'SUBSCRIBER' };

  const users = await prisma.user.findMany({ where, select: { id: true } });

  await prisma.notification.createMany({
    data: users.map((u) => ({
      userId: u.id,
      type: 'GENERAL',
      title,
      body
    }))
  });

  res.json({ sent: users.length });
});

module.exports = router;
