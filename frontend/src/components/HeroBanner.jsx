import React, { useMemo } from 'react';
import { Search, MapPin, Sparkles, Building2, ShieldCheck, RotateCcw } from 'lucide-react';
import AreaSearchSelect from './AreaSearchSelect';

export default function HeroBanner({ filters, setFilters, areas, purposeCategories, totalCount }) {
  const areaCount = Object.keys(areas || {}).length || 24;
  const purposes = ['All', ...Object.keys(purposeCategories || {})];

  const availableCategories = useMemo(() => {
    if (!purposeCategories) return ['All'];
    if (filters.purpose && filters.purpose !== 'All' && purposeCategories[filters.purpose]) {
      return ['All', ...purposeCategories[filters.purpose]];
    }
    const allCats = Object.values(purposeCategories).flat();
    return ['All', ...allCats];
  }, [purposeCategories, filters.purpose]);

  return (
    <section className="relative overflow-visible rounded-3xl border border-slate-800 bg-gradient-to-r from-[#090d1c] via-[#1b1626] to-[#2c1914] p-6 sm:p-10 shadow-2xl">
      <div
        className="absolute inset-0 opacity-25 bg-cover bg-center rounded-3xl pointer-events-none"
        style={{
          backgroundImage:
            "url('https://images.unsplash.com/photo-1558431382-27e303142255?auto=format&fit=crop&w=1600&q=80')"
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-r from-[#060913] via-[#060913]/85 to-transparent rounded-3xl pointer-events-none" />

      <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-8">
        <div className="max-w-2xl space-y-5">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-400/10 border border-amber-400/30 text-amber-300 text-xs font-semibold tracking-wider uppercase">
            <Sparkles className="w-3.5 h-3.5" /> Complete Kolkata AI Property Platform ({areaCount} Localities)
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-tight">
            Don't just find a property. <br />
            <span className="text-amber-400">Understand it.</span>
          </h1>

          <p className="text-slate-300 text-sm sm:text-base max-w-xl">
            Search across <strong className="text-white">all 24 Kolkata localities</strong>—from Alipore, Ballygunge & EM Bypass
            to New Town, Salt Lake, Howrah, Joka & Madhyamgram—with live street maps, Metro routes, and verified builders.
          </p>

          {/* Searchable Kolkata Locality + Purpose + 16 Property Categories Scanner */}
          <div className="bg-[#0B1020]/95 p-3.5 rounded-2xl border border-slate-700/80 shadow-xl space-y-3">
            <div className="grid sm:grid-cols-2 gap-2.5">
              <div className="flex items-center gap-2 bg-slate-900 border border-slate-700 focus-within:border-amber-400 px-3.5 py-2.5 rounded-xl">
                <Search className="w-4 h-4 text-amber-400 shrink-0" />
                <input
                  type="text"
                  value={filters.q}
                  onChange={(e) => setFilters({ ...filters, q: e.target.value })}
                  placeholder="Keyword (e.g. 3BHK, Metro, Quest Mall, Warehouse)..."
                  className="bg-transparent w-full text-xs sm:text-sm text-white placeholder-slate-400 focus:outline-none"
                />
              </div>

              <AreaSearchSelect
                areas={areas}
                value={filters.area}
                onChange={(selectedArea) => setFilters({ ...filters, area: selectedArea })}
                placeholder="Search any of 24 Kolkata localities..."
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-2.5">
              <select
                value={filters.purpose}
                onChange={(e) => setFilters({ ...filters, purpose: e.target.value, category: 'All' })}
                className="bg-slate-900 text-xs sm:text-sm text-slate-200 px-3.5 py-2.5 rounded-xl border border-slate-700 focus:border-amber-400 focus:outline-none"
              >
                {purposes.map((p) => (
                  <option key={p} value={p}>
                    {p === 'All' ? 'Purpose: All (Residential / Commercial / Industrial / Land)' : `Purpose: ${p}`}
                  </option>
                ))}
              </select>

              <select
                value={filters.category}
                onChange={(e) => setFilters({ ...filters, category: e.target.value })}
                className="bg-slate-900 text-xs sm:text-sm text-slate-200 px-3.5 py-2.5 rounded-xl border border-slate-700 focus:border-amber-400 focus:outline-none"
              >
                {availableCategories.map((c) => (
                  <option key={c} value={c}>
                    {c === 'All' ? `Property Type: All (${availableCategories.length - 1} Options)` : `Type: ${c}`}
                  </option>
                ))}
              </select>
            </div>

            {(filters.q || filters.area !== 'All' || filters.purpose !== 'All' || filters.category !== 'All') && (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                <div className="flex flex-wrap items-center gap-1.5 text-slate-300">
                  <span className="text-slate-400">Active filters:</span>
                  {filters.q && (
                    <span className="px-2 py-0.5 rounded-full bg-amber-400/15 text-amber-300 border border-amber-400/30">
                      Keyword: "{filters.q}"
                    </span>
                  )}
                  {filters.area !== 'All' && (
                    <span className="px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-400/30">
                      Area: {filters.area}
                    </span>
                  )}
                  {filters.purpose !== 'All' && (
                    <span className="px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-400/30">
                      Purpose: {filters.purpose}
                    </span>
                  )}
                  {filters.category !== 'All' && (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-400/30">
                      Type: {filters.category}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setFilters({ q: '', area: 'All', purpose: 'All', category: 'All' })}
                  className="inline-flex items-center gap-1 text-amber-400 hover:text-amber-300 font-semibold"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Reset All Filters
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right Telemetry Card */}
        <div className="bg-[#0B1020]/90 backdrop-blur-md border border-slate-700/80 rounded-2xl p-4 flex items-center gap-5 self-start lg:self-end">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-indigo-500/20 text-indigo-300">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <div className="text-lg font-bold text-white">{totalCount} Active</div>
              <div className="text-[11px] text-slate-400">Kolkata Listings</div>
            </div>
          </div>
          <div className="h-8 w-px bg-slate-800" />
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-500/20 text-amber-300">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <div className="text-lg font-bold text-white">{areaCount} Areas</div>
              <div className="text-[11px] text-slate-400">Full City Indexed</div>
            </div>
          </div>
          <div className="h-8 w-px bg-slate-800" />
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-300">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="text-lg font-bold text-white">16 Types</div>
              <div className="text-[11px] text-slate-400">Residential to Land</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
