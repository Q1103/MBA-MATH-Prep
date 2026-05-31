import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import Header from '../../components/layout/Header';
import api from '../../lib/api';
import useAuthStore from '../../store/authStore';
import toast from 'react-hot-toast';

const STATUS_BADGE = {
  ACTIVE: { label: 'Active', bg: 'bg-success/10', text: 'text-success' },
  TRIALING: { label: 'Trial', bg: 'bg-accent/10', text: 'text-amber-600' },
  GRACE: { label: 'Payment Issue', bg: 'bg-error/10', text: 'text-error' },
  SUSPENDED: { label: 'Suspended', bg: 'bg-gray-100', text: 'text-gray-600' },
  CANCELLED: { label: 'Cancelled', bg: 'bg-gray-100', text: 'text-gray-600' },
  INACTIVE: { label: 'Inactive', bg: 'bg-gray-100', text: 'text-gray-600' }
};

export default function Account() {
  const { user, logout, updateUser } = useAuthStore();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [invoices, setInvoices] = useState([]);

  useEffect(() => {
    Promise.all([
      api.get('/user/notifications').catch(() => ({ data: [] })),
      api.get('/subscription/invoices').catch(() => ({ data: [] }))
    ]).then(([notifRes, invRes]) => {
      setNotifications(notifRes.data.slice(0, 5));
      setInvoices(invRes.data.slice(0, 3));
    });
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const statusBadge = STATUS_BADGE[user?.subscriptionStatus] || STATUS_BADGE.INACTIVE;
  const planNames = {
    INDIVIDUAL_MONTHLY: 'Individual · Monthly',
    INDIVIDUAL_ANNUAL: 'Individual · Annual',
    FAMILY_MONTHLY: 'Family · Monthly',
    FAMILY_ANNUAL: 'Family · Annual',
    FOUNDING_MEMBER: 'Founding Member'
  };

  return (
    <div className="page-container">
      <Header title="Account" />

      <div className="px-4 pt-6 space-y-4">
        {/* Profile card */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="card">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-primary/10 rounded-full flex items-center justify-center">
              <span className="font-display font-black text-primary text-xl">
                {user?.firstName?.[0]}{user?.lastName?.[0]}
              </span>
            </div>
            <div className="flex-1">
              <p className="font-display font-bold text-secondary text-lg">{user?.firstName} {user?.lastName}</p>
              <p className="text-text-muted text-sm">{user?.email}</p>
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-text-muted text-xs">Subscription</p>
                <p className="font-semibold text-secondary text-sm">{planNames[user?.subscriptionPlan] || 'No plan'}</p>
              </div>
              <span className={`badge ${statusBadge.bg} ${statusBadge.text}`}>{statusBadge.label}</span>
            </div>
            {user?.subscriptionEnds && (
              <p className="text-text-muted text-xs mt-2">
                {user.subscriptionStatus === 'CANCELLED' ? 'Access until' : 'Renews'}{' '}
                {new Date(user.subscriptionEnds).toLocaleDateString('en-CA', { year: 'numeric', month: 'long', day: 'numeric' })}
              </p>
            )}
          </div>
        </motion.div>

        {/* Recent notifications */}
        {notifications.length > 0 && (
          <div className="card">
            <h2 className="font-bold text-secondary text-sm mb-3">Recent Notifications</h2>
            <div className="space-y-3">
              {notifications.map((n) => (
                <div key={n.id} className={`flex gap-3 ${n.read ? 'opacity-60' : ''}`}>
                  <div className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${n.read ? 'bg-gray-300' : 'bg-primary'}`} />
                  <div>
                    <p className="font-semibold text-secondary text-sm">{n.title}</p>
                    <p className="text-text-muted text-xs">{n.body}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Quick links */}
        <nav className="card divide-y divide-gray-100">
          {[
            { to: '/favourites', label: 'Favourites & Collections', icon: '❤️' },
            { to: '/account/family', label: 'Family Plan', icon: '👨‍👩‍👧' },
            { to: '/account/subscription', label: 'Manage Subscription', icon: '💳' },
          ].map((item) => (
            <Link key={item.to} to={item.to} className="flex items-center justify-between py-3.5 first:pt-0 last:pb-0">
              <div className="flex items-center gap-3">
                <span>{item.icon}</span>
                <span className="font-medium text-secondary text-sm">{item.label}</span>
              </div>
              <svg className="w-4 h-4 text-text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
              </svg>
            </Link>
          ))}
        </nav>

        {/* Billing history */}
        {invoices.length > 0 && (
          <div className="card">
            <h2 className="font-bold text-secondary text-sm mb-3">Recent Invoices</h2>
            <div className="space-y-2">
              {invoices.map((inv) => (
                <div key={inv.id} className="flex items-center justify-between">
                  <div>
                    <p className="text-secondary text-sm">{new Date(inv.date).toLocaleDateString('en-CA', { year: 'numeric', month: 'short' })}</p>
                    <span className={`text-xs ${inv.status === 'paid' ? 'text-success' : 'text-error'}`}>{inv.status}</span>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-secondary">${inv.amount.toFixed(2)} {inv.currency}</p>
                    {inv.pdfUrl && (
                      <a href={inv.pdfUrl} target="_blank" rel="noreferrer" className="text-primary text-xs">Download</a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Sign out */}
        <button
          onClick={handleLogout}
          className="w-full py-3.5 text-error font-semibold border border-error/20 rounded-card hover:bg-error/5 transition-colors"
        >
          Sign Out
        </button>

        <p className="text-center text-text-muted text-xs pb-4">
          DEALS Ottawa · v1.0 · The app that pays for itself in one dinner.
        </p>
      </div>
    </div>
  );
}
