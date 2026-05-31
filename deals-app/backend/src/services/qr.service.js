const { PrismaClient } = require('@prisma/client');
const { v4: uuidv4 } = require('uuid');
const QRCode = require('qrcode');
const crypto = require('crypto');

const prisma = new PrismaClient();
const GEO_WARN_RADIUS_KM = 2;

function haversineDistance(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

async function generateQRToken({ userId, dealId, deviceFingerprint, sessionId, userLat, userLng }) {
  // Invalidate any existing PENDING tokens for this user
  await prisma.qRToken.updateMany({
    where: { userId, status: 'PENDING' },
    data: { status: 'INVALIDATED' }
  });

  const deal = await prisma.deal.findUnique({
    where: { id: dealId },
    include: { merchant: true }
  });

  if (!deal || !deal.isActive) throw new Error('Deal not found or inactive');
  if (deal.isFlagged) throw new Error('Deal is temporarily unavailable');

  // Check redemption limit for this month
  if (deal.redemptionLimit) {
    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);

    const redemptionCount = await prisma.redemption.count({
      where: { userId, dealId, createdAt: { gte: monthStart } }
    });

    if (redemptionCount >= deal.redemptionLimit) {
      throw Object.assign(new Error('Monthly redemption limit reached'), { code: 'LIMIT_REACHED' });
    }
  }

  // Geofence soft check
  let geoWarning = null;
  if (userLat && userLng && deal.merchant.lat && deal.merchant.lng) {
    const dist = haversineDistance(userLat, userLng, deal.merchant.lat, deal.merchant.lng);
    if (dist > GEO_WARN_RADIUS_KM) {
      geoWarning = `You appear to be ${dist.toFixed(1)}km from ${deal.merchant.businessName}`;
      await prisma.fraudLog.create({
        data: {
          userId,
          dealId,
          merchantId: deal.merchantId,
          type: 'GEO_ANOMALY',
          details: { userLat, userLng, merchantLat: deal.merchant.lat, merchantLng: deal.merchant.lng, distance: dist }
        }
      });
    }
  }

  const tokenId = uuidv4();
  const expiresAt = new Date(Date.now() + 90 * 1000);

  const qrToken = await prisma.qRToken.create({
    data: {
      id: tokenId,
      userId,
      dealId,
      merchantId: deal.merchantId,
      deviceFingerprint,
      sessionId,
      status: 'PENDING',
      expiresAt
    }
  });

  // Create a signed payload — never expose raw tokenId as the QR data
  const payload = crypto
    .createHmac('sha256', process.env.JWT_SECRET)
    .update(`${tokenId}:${userId}:${dealId}`)
    .digest('hex')
    .substring(0, 16);

  const qrData = JSON.stringify({ t: tokenId, v: payload });

  const qrDataURL = await QRCode.toDataURL(qrData, {
    errorCorrectionLevel: 'H',
    margin: 2,
    color: { dark: '#1A1A2E', light: '#FFFFFF' },
    width: 300
  });

  return {
    tokenId: qrToken.id,
    qrDataURL,
    expiresAt,
    geoWarning,
    deal: {
      headline: deal.headline,
      merchantName: deal.merchant.businessName,
      merchantArea: deal.merchant.postalCode
    }
  };
}

async function validateQRToken({ tokenData, merchantId, merchantUserId }) {
  let parsed;
  try {
    parsed = JSON.parse(tokenData);
  } catch {
    return { valid: false, reason: 'Invalid QR code format' };
  }

  const { t: tokenId, v: verificationHash } = parsed;

  const token = await prisma.qRToken.findUnique({
    where: { id: tokenId },
    include: {
      user: { select: { firstName: true, lastName: true, subscriptionStatus: true } },
      deal: { select: { headline: true, estimatedSavings: true } }
    }
  });

  if (!token) return { valid: false, reason: 'QR code not found' };
  if (token.merchantId !== merchantId) return { valid: false, reason: 'QR code not valid for this merchant' };
  if (token.status === 'REDEEMED') return { valid: false, reason: 'QR code already used' };
  if (token.status === 'EXPIRED' || token.status === 'INVALIDATED') return { valid: false, reason: 'QR code expired or invalidated' };
  if (token.status !== 'PENDING') return { valid: false, reason: 'QR code not in valid state' };
  if (new Date() > token.expiresAt) {
    await prisma.qRToken.update({ where: { id: tokenId }, data: { status: 'EXPIRED' } });
    return { valid: false, reason: 'QR code has expired (90 second window)' };
  }

  // Verify HMAC
  const expectedHash = crypto
    .createHmac('sha256', process.env.JWT_SECRET)
    .update(`${tokenId}:${token.userId}:${token.dealId}`)
    .digest('hex')
    .substring(0, 16);

  if (verificationHash !== expectedHash) {
    await prisma.fraudLog.create({
      data: {
        userId: token.userId,
        dealId: token.dealId,
        merchantId,
        type: 'HASH_MISMATCH',
        details: { tokenId }
      }
    });
    return { valid: false, reason: 'QR code signature invalid' };
  }

  if (!['ACTIVE', 'TRIALING'].includes(token.user.subscriptionStatus)) {
    return { valid: false, reason: 'Subscriber account is not active' };
  }

  // Redeem it
  const redemption = await prisma.$transaction(async (tx) => {
    await tx.qRToken.update({ where: { id: tokenId }, data: { status: 'REDEEMED', redeemedAt: new Date() } });
    return tx.redemption.create({
      data: {
        userId: token.userId,
        dealId: token.dealId,
        merchantId,
        qrTokenId: tokenId
      }
    });
  });

  return {
    valid: true,
    subscriberName: `${token.user.firstName} ${token.user.lastName[0]}.`,
    dealHeadline: token.deal.headline,
    estimatedSavings: token.deal.estimatedSavings,
    redemptionId: redemption.id
  };
}

async function getTokenStatus(tokenId, userId) {
  const token = await prisma.qRToken.findFirst({
    where: { id: tokenId, userId }
  });
  if (!token) return null;
  return {
    status: token.status,
    expiresAt: token.expiresAt,
    isExpired: new Date() > token.expiresAt
  };
}

module.exports = { generateQRToken, validateQRToken, getTokenStatus };
