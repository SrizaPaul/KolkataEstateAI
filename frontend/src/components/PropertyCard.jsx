import React from 'react';
import { MapPin, BedDouble, Bath, Maximize2, ArrowRight, Heart, HardHat, Navigation } from 'lucide-react';

export default function PropertyCard({ property, onSelect, onViewOnMap, isSaved, onToggleSave }) {
  return (
    <div className="group bg-[#0D1324] rounded-2xl border border-slate-800 hover:border-amber-400/50 overflow-hidden transition flex flex-col justify-between shadow-lg">
      <div>
        <div className="relative h-44 overflow-hidden">
          <img
            src={property.image_url}
            alt={property.title}
            className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0D1324] via-transparent to-black/30" />

          <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-400 text-slate-950 shadow">
            {property.badge}
          </span>

          <button
            onClick={(e) => {
              e.stopPropagation();
              onToggleSave(property.id);
            }}
            className="absolute top-3 right-3 p-2 rounded-full bg-slate-950/70 text-slate-200 hover:text-rose-400 border border-slate-700/70"
          >
            <Heart className={`w-4 h-4 ${isSaved ? 'fill-rose-500 text-rose-500' : ''}`} />
          </button>

          <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-[11px]">
            <span className="px-2 py-0.5 rounded bg-slate-950/85 text-amber-300 border border-slate-700 truncate max-w-[75%]">
              {property.purpose} • {property.category}
            </span>
            {property.status === 'sold' && (
              <span className="px-2 py-0.5 rounded bg-rose-500 text-white font-bold uppercase">Sold</span>
            )}
          </div>
        </div>

        <div className="p-4 space-y-2">
          <div className="flex items-center gap-1.5 text-xs text-amber-400 font-medium">
            <MapPin className="w-3.5 h-3.5 shrink-0" />
            <span>{property.area_name}, Kolkata</span>
          </div>

          <h3 className="font-bold text-white text-base leading-snug line-clamp-1">{property.title}</h3>
          <p className="text-[11px] text-slate-400 line-clamp-1">{property.street_address}</p>

          <div className="text-xl font-extrabold text-amber-400">{property.price_display}</div>

          <div className="flex items-center gap-3 text-xs text-slate-400 pt-1 border-t border-slate-800/80">
            <span className="flex items-center gap-1">
              <Maximize2 className="w-3.5 h-3.5 text-slate-500" /> {property.area_sqft} sq.ft
            </span>
            {property.beds > 0 && (
              <span className="flex items-center gap-1">
                <BedDouble className="w-3.5 h-3.5 text-slate-500" /> {property.beds} Beds
              </span>
            )}
            {property.baths > 0 && (
              <span className="flex items-center gap-1">
                <Bath className="w-3.5 h-3.5 text-slate-500" /> {property.baths} Baths
              </span>
            )}
          </div>

          {property.constructor_name && (
            <div className="flex items-center gap-1.5 text-[11px] text-indigo-300 bg-indigo-500/10 px-2.5 py-1 rounded-lg border border-indigo-500/20">
              <HardHat className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Builder: {property.constructor_name}</span>
            </div>
          )}
        </div>
      </div>

      <div className="px-4 pb-4 flex gap-2">
        <button
          onClick={() => onSelect(property)}
          className="flex-1 py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-amber-400 text-slate-200 hover:text-slate-950 border border-slate-700 hover:border-amber-400 text-xs font-semibold flex items-center justify-center gap-1.5 transition"
        >
          Details & Bid <ArrowRight className="w-3.5 h-3.5" />
        </button>
        {onViewOnMap && (
          <button
            onClick={() => onViewOnMap(property)}
            title="Show Route & Exact Location on Map"
            className="p-2.5 rounded-xl bg-slate-900 hover:bg-cyan-500/20 text-cyan-300 border border-slate-700 hover:border-cyan-400 transition"
          >
            <Navigation className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
}
