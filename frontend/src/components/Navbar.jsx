import React, { useState, useRef, useEffect } from 'react';
import {
  Home,
  MapPin,
  Scale,
  PlusCircle,
  HardHat,
  Crown,
  History,
  Bell,
  UserCheck,
  CheckCheck,
  Tag,
  Gavel,
  TrendingDown,
  BadgeCheck,
  LogIn,
  UserPlus,
  LogOut
} from 'lucide-react';

export default function Navbar({
  activeTab,
  setActiveTab,
  user,
  onOpenAuthPage,
  onLogout,
  notifications = [],
  unreadCount = 0,
  onMarkAllRead,
  onNotificationClick
}) {
  const [openNotif, setOpenNotif] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setOpenNotif(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const navItems = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'map', label: 'Map & Routes', icon: MapPin },
    { id: 'compare', label: 'Compare', icon: Scale },
    { id: 'sell', label: 'Sell & Bids', icon: PlusCircle },
    { id: 'history', label: 'History', icon: History },
    { id: 'constructors', label: 'Constructors', icon: HardHat },
    { id: 'premium', label: 'Premium', icon: Crown }
  ];

  const getNotifIcon = (type) => {
    switch (type) {
      case 'listing_active':
        return <Tag className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />;
      case 'bid_placed':
        return <Gavel className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />;
      case 'counter_bid':
        return <Gavel className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />;
      case 'lower_bid':
        return <TrendingDown className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />;
      case 'property_sold':
        return <BadgeCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />;
      default:
        return <Bell className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />;
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-[#060913]/95 backdrop-blur-md border-b border-slate-800/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        <button onClick={() => setActiveTab('home')} className="flex items-center gap-2.5 text-left shrink-0">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center text-slate-950 font-black shadow-lg shadow-amber-500/20">
            KE
          </div>
          <div>
            <div className="text-base sm:text-lg font-bold tracking-tight text-white">
              KolkataEstate <span className="text-amber-400">AI</span>
            </div>
            <div className="text-[10px] text-slate-400 -mt-1">All Kolkata Real Estate</div>
          </div>
        </button>

        <nav className="hidden lg:flex items-center gap-1 bg-slate-900/80 p-1 rounded-full border border-slate-800">
          {navItems.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition ${
                  active
                    ? 'bg-amber-400 text-slate-950 font-semibold shadow'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          {/* Interactive Notifications Bell */}
          {user && (
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setOpenNotif((prev) => !prev)}
                title="Notifications"
                className="relative p-2 rounded-full bg-slate-900 border border-slate-800 text-slate-300 hover:text-amber-400 transition"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-[10px] font-bold text-white flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>

              {openNotif && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-[#0B1020] border border-slate-700 rounded-2xl shadow-2xl overflow-hidden z-50">
                  <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
                    <div>
                      <div className="text-xs font-bold text-white">Notifications</div>
                      <div className="text-[10px] text-slate-400">
                        Listing status, counter-bids, lower bids & sold alerts
                      </div>
                    </div>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={() => onMarkAllRead && onMarkAllRead()}
                        className="text-[11px] text-amber-400 hover:underline flex items-center gap-1 font-semibold"
                      >
                        <CheckCheck className="w-3.5 h-3.5" /> Mark all read
                      </button>
                    )}
                  </div>

                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-800/70">
                    {notifications.length === 0 ? (
                      <div className="p-6 text-center space-y-1">
                        <div className="text-xs font-semibold text-slate-300">No notifications yet</div>
                        <p className="text-[11px] text-slate-500 leading-relaxed">
                          You will receive alerts here when you list an active property, receive a lower bid or counter-bid, or when a property is sold.
                        </p>
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            setOpenNotif(false);
                            if (onNotificationClick) onNotificationClick(n);
                          }}
                          className={`w-full text-left px-4 py-3 hover:bg-slate-900/80 transition flex items-start gap-2.5 ${
                            !n.is_read ? 'bg-amber-400/5' : ''
                          }`}
                        >
                          {getNotifIcon(n.type)}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-white truncate">{n.title}</span>
                              {!n.is_read && <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />}
                            </div>
                            <p className="text-[11px] text-slate-300 leading-snug mt-0.5">{n.message}</p>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Auth Controls: Logged-In Profile + Switch/Logout OR Login & Sign Up Buttons */}
          {user ? (
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => onOpenAuthPage('login')}
                title="Switch Account or Manage Login"
                className="flex items-center gap-2 pl-3 pr-2 py-1.5 rounded-full bg-slate-900 border border-slate-700 hover:border-amber-400/60 transition"
              >
                <div className="text-right">
                  <div className="text-xs font-semibold text-white leading-tight">{user.full_name}</div>
                  <div className="text-[10px] uppercase tracking-wider text-amber-400">
                    {user.role} {user.is_premium ? '• PREMIUM' : '• STANDARD'}
                  </div>
                </div>
                <div className="w-8 h-8 rounded-full bg-amber-400/20 border border-amber-400/40 flex items-center justify-center text-amber-300">
                  <UserCheck className="w-4 h-4" />
                </div>
              </button>
              <button
                type="button"
                onClick={onLogout}
                title="Sign Out"
                className="p-2 rounded-full bg-slate-900 border border-slate-800 text-slate-400 hover:text-rose-400 hover:border-rose-500/40 transition"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onOpenAuthPage('login')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-white transition"
              >
                <LogIn className="w-3.5 h-3.5 text-amber-400" /> Login
              </button>
              <button
                type="button"
                onClick={() => onOpenAuthPage('signup')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold transition shadow"
              >
                <UserPlus className="w-3.5 h-3.5" /> Sign Up
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="flex lg:hidden overflow-x-auto gap-1 px-4 py-2 border-t border-slate-800/70">
        {navItems.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs whitespace-nowrap ${
              activeTab === id ? 'bg-amber-400 text-slate-950 font-semibold' : 'bg-slate-900 text-slate-300'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            {label}
          </button>
        ))}
      </div>
    </header>
  );
}
