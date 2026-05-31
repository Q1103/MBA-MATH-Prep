import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../lib/api';
import useAuthStore from '../../store/authStore';

const NEIGHBOURHOODS = ['Barrhaven', 'Westboro', 'Centretown', 'Glebe', 'Kanata', 'Orleans', 'Gloucester'];
const INTERESTS = [
  { id: 'DINING', label: 'Dining', emoji: '🍽️' },
  { id: 'CAFE_BRUNCH', label: 'Café & Brunch', emoji: '☕' },
  { id: 'WELLNESS', label: 'Wellness', emoji: '🧘' },
  { id: 'ENTERTAINMENT', label: 'Entertainment', emoji: '🎭' },
  { id: 'SERVICES', label: 'Services', emoji: '✂️' },
  { id: 'RETAIL', label: 'Retail', emoji: '🛍️' }
];

const SCREENS = [
  {
    id: 'welcome',
    title: 'Welcome to DEALS! 🎉',
    subtitle: 'Ottawa\'s exclusive discount club. The app that pays for itself in one dinner.',
    skippable: false
  },
  {
    id: 'location',
    title: 'Find deals near you 📍',
    subtitle: 'Allow location to discover exclusive offers within walking distance.',
    skippable: true
  },
  {
    id: 'notifications',
    title: 'Never miss a deal 🔔',
    subtitle: 'Get alerts when your favourite spots add new deals or yours are about to expire.',
    skippable: true
  },
  {
    id: 'neighbourhoods',
    title: 'Your neighbourhoods',
    subtitle: 'Tell us where you spend time and we\'ll prioritize nearby deals.',
    skippable: true
  },
  {
    id: 'interests',
    title: 'What do you love?',
    subtitle: 'Pick your favourite categories to personalize your feed.',
    skippable: true
  }
];

export default function Onboarding() {
  const navigate = useNavigate();
  const { updateUser } = useAuthStore();
  const [step, setStep] = useState(0);
  const [selected, setSelected] = useState({ neighbourhoods: [], interests: [] });

  const screen = SCREENS[step];
  const isLast = step === SCREENS.length - 1;

  const next = async () => {
    if (isLast) {
      await api.patch('/user/me', {
        neighbourhoods: selected.neighbourhoods,
        interests: selected.interests,
        onboardingComplete: true
      }).catch(() => null);
      updateUser({ onboardingComplete: true });
      navigate('/');
    } else {
      setStep((s) => s + 1);
    }
  };

  const requestLocation = () => {
    navigator.geolocation?.getCurrentPosition(() => next(), () => next());
  };

  const requestNotifications = () => {
    Notification.requestPermission?.().finally(() => next());
  };

  const toggleItem = (key, id) => {
    setSelected((prev) => ({
      ...prev,
      [key]: prev[key].includes(id) ? prev[key].filter((x) => x !== id) : [...prev[key], id]
    }));
  };

  return (
    <div className="min-h-screen bg-surface flex flex-col">
      {/* Progress bar */}
      <div className="flex gap-1 p-4 pt-12">
        {SCREENS.map((_, i) => (
          <div key={i} className={`h-1 flex-1 rounded-full transition-colors duration-300 ${i <= step ? 'bg-primary' : 'bg-gray-200'}`} />
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          initial={{ opacity: 0, x: 40 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -40 }}
          transition={{ duration: 0.25 }}
          className="flex-1 flex flex-col px-6 pt-8"
        >
          {/* Welcome illustration */}
          {screen.id === 'welcome' && (
            <div className="text-center mb-8">
              <div className="w-24 h-24 bg-primary rounded-full flex items-center justify-center mx-auto mb-6">
                <span className="font-display font-black text-white text-4xl">D</span>
              </div>
              <div className="space-y-2">
                {['25% off', 'BOGO', 'Free item', '$10 saved', 'Just for you'].map((txt, i) => (
                  <motion.div
                    key={txt}
                    initial={{ opacity: 0, x: i % 2 === 0 ? -20 : 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.3 + i * 0.1 }}
                    className={`inline-block mx-1 px-3 py-1 rounded-full text-sm font-bold ${
                      i % 3 === 0 ? 'bg-primary text-white' :
                      i % 3 === 1 ? 'bg-secondary text-white' :
                      'bg-accent text-secondary'
                    }`}
                  >
                    {txt}
                  </motion.div>
                ))}
              </div>
            </div>
          )}

          <h1 className="font-display font-black text-secondary text-3xl leading-tight">{screen.title}</h1>
          <p className="text-text-muted mt-3 leading-relaxed">{screen.subtitle}</p>

          {/* Neighbourhood picker */}
          {screen.id === 'neighbourhoods' && (
            <div className="mt-6 flex flex-wrap gap-3">
              {NEIGHBOURHOODS.map((n) => (
                <button
                  key={n}
                  onClick={() => toggleItem('neighbourhoods', n)}
                  className={`px-4 py-2 rounded-full font-semibold border-2 transition-all ${
                    selected.neighbourhoods.includes(n)
                      ? 'bg-primary text-white border-primary'
                      : 'border-gray-200 text-secondary'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          )}

          {/* Interests picker */}
          {screen.id === 'interests' && (
            <div className="mt-6 grid grid-cols-3 gap-3">
              {INTERESTS.map((interest) => (
                <button
                  key={interest.id}
                  onClick={() => toggleItem('interests', interest.id)}
                  className={`card flex flex-col items-center gap-2 py-4 border-2 transition-all ${
                    selected.interests.includes(interest.id)
                      ? 'border-primary bg-primary/5'
                      : 'border-transparent'
                  }`}
                >
                  <span className="text-3xl">{interest.emoji}</span>
                  <span className="text-xs font-semibold text-secondary text-center">{interest.label}</span>
                </button>
              ))}
            </div>
          )}

          <div className="mt-auto pb-8 pt-8 space-y-3">
            {screen.id === 'location' ? (
              <button onClick={requestLocation} className="btn-primary w-full">Allow Location</button>
            ) : screen.id === 'notifications' ? (
              <button onClick={requestNotifications} className="btn-primary w-full">Allow Notifications</button>
            ) : (
              <button onClick={next} className="btn-primary w-full">
                {isLast ? 'Start Saving →' : 'Continue →'}
              </button>
            )}

            {screen.skippable && (
              <button onClick={next} className="w-full text-center text-text-muted text-sm py-2">
                Skip for now
              </button>
            )}
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
