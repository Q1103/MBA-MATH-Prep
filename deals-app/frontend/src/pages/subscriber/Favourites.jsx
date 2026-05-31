import { useState, useEffect } from 'react';
import Header from '../../components/layout/Header';
import DealCard from '../../components/deals/DealCard';
import api from '../../lib/api';

export default function Favourites() {
  const [favourites, setFavourites] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/favourites').then(({ data }) => setFavourites(data)).finally(() => setLoading(false));
  }, []);

  return (
    <div className="page-container">
      <Header title="Favourites" showBack />
      <div className="px-4 pt-4">
        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => <div key={i} className="skeleton h-64 rounded-card" />)}
          </div>
        ) : favourites.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-5xl mb-4">❤️</p>
            <p className="font-display font-bold text-secondary text-xl">No favourites yet</p>
            <p className="text-text-muted mt-1">Tap the heart on any deal to save it</p>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-text-muted text-sm">{favourites.length} saved deal{favourites.length !== 1 ? 's' : ''}</p>
            {favourites.map((fav) => (
              <DealCard key={fav.id} deal={fav.deal} isFavourited />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
