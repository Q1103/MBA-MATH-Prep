import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { BrowserQRCodeReader } from '@zxing/library';
import api from '../../lib/api';

export default function QRScanner({ merchantId, onResult }) {
  const videoRef = useRef(null);
  const readerRef = useRef(null);
  const [scanning, setScanning] = useState(true);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    const reader = new BrowserQRCodeReader();
    readerRef.current = reader;

    reader.decodeFromVideoDevice(null, videoRef.current, async (res, err) => {
      if (!res || !scanning) return;

      setScanning(false);
      try {
        const { data } = await api.post('/qr/validate', {
          tokenData: res.getText(),
          merchantId
        });
        setResult(data);
        onResult?.(data);
      } catch (e) {
        setResult({ valid: false, reason: e.response?.data?.error || 'Validation failed' });
      }
    }).catch((e) => setError('Camera access denied. Enable camera permissions.'));

    return () => reader.reset();
  }, [merchantId, scanning]);

  const reset = () => {
    setResult(null);
    setError(null);
    setScanning(true);
  };

  return (
    <div className="flex flex-col h-full bg-black">
      {/* Camera viewfinder */}
      <div className="flex-1 relative overflow-hidden">
        <video ref={videoRef} className="w-full h-full object-cover" />

        {/* Scan frame overlay */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="relative w-64 h-64">
            {/* Corner indicators */}
            {['tl', 'tr', 'bl', 'br'].map((corner) => (
              <div key={corner} className={`absolute w-8 h-8 border-4 border-primary
                ${corner === 'tl' ? 'top-0 left-0 border-r-0 border-b-0' : ''}
                ${corner === 'tr' ? 'top-0 right-0 border-l-0 border-b-0' : ''}
                ${corner === 'bl' ? 'bottom-0 left-0 border-r-0 border-t-0' : ''}
                ${corner === 'br' ? 'bottom-0 right-0 border-l-0 border-t-0' : ''}
              `} />
            ))}
            {/* Scanning line */}
            {scanning && (
              <motion.div
                className="absolute left-0 right-0 h-0.5 bg-primary shadow-lg"
                animate={{ y: [0, 256, 0] }}
                transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
              />
            )}
          </div>
        </div>

        {error && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/80">
            <div className="text-center p-6">
              <p className="text-white font-bold text-lg">{error}</p>
            </div>
          </div>
        )}
      </div>

      {/* Result overlay */}
      <AnimatePresence>
        {result && (
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            className={`absolute bottom-0 left-0 right-0 p-6 rounded-t-3xl ${result.valid ? 'bg-success' : 'bg-error'}`}
          >
            <div className="text-center text-white">
              <p className="text-5xl mb-3">{result.valid ? '✅' : '❌'}</p>
              {result.valid ? (
                <>
                  <p className="font-display font-black text-2xl">VALID</p>
                  <p className="text-white/80 mt-1">{result.subscriberName}</p>
                  <p className="font-semibold mt-1">{result.dealHeadline}</p>
                  <p className="text-white/80 text-sm mt-1">Est. savings: ${result.estimatedSavings}</p>
                </>
              ) : (
                <>
                  <p className="font-display font-black text-2xl">INVALID</p>
                  <p className="text-white/80 mt-1">{result.reason}</p>
                </>
              )}
              <button onClick={reset} className="mt-4 bg-white/20 text-white font-bold px-8 py-3 rounded-full">
                Scan Next
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Instructions */}
      {!result && (
        <div className="p-4 text-center">
          <p className="text-white/70 text-sm">Point camera at subscriber's QR code</p>
        </div>
      )}
    </div>
  );
}
