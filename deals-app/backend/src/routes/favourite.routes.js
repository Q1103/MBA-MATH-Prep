const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { authenticate, requireSubscription } = require('../middleware/auth.middleware');

const router = express.Router();
const prisma = new PrismaClient();

router.get('/', authenticate, async (req, res) => {
  const favourites = await prisma.favourite.findMany({
    where: { userId: req.user.id },
    include: {
      deal: {
        include: {
          merchant: { select: { businessName: true, logoUrl: true, category: true, lat: true, lng: true } }
        }
      },
      collection: { select: { id: true, name: true } }
    },
    orderBy: { createdAt: 'desc' }
  });
  res.json(favourites);
});

router.post('/', authenticate, async (req, res) => {
  const { dealId, collectionId } = req.body;
  if (!dealId) return res.status(400).json({ error: 'dealId required' });

  try {
    const fav = await prisma.favourite.create({
      data: { userId: req.user.id, dealId, collectionId: collectionId || null }
    });
    res.status(201).json(fav);
  } catch (err) {
    if (err.code === 'P2002') return res.status(409).json({ error: 'Already favourited' });
    throw err;
  }
});

router.delete('/:dealId', authenticate, async (req, res) => {
  await prisma.favourite.deleteMany({
    where: { userId: req.user.id, dealId: req.params.dealId }
  });
  res.json({ success: true });
});

module.exports = router;
