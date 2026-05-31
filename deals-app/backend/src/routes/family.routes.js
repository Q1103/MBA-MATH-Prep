const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { authenticate } = require('../middleware/auth.middleware');

const router = express.Router();
const prisma = new PrismaClient();

router.get('/', authenticate, async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user.id },
    include: {
      ownedFamilyPlan: { include: { members: { select: { id: true, firstName: true, lastName: true, email: true, subscriptionStatus: true } } } },
      familyPlan: { include: { owner: { select: { firstName: true, lastName: true, email: true } } } }
    }
  });

  if (user.ownedFamilyPlan) {
    return res.json({ role: 'owner', plan: user.ownedFamilyPlan });
  }
  if (user.familyPlan) {
    return res.json({ role: 'member', plan: user.familyPlan });
  }
  res.json({ role: null, plan: null });
});

router.post('/invite', authenticate, async (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ error: 'email required' });

  const user = await prisma.user.findUnique({
    where: { id: req.user.id },
    include: { ownedFamilyPlan: { include: { members: true } } }
  });

  if (!['FAMILY_MONTHLY', 'FAMILY_ANNUAL'].includes(user.subscriptionPlan)) {
    return res.status(403).json({ error: 'Family plan required' });
  }

  let familyPlan = user.ownedFamilyPlan;
  if (!familyPlan) {
    familyPlan = await prisma.familyPlan.create({ data: { ownerId: user.id } });
  }

  if (familyPlan.members && familyPlan.members.length >= 2) {
    return res.status(400).json({ error: 'Family plan is full (max 2 additional members)' });
  }

  const invitee = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  if (!invitee) return res.status(404).json({ error: 'User not found. They must register first.' });

  await prisma.user.update({
    where: { id: invitee.id },
    data: { familyPlanId: familyPlan.id, subscriptionStatus: 'ACTIVE', subscriptionPlan: user.subscriptionPlan }
  });

  res.json({ success: true, message: `${invitee.firstName} has been added to your family plan.` });
});

router.delete('/member/:userId', authenticate, async (req, res) => {
  const familyPlan = await prisma.familyPlan.findUnique({ where: { ownerId: req.user.id } });
  if (!familyPlan) return res.status(404).json({ error: 'No family plan found' });

  await prisma.user.update({
    where: { id: req.params.userId, familyPlanId: familyPlan.id },
    data: { familyPlanId: null, subscriptionStatus: 'INACTIVE', subscriptionPlan: null }
  });

  res.json({ success: true });
});

module.exports = router;
