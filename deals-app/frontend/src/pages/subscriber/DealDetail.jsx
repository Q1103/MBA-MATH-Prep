import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import Header from '../../components/layout/Header';
import QRDisplay from '../../components/qr/QRDisplay';
import api from '../../lib/api';
import useAuthStore from '../../store/authStore';
import toast from 'react-hot-toast';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function DealDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, canAccessQR } = useAuthStore();
  const [deal, setDeal] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showQR, setShowQR] = useState(false);
  const [termsExpanded, setTermsExpanded] = useState(false);
  const [imageIdx, setImageIdx] = useState(0);

  useEffect(() => {
    api.get(`/deals/${id}`)
      .then(({ data }) => setDeal(data))
      .catch(() => navigate('/discover'))
      .finally(() => setLoading(false));
  }, [id, navigate]);

  if (loading) return (
    <div className="page-container">
      <Header showBack />
      <div className="animate-pulse p-4">
        <div className="h-64 bg-gray-200 rounded-card mb-4" />
        <div className="h-6 bg-gray-200 rounded w-3/4 mb-2" />
        <div className="h-4 bg-gray-200 rounded w-1/2" />
      </div>
    </div>
  );

  if (!deal) return null;

  const { merchant } = deal;
  const allPhotos = [merchant?.logoUrl, ...(merchant?.photos || [])].filter(Boolean);
  const canRedeem = canAccessQR() && (!deal.redemptionLimit || deal.userRedemptionCount < deal.redemptionLimit);
  const today = new Date().getDay();
  const todayHours = merchant?.hours?.[['sun','mon','tue','wed','thu','fri','sat'][today]];

  return (
    <div className="page-container bg-white">
      <Header showBack title="" />

      {/* Photo carousel */}
      <div className="relative h-64 bg-secondary overflow-hidden">
        {allPhotos.length > 0 ? (
          <>
            <img src={allPhotos[imageIdx]} alt={merchant?.businessName} className="w-full h-full object-cover" />
            {allPhotos.length > 1 && (
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5">
                {allPhotos.map((_, i) => (
                  <button key={i} onClick={() => setImageIdx(i)}
                    className={`w-1.5 h-1.5 rounded-full transition-all ${i === imageIdx ? 'bg-white w-4' : 'bg-white/50'}`}
                  />
                ))}
              </div>
            )}
          </>
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <span className="font-display font-black text-white/20 text-8xl">{merchant?.businessName?.[0]}</span>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent" />
      </div>

      <div className="px-4 py-6">
        {/* Merchant info */}
        <p className="text-text-muted text-sm font-medium">{merchant?.businessName}</p>
        <h1 className="font-display font-black text-secondary text-2xl mt-1 leading-tight">{deal.headline}</h1>

        {/* Savings highlight */}
        <div className="mt-4 bg-surface rounded-card p-4 flex items-center justify-between">
          <div>
            <p className="text-text-muted text-xs">Average savings per visit</p>
            <p className="font-display font-black text-primary text-4xl">${deal.estimatedSavings}</p>
          </div>
          <div className="text-right">
            {deal.redemptionLimit && (
              <p className="text-secondary font-semibold">{deal.userRedemptionCount}/{deal.redemptionLimit}</p>
            )}
            <p className="text-text-muted text-xs">used this month</p>
          </div>
        </div>

        {/* Description */}
        <p className="mt-4 text-text-muted leading-relaxed">{deal.description}</p>

        {/* Valid days */}
        {deal.validDays?.length > 0 && deal.validDays.length < 7 && (
          <div className="mt-4">
            <p className="font-bold text-secondary text-sm mb-2">Valid Days</p>
            <div className="flex gap-2">
              {DAYS.map((day, i) => (
                <div key={day}
                  className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold ${
                    deal.validDays.includes(i) ? 'bg-primary text-white' : 'bg-surface text-text-muted'
                  }`}
                >
                  {day[0]}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Hours */}
        {todayHours && (
          <div className="mt-4 flex items-center gap-2">
            <span className="text-success text-sm font-semibold">● Open today</span>
            <span className="text-text-muted text-sm">{todayHours.open} – {todayHours.close}</span>
          </div>
        )}

        {/* Terms */}
        {deal.terms?.length > 0 && (
          <div className="mt-4">
            <button
              onClick={() => setTermsExpanded((v) => !v)}
              className="flex items-center justify-between w-full"
            >
              <p className="font-bold text-secondary text-sm">Terms & Conditions</p>
              <svg className={`w-4 h-4 text-text-muted transition-transform ${termsExpanded ? 'rotate-180' : ''}`}
                fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
              </svg>
            </button>
            <AnimatePresence>
              {termsExpanded && (
                <motion.ul
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="mt-2 space-y-1 overflow-hidden"
                >
                  {deal.terms.map((term, i) => (
                    <li key={i} className="text-text-muted text-sm flex items-start gap-2">
                      <span className="text-primary mt-0.5">·</span>
                      {term}
                    </li>
                  ))}
                </motion.ul>
              )}
            </AnimatePresence>
          </div>
        )}

        {/* Address & directions */}
        {merchant?.address && (
          <div className="mt-4">
            <a
              href={`https://maps.google.com/?q=${encodeURIComponent(merchant.address)}`}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-3 text-text-muted hover:text-primary transition-colors"
            >
              <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
              </svg>
              <span className="text-sm">{merchant.address}</span>
            </a>
          </div>
        )}
      </div>

      {/* Redeem button — fixed at bottom */}
      <div className="fixed bottom-20 left-0 right-0 px-4 z-30">
        <motion.button
          onClick={() => {
            if (!canAccessQR()) {
              navigate('/account/subscription');
              return;
            }
            if (deal.redemptionLimit && deal.userRedemptionCount >= deal.redemptionLimit) {
              toast.error(`Monthly limit reached (${deal.redemptionLimit}/${deal.redemptionLimit})`);
              return;
            }
            setShowQR(true);
          }}
          className="btn-primary w-full text-lg py-5 shadow-xl"
          whileTap={{ scale: 0.97 }}
          disabled={!canRedeem && !!deal.redemptionLimit}
        >
          {!canAccessQR() ? '🔒 Subscribe to Redeem' :
           deal.redemptionLimit && deal.userRedemptionCount >= deal.redemptionLimit ? 'Monthly Limit Reached' :
           'Redeem Now →'}
        </motion.button>
      </div>

      {/* QR Overlay */}
      <AnimatePresence>
        {showQR && (
          <QRDisplay
            dealId={deal.id}
            dealHeadline={deal.headline}
            merchantName={merchant?.businessName}
            onClose={() => {
              setShowQR(false);
              // Refresh deal to update redemption count
              api.get(`/deals/${id}`).then(({ data }) => setDeal(data)).catch(() => null);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
