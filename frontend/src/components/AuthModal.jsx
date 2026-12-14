import React, { useState } from 'react';
import { X, KeyRound, UserPlus } from 'lucide-react';
import { api } from '../services/api';

const DEMO_ACCOUNTS = [
  { label: 'Standard User (Arjun)', email: 'arjun@kolkataestate.in', password: 'user123', role: 'user' },
  { label: 'Premium User (Priya)', email: 'priya@kolkataestate.in', password: 'premium123', role: 'user' },
  { label: 'Constructor (ABC)', email: 'contact@abcconstruction.in', password: 'builder123', role: 'constructor' },
  { label: 'Admin', email: 'admin@kolkataestate.in', password: 'admin123', role: 'admin' }
];

export default function AuthModal({ initialMode = 'login', onClose, onAuthenticated, onOpenFullAuthPage }) {
  const [mode, setMode] = useState(initialMode);
  const [role, setRole] = useState('user');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('arjun@kolkataestate.in');
  const [password, setPassword] = useState('user123');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      if (mode === 'login') {
        const res = await api.login({ email, password, role });
        onAuthenticated(res.user);
        onClose();
      } else {
        const res = await api.register({ full_name: fullName, email, password, role });
        onAuthenticated(res.user);
        onClose();
      }
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#0B1020] border border-slate-700 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            {mode === 'login' ? (
              <>
                <KeyRound className="w-5 h-5 text-amber-400" /> Sign In
              </>
            ) : (
              <>
                <UserPlus className="w-5 h-5 text-amber-400" /> Create Account
              </>
            )}
          </h3>
          <button onClick={onClose} className="p-1.5 rounded-full bg-slate-900 text-slate-300">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`py-2 rounded-lg text-xs font-bold transition ${
              mode === 'login' ? 'bg-amber-400 text-slate-950' : 'text-slate-300'
            }`}
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setEmail('');
              setPassword('');
              setError('');
            }}
            className={`py-2 rounded-lg text-xs font-bold transition ${
              mode === 'signup' ? 'bg-amber-400 text-slate-950' : 'text-slate-300'
            }`}
          >
            Sign Up
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2 bg-slate-900 p-1 rounded-xl border border-slate-800">
          {[
            { id: 'user', label: 'User' },
            { id: 'constructor', label: 'Constructor' },
            { id: 'admin', label: 'Admin' }
          ]
            .filter((r) => mode === 'login' || r.id !== 'admin')
            .map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setRole(r.id)}
                className={`py-1.5 rounded-lg text-xs font-bold transition ${
                  role === r.id ? 'bg-indigo-500 text-white' : 'text-slate-300'
                }`}
              >
                {r.label}
              </button>
            ))}
        </div>

        {error && <div className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/30 p-2.5 rounded-xl">{error}</div>}

        <form onSubmit={handleSubmit} className="space-y-3">
          {mode === 'signup' && (
            <div>
              <label className="text-xs text-slate-400 block mb-1">Full Name</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Enter your full name"
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white"
              />
            </div>
          )}
          <div>
            <label className="text-xs text-slate-400 block mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white"
            />
          </div>
          <div>
            <label className="text-xs text-slate-400 block mb-1">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white"
            />
          </div>
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs"
          >
            {mode === 'login' ? `Sign In as ${role.toUpperCase()}` : 'Create Account & Continue'}
          </button>
        </form>

        {onOpenFullAuthPage && (
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenFullAuthPage(mode);
            }}
            className="w-full text-center text-[11px] text-amber-400 hover:underline font-semibold"
          >
            Open Full Login / Sign Up Portal Page →
          </button>
        )}

        {mode === 'login' && (
          <div className="border-t border-slate-800 pt-3 space-y-2">
            <div className="text-[11px] text-slate-400">Quick Demo Switch:</div>
            <div className="grid grid-cols-2 gap-1.5">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => {
                    setRole(acc.role);
                    setEmail(acc.email);
                    setPassword(acc.password);
                  }}
                  className="text-left px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-[11px] text-slate-200 truncate"
                >
                  {acc.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
