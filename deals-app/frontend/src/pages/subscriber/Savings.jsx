import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import Header from '../../components/layout/Header';
import api from '../../lib/api';

const BADGES = [
  { id: 'first_deal', label: 'First Deal', emoji: '🎉', threshold: 1 },
  { id: 'ten_deals', label: '10 Deals Club', emoji: '🏆', threshold: 10 },
  { id: 'hundred_saved', label: '$100 Saved', emoji: '💯', threshold: 100, type: 'savings' },
  { id: 'five_hundred', label: '$500 Saved', emoji: '💎', threshold: 500, type: 'savings' }
];

function Badge({ badge, earned }) {
  return (
    <motion.div
      className={`card flex flex-col items-center gap-2 py-4 ${earned ? '' : 'opacity-40 grayscale'}`}
      whileTap={earned ? { scale: 0.95 } : {}}
    >
      <span className="text-3xl">{badge.emoji}</span>
      <p className="text-secondary font-bold text-xs text-center leading-tight">{badge.label}</p>
      {earned && <span className="badge bg-success/10 text-success text-xs">Earned!</span>}
    </motion.div>
  );
}

export default function Savings() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/user/savings')
      .then(({ data }) => setData(data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="page-container">
      <Header title="Savings" />
      <div className="p-4 space-y-4">
        {[1, 2, 3].map((i) => <div key={i} className="skeleton h-24 rounded-card" />)}
      </div>
    </div>
  );

  const earnedBadges = new Set([
    ...(data.dealsRedeemedAll >= 1 ? ['first_deal'] : []),
    ...(data.dealsRedeemedAll >= 10 ? ['ten_deals'] : []),
    ...(data.totalSavedAll >= 100 ? ['hundred_saved'] : []),
    ...(data.totalSavedAll >= 500 ? ['five_hundred'] : [])
  ]);

  return (
    <div className="page-container">
      <Header title="My Savings" />

      <div className="px-4 pt-6 pb-4 space-y-4">
        {/* Hero savings card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-secondary rounded-card p-6 text-center"
        >
          <p className="text-white/60 text-sm">Total saved all time</p>
          <p className="font-display font-black text-white text-6xl mt-1">${data.totalSavedAll.toFixed(0)}</p>
          <div className="mt-4 grid grid-cols-3 gap-4 border-t border-white/10 pt-4">
            <div>
              <p className="font-display font-bold text-white text-xl">{data.roi}x</p>
              <p className="text-white/50 text-xs">ROI</p>
            </div>
            <div>
              <p className="font-display font-bold text-white text-xl">{data.dealsRedeemedAll}</p>
              <p className="text-white/50 text-xs">deals used</p>
            </div>
            <div>
              <p className="font-display font-bold text-white text-xl">${data.totalSavedMonth.toFixed(0)}</p>
              <p className="text-white/50 text-xs">this month</p>
            </div>
          </div>
        </motion.div>

        {/* Monthly chart */}
        <div className="card">
          <h2 className="font-display font-bold text-secondary text-base mb-4">Monthly Savings</h2>
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={data.monthlyBreakdown} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F8F7F4" />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#6B7280' }} />
              <YAxis tick={{ fontSize: 11, fill: '#6B7280' }} />
              <Tooltip
                formatter={(val) => [`$${val}`, 'Saved']}
                contentStyle={{ borderRadius: 8, border: 'none', boxShadow: '0 2px 12px rgba(0,0,0,0.08)' }}
              />
              <Bar dataKey="savings" fill="#FF4D00" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* ROI explainer */}
        <div className="card bg-primary/5 border border-primary/10">
          <p className="text-secondary font-bold">You've saved <span className="text-primary">{data.roi}x</span> your subscription cost</p>
          <p className="text-text-muted text-sm mt-1">That's incredible ROI. Keep going — it only gets better.</p>
        </div>

        {/* Badges */}
        <div>
          <h2 className="font-display font-bold text-secondary text-base mb-3">Achievements</h2>
          <div className="grid grid-cols-4 gap-3">
            {BADGES.map((badge) => (
              <Badge key={badge.id} badge={badge} earned={earnedBadges.has(badge.id)} />
            ))}
          </div>
        </div>

        {/* Redemption history */}
        {data.recentRedemptions?.length > 0 && (
          <div>
            <h2 className="font-display font-bold text-secondary text-base mb-3">Recent Redemptions</h2>
            <div className="space-y-3">
              {data.recentRedemptions.map((r) => (
                <div key={r.id} className="card flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-secondary text-sm">{r.merchantName}</p>
                    <p className="text-text-muted text-xs mt-0.5">{r.dealHeadline}</p>
                    <p className="text-text-muted text-xs mt-0.5">{new Date(r.date).toLocaleDateString('en-CA', { month: 'short', day: 'numeric' })}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-display font-bold text-primary text-lg">${r.savings}</p>
                    <p className="text-text-muted text-xs">saved</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
