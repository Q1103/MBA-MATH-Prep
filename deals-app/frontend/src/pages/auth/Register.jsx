import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import useAuthStore from '../../store/authStore';
import toast from 'react-hot-toast';

const PLANS = [
  { id: 'INDIVIDUAL_MONTHLY', name: 'Individual', billing: '$9.99/mo', description: 'Full access for one' },
  { id: 'FOUNDING_MEMBER', name: 'Founding Member', billing: '$6.99/mo', description: 'Locked-in forever', badge: 'Limited' },
  { id: 'FAMILY_MONTHLY', name: 'Family', billing: '$14.99/mo', description: 'Up to 3 accounts' }
];

export default function Register() {
  const navigate = useNavigate();
  const { register } = useAuthStore();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    firstName: '', lastName: '', email: '', password: '', postalCode: '', plan: 'INDIVIDUAL_MONTHLY'
  });

  const update = (k, v) => setForm((prev) => ({ ...prev, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (step === 1) { setStep(2); return; }

    setLoading(true);
    try {
      await register(form);
      navigate('/onboarding');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface flex flex-col justify-center px-6 py-12">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="font-display font-black text-primary text-4xl text-center mb-1">Join DEALS</h1>
        <p className="text-text-muted text-center text-sm mb-8">Ottawa's premium discount club</p>

        {/* Progress */}
        <div className="flex gap-2 mb-8">
          {[1, 2].map((s) => (
            <div key={s} className={`h-1 flex-1 rounded-full transition-colors ${s <= step ? 'bg-primary' : 'bg-gray-200'}`} />
          ))}
        </div>

        <form onSubmit={handleSubmit} className="card space-y-4">
          {step === 1 && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-secondary font-semibold text-sm">First Name</label>
                  <input value={form.firstName} onChange={(e) => update('firstName', e.target.value)}
                    className="input mt-1" placeholder="John" required />
                </div>
                <div>
                  <label className="text-secondary font-semibold text-sm">Last Name</label>
                  <input value={form.lastName} onChange={(e) => update('lastName', e.target.value)}
                    className="input mt-1" placeholder="Doe" required />
                </div>
              </div>

              <div>
                <label className="text-secondary font-semibold text-sm">Email</label>
                <input type="email" value={form.email} onChange={(e) => update('email', e.target.value)}
                  className="input mt-1" placeholder="you@example.com" required />
              </div>

              <div>
                <label className="text-secondary font-semibold text-sm">Password</label>
                <input type="password" value={form.password} onChange={(e) => update('password', e.target.value)}
                  className="input mt-1" placeholder="Min 8 characters" minLength={8} required />
              </div>

              <div>
                <label className="text-secondary font-semibold text-sm">Postal Code</label>
                <input value={form.postalCode} onChange={(e) => update('postalCode', e.target.value.toUpperCase())}
                  className="input mt-1" placeholder="K2J 4G3" />
              </div>

              <button type="submit" className="btn-primary w-full">Continue →</button>
            </>
          )}

          {step === 2 && (
            <>
              <h2 className="font-display font-bold text-secondary text-lg">Choose your plan</h2>
              <p className="text-text-muted text-sm -mt-2">Cancel anytime · Billed monthly</p>

              <div className="space-y-3">
                {PLANS.map((plan) => (
                  <button
                    key={plan.id}
                    type="button"
                    onClick={() => update('plan', plan.id)}
                    className={`w-full card text-left transition-all ${
                      form.plan === plan.id ? 'border-2 border-primary' : 'border-2 border-transparent'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-bold text-secondary">{plan.name}</p>
                          {plan.badge && <span className="badge bg-accent/20 text-amber-700 text-xs">{plan.badge}</span>}
                        </div>
                        <p className="text-text-muted text-sm">{plan.description}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-display font-black text-primary text-lg">{plan.billing}</p>
                        <div className={`w-5 h-5 rounded-full border-2 mt-1 ml-auto flex items-center justify-center ${
                          form.plan === plan.id ? 'border-primary bg-primary' : 'border-gray-300'
                        }`}>
                          {form.plan === plan.id && <div className="w-2 h-2 bg-white rounded-full" />}
                        </div>
                      </div>
                    </div>
                  </button>
                ))}
              </div>

              <p className="text-text-muted text-xs text-center">
                You'll enter payment details after account creation
              </p>

              <button type="submit" disabled={loading} className="btn-primary w-full">
                {loading ? 'Creating account...' : 'Create Account →'}
              </button>

              <button type="button" onClick={() => setStep(1)} className="w-full text-center text-text-muted text-sm">
                ← Back
              </button>
            </>
          )}
        </form>

        <p className="text-center text-text-muted text-sm mt-6">
          Already have an account?{' '}
          <Link to="/login" className="text-primary font-semibold">Sign in</Link>
        </p>
      </motion.div>
    </div>
  );
}
