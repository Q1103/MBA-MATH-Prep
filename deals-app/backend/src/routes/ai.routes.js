const express = require('express');
const { authenticate, requireSubscription } = require('../middleware/auth.middleware');
const { aiLimiter } = require('../middleware/rateLimit.middleware');
const { chatWithAI } = require('../services/ai.service');
const { PrismaClient } = require('@prisma/client');

const router = express.Router();
const prisma = new PrismaClient();

router.post('/chat', authenticate, requireSubscription, aiLimiter, async (req, res) => {
  try {
    const { message, conversationId } = req.body;
    if (!message) return res.status(400).json({ error: 'message required' });

    const result = await chatWithAI({ userId: req.user.id, message, conversationId });
    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'AI service unavailable', message: "I'm having trouble right now. Check out our Trending Deals for inspiration!" });
  }
});

router.get('/conversation/:id', authenticate, async (req, res) => {
  const conversation = await prisma.aIConversation.findFirst({
    where: { id: req.params.id, userId: req.user.id }
  });
  if (!conversation) return res.status(404).json({ error: 'Conversation not found' });
  res.json(conversation);
});

router.get('/conversations', authenticate, async (req, res) => {
  const conversations = await prisma.aIConversation.findMany({
    where: { userId: req.user.id },
    orderBy: { updatedAt: 'desc' },
    take: 10,
    select: { id: true, updatedAt: true, messages: true }
  });
  res.json(conversations);
});

module.exports = router;
