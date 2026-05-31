import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useState } from 'react';
import api from '../../lib/api';
import toast from 'react-hot-toast';

const CATEGORY_COLORS = {
  DINING: { bg: 'bg-orange-100', text: 'text-orange-700' },
  CAFE_BRUNCH: { bg: 'bg-amber-100', text: 'text-amber-700' },
  WELLNESS: { bg: 'bg-green-100', text: 'text-green-700' },
  ENTERTAINMENT: { bg: 'bg-purple-100', text: 'text-purple-700' },
  SERVICES: { bg: 'bg-blue-100', text: 'text-blue-700' },
  RETAIL: { bg: 'bg-pink-100', text: 'text-pink-700' }
};

const CATEGORY_LABELS = {
  DINING: 'Dining',
  CAFE_BRUNCH: 'Café & Brunch',
  WELLNESS: 'Wellness',
  ENTERTAINMENT: 'Entertainment',
  SERVICES: 'Services',
  RETAIL: 'Retail'
};

const TYPE_LABEL = {
  PERCENTAGE_OFF: (d) => `${d.description.match(/\d+/)?.[0] || ''}% Off`,
  BOGO: () => 'BOGO',
  FREE_ITEM: () => 'Free Item',
  FIXED_AMOUNT_OFF: (d) => `$${d.estimatedSavings} Off`
};

export default function DealCard({ deal, distance, isFavourited: initFav = false, compact = false }) {
  const [isFav, setIsFav] = useState(initFav);
  const [favLoading, setFavLoading] = useState(false);
  const colors = CATEGORY_COLORS[deal.merchant?.category] || CATEGORY_COLORS.DINING;

  const toggleFav = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    setFavLoading(true);
    try {
      if (isFav) {
        await api.delete(`/favourites/${deal.id}`);
        setIsFav(false);
      } else {
        await api.post('/favourites', { dealId: deal.id });
        setIsFav(true);
        toast.success('Saved to favourites');
      }
    } catch {
      toast.error('Failed to update favourite');
    } finally {
      setFavLoading(false);
    }
  };

  if (compact) {
    return (
      <Link to={`/deals/${deal.id}`}>
        <motion.div
          className="card flex items-center gap-3 cursor-pointer"
          whileTap={{ scale: 0.98 }}
          transition={{ type: 'spring', stiffness: 400 }}
        >
          <div className="w-14 h-14 rounded-xl bg-surface flex items-center justify-center flex-shrink-0">
            {deal.merchant?.logoUrl ? (
              <img src={deal.merchant.logoUrl} alt={deal.merchant.businessName} className="w-full h-full rounded-xl object-cover" />
            ) : (
              <span className="text-2xl">{deal.merchant?.businessName?.[0]}</span>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-bold text-secondary text-sm truncate">{deal.merchant?.businessName}</p>
            <p className="text-text-muted text-xs truncate">{deal.headline}</p>
          </div>
          <div className="text-right">
            <p className="font-display font-extrabold text-primary text-lg">${deal.estimatedSavings}</p>
            <p className="text-text-muted text-xs">saved</p>
          </div>
        </motion.div>
      </Link>
    );
  }

  return (
    <Link to={`/deals/${deal.id}`}>
      <motion.div
        className="card overflow-hidden cursor-pointer"
        whileTap={{ scale: 0.97 }}
        transition={{ type: 'spring', stiffness: 400, damping: 25 }}
      >
        {/* Merchant Photo */}
        <div className="relative -mx-4 -mt-4 mb-3 h-40 bg-gradient-to-br from-secondary to-gray-700">
          {deal.merchant?.photos?.[0] ? (
            <img src={deal.merchant.photos[0]} alt={deal.merchant.businessName} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <span className="font-display font-black text-white/30 text-6xl">{deal.merchant?.businessName?.[0]}</span>
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />

          {/* Category badge */}
          <div className="absolute top-3 left-3">
            <span className={`badge ${colors.bg} ${colors.text}`}>
              {CATEGORY_LABELS[deal.merchant?.category]}
            </span>
          </div>

          {/* Distance badge */}
          {distance != null && (
            <div className="absolute top-3 right-3 bg-white/90 backdrop-blur-sm text-secondary text-xs font-semibold px-2 py-1 rounded-full">
              {distance < 1 ? `${Math.round(distance * 1000)}m` : `${distance.toFixed(1)}km`}
            </div>
          )}

          {/* Favourite button */}
          <button
            onClick={toggleFav}
            className="absolute bottom-3 right-3 w-8 h-8 bg-white/90 backdrop-blur-sm rounded-full flex items-center justify-center shadow-sm"
            aria-label={isFav ? 'Remove from favourites' : 'Add to favourites'}
          >
            <motion.svg
              className={`w-4 h-4 ${isFav ? 'text-error fill-error' : 'text-gray-400'}`}
              fill={isFav ? 'currentColor' : 'none'}
              stroke="currentColor"
              viewBox="0 0 24 24"
              strokeWidth={2}
              animate={isFav ? { scale: [1, 1.3, 1] } : {}}
              transition={{ duration: 0.2 }}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" />
            </motion.svg>
          </button>
        </div>

        {/* Content */}
        <div>
          <p className="text-text-muted text-xs font-medium mb-0.5">{deal.merchant?.businessName}</p>

          <div className="flex items-start justify-between gap-2">
            <h3 className="font-display font-bold text-secondary text-base leading-tight flex-1">
              {deal.headline}
            </h3>
            <div className="text-right flex-shrink-0">
              <p className="font-display font-black text-primary text-xl leading-none">${deal.estimatedSavings}</p>
              <p className="text-text-muted text-xs">avg saved</p>
            </div>
          </div>

          {deal.terms?.length > 0 && (
            <p className="text-text-muted text-xs mt-1.5 line-clamp-1">
              {deal.terms.slice(0, 2).join(' · ')}
            </p>
          )}

          {/* CTA row */}
          <div className="mt-3 flex items-center gap-2">
            <div className="flex-1 bg-primary text-white text-center py-2 rounded-full text-sm font-bold">
              View Deal →
            </div>
            {deal.redemptionLimit && (
              <span className="text-text-muted text-xs">
                {deal.redemptionLimit}x/mo
              </span>
            )}
          </div>
        </div>
      </motion.div>
    </Link>
  );
}
