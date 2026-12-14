import React, { useState, useRef, useEffect } from 'react';
import { Bot, Send, Lock, Sparkles, ArrowUpRight } from 'lucide-react';
import { api } from '../services/api';

const QUICK_PROMPTS = [
  '3BHK in New Town under 90 Lakh',
  'Compare Salt Lake vs Ballygunge',
  'Best ROI & low waterlogging areas',
  'Affordable plots in Joka or Howrah'
];

export default function ChatWidget({ user, onTokensUpdated, onGoPremium, onSelectProperty }) {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([
    {
      sender: 'ai',
      text: 'Ask me about any Kolkata property, budget (e.g. "3BHK in New Town under 90 Lakh"), locality comparison, Metro connectivity, or monsoon drainage!',
      suggestedProperties: []
    }
  ]);
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  const isPremium = Boolean(user?.is_premium);
  const tokensRemaining = user ? user.ai_tokens_remaining : 5;
  const tokensLeft = isPremium ? 'Unlimited' : tokensRemaining;
  const isLocked = Boolean(user) && !isPremium && tokensRemaining <= 0;

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const sendMessageText = async (textToSend) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    setMessages((prev) => [...prev, { sender: 'user', text: trimmed }]);
    setInput('');
    setLoading(true);

    try {
      const res = await api.sendChat({
        message: trimmed,
        email: user?.email || '',
        is_premium: isPremium
      });
      setMessages((prev) => [
        ...prev,
        {
          sender: 'ai',
          text: res.reply,
          suggestedProperties: res.suggestedProperties || []
        }
      ]);
      if (user && typeof res.tokens_remaining === 'number') {
        onTokensUpdated(res.tokens_remaining);
      }
    } catch (err) {
      setMessages((prev) => [...prev, { sender: 'ai', text: err.message, suggestedProperties: [] }]);
      if (user && err.message.toLowerCase().includes('token')) {
        onTokensUpdated(0);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSend = (e) => {
    e.preventDefault();
    sendMessageText(input);
  };

  return (
    <div className="bg-[#0D1324] border border-slate-800 rounded-2xl p-4 flex flex-col justify-between space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-indigo-500/20 text-indigo-300">
            <Bot className="w-4 h-4" />
          </div>
          <div>
            <div className="text-sm font-bold text-white">Ask Property AI</div>
            <div className="text-[11px] text-emerald-400">● Live Property & 24-Area Engine</div>
          </div>
        </div>
        <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-slate-900 border border-slate-700 text-amber-300 font-semibold">
          Tokens: {tokensLeft}
        </span>
      </div>

      {/* Quick Property Question Chips */}
      <div className="flex flex-wrap gap-1.5">
        {QUICK_PROMPTS.map((qp) => (
          <button
            key={qp}
            type="button"
            disabled={loading || isLocked}
            onClick={() => sendMessageText(qp)}
            className="text-[10px] px-2.5 py-1 rounded-full bg-slate-900 hover:bg-indigo-500/20 border border-slate-800 hover:border-indigo-400/50 text-slate-300 hover:text-white transition"
          >
            <Sparkles className="w-2.5 h-2.5 inline mr-1 text-amber-400" />
            {qp}
          </button>
        ))}
      </div>

      <div className="max-h-64 min-h-[160px] overflow-y-auto space-y-2.5 pr-1 text-xs">
        {messages.map((m, i) => (
          <div key={i} className="space-y-1.5">
            <div
              className={`p-2.5 rounded-xl leading-relaxed whitespace-pre-line ${
                m.sender === 'user'
                  ? 'bg-amber-400 text-slate-950 font-semibold ml-6'
                  : 'bg-slate-900 text-slate-200 border border-slate-800 mr-2'
              }`}
            >
              {m.text}
            </div>

            {m.suggestedProperties && m.suggestedProperties.length > 0 && (
              <div className="mr-2 space-y-1">
                {m.suggestedProperties.map((sp) => (
                  <button
                    key={sp.id}
                    type="button"
                    onClick={() => onSelectProperty && onSelectProperty(sp.id)}
                    className="w-full text-left px-3 py-2 rounded-xl bg-indigo-950/50 hover:bg-indigo-900/60 border border-indigo-500/30 flex items-center justify-between gap-2 transition"
                  >
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold text-white truncate">{sp.title}</div>
                      <div className="text-[10px] text-slate-300">
                        {sp.area_name} • <span className="text-amber-400 font-bold">{sp.price_display}</span>
                      </div>
                    </div>
                    <span className="text-[10px] text-indigo-300 font-bold shrink-0 flex items-center gap-0.5">
                      Inspect <ArrowUpRight className="w-3 h-3" />
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
        {loading && (
          <div className="p-2.5 rounded-xl bg-slate-900 text-slate-400 border border-slate-800 mr-6 italic">
            Searching live Kolkata properties & locality metrics...
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {isLocked ? (
        <button
          onClick={onGoPremium}
          className="w-full py-2.5 rounded-xl bg-amber-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5"
        >
          <Lock className="w-3.5 h-3.5" /> Token Limit Reached — Upgrade to Premium
        </button>
      ) : (
        <form onSubmit={handleSend} className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about flats, plots, budget, ROI, Metro..."
            className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-400"
          />
          <button
            type="submit"
            disabled={loading}
            className="p-2.5 rounded-xl bg-indigo-500 hover:bg-indigo-400 disabled:opacity-50 text-white transition"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      )}
    </div>
  );
}
