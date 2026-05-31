import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AnimatePresence } from 'framer-motion';
import BottomNav from './components/layout/BottomNav';
import useAuthStore from './store/authStore';

// Auth pages
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';

// Subscriber pages
import Home from './pages/subscriber/Home';
import Discover from './pages/subscriber/Discover';
import DealDetail from './pages/subscriber/DealDetail';
import AIChat from './pages/subscriber/AIChat';
import Savings from './pages/subscriber/Savings';
import Account from './pages/subscriber/Account';
import Favourites from './pages/subscriber/Favourites';

// Onboarding
import Onboarding from './pages/onboarding/Onboarding';

// Merchant pages
import Scanner from './pages/merchant/Scanner';

// Admin pages
import AdminDashboard from './pages/admin/Dashboard';

function RequireAuth({ children, allowedRoles }) {
  const { user } = useAuthStore();
  const location = useLocation();

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return children;
}

function AppLayout({ children }) {
  const location = useLocation();
  const noNavRoutes = ['/login', '/register', '/onboarding', '/merchant/signup', '/merchant/scanner'];
  const showNav = !noNavRoutes.some((r) => location.pathname.startsWith(r)) && !location.pathname.startsWith('/admin');

  return (
    <>
      {children}
      {showNav && <BottomNav />}
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Toaster
        position="top-center"
        toastOptions={{
          style: { fontFamily: 'DM Sans, sans-serif', borderRadius: 12, fontSize: 14 },
          success: { iconTheme: { primary: '#10B981', secondary: '#fff' } },
          error: { iconTheme: { primary: '#EF4444', secondary: '#fff' } }
        }}
      />
      <AppLayout>
        <Routes>
          {/* Auth */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/onboarding" element={<RequireAuth><Onboarding /></RequireAuth>} />

          {/* Subscriber */}
          <Route path="/" element={<RequireAuth><Home /></RequireAuth>} />
          <Route path="/discover" element={<RequireAuth><Discover /></RequireAuth>} />
          <Route path="/deals/:id" element={<RequireAuth><DealDetail /></RequireAuth>} />
          <Route path="/ai" element={<RequireAuth><AIChat /></RequireAuth>} />
          <Route path="/savings" element={<RequireAuth><Savings /></RequireAuth>} />
          <Route path="/account" element={<RequireAuth><Account /></RequireAuth>} />
          <Route path="/favourites" element={<RequireAuth><Favourites /></RequireAuth>} />

          {/* Merchant */}
          <Route path="/merchant/scanner" element={
            <RequireAuth allowedRoles={['MERCHANT', 'ADMIN']}>
              <Scanner />
            </RequireAuth>
          } />

          {/* Admin */}
          <Route path="/admin" element={
            <RequireAuth allowedRoles={['ADMIN']}>
              <AdminDashboard />
            </RequireAuth>
          } />

          {/* Catch-all */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AppLayout>
    </BrowserRouter>
  );
}
