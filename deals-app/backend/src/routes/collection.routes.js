const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { authenticate } = require('../middleware/auth.middleware');
const { v4: uuidv4 } = require('uuid');

const router = express.Router();
const prisma = new PrismaClient();

router.get('/', authenticate, async (req, res) => {
  const collections = await prisma.collection.findMany({
    where: { userId: req.user.id },
    include: { favourites: { include: { deal: { select: { headline: true, merchant: { select: { businessName: true, logoUrl: true } } } } } } },
    orderBy: { createdAt: 'desc' }
  });
  res.json(collections);
});

router.post('/', authenticate, async (req, res) => {
  const { name, isPublic } = req.body;
  if (!name) return res.status(400).json({ error: 'name required' });

  const collection = await prisma.collection.create({
    data: {
      userId: req.user.id,
      name,
      isPublic: isPublic || false,
      shareSlug: isPublic ? uuidv4().substring(0, 8) : null
    }
  });
  res.status(201).json(collection);
});

router.patch('/:id', authenticate, async (req, res) => {
  const { name, isPublic } = req.body;
  const collection = await prisma.collection.findFirst({ where: { id: req.params.id, userId: req.user.id } });
  if (!collection) return res.status(404).json({ error: 'Collection not found' });

  const updated = await prisma.collection.update({
    where: { id: req.params.id },
    data: {
      ...(name && { name }),
      ...(isPublic !== undefined && {
        isPublic,
        shareSlug: isPublic && !collection.shareSlug ? uuidv4().substring(0, 8) : collection.shareSlug
      })
    }
  });
  res.json(updated);
});

router.delete('/:id', authenticate, async (req, res) => {
  const collection = await prisma.collection.findFirst({ where: { id: req.params.id, userId: req.user.id } });
  if (!collection) return res.status(404).json({ error: 'Collection not found' });

  await prisma.collection.delete({ where: { id: req.params.id } });
  res.json({ success: true });
});

router.get('/share/:slug', async (req, res) => {
  const collection = await prisma.collection.findUnique({
    where: { shareSlug: req.params.slug },
    include: {
      favourites: {
        include: { deal: { include: { merchant: { select: { businessName: true, logoUrl: true, category: true } } } } }
      },
      user: { select: { firstName: true } }
    }
  });
  if (!collection || !collection.isPublic) return res.status(404).json({ error: 'Collection not found' });
  res.json(collection);
});

module.exports = router;
