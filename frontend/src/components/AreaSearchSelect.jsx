import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Search, MapPin, X } from 'lucide-react';

export default function AreaSearchSelect({
  areas = {},
  value = 'All',
  onChange,
  includeAll = true,
  placeholder = 'Type any Kolkata area (Alipore, New Town, Joka, Howrah, Ballygunge...)'
}) {
  const areaList = useMemo(() => Object.values(areas || {}).sort((a, b) => a.name.localeCompare(b.name)), [areas]);
  const [query, setQuery] = useState(value === 'All' ? '' : value);
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef(null);

  useEffect(() => {
    setQuery(value === 'All' ? '' : value);
  }, [value]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return areaList;
    return areaList.filter(
      (a) =>
        a.name.toLowerCase().includes(q) ||
        (a.region && a.region.toLowerCase().includes(q)) ||
        (a.landmarks && a.landmarks.toLowerCase().includes(q))
    );
  }, [areaList, query]);

  return (
    <div ref={wrapperRef} className="relative w-full">
      <div className="flex items-center gap-2 bg-slate-900 border border-slate-700 focus-within:border-amber-400 rounded-xl px-3.5 py-2.5">
        <Search className="w-4 h-4 text-amber-400 shrink-0" />
        <input
          type="text"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
            if (!e.target.value.trim() && includeAll) {
              onChange('All');
            }
          }}
          placeholder={placeholder}
          className="bg-transparent w-full text-xs sm:text-sm text-white placeholder-slate-400 focus:outline-none"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              onChange(includeAll ? 'All' : areaList[0]?.name || 'New Town');
              setOpen(false);
            }}
            className="text-slate-400 hover:text-white"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {open && (
        <div className="absolute z-50 mt-1.5 w-full max-h-64 overflow-y-auto rounded-2xl bg-[#0B1020] border border-slate-700 shadow-2xl divide-y divide-slate-800/70">
          {includeAll && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                onChange('All');
                setOpen(false);
              }}
              className={`w-full text-left px-3.5 py-2.5 text-xs hover:bg-slate-800/80 flex items-center justify-between ${
                value === 'All' ? 'text-amber-400 font-bold' : 'text-slate-200'
              }`}
            >
              <span>All Kolkata Localities ({areaList.length} Areas)</span>
              <span className="text-[10px] text-slate-400">Citywide</span>
            </button>
          )}

          {filtered.length === 0 ? (
            <div className="px-3.5 py-3 text-xs text-slate-400">No Kolkata area matched "{query}".</div>
          ) : (
            filtered.map((area) => (
              <button
                key={area.name}
                type="button"
                onClick={() => {
                  setQuery(area.name);
                  onChange(area.name);
                  setOpen(false);
                }}
                className={`w-full text-left px-3.5 py-2.5 text-xs hover:bg-slate-800/80 flex items-center justify-between gap-2 ${
                  value === area.name ? 'bg-amber-400/10 text-amber-300 font-bold' : 'text-slate-200'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <div className="truncate">
                    <div className="font-semibold truncate">{area.name}</div>
                    <div className="text-[10px] text-slate-400 truncate">{area.region} • {area.landmarks}</div>
                  </div>
                </div>
                <span className="text-[11px] font-bold text-amber-400 shrink-0">
                  ₹{area.basePerSqft}/sq.ft
                </span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
