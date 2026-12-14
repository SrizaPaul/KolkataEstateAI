import React, { useState } from 'react';
import { Scale, TrendingUp, CheckCircle2, AlertTriangle, Plus, X } from 'lucide-react';
import AreaSearchSelect from './AreaSearchSelect';

export default function CompareView({ areas, properties, onSelectProperty }) {
  const [selectedAreas, setSelectedAreas] = useState(['New Town', 'Alipore', 'Garia']);
  const [searchToAdd, setSearchToAdd] = useState('Salt Lake');
  const [chartArea, setChartArea] = useState('New Town');

  const handleAddArea = (areaName) => {
    if (!areaName || areaName === 'All') return;
    setSearchToAdd(areaName);
    if (!selectedAreas.includes(areaName)) {
      if (selectedAreas.length >= 3) {
        setSelectedAreas([...selectedAreas.slice(1), areaName]);
      } else {
        setSelectedAreas([...selectedAreas, areaName]);
      }
    }
  };

  const removeArea = (name) => {
    if (selectedAreas.length > 2) {
      setSelectedAreas(selectedAreas.filter((a) => a !== name));
    }
  };

  const activeTrend = areas?.[chartArea]?.history || [];
  const maxRate = Math.max(...activeTrend.map((d) => d.avgRate), 15000);

  return (
    <div className="space-y-8">
      {/* Searchable Multi-City / Locality Comparison across all 24 Kolkata Areas */}
      <div className="bg-[#0B1020] border border-slate-800 rounded-3xl p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <Scale className="w-5 h-5 text-amber-400" /> Compare Any Kolkata Localities Side-by-Side
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Search and add any of the 24 Kolkata localities (up to 3) to compare sq.ft rates, platform fees & monsoon risks.
            </p>
          </div>

          <div className="w-full md:w-80 flex items-center gap-2">
            <AreaSearchSelect
              areas={areas}
              value={searchToAdd}
              includeAll={false}
              onChange={handleAddArea}
              placeholder="Search locality to add to comparison..."
            />
            <button
              type="button"
              onClick={() => handleAddArea(searchToAdd)}
              className="p-2.5 rounded-xl bg-amber-400 text-slate-950 font-bold shrink-0"
              title="Add Locality"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          {selectedAreas.map((name) => {
            const info = areas?.[name];
            if (!info) return null;
            return (
              <div key={name} className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-3 relative">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-lg font-extrabold text-white">{name}</h3>
                    <span className="text-[11px] text-slate-400">{info.region}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] uppercase px-2 py-0.5 rounded-full bg-amber-400/15 text-amber-300 border border-amber-400/30">
                      {info.zoneTier}
                    </span>
                    {selectedAreas.length > 2 && (
                      <button
                        onClick={() => removeArea(name)}
                        className="p-1 rounded-full bg-slate-800 text-slate-400 hover:text-white"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 bg-slate-950 p-3 rounded-xl border border-slate-800">
                  <div>
                    <div className="text-[11px] text-slate-400">Avg Rate</div>
                    <div className="text-base font-bold text-amber-400">₹{info.basePerSqft.toLocaleString('en-IN')}/sq.ft</div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-400">Platform Fee</div>
                    <div className="text-base font-bold text-white">{info.feePercent}%</div>
                  </div>
                </div>

                <p className="text-xs text-slate-300">{info.whyExpensive}</p>

                <div className="space-y-1.5">
                  <div className="text-[11px] font-bold text-emerald-400">ADVANTAGES</div>
                  {info.pros.map((p, idx) => (
                    <div key={idx} className="flex items-start gap-1.5 text-xs text-slate-300">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{p}</span>
                    </div>
                  ))}
                </div>

                <div className="space-y-1.5">
                  <div className="text-[11px] font-bold text-rose-400">DISADVANTAGES</div>
                  {info.cons.map((c, idx) => (
                    <div key={idx} className="flex items-start gap-1.5 text-xs text-slate-300">
                      <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
                      <span>{c}</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Price History & Forecast Graph for any selected locality */}
      <div className="bg-[#0B1020] border border-slate-800 rounded-3xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-emerald-400" /> Price History & 2027–2028 Forecast ({chartArea})
            </h3>
            <p className="text-xs text-slate-400">
              Search any Kolkata locality to inspect historical appreciation and future ROI.
            </p>
          </div>
          <div className="w-full sm:w-72">
            <AreaSearchSelect
              areas={areas}
              value={chartArea}
              includeAll={false}
              onChange={(val) => val && val !== 'All' && setChartArea(val)}
              placeholder="Select locality for graph..."
            />
          </div>
        </div>

        <div className="grid grid-cols-7 gap-3 items-end h-52 pt-6 px-2 bg-slate-950/70 rounded-2xl border border-slate-800 p-4">
          {activeTrend.map((point) => {
            const heightPct = Math.max(12, Math.round((point.avgRate / maxRate) * 100));
            const isForecast = point.year.includes('Est');
            return (
              <div key={point.year} className="flex flex-col items-center gap-2 h-full justify-end">
                <span className="text-[11px] font-bold text-slate-200">₹{point.avgRate}</span>
                <div
                  style={{ height: `${heightPct}%` }}
                  className={`w-full max-w-[46px] rounded-t-xl transition-all ${
                    isForecast
                      ? 'bg-gradient-to-t from-emerald-600 to-emerald-400 border border-emerald-300/40'
                      : 'bg-gradient-to-t from-amber-600 to-amber-400'
                  }`}
                />
                <span className="text-[10px] text-slate-400 text-center">{point.year}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
