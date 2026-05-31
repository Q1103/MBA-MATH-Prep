import { useState } from 'react';
import Header from '../../components/layout/Header';
import QRScanner from '../../components/qr/QRScanner';
import useAuthStore from '../../store/authStore';

export default function Scanner() {
  const [merchantId, setMerchantId] = useState('');
  const [scanning, setScanning] = useState(false);

  return (
    <div className="min-h-screen bg-secondary flex flex-col">
      <div className="bg-secondary text-white px-4 pt-12 pb-6">
        <h1 className="font-display font-black text-3xl">QR Scanner</h1>
        <p className="text-white/60 mt-1">Validate subscriber codes</p>
      </div>

      {!scanning ? (
        <div className="flex-1 bg-surface rounded-t-3xl p-6 space-y-4">
          <div>
            <label className="text-secondary font-semibold text-sm">Merchant ID</label>
            <input
              value={merchantId}
              onChange={(e) => setMerchantId(e.target.value)}
              className="input mt-1"
              placeholder="Your merchant ID"
            />
          </div>
          <button
            onClick={() => setScanning(true)}
            disabled={!merchantId}
            className="btn-primary w-full text-lg py-5"
          >
            📷 Open Scanner
          </button>
          <p className="text-text-muted text-xs text-center">
            Camera access required. Subscriber's code expires after 90 seconds.
          </p>
        </div>
      ) : (
        <div className="flex-1">
          <QRScanner merchantId={merchantId} />
        </div>
      )}
    </div>
  );
}
