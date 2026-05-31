import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import api from '../../lib/api';
import useAuthStore from '../../store/authStore';

function StatCard({ label, value, sub, color = 'text-secondary', link }) {
  return (
    <motion.div whileTap={{ scale: 0.97 }} className="card">
      {link ? (
        <Link to={link} className="block">
          <p className="text-text-muted text-xs font-medium">{label}</p>
          <p className={`font-display font-black text-2xl mt-1 ${color}`}>{value}</p>
          {sub && <p className="text-text-muted text-xs mt-0.5">{sub}</p>}
        </Link>
      ) : (
        <>
          <p className="text-text-muted text-xs font-medium">{label}</p>
          <p className={`font-display font-black text-2xl mt-1 ${color}`}>{value}</p>
          {sub && <p className="text-text-muted text-xs mt-0.5">{sub}</p>}
        </>
      )}
    </motion.div>
  );
}

export default function AdminDashboard() {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [revenue, setRevenue] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user?.role !== 'ADMIN') { navigate('/'); return; }
    Promise.all([
      api.get('/admin/dashboard'),
      api.get('/admin/revenue')
    ]).then(([statsRes, revRes]) => {
      setStats(statsRes.data);
      setRevenue(revRes.data);
    }).finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="min-h-screen bg-surface p-6">
      <div className="animate-pulse space-y-4">
        <div className="h-8 bg-gray-200 rounded w-1/3" />
        <div className="grid grid-cols-2 gap-4">
          {[1,2,3,4].map((i) => <div key={i} className="h-24 bg-gray-200 rounded-card" />)}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-surface">
      {/* Header */}
      <div className="bg-secondary px-6 pt-12 pb-6">
        <p className="text-white/60 text-sm">Admin Panel</p>
        <h1 className="font-display font-black text-white text-3xl">DEALS Dashboard</h1>
      </div>

      <div className="px-4 py-6 space-y-4">
        {/* Stats grid */}
        <div className="grid grid-cols-2 gap-3">
          <StatCard label="Active Subscribers" value={stats.activeSubscribers.toLocaleString()} sub={`of ${stats.totalSubscribers} total`} color="text-success" link="/admin/users" />
          <StatCard label="MRR" value={`$${stats.mrr.toLocaleString()}`} sub="Monthly recurring" color="text-primary" />
          <StatCard label="Active Merchants" value={stats.totalMerchants.toLocaleString()} sub={`${stats.pendingMerchants} pending approval`} link="/admin/merchants" />
          <StatCard label="Today's Redemptions" value={stats.totalRedemptionsToday.toLocaleString()} sub={`${stats.totalRedemptionsMonth} this month`} color="text-primary" />
        </div>

        {/* Revenue chart */}
        <div className="card">
          <h2 className="font-display font-bold text-secondary text-base mb-4">Revenue Trend (6mo)</h2>
          <ResponsiveContainer width="100%" height={180}>
            <LineChart data={revenue}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F8F7F4" />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#6B7280' }} />
              <YAxis tick={{ fontSize: 11, fill: '#6B7280' }} />
              <Tooltip formatter={(val) => [`$${val}`, 'MRR']} contentStyle={{ borderRadius: 8, border: 'none' }} />
              <Line type="monotone" dataKey="mrr" stroke="#FF4D00" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Pending merchants */}
        {stats.pendingMerchants > 0 && (
          <Link to="/admin/merchants?status=PENDING" className="card flex items-center justify-between bg-accent/10 border border-accent/30">
            <div>
              <p className="font-bold text-secondary">⏳ Pending Approvals</p>
              <p className="text-text-muted text-sm">{stats.pendingMerchants} merchant{stats.pendingMerchants !== 1 ? 's' : ''} awaiting review</p>
            </div>
            <svg className="w-5 h-5 text-secondary" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
            </svg>
          </Link>
        )}

        {/* Quick nav */}
        <nav className="card divide-y divide-gray-100">
          {[
            { to: '/admin/users', label: 'Subscribers', icon: '👥' },
            { to: '/admin/merchants', label: 'Merchants', icon: '🏪' },
            { to: '/admin/deals', label: 'All Deals', icon: '🎯' },
            { to: '/admin/fraud', label: 'Fraud Monitor', icon: '🔍' }
          ].map((item) => (
            <Link key={item.to} to={item.to} className="flex items-center justify-between py-3.5 first:pt-0 last:pb-0">
              <div className="flex items-center gap-3">
                <span>{item.icon}</span>
                <span className="font-medium text-secondary">{item.label}</span>
              </div>
              <svg className="w-4 h-4 text-text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
              </svg>
            </Link>
          ))}
        </nav>
      </div>
    </div>
  );
}
