import { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import Header from '../../components/layout/Header';
import DealCard from '../../components/deals/DealCard';
import api from '../../lib/api';

const SUGGESTED_PROMPTS = [
  { label: 'Date night ideas 🍷', message: 'Looking for a great date night spot — Italian or Lebanese, dinner for 2' },
  { label: 'Best brunch near me ☀️', message: 'What are the best brunch deals near me?' },
  { label: 'Family outing 👨‍👩‍👧', message: 'Looking for a family-friendly dinner deal, 4 of us' },
  { label: 'Surprise me 🎲', message: 'Surprise me with your top deal pick right now' }
];

function TypingIndicator() {
  return (
    <div className="flex items-center gap-1 px-4 py-3 bg-surface rounded-2xl rounded-bl-sm w-fit">
      {[0, 0.2, 0.4].map((delay, i) => (
        <motion.div
          key={i}
          className="w-2 h-2 bg-text-muted rounded-full"
          animate={{ y: [0, -6, 0] }}
          transition={{ duration: 0.6, repeat: Infinity, delay }}
        />
      ))}
    </div>
  );
}

export default function AIChat() {
  const location = useLocation();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [conversationId, setConversationId] = useState(null);
  const [dealCache, setDealCache] = useState({});
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  useEffect(() => {
    if (location.state?.initialMessage) {
      sendMessage(location.state.initialMessage);
    }
  }, []);

  const fetchDealsForIds = async (dealIds) => {
    const unknown = dealIds.filter((id) => !dealCache[id]);
    if (!unknown.length) return;

    const results = await Promise.allSettled(
      unknown.map((id) => api.get(`/deals/${id}`).then((r) => r.data))
    );

    const newCache = {};
    results.forEach((r, i) => {
      if (r.status === 'fulfilled') newCache[unknown[i]] = r.value;
    });
    setDealCache((prev) => ({ ...prev, ...newCache }));
  };

  const sendMessage = async (text = input) => {
    if (!text.trim() || loading) return;
    setInput('');
    setLoading(true);

    const userMsg = { role: 'user', content: text, timestamp: new Date() };
    setMessages((prev) => [...prev, userMsg]);

    try {
      const { data } = await api.post('/ai/chat', { message: text, conversationId });
      setConversationId(data.conversationId);

      const aiMsg = { role: 'assistant', content: data.message, dealIds: data.dealIds, timestamp: new Date() };
      setMessages((prev) => [...prev, aiMsg]);

      if (data.dealIds?.length) {
        await fetchDealsForIds(data.dealIds);
      }
    } catch (err) {
      setMessages((prev) => [...prev, {
        role: 'assistant',
        content: "I'm having a moment. Try asking again — or check the Trending tab for inspiration!",
        timestamp: new Date()
      }]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage();
  };

  return (
    <div className="flex flex-col h-screen bg-surface">
      <Header title="DEALS AI ✨" />

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="py-8"
          >
            <div className="text-center mb-8">
              <p className="text-5xl mb-3">✨</p>
              <h2 className="font-display font-black text-secondary text-xl">Your DEALS Concierge</h2>
              <p className="text-text-muted mt-1">Tell me what you're in the mood for</p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {SUGGESTED_PROMPTS.map((prompt) => (
                <motion.button
                  key={prompt.label}
                  onClick={() => sendMessage(prompt.message)}
                  className="card text-left cursor-pointer active:scale-95"
                  whileTap={{ scale: 0.95 }}
                >
                  <p className="font-semibold text-secondary text-sm leading-tight">{prompt.label}</p>
                </motion.button>
              ))}
            </div>
          </motion.div>
        )}

        <AnimatePresence initial={false}>
          {messages.map((msg, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div className={`max-w-[85%] ${msg.role === 'user' ? '' : 'w-full'}`}>
                <div className={`px-4 py-3 rounded-2xl ${
                  msg.role === 'user'
                    ? 'bg-primary text-white rounded-br-sm'
                    : 'bg-white shadow-card rounded-bl-sm text-secondary'
                }`}>
                  <p className="text-sm leading-relaxed">{msg.content}</p>
                </div>

                {/* Deal cards from AI */}
                {msg.dealIds?.length > 0 && (
                  <div className="mt-3 space-y-3">
                    {msg.dealIds.map((dealId) => {
                      const deal = dealCache[dealId];
                      if (!deal) return null;
                      return (
                        <div key={dealId}>
                          <DealCard deal={deal} compact />
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        {loading && (
          <div className="flex justify-start">
            <TypingIndicator />
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="border-t border-gray-100 bg-white p-4 pb-safe">
        <form onSubmit={handleSubmit} className="flex items-center gap-3">
          <input
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="What are you looking for?"
            className="input flex-1"
            disabled={loading}
          />
          <motion.button
            type="submit"
            disabled={!input.trim() || loading}
            className="w-12 h-12 bg-primary rounded-full flex items-center justify-center flex-shrink-0 disabled:opacity-50"
            whileTap={{ scale: 0.9 }}
          >
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5" />
            </svg>
          </motion.button>
        </form>
      </div>
    </div>
  );
}
