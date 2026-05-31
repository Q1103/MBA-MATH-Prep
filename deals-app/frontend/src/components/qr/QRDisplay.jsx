import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { QRCodeSVG } from 'qrcode.react';
import api from '../../lib/api';
import { getDeviceFingerprint } from '../../lib/fingerprint';
import useAuthStore from '../../store/authStore';

const QR_DURATION = 90;

export default function QRDisplay({ dealId, dealHeadline, merchantName, onClose }) {
  const { user } = useAuthStore();
  const [state, setState] = useState('idle'); // idle | loading | active | expired | redeemed | error
  const [qrData, setQrData] = useState(null);
  const [timeLeft, setTimeLeft] = useState(QR_DURATION);
  const [error, setError] = useState(null);
  const [geoWarning, setGeoWarning] = useState(null);

  const generateQR = useCallback(async () => {
    setState('loading');
    setError(null);
    try {
      const fingerprint = await getDeviceFingerprint();
      let lat = null, lng = null;

      try {
        const pos = await new Promise((resolve, reject) =>
          navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 3000 })
        );
        lat = pos.coords.latitude;
        lng = pos.coords.longitude;
      } catch { /* location denied — continue anyway */ }

      const { data } = await api.post('/qr/generate', {
        dealId, deviceFingerprint: fingerprint, lat, lng
      });

      setQrData(data);
      setGeoWarning(data.geoWarning);
      setTimeLeft(QR_DURATION);
      setState('active');
    } catch (err) {
      const msg = err.response?.data?.error || 'Failed to generate QR code';
      const code = err.response?.data?.code;
      setError({ message: msg, code });
      setState('error');
    }
  }, [dealId]);

  // Auto-generate on mount
  useEffect(() => { generateQR(); }, [generateQR]);

  // 90-second countdown
  useEffect(() => {
    if (state !== 'active') return;

    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setState('expired');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [state]);

  // Poll for redemption status
  useEffect(() => {
    if (state !== 'active' || !qrData?.tokenId) return;

    const poll = setInterval(async () => {
      try {
        const { data } = await api.get(`/qr/status/${qrData.tokenId}`);
        if (data.status === 'REDEEMED') {
          setState('redeemed');
          clearInterval(poll);
        }
      } catch { /* ignore */ }
    }, 2000);

    return () => clearInterval(poll);
  }, [state, qrData]);

  const progress = (timeLeft / QR_DURATION) * 100;
  const circumference = 2 * Math.PI * 52;
  const strokeDashoffset = circumference - (progress / 100) * circumference;
  const isUrgent = timeLeft <= 20;

  return (
    <motion.div
      initial={{ opacity: 0, y: '100%' }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: '100%' }}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      className="fixed inset-0 bg-secondary z-50 flex flex-col"
    >
      {/* Header */}
      <div className="flex items-center justify-between p-4 pt-safe">
        <button onClick={onClose} className="text-white/70 p-2">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
        <div className="text-center flex-1">
          <p className="text-white/70 text-xs font-semibold uppercase tracking-widest">Member Deal</p>
        </div>
        <div className="w-9" />
      </div>

      <div className="flex-1 flex flex-col items-center justify-center px-6 gap-6">

        {/* Deal info */}
        <div className="text-center">
          <h2 className="font-display font-black text-white text-2xl leading-tight">{dealHeadline}</h2>
          <p className="text-white/60 mt-1">{merchantName}</p>
        </div>

        {/* QR Area */}
        <AnimatePresence mode="wait">
          {state === 'loading' && (
            <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="w-72 h-72 bg-white/10 rounded-3xl flex items-center justify-center">
              <div className="w-12 h-12 border-3 border-white/30 border-t-white rounded-full animate-spin" />
            </motion.div>
          )}

          {state === 'active' && qrData && (
            <motion.div key="active" initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
              className="relative">
              {/* QR Code with shimmer overlay */}
              <div className="relative w-72 h-72 bg-white rounded-3xl p-6 overflow-hidden shadow-2xl">
                <QRCodeSVG
                  value={JSON.stringify({ t: qrData.tokenId, _display: true })}
                  size={240}
                  level="H"
                  fgColor="#1A1A2E"
                  bgColor="transparent"
                />
                {/* Animated shimmer — makes screenshots look different from live */}
                <motion.div
                  className="absolute inset-0 shimmer opacity-40 pointer-events-none"
                  animate={{ x: ['-100%', '200%'] }}
                  transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
                />
              </div>

              {/* Timer ring */}
              <div className="mt-6 flex flex-col items-center gap-2">
                <div className="relative w-28 h-28">
                  <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
                    <circle cx="60" cy="60" r="52" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="8" />
                    <motion.circle
                      cx="60" cy="60" r="52"
                      fill="none"
                      stroke={isUrgent ? '#EF4444' : '#FF4D00'}
                      strokeWidth="8"
                      strokeLinecap="round"
                      strokeDasharray={circumference}
                      strokeDashoffset={strokeDashoffset}
                      transition={{ duration: 0.5 }}
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className={`font-mono font-bold text-3xl ${isUrgent ? 'text-error' : 'text-white'}`}>
                      {String(Math.floor(timeLeft / 60)).padStart(2, '0')}:{String(timeLeft % 60).padStart(2, '0')}
                    </span>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {state === 'expired' && (
            <motion.div key="expired" initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
              className="text-center">
              <div className="w-24 h-24 bg-error/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-12 h-12 text-error" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
                </svg>
              </div>
              <p className="text-white font-bold text-xl">Code Expired</p>
              <p className="text-white/60 mt-1">The 90-second window has passed</p>
            </motion.div>
          )}

          {state === 'redeemed' && (
            <motion.div key="redeemed" initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 200 }}
              className="text-center">
              <motion.div
                className="w-28 h-28 bg-success/20 rounded-full flex items-center justify-center mx-auto mb-4"
                animate={{ scale: [1, 1.1, 1] }}
                transition={{ duration: 0.4 }}
              >
                <svg className="w-14 h-14 text-success" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </motion.div>
              <p className="text-success font-display font-black text-2xl">Redeemed!</p>
              <p className="text-white/60 mt-1">Enjoy your meal! 🎉</p>
            </motion.div>
          )}

          {state === 'error' && (
            <motion.div key="error" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center px-4">
              <div className="w-20 h-20 bg-error/20 rounded-full flex items-center justify-center mx-auto mb-3">
                <svg className="w-10 h-10 text-error" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </div>
              <p className="text-white font-bold">{error?.message}</p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Geo warning */}
        {geoWarning && (
          <div className="bg-accent/20 border border-accent/40 rounded-xl px-4 py-2 text-center max-w-xs">
            <p className="text-accent text-xs font-medium">⚠️ {geoWarning}</p>
          </div>
        )}

        {/* Bottom info */}
        {state === 'active' && (
          <div className="text-center">
            <p className="text-white font-semibold">{user?.firstName} {user?.lastName?.[0]}. · DEALS Member</p>
            <p className="text-white/50 text-sm mt-1">Show this to your server</p>
          </div>
        )}

        {/* CTA buttons */}
        <div className="w-full max-w-xs">
          {(state === 'expired' || state === 'error') && (
            <button onClick={generateQR} className="btn-primary w-full">
              Generate New Code
            </button>
          )}
          {state === 'redeemed' && (
            <button onClick={onClose} className="btn-primary w-full">
              Done
            </button>
          )}
        </div>
      </div>
    </motion.div>
  );
}
