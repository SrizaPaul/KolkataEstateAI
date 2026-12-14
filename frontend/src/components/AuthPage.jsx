import React, { useState } from 'react';
import {
  KeyRound,
  UserPlus,
  Building2,
  Eye,
  EyeOff,
  CheckCircle2,
  ArrowLeft,
  Sparkles,
  LogOut
} from 'lucide-react';
import { api } from '../services/api';

const DEMO_ACCOUNTS = [
  { label: 'Standard User (Arjun Sen)', email: 'arjun@kolkataestate.in', password: 'user123', role: 'user' },
  { label: 'Premium Member (Priya Chatterjee)', email: 'priya@kolkataestate.in', password: 'premium123', role: 'user' },
  { label: 'Constructor (ABC Construction)', email: 'contact@abcconstruction.in', password: 'builder123', role: 'constructor' },
  { label: 'Platform Admin', email: 'admin@kolkataestate.in', password: 'admin123', role: 'admin' }
];

export default function AuthPage({ user, initialMode = 'login', onAuthenticated, onLogout, onBackHome }) {
  const [mode, setMode] = useState(initialMode); // 'login' | 'signup'
  const [role, setRole] = useState('user');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (mode === 'signup') {
      if (!fullName.trim() || fullName.trim().length < 2) {
        setError('Please enter your full name.');
        return;
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters long.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
      if (!agreeTerms) {
        setError('Please accept the KolkataEstate AI Terms & RERA Verification Policy.');
        return;
      }
    }

    setLoading(true);
    try {
      if (mode === 'login') {
        const res = await api.login({ email, password, role });
        setSuccessMsg(`Welcome back, ${res.user.full_name}! Entering marketplace...`);
        setTimeout(() => onAuthenticated(res.user), 450);
      } else {
        const res = await api.register({
          full_name: fullName.trim(),
          email: email.trim(),
          password,
          role
        });
        setSuccessMsg(`Account created for ${res.user.full_name}! Entering marketplace...`);
        setTimeout(() => onAuthenticated(res.user), 450);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto py-2">
      {(onBackHome || user) && (
        <div className="mb-4 flex items-center justify-between">
          {onBackHome ? (
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-2 text-xs font-semibold text-slate-300 hover:text-amber-400 transition"
            >
              <ArrowLeft className="w-4 h-4" /> Back to Kolkata Marketplace
            </button>
          ) : (
            <div />
          )}

          {user && (
            <div className="flex items-center gap-3">
              <span className="text-xs text-slate-400">
                Active session: <strong className="text-white">{user.full_name}</strong> ({user.email})
              </span>
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 hover:bg-rose-500/25 text-xs font-semibold transition"
              >
                <LogOut className="w-3.5 h-3.5" /> Sign Out
              </button>
            </div>
          )}
        </div>
      )}

      <div className="grid lg:grid-cols-12 bg-[#0B1020] border border-slate-800 rounded-3xl overflow-hidden shadow-2xl">
        {/* Left Branding & Trust Column */}
        <div className="lg:col-span-5 bg-gradient-to-br from-[#161e38] via-[#0e152b] to-[#080c18] p-7 sm:p-8 border-b lg:border-b-0 lg:border-r border-slate-800 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/15 border border-amber-400/30 text-amber-300 text-[11px] font-bold">
              <Sparkles className="w-3.5 h-3.5" /> KOLKATAESTATE AI GATEWAY
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-white leading-tight">
              Sign in to Access <span className="text-amber-400">Kolkata Real Estate</span> Intelligence.
            </h1>

            <p className="text-xs text-slate-300 leading-relaxed">
              Log in or create a free account to enter the live 24-locality Kolkata marketplace, chat with Property AI, place counter-bids, and unlock AI Interior Design.
            </p>

            <div className="space-y-2.5 pt-2 text-xs text-slate-200">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>5 Free AI Property Advisor tokens immediately upon sign up</span>
              </div>
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>Real-time counter-bid alerts & permanent payment receipt history</span>
              </div>
              <div className="flex items-start gap-2.5">
                <Building2 className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span>Constructors receive verified builder badge & direct project leads</span>
              </div>
            </div>
          </div>

          <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4 space-y-2">
            <div className="text-[11px] font-bold text-amber-400 uppercase tracking-wider">
              One-Click Demo Credentials
            </div>
            <div className="grid grid-cols-1 gap-1.5">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setRole(acc.role);
                    setEmail(acc.email);
                    setPassword(acc.password);
                    setError('');
                  }}
                  className="flex items-center justify-between text-left px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-[11px] text-slate-200 transition"
                >
                  <span className="font-semibold truncate">{acc.label}</span>
                  <span className="text-[10px] text-amber-400 font-mono shrink-0 ml-2">Autofill →</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Sign In / Sign Up Form Column */}
        <div className="lg:col-span-7 p-7 sm:p-9 space-y-6">
          {/* Mode Toggle Tabs */}
          <div className="grid grid-cols-2 gap-2 bg-slate-950 p-1.5 rounded-2xl border border-slate-800">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
                setSuccessMsg('');
              }}
              className={`py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition ${
                mode === 'login'
                  ? 'bg-amber-400 text-slate-950 shadow'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <KeyRound className="w-4 h-4" /> Sign In (Existing Account)
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setError('');
                setSuccessMsg('');
              }}
              className={`py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition ${
                mode === 'signup'
                  ? 'bg-amber-400 text-slate-950 shadow'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <UserPlus className="w-4 h-4" /> Create New Account
            </button>
          </div>

          <div>
            <h2 className="text-xl font-extrabold text-white">
              {mode === 'login' ? 'Sign in to enter KolkataEstate AI' : 'Create your free KolkataEstate AI account'}
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              {mode === 'login'
                ? 'Select your account role and enter your registered email and password.'
                : 'Choose whether you are joining as a Buyer/Seller or Verified Constructor.'}
            </p>
          </div>

          {/* Role Selector */}
          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1.5">Account Role</label>
            <div className="grid grid-cols-3 gap-2 bg-slate-900 p-1.5 rounded-xl border border-slate-800">
              {[
                { id: 'user', label: 'Buyer / Seller' },
                { id: 'constructor', label: 'Constructor' },
                { id: 'admin', label: 'Admin' }
              ]
                .filter((r) => mode === 'login' || r.id !== 'admin')
                .map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setRole(r.id)}
                    className={`py-2 rounded-lg text-xs font-bold transition ${
                      role === r.id
                        ? 'bg-indigo-500 text-white shadow'
                        : 'text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
            </div>
          </div>

          {error && (
            <div className="text-xs text-rose-300 bg-rose-500/15 border border-rose-500/40 p-3 rounded-xl">
              {error}
            </div>
          )}
          {successMsg && (
            <div className="text-xs text-emerald-300 bg-emerald-500/15 border border-emerald-500/40 p-3 rounded-xl">
              {successMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">
                  {role === 'constructor' ? 'Company / Builder Full Name' : 'Full Name'}
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={role === 'constructor' ? 'e.g. Bengal Skyline Developers' : 'e.g. Sourav Ganguly'}
                  className="w-full bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none"
                />
              </div>
            )}

            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none"
              />
            </div>

            <div className={mode === 'signup' ? 'grid sm:grid-cols-2 gap-3' : ''}>
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Password</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="w-full bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-4 py-2.5 pr-10 text-xs text-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {mode === 'signup' && (
                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1">Confirm Password</label>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className="w-full bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none"
                  />
                </div>
              )}
            </div>

            {mode === 'signup' && (
              <label className="flex items-start gap-2.5 text-[11px] text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={agreeTerms}
                  onChange={(e) => setAgreeTerms(e.target.checked)}
                  className="mt-0.5 accent-amber-400"
                />
                <span>
                  I agree to the KolkataEstate AI Terms of Service, RERA Property Verification Policy, and Escrow Settlement Rules.
                </span>
              </label>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-slate-950 font-extrabold text-xs tracking-wide transition shadow-lg shadow-amber-500/20"
            >
              {loading
                ? 'Authenticating...'
                : mode === 'login'
                ? `Sign In & Enter Marketplace →`
                : `Create Account & Enter Marketplace →`}
            </button>
          </form>

          <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
            <span>{mode === 'login' ? "Don't have an account yet?" : 'Already registered on KolkataEstate AI?'}</span>
            <button
              type="button"
              onClick={() => {
                setMode(mode === 'login' ? 'signup' : 'login');
                setError('');
                setSuccessMsg('');
              }}
              className="text-amber-400 font-bold hover:underline"
            >
              {mode === 'login' ? 'Sign Up Free →' : 'Sign In Here →'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
