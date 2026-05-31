const express = require('express');
const { authenticate, requireQRAccess } = require('../middleware/auth.middleware');
const { requireRole } = require('../middleware/role.middleware');
const { qrLimiter } = require('../middleware/rateLimit.middleware');
const { generateQRToken, validateQRToken, getTokenStatus } = require('../services/qr.service');

const router = express.Router();

router.post('/generate', authenticate, requireQRAccess, qrLimiter, async (req, res) => {
  try {
    const { dealId, deviceFingerprint, lat, lng } = req.body;
    if (!dealId || !deviceFingerprint) {
      return res.status(400).json({ error: 'dealId and deviceFingerprint required' });
    }

    const sessionId = req.headers['x-session-id'] || req.user.id;

    const result = await generateQRToken({
      userId: req.user.id,
      dealId,
      deviceFingerprint,
      sessionId,
      userLat: lat ? parseFloat(lat) : null,
      userLng: lng ? parseFloat(lng) : null
    });

    res.json(result);
  } catch (err) {
    if (err.code === 'LIMIT_REACHED') {
      return res.status(429).json({ error: err.message, code: 'LIMIT_REACHED' });
    }
    console.error(err);
    res.status(400).json({ error: err.message || 'Failed to generate QR code' });
  }
});

// Merchant-facing: validate a subscriber's QR
router.post('/validate', authenticate, async (req, res) => {
  try {
    const { tokenData, merchantId } = req.body;
    if (!tokenData) return res.status(400).json({ error: 'tokenData required' });

    // Merchant must provide their merchantId or we look it up
    const result = await validateQRToken({
      tokenData,
      merchantId: merchantId || req.body.merchantId,
      merchantUserId: req.user.id
    });

    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Validation failed' });
  }
});

router.get('/status/:tokenId', authenticate, async (req, res) => {
  const status = await getTokenStatus(req.params.tokenId, req.user.id);
  if (!status) return res.status(404).json({ error: 'Token not found' });
  res.json(status);
});

module.exports = router;
