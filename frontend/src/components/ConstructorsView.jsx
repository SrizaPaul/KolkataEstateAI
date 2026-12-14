import React, { useState } from 'react';
import { HardHat, Star, Phone, Mail, CheckCircle2, Search } from 'lucide-react';

export default function ConstructorsView({ constructors }) {
  const [contactedId, setContactedId] = useState(null);
  const [query, setQuery] = useState('');

  const filtered = constructors.filter((b) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      b.company_name.toLowerCase().includes(q) ||
      b.specialty.toLowerCase().includes(q) ||
      b.areas_served.toLowerCase().includes(q)
    );
  });

  return (
    <div className="bg-[#0B1020] border border-slate-800 rounded-3xl p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <HardHat className="w-5 h-5 text-amber-400" /> Verified Kolkata Constructors & Builders ({constructors.length})
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Connect directly with vetted builders across all 24 Kolkata localities for houses, flats, shops, warehouses & turnkey plots.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by locality or specialty..."
            className="w-full bg-slate-900 border border-slate-700 rounded-xl pl-9 pr-3 py-2 text-xs text-white"
          />
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-5">
        {filtered.map((builder) => (
          <div key={builder.id} className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-1 rounded-full bg-amber-400/15 text-amber-300 text-xs font-bold flex items-center gap-1">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" /> {builder.rating}
                </span>
                <span className="text-xs text-slate-400">{builder.completed_projects} Kolkata Projects</span>
              </div>

              <h3 className="text-lg font-extrabold text-white">{builder.company_name}</h3>
              <p className="text-xs text-slate-300">{builder.specialty}</p>

              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-1 text-xs">
                <div className="text-slate-400">
                  Areas Served: <span className="text-white font-medium">{builder.areas_served}</span>
                </div>
                <div className="text-slate-400">
                  Turnkey Rate: <span className="text-amber-400 font-bold">₹{builder.rate_per_sqft}/sq.ft</span>
                </div>
              </div>

              <div className="space-y-1 text-xs text-slate-400">
                <div className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-amber-400" /> {builder.phone}
                </div>
                <div className="flex items-center gap-2">
                  <Mail className="w-3.5 h-3.5 text-amber-400" /> {builder.email}
                </div>
              </div>
            </div>

            <button
              onClick={() => setContactedId(builder.id)}
              className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 transition"
            >
              {contactedId === builder.id ? (
                <>
                  <CheckCircle2 className="w-4 h-4" /> Callback Requested!
                </>
              ) : (
                'Request Construction Quote'
              )}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
