import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import Header from '../../components/layout/Header';
import DealCard from '../../components/deals/DealCard';
import api from '../../lib/api';
import useAuthStore from '../../store/authStore';

const CATEGORIES = [
  { id: 'DINING', label: 'Dining', emoji: '🍽️' },
  { id: 'CAFE_BRUNCH', label: 'Café & Brunch', emoji: '☕' },
  { id: 'WELLNESS', label: 'Wellness', emoji: '🧘' },
  { id: 'ENTERTAINMENT', label: 'Entertainment', emoji: '🎭' },
  { id: 'SERVICES', label: 'Services', emoji: '✂️' },
  { id: 'RETAIL', label: 'Retail', emoji: '🛍️' }
];

function Section({ title, deals, loading }) {
  if (loading) return (
    <div className="mb-8">
      <div className="skeleton h-6 w-40 mx-4 mb-3 rounded" />
      <div className="flex gap-3 px-4 overflow-x-auto scrollbar-hide">
        {[1, 2].map((i) => <div key={i} className="skeleton w-72 h-64 flex-shrink-0 rounded-card" />)}
      </div>
    </div>
  );

  if (!deals?.length) return null;

  return (
    <div className="mb-8">
      <h2 className="font-display font-bold text-secondary text-lg px-4 mb-3">{title}</h2>
      <div className="flex gap-3 px-4 overflow-x-auto scrollbar-hide pb-2">
        {deals.map((deal, i) => (
          <motion.div
            key={deal.id}
            className="w-72 flex-shrink-0"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.05 }}
          >
            <DealCard deal={deal} distance={deal.distance} />
          </motion.div>
        ))}
      </div>
    </div>
  );
}

export default function Home() {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [data, setData] = useState({ featured: [], trending: [], expiring: [], nearby: [] });
  const [loading, setLoading] = useState(true);
  const [aiPrompt, setAiPrompt] = useState('');
  const [savings, setSavings] = useState(null);

  useEffect(() => {
    const load = async () => {
      try {
        const [featuredRes, trendingRes, expiringRes, savingsRes] = await Promise.all([
          api.get('/deals/featured').catch(() => ({ data: [] })),
          api.get('/deals/trending').catch(() => ({ data: [] })),
          api.get('/deals/expiring-soon').catch(() => ({ data: [] })),
          api.get('/user/savings').catch(() => ({ data: null }))
        ]);

        setData({
          featured: featuredRes.data.slice(0, 5),
          trending: trendingRes.data.slice(0, 5),
          expiring: expiringRes.data.slice(0, 5),
          nearby: []
        });
        setSavings(savingsRes.data);

        // Try to get nearby deals
        navigator.geolocation?.getCurrentPosition(async (pos) => {
          const nearbyRes = await api.get('/deals/nearby', {
            params: { lat: pos.coords.latitude, lng: pos.coords.longitude }
          }).catch(() => ({ data: [] }));
          setData((prev) => ({ ...prev, nearby: nearbyRes.data.slice(0, 5) }));
        });
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleAISubmit = (e) => {
    e.preventDefault();
    if (!aiPrompt.trim()) return;
    navigate('/ai', { state: { initialMessage: aiPrompt } });
  };

  return (
    <div className="page-container">
      <Header />

      <div className="px-4 pt-6 pb-4">
        {/* Greeting */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <p className="text-text-muted font-medium">Good {getTimeGreeting()},</p>
          <h1 className="font-display font-black text-secondary text-3xl">{user?.firstName} 👋</h1>
        </motion.div>

        {/* Savings snapshot */}
        {savings && savings.totalSavedMonth > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
            className="mt-4 bg-secondary rounded-card p-4 flex items-center justify-between"
          >
            <div>
              <p className="text-white/60 text-xs">Saved this month</p>
              <p className="font-display font-black text-white text-3xl">${savings.totalSavedMonth.toFixed(0)}</p>
              <p className="text-white/60 text-xs mt-0.5">{savings.roi}x your subscription cost</p>
            </div>
            <Link to="/savings" className="bg-primary text-white px-4 py-2 rounded-full text-sm font-bold">
              Details →
            </Link>
          </motion.div>
        )}

        {/* AI Prompt Bar */}
        <motion.form
          initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
          onSubmit={handleAISubmit}
          className="mt-4"
        >
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-lg">✨</span>
            <input
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              placeholder="What are you in the mood for?"
              className="input pl-10 pr-4 bg-white shadow-card"
            />
          </div>
        </motion.form>
      </div>

      {/* Category Grid */}
      <div className="px-4 mb-8">
        <h2 className="font-display font-bold text-secondary text-lg mb-3">Browse by Category</h2>
        <div className="grid grid-cols-3 gap-3">
          {CATEGORIES.map((cat, i) => (
            <motion.div
              key={cat.id}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.04 }}
            >
              <Link
                to={`/discover?category=${cat.id}`}
                className="card flex flex-col items-center gap-2 py-4 cursor-pointer active:scale-95 transition-transform"
              >
                <span className="text-3xl">{cat.emoji}</span>
                <span className="text-xs font-semibold text-secondary text-center leading-tight">{cat.label}</span>
              </Link>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Deal Sections */}
      <Section title="Near You 📍" deals={data.nearby} loading={loading && !data.nearby.length} />
      <Section title="Trending This Week 🔥" deals={data.trending} loading={loading} />
      <Section title="Expiring Soon ⏰" deals={data.expiring} loading={loading} />
      <Section title="Featured Deals ⭐" deals={data.featured} loading={loading} />
    </div>
  );
}

function getTimeGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'morning';
  if (h < 17) return 'afternoon';
  return 'evening';
}
