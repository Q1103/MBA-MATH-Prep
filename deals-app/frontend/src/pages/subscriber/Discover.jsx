import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import Header from '../../components/layout/Header';
import DealCard from '../../components/deals/DealCard';
import api from '../../lib/api';

const CATEGORIES = ['DINING', 'CAFE_BRUNCH', 'WELLNESS', 'ENTERTAINMENT', 'SERVICES', 'RETAIL'];
const NEIGHBOURHOODS = ['Barrhaven', 'Westboro', 'Centretown', 'Glebe', 'Kanata', 'Orleans', 'Gloucester'];
const TYPES = ['PERCENTAGE_OFF', 'BOGO', 'FREE_ITEM', 'FIXED_AMOUNT_OFF'];
const TYPE_LABELS = { PERCENTAGE_OFF: '% Off', BOGO: 'BOGO', FREE_ITEM: 'Free Item', FIXED_AMOUNT_OFF: 'Fixed Amount' };
const SORTS = [
  { value: 'createdAt', label: 'Newest' },
  { value: 'popular', label: 'Most Popular' },
  { value: 'savings', label: 'Highest Savings' }
];

export default function Discover() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [deals, setDeals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [showFilters, setShowFilters] = useState(false);

  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    category: searchParams.get('category') || '',
    neighbourhood: '',
    type: '',
    sort: 'createdAt'
  });

  const fetchDeals = useCallback(async (resetPage = true) => {
    setLoading(true);
    const currentPage = resetPage ? 1 : page;
    if (resetPage) setPage(1);

    try {
      const { data } = await api.get('/deals', {
        params: {
          ...filters,
          page: currentPage,
          limit: 12,
          ...(filters.search ? { search: filters.search } : {}),
          ...(filters.category ? { category: filters.category } : {}),
          ...(filters.neighbourhood ? { neighbourhood: filters.neighbourhood } : {}),
          ...(filters.type ? { type: filters.type } : {}),
          sort: filters.sort
        }
      });
      setDeals(resetPage ? data.deals : (prev) => [...prev, ...data.deals]);
      setTotal(data.total);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [filters, page]);

  useEffect(() => { fetchDeals(true); }, [filters]);

  const updateFilter = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: prev[key] === value ? '' : value }));
  };

  return (
    <div className="page-container">
      <Header title="Discover" />

      <div className="px-4 pt-4">
        {/* Search */}
        <div className="relative mb-4">
          <svg className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
          </svg>
          <input
            value={filters.search}
            onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
            placeholder="Search deals or restaurants..."
            className="input pl-10"
          />
        </div>

        {/* Filter chips */}
        <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-2 mb-4">
          {/* Filter toggle */}
          <button
            onClick={() => setShowFilters((v) => !v)}
            className={`flex-shrink-0 px-3 py-1.5 rounded-full text-sm font-semibold border transition-colors ${
              showFilters ? 'bg-secondary text-white border-secondary' : 'border-gray-200 text-text-muted'
            }`}
          >
            Filters {showFilters ? '↑' : '↓'}
          </button>

          {/* Sort */}
          {SORTS.map((s) => (
            <button
              key={s.value}
              onClick={() => setFilters((prev) => ({ ...prev, sort: s.value }))}
              className={`flex-shrink-0 px-3 py-1.5 rounded-full text-sm font-semibold border transition-colors ${
                filters.sort === s.value ? 'bg-primary text-white border-primary' : 'border-gray-200 text-text-muted'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>

        {/* Expanded filters */}
        {showFilters && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="mb-4 card"
          >
            <p className="font-bold text-secondary text-sm mb-2">Category</p>
            <div className="flex flex-wrap gap-2 mb-4">
              {CATEGORIES.map((c) => (
                <button
                  key={c}
                  onClick={() => updateFilter('category', c)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${
                    filters.category === c ? 'bg-primary text-white border-primary' : 'border-gray-200 text-text-muted'
                  }`}
                >
                  {c.replace('_', ' & ')}
                </button>
              ))}
            </div>

            <p className="font-bold text-secondary text-sm mb-2">Neighbourhood</p>
            <div className="flex flex-wrap gap-2 mb-4">
              {NEIGHBOURHOODS.map((n) => (
                <button
                  key={n}
                  onClick={() => updateFilter('neighbourhood', n)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${
                    filters.neighbourhood === n ? 'bg-primary text-white border-primary' : 'border-gray-200 text-text-muted'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>

            <p className="font-bold text-secondary text-sm mb-2">Deal Type</p>
            <div className="flex flex-wrap gap-2">
              {TYPES.map((t) => (
                <button
                  key={t}
                  onClick={() => updateFilter('type', t)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${
                    filters.type === t ? 'bg-primary text-white border-primary' : 'border-gray-200 text-text-muted'
                  }`}
                >
                  {TYPE_LABELS[t]}
                </button>
              ))}
            </div>

            {(filters.category || filters.neighbourhood || filters.type) && (
              <button
                onClick={() => setFilters((prev) => ({ ...prev, category: '', neighbourhood: '', type: '' }))}
                className="mt-3 text-primary text-sm font-semibold"
              >
                Clear filters
              </button>
            )}
          </motion.div>
        )}

        {/* Results count */}
        <p className="text-text-muted text-sm mb-4">
          {loading ? 'Loading...' : `${total} deals found`}
        </p>
      </div>

      {/* Deal grid */}
      {loading && deals.length === 0 ? (
        <div className="px-4 grid grid-cols-1 gap-4">
          {[1, 2, 3].map((i) => <div key={i} className="skeleton h-72 rounded-card" />)}
        </div>
      ) : deals.length === 0 ? (
        <div className="px-4 text-center py-16">
          <p className="text-5xl mb-4">🔍</p>
          <p className="font-display font-bold text-secondary text-xl">No deals found</p>
          <p className="text-text-muted mt-1">Try adjusting your filters</p>
        </div>
      ) : (
        <div className="px-4 grid grid-cols-1 gap-4">
          {deals.map((deal, i) => (
            <motion.div
              key={deal.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(i * 0.05, 0.3) }}
            >
              <DealCard deal={deal} />
            </motion.div>
          ))}

          {deals.length < total && (
            <button
              onClick={() => { setPage((p) => p + 1); fetchDeals(false); }}
              className="btn-outline w-full"
              disabled={loading}
            >
              {loading ? 'Loading...' : 'Load More'}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
