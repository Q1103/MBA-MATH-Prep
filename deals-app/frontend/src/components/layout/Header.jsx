import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import useAuthStore from '../../store/authStore';

export default function Header({ title, showBack, backTo, actions }) {
  const { user } = useAuthStore();

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-gray-100 safe-top">
      <div className="flex items-center justify-between px-4 h-14 max-w-lg mx-auto">
        {showBack ? (
          <Link to={backTo || -1} className="p-2 -ml-2">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
            </svg>
          </Link>
        ) : (
          <Link to="/" className="font-display font-black text-primary text-2xl tracking-tight">
            DEALS
          </Link>
        )}

        <h1 className="font-display font-bold text-lg text-secondary absolute left-1/2 -translate-x-1/2">
          {title}
        </h1>

        <div className="flex items-center gap-2">
          {actions}
          {!showBack && (
            <Link to="/notifications" className="p-2">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
              </svg>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
