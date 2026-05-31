const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { authenticate } = require('../middleware/auth.middleware');

const router = express.Router();
const prisma = new PrismaClient();

router.get('/me', authenticate, async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user.id },
    select: {
      id: true, email: true, firstName: true, lastName: true, phone: true,
      phoneVerified: true, postalCode: true, role: true, subscriptionStatus: true,
      subscriptionPlan: true, subscriptionEnds: true, onboardingComplete: true,
      neighbourhoods: true, interests: true, createdAt: true
    }
  });
  res.json(user);
});

router.patch('/me', authenticate, async (req, res) => {
  const { firstName, lastName, phone, postalCode, neighbourhoods, interests, onboardingComplete, fcmToken } = req.body;
  const updated = await prisma.user.update({
    where: { id: req.user.id },
    data: {
      ...(firstName && { firstName }),
      ...(lastName && { lastName }),
      ...(phone !== undefined && { phone }),
      ...(postalCode && { postalCode }),
      ...(neighbourhoods && { neighbourhoods }),
      ...(interests && { interests }),
      ...(onboardingComplete !== undefined && { onboardingComplete }),
      ...(fcmToken && { fcmToken })
    },
    select: {
      id: true, email: true, firstName: true, lastName: true, phone: true,
      postalCode: true, subscriptionStatus: true, onboardingComplete: true,
      neighbourhoods: true, interests: true
    }
  });
  res.json(updated);
});

router.get('/savings', authenticate, async (req, res) => {
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);

  const allRedemptions = await prisma.redemption.findMany({
    where: { userId: req.user.id },
    include: { deal: { select: { estimatedSavings: true, headline: true } }, merchant: { select: { businessName: true } } },
    orderBy: { createdAt: 'desc' }
  });

  const monthlyRedemptions = allRedemptions.filter((r) => r.createdAt >= monthStart);
  const totalSavedAll = allRedemptions.reduce((sum, r) => sum + (r.deal.estimatedSavings || 0), 0);
  const totalSavedMonth = monthlyRedemptions.reduce((sum, r) => sum + (r.deal.estimatedSavings || 0), 0);

  // Monthly breakdown for last 6 months
  const sixMonths = [];
  for (let i = 5; i >= 0; i--) {
    const start = new Date();
    start.setMonth(start.getMonth() - i, 1);
    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setMonth(end.getMonth() + 1);

    const monthSavings = allRedemptions
      .filter((r) => r.createdAt >= start && r.createdAt < end)
      .reduce((sum, r) => sum + (r.deal.estimatedSavings || 0), 0);

    sixMonths.push({
      month: start.toLocaleString('default', { month: 'short' }),
      savings: Math.round(monthSavings * 100) / 100
    });
  }

  const subscriptionCost = 9.99;
  const monthsActive = Math.max(1, Math.ceil((Date.now() - new Date(req.user.createdAt || Date.now()).getTime()) / (30 * 24 * 60 * 60 * 1000)));
  const totalSubscriptionCost = subscriptionCost * monthsActive;
  const roi = totalSavedAll > 0 ? (totalSavedAll / totalSubscriptionCost).toFixed(1) : '0';

  res.json({
    totalSavedMonth: Math.round(totalSavedMonth * 100) / 100,
    totalSavedAll: Math.round(totalSavedAll * 100) / 100,
    dealsRedeemedMonth: monthlyRedemptions.length,
    dealsRedeemedAll: allRedemptions.length,
    roi,
    monthlyBreakdown: sixMonths,
    recentRedemptions: allRedemptions.slice(0, 20).map((r) => ({
      id: r.id,
      merchantName: r.merchant.businessName,
      dealHeadline: r.deal.headline,
      savings: r.deal.estimatedSavings,
      date: r.createdAt
    }))
  });
});

router.get('/redemptions', authenticate, async (req, res) => {
  const redemptions = await prisma.redemption.findMany({
    where: { userId: req.user.id },
    include: {
      deal: { select: { headline: true, estimatedSavings: true } },
      merchant: { select: { businessName: true, logoUrl: true } }
    },
    orderBy: { createdAt: 'desc' },
    take: 50
  });
  res.json(redemptions);
});

router.get('/notifications', authenticate, async (req, res) => {
  const notifications = await prisma.notification.findMany({
    where: { userId: req.user.id },
    orderBy: { createdAt: 'desc' },
    take: 30
  });
  res.json(notifications);
});

router.patch('/notifications/:id/read', authenticate, async (req, res) => {
  await prisma.notification.updateMany({
    where: { id: req.params.id, userId: req.user.id },
    data: { read: true }
  });
  res.json({ success: true });
});

router.patch('/notifications/read-all', authenticate, async (req, res) => {
  await prisma.notification.updateMany({
    where: { userId: req.user.id, read: false },
    data: { read: true }
  });
  res.json({ success: true });
});

router.post('/device-fingerprint', authenticate, async (req, res) => {
  const { fingerprint, userAgent } = req.body;
  if (!fingerprint) return res.status(400).json({ error: 'fingerprint required' });

  await prisma.deviceFingerprint.upsert({
    where: { userId_fingerprint: undefined },
    create: { userId: req.user.id, fingerprint, userAgent, lastSeen: new Date() },
    update: { lastSeen: new Date(), userAgent }
  }).catch(() => prisma.deviceFingerprint.create({ data: { userId: req.user.id, fingerprint, userAgent } }));

  res.json({ success: true });
});

module.exports = router;
