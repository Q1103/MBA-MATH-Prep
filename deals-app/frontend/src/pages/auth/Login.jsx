import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import useAuthStore from '../../store/authStore';
import toast from 'react-hot-toast';

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuthStore();
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);

  const from = location.state?.from?.pathname || '/';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const data = await login(form.email, form.password);
      if (!data.user.onboardingComplete && data.user.role === 'SUBSCRIBER') {
        navigate('/onboarding');
      } else if (data.user.role === 'ADMIN') {
        navigate('/admin');
      } else if (data.user.role === 'MERCHANT') {
        navigate('/merchant/dashboard');
      } else {
        navigate(from);
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface flex flex-col justify-center px-6 py-12">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="font-display font-black text-primary text-5xl text-center mb-1">DEALS</h1>
        <p className="text-text-muted text-center text-sm mb-10">The app that pays for itself in one dinner.</p>

        <form onSubmit={handleSubmit} className="card space-y-4">
          <div>
            <label className="text-secondary font-semibold text-sm">Email</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="input mt-1"
              placeholder="you@example.com"
              required
              autoComplete="email"
            />
          </div>

          <div>
            <label className="text-secondary font-semibold text-sm">Password</label>
            <input
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="input mt-1"
              placeholder="••••••••"
              required
              autoComplete="current-password"
            />
          </div>

          <Link to="/forgot-password" className="text-primary text-sm font-medium">
            Forgot password?
          </Link>

          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <p className="text-center text-text-muted text-sm mt-6">
          New to DEALS?{' '}
          <Link to="/register" className="text-primary font-semibold">
            Start saving →
          </Link>
        </p>

        <p className="text-center text-text-muted text-xs mt-4">
          Are you a business?{' '}
          <Link to="/merchant/signup" className="text-secondary font-semibold">
            List your restaurant
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
