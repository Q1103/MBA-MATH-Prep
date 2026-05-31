const jwt = require('jsonwebtoken');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: {
        id: true, email: true, firstName: true, lastName: true,
        role: true, subscriptionStatus: true, subscriptionPlan: true,
        subscriptionEnds: true, onboardingComplete: true
      }
    });

    if (!user) return res.status(401).json({ error: 'User not found' });

    req.user = user;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token expired', code: 'TOKEN_EXPIRED' });
    }
    return res.status(401).json({ error: 'Invalid token' });
  }
};

const requireSubscription = (req, res, next) => {
  const { subscriptionStatus } = req.user;
  if (!['ACTIVE', 'TRIALING', 'GRACE'].includes(subscriptionStatus)) {
    return res.status(403).json({
      error: 'Active subscription required',
      code: 'SUBSCRIPTION_REQUIRED',
      subscriptionStatus
    });
  }
  next();
};

const requireQRAccess = (req, res, next) => {
  const { subscriptionStatus } = req.user;
  if (!['ACTIVE', 'TRIALING'].includes(subscriptionStatus)) {
    return res.status(403).json({
      error: 'Active subscription required for QR access',
      code: 'QR_ACCESS_DENIED',
      subscriptionStatus
    });
  }
  next();
};

module.exports = { authenticate, requireSubscription, requireQRAccess };
