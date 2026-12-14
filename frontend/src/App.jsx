import React, { useEffect, useState, useCallback } from 'react';
import { Sparkles, TrendingUp, MapPin, Crown, ArrowRight, LogIn, UserPlus } from 'lucide-react';
import { api } from './services/api';
import Navbar from './components/Navbar';
import HeroBanner from './components/HeroBanner';
import PropertyCard from './components/PropertyCard';
import PropertyModal from './components/PropertyModal';
import MapView from './components/MapView';
import CompareView from './components/CompareView';
import SellLandView from './components/SellLandView';
import HistoryView from './components/HistoryView';
import ConstructorsView from './components/ConstructorsView';
import PremiumView from './components/PremiumView';
import ChatWidget from './components/ChatWidget';
import PaymentModal from './components/PaymentModal';
import AuthModal from './components/AuthModal';
import AuthPage from './components/AuthPage';

export default function App() {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('kolkata_estate_user');
      if (saved) return JSON.parse(saved);
    } catch {}
    return null;
  });

  const [activeTab, setActiveTab] = useState(() => {
    try {
      const saved = localStorage.getItem('kolkata_estate_user');
      if (saved) return 'home';
    } catch {}
    return 'auth';
  });
  const [authInitialMode, setAuthInitialMode] = useState('login');

  const [filters, setFilters] = useState({ q: '', area: 'All', purpose: 'All', category: 'All' });
  const [properties, setProperties] = useState([]);
  const [areas, setAreas] = useState({});
  const [purposeCategories, setPurposeCategories] = useState({});
  const [constructors, setConstructors] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [savedIds, setSavedIds] = useState([]);

  const [selectedProperty, setSelectedProperty] = useState(null);
  const [mapFocusProperty, setMapFocusProperty] = useState(null);
  const [checkoutProperty, setCheckoutProperty] = useState(null);
  const [showAuth, setShowAuth] = useState(false);

  const handleSetUser = (nextUserOrUpdater) => {
    setUser((prev) => {
      const resolved = typeof nextUserOrUpdater === 'function' ? nextUserOrUpdater(prev) : nextUserOrUpdater;
      try {
        if (resolved) {
          localStorage.setItem('kolkata_estate_user', JSON.stringify(resolved));
        } else {
          localStorage.removeItem('kolkata_estate_user');
        }
      } catch {}
      return resolved;
    });
  };

  const handleAuthenticatedSuccess = (loggedInUser) => {
    handleSetUser(loggedInUser);
    setActiveTab('home');
  };

  const handleLogout = () => {
    handleSetUser(null);
    setNotifications([]);
    setUnreadCount(0);
    setAuthInitialMode('login');
    setActiveTab('auth');
  };

  const openAuthPage = (mode = 'login') => {
    setAuthInitialMode(mode);
    setActiveTab('auth');
  };

  const loadNotifications = useCallback(async () => {
    if (!user?.email) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }
    try {
      const res = await api.getNotifications(user.email);
      setNotifications(res.notifications || []);
      setUnreadCount(res.unreadCount || 0);
    } catch (err) {
      console.error('Failed to load notifications:', err);
    }
  }, [user?.email]);

  const loadData = useCallback(async () => {
    try {
      const [propRes, constRes] = await Promise.all([api.getProperties(filters), api.getConstructors()]);
      setProperties(propRes.properties || []);
      setAreas(propRes.areas || {});
      setPurposeCategories(propRes.purposeCategories || {});
      setConstructors(constRes.constructors || []);
      await loadNotifications();
    } catch (err) {
      console.error('Failed to load KolkataEstate AI data:', err);
    }
  }, [filters, loadNotifications]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleMarkAllRead = async () => {
    if (!user?.email) return;
    try {
      await api.markNotificationsRead(user.email);
      await loadNotifications();
    } catch (err) {
      console.error(err);
    }
  };

  const handleNotificationClick = async (notif) => {
    if (!user?.email) return;
    try {
      if (!notif.is_read) {
        await api.markNotificationsRead(user.email, notif.id);
        await loadNotifications();
      }
      if (notif.type === 'listing_active') {
        setActiveTab('sell');
      } else if (notif.type === 'bid_placed' || notif.type === 'property_sold') {
        setActiveTab('history');
      } else if (notif.title && notif.title.toLowerCase().includes('seller countered')) {
        setActiveTab('history');
      } else {
        setActiveTab('sell');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const toggleSave = (id) => {
    setSavedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const handleOpenOnMap = (prop) => {
    setMapFocusProperty(prop);
    setActiveTab('map');
  };

  const handleSelectPropertyById = async (propId) => {
    const existing = properties.find((p) => p.id === propId);
    if (existing) {
      setSelectedProperty(existing);
      return;
    }
    try {
      const res = await api.getPropertyDetails(propId);
      if (res.property) setSelectedProperty(res.property);
    } catch (err) {
      console.error(err);
    }
  };

  // First-screen Login / Signup Gate before landing on the main marketplace surface
  if (!user || activeTab === 'auth') {
    return (
      <div className="min-h-screen bg-[#060913] text-slate-100 flex flex-col justify-between">
        <header className="border-b border-slate-800/80 bg-[#060913]/95 backdrop-blur-md">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center text-slate-950 font-black shadow-lg shadow-amber-500/20">
                KE
              </div>
              <div>
                <div className="text-base sm:text-lg font-bold tracking-tight text-white">
                  KolkataEstate <span className="text-amber-400">AI</span>
                </div>
                <div className="text-[10px] text-slate-400 -mt-1">All Kolkata Real Estate • Verified Access</div>
              </div>
            </div>

            {user ? (
              <button
                type="button"
                onClick={() => setActiveTab('home')}
                className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs transition"
              >
                Enter Marketplace →
              </button>
            ) : (
              <div className="text-xs text-slate-400">
                Sign in required to enter KolkataEstate AI
              </div>
            )}
          </div>
        </header>

        <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-8 my-auto">
          <AuthPage
            user={user}
            initialMode={authInitialMode}
            onAuthenticated={handleAuthenticatedSuccess}
            onLogout={handleLogout}
            onBackHome={user ? () => setActiveTab('home') : null}
          />
        </main>

        <footer className="border-t border-slate-900 py-4 text-center text-[11px] text-slate-500">
          KolkataEstate AI • 24 Kolkata Localities • RERA Verified Marketplace & AI Property Intelligence
        </footer>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#060913] text-slate-100 pb-12">
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        user={user}
        onOpenAuthPage={openAuthPage}
        onLogout={handleLogout}
        notifications={notifications}
        unreadCount={unreadCount}
        onMarkAllRead={handleMarkAllRead}
        onNotificationClick={handleNotificationClick}
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 space-y-8">
        {activeTab === 'home' && (
          <>
            {/* Signed-in Account Bar */}
            <div className="bg-gradient-to-r from-[#0e152b] via-[#121933] to-[#0B1020] border border-slate-800 rounded-2xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-slate-300">
                Signed in as <strong className="text-white">{user.full_name}</strong> ({user.email}) •{' '}
                <span className="text-amber-400 font-semibold uppercase">{user.role}</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openAuthPage('login')}
                  className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 transition"
                >
                  Switch Account / Portal
                </button>
                <button
                  type="button"
                  onClick={() => openAuthPage('signup')}
                  className="px-3 py-1.5 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/40 text-xs font-bold text-amber-300 transition"
                >
                  + Register New Account
                </button>
              </div>
            </div>

            <HeroBanner
              filters={filters}
              setFilters={setFilters}
              areas={areas}
              purposeCategories={purposeCategories}
              totalCount={properties.length}
            />

            {/* 3-Pillar Intelligence Strip */}
            <section className="grid md:grid-cols-4 gap-4">
              <div className="bg-[#0B1020] border border-slate-800 rounded-2xl p-5 flex flex-col justify-center">
                <div className="text-[11px] font-bold text-amber-400 uppercase tracking-wider">Why KolkataEstate AI</div>
                <h2 className="text-xl font-extrabold text-white mt-1">
                  Property search, <span className="text-amber-400">reimagined.</span>
                </h2>
                <p className="text-xs text-slate-400 mt-2">
                  Covering all 24 Kolkata localities with Metro/bazar valuation logic, route maps, and bid/receipt history.
                </p>
              </div>

              <div
                onClick={() => setActiveTab('compare')}
                className="cursor-pointer bg-gradient-to-br from-indigo-950/60 to-[#0B1020] border border-indigo-500/30 hover:border-indigo-400 rounded-2xl p-5 space-y-2 transition"
              >
                <Sparkles className="w-6 h-6 text-indigo-400" />
                <div className="text-sm font-bold text-white">01. 24-Area Intelligence</div>
                <p className="text-xs text-slate-300">
                  Compare any Kolkata locality side by side with waterlogging alerts & sq.ft pricing drivers.
                </p>
                <div className="text-xs text-indigo-300 font-semibold flex items-center gap-1 pt-1">
                  Compare localities <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </div>

              <div
                onClick={() => setActiveTab('map')}
                className="cursor-pointer bg-gradient-to-br from-cyan-950/50 to-[#0B1020] border border-cyan-500/30 hover:border-cyan-400 rounded-2xl p-5 space-y-2 transition"
              >
                <MapPin className="w-6 h-6 text-cyan-400" />
                <div className="text-sm font-bold text-white">02. Live Street & Route Map</div>
                <p className="text-xs text-slate-300">
                  See exact street pins, distance from Howrah/Sealdah/Airport, and turn-by-turn routes.
                </p>
                <div className="text-xs text-cyan-300 font-semibold flex items-center gap-1 pt-1">
                  Open route map <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </div>

              <div
                onClick={() => setActiveTab('history')}
                className="cursor-pointer bg-gradient-to-br from-amber-950/40 to-[#0B1020] border border-amber-500/30 hover:border-amber-400 rounded-2xl p-5 space-y-2 transition"
              >
                <TrendingUp className="w-6 h-6 text-amber-400" />
                <div className="text-sm font-bold text-white">03. Bid & Payment History</div>
                <p className="text-xs text-slate-300">
                  Track every counter-bid negotiation step and download permanent purchase payment receipts.
                </p>
                <div className="text-xs text-amber-300 font-semibold flex items-center gap-1 pt-1">
                  View history ledger <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </div>
            </section>

            {/* Properties Grid + AI Assistant & Premium */}
            <section className="grid lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-8 bg-[#0B1020] border border-slate-800 rounded-3xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-[11px] text-amber-400 font-semibold">Live Kolkata Marketplace</div>
                    <h2 className="text-xl font-extrabold text-white">
                      {filters.area === 'All' ? 'All Kolkata Properties & Land' : `Properties in ${filters.area}`}
                    </h2>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {['All', 'Residential', 'Commercial', 'Industrial', 'Personal / Land'].map((purp) => (
                      <button
                        key={purp}
                        onClick={() => setFilters({ ...filters, purpose: purp, category: 'All' })}
                        className={`px-3 py-1 rounded-full text-xs font-semibold transition ${
                          filters.purpose === purp
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-slate-900 text-slate-300 border border-slate-800'
                        }`}
                      >
                        {purp}
                      </button>
                    ))}
                  </div>
                </div>

                {properties.length === 0 ? (
                  <div className="p-8 text-center text-sm text-slate-400 bg-slate-900/50 rounded-2xl border border-slate-800 space-y-3">
                    <div>No Kolkata listings matched this exact combination of filters.</div>
                    <button
                      type="button"
                      onClick={() => setFilters({ q: '', area: 'All', purpose: 'All', category: 'All' })}
                      className="px-4 py-2 rounded-xl bg-amber-400 text-slate-950 font-bold text-xs hover:bg-amber-300 transition"
                    >
                      Clear All Filters & Show All Listings
                    </button>
                  </div>
                ) : (
                  <div className="grid sm:grid-cols-2 gap-4">
                    {properties.map((prop) => (
                      <PropertyCard
                        key={prop.id}
                        property={prop}
                        onSelect={setSelectedProperty}
                        onViewOnMap={handleOpenOnMap}
                        isSaved={savedIds.includes(prop.id)}
                        onToggleSave={toggleSave}
                      />
                    ))}
                  </div>
                )}
              </div>

              <div className="lg:col-span-4 space-y-5">
                <ChatWidget
                  user={user}
                  onTokensUpdated={(tokens) =>
                    handleSetUser((prev) => (prev ? { ...prev, ai_tokens_remaining: tokens } : prev))
                  }
                  onGoPremium={() => setActiveTab('premium')}
                  onSelectProperty={handleSelectPropertyById}
                />

                <div className="bg-gradient-to-br from-amber-500/20 via-[#15121e] to-[#0D1324] border border-amber-400/40 rounded-2xl p-5 space-y-3">
                  <div className="flex items-center gap-2 text-amber-400 font-bold text-sm">
                    <Crown className="w-5 h-5" /> Unlock Monthly Premium
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Get ₹0 platform fees, unlimited AI Property Advisor tokens, seller cashback, and the AI House & Interior Design Studio.
                  </p>
                  <button
                    onClick={() => setActiveTab('premium')}
                    className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs transition"
                  >
                    Explore Premium →
                  </button>
                </div>
              </div>
            </section>
          </>
        )}

        {activeTab === 'map' && (
          <MapView
            properties={properties}
            initialSelectedProperty={mapFocusProperty}
            onSelectProperty={setSelectedProperty}
          />
        )}
        {activeTab === 'compare' && (
          <CompareView areas={areas} properties={properties} onSelectProperty={setSelectedProperty} />
        )}
        {activeTab === 'sell' && (
          <SellLandView
            user={user}
            areas={areas}
            purposeCategories={purposeCategories}
            properties={properties}
            onPropertyCreated={loadData}
          />
        )}
        {activeTab === 'history' && <HistoryView user={user} onRefreshGlobal={loadData} />}
        {activeTab === 'constructors' && <ConstructorsView constructors={constructors} />}
        {activeTab === 'premium' && <PremiumView user={user} onUserUpdated={handleSetUser} />}
      </main>

      <PropertyModal
        property={selectedProperty}
        user={user}
        onClose={() => setSelectedProperty(null)}
        onBookProperty={(prop) => {
          setSelectedProperty(null);
          setCheckoutProperty(prop);
        }}
        onViewOnMap={handleOpenOnMap}
        onRefresh={loadData}
      />

      <PaymentModal
        property={checkoutProperty}
        user={user}
        onClose={() => setCheckoutProperty(null)}
        onRequireAuth={() => openAuthPage('login')}
        onSuccess={(receipt) => {
          if (receipt.cashback > 0) {
            handleSetUser((prev) =>
              prev ? { ...prev, wallet_cashback: (prev.wallet_cashback || 0) + receipt.cashback } : prev
            );
          }
          loadData();
        }}
      />

      {showAuth && (
        <AuthModal
          onClose={() => setShowAuth(false)}
          onAuthenticated={handleAuthenticatedSuccess}
          onOpenFullAuthPage={(m) => openAuthPage(m)}
        />
      )}
    </div>
  );
}
