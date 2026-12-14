import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Navigation, MapPin, CheckCircle2, AlertTriangle, Compass, ExternalLink } from 'lucide-react';

const KOLKATA_ORIGINS = [
  { name: 'Howrah Railway Station & Metro', lat: 22.5839, lng: 88.3428, transit: 'Green Line Underwater Metro / Howrah Bridge' },
  { name: 'Sealdah Railway Station', lat: 22.5677, lng: 88.3712, transit: 'Green Line Metro / AJC Bose Flyover' },
  { name: 'Esplanade (Central Kolkata)', lat: 22.5646, lng: 88.3517, transit: 'Blue + Green + Purple Metro Hub' },
  { name: 'NSCBI Airport (Dum Dum)', lat: 22.6520, lng: 88.4463, transit: 'VIP Road / EM Bypass / Orange Line' },
  { name: 'Salt Lake Sector V IT Hub', lat: 22.5735, lng: 88.4331, transit: 'Green Line Metro / New Town Expressway' }
];

function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export default function MapView({ properties, initialSelectedProperty, onSelectProperty }) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const layerGroupRef = useRef(null);

  const [selectedProp, setSelectedProp] = useState(initialSelectedProperty || properties[0] || null);
  const [originIndex, setOriginIndex] = useState(0);
  const [mapStyle, setMapStyle] = useState('streets');
  const tileLayerRef = useRef(null);

  useEffect(() => {
    if (initialSelectedProperty) {
      setSelectedProp(initialSelectedProperty);
    } else if (!selectedProp && properties.length > 0) {
      setSelectedProp(properties[0]);
    }
  }, [initialSelectedProperty, properties, selectedProp]);

  // Initialize Realistic Keyless OpenStreetMap / Esri Satellite Kolkata Map
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [22.5448, 88.3826],
      zoom: 12,
      zoomControl: true
    });

    const streetTiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19
    }).addTo(map);

    tileLayerRef.current = streetTiles;
    layerGroupRef.current = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;

    setTimeout(() => {
      map.invalidateSize();
    }, 150);

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // Switch between Realistic Street Map, Satellite Aerial View & City Atlas
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }

    const tileConfigs = {
      streets: {
        url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
        attr: '&copy; OpenStreetMap contributors'
      },
      satellite: {
        url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        attr: 'Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics'
      },
      topo: {
        url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
        attr: 'Tiles &copy; Esri &mdash; Esri, DeLorme, NAVTEQ'
      }
    };

    const chosen = tileConfigs[mapStyle] || tileConfigs.streets;
    tileLayerRef.current = L.tileLayer(chosen.url, {
      attribution: chosen.attr,
      maxZoom: 19
    }).addTo(map);
  }, [mapStyle]);

  // Plot Property Pins (with Black Property Names) & Active Route Line (Metro lines removed)
  useEffect(() => {
    const map = mapInstanceRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    // Plot all property pins with Black property names & crisp high-contrast styling
    properties.forEach((prop) => {
      if (!prop.lat || !prop.lng) return;
      const isSelected = selectedProp?.id === prop.id;

      const markerHtml = `
        <div style="
          background: ${isSelected ? '#fbbf24' : '#ffffff'};
          color: #000000;
          border: ${isSelected ? '2.5px solid #000000' : '2px solid #0f172a'};
          padding: ${isSelected ? '5px 11px' : '4px 9px'};
          border-radius: 9999px;
          font-weight: 900;
          font-size: 11px;
          letter-spacing: 0.2px;
          white-space: nowrap;
          box-shadow: 0 6px 18px rgba(0,0,0,0.45);
          transform: translate(-50%, -50%) ${isSelected ? 'scale(1.08)' : 'scale(1)'};
          cursor: pointer;
        ">
          <span style="color:#000000;font-weight:900;">${prop.price_display}</span>
          <span style="color:#334155;margin:0 3px;">•</span>
          <span style="color:#000000;font-weight:900;">${prop.title} (${prop.area_name})</span>
        </div>
      `;

      const icon = L.divIcon({
        html: markerHtml,
        className: 'custom-kolkata-pin',
        iconSize: [0, 0]
      });

      const marker = L.marker([prop.lat, prop.lng], {
        icon,
        zIndexOffset: isSelected ? 1000 : 100
      }).addTo(group);

      marker.on('click', () => setSelectedProp(prop));
    });

    const origin = KOLKATA_ORIGINS[originIndex];
    if (selectedProp && selectedProp.lat && selectedProp.lng && origin) {
      const originIcon = L.divIcon({
        html: `<div style="background:#06b6d4;color:#020617;border:2px solid #fff;padding:4px 10px;border-radius:999px;font-weight:800;font-size:10px;white-space:nowrap;box-shadow:0 4px 14px rgba(0,0,0,0.5);transform:translate(-50%,-50%);">START: ${origin.name.split(' ')[0]}</div>`,
        className: 'origin-pin',
        iconSize: [0, 0]
      });
      L.marker([origin.lat, origin.lng], { icon: originIcon, zIndexOffset: 900 }).addTo(group);

      const midLat = (origin.lat + selectedProp.lat) / 2 + 0.008;
      const midLng = (origin.lng + selectedProp.lng) / 2 - 0.006;

      L.polyline(
        [
          [origin.lat, origin.lng],
          [midLat, midLng],
          [selectedProp.lat, selectedProp.lng]
        ],
        {
          color: '#dc2626',
          weight: 4,
          opacity: 0.9,
          dashArray: '8, 6'
        }
      ).addTo(group);

      map.flyTo([selectedProp.lat, selectedProp.lng], 13, { duration: 0.8 });
    }
  }, [properties, selectedProp, originIndex]);

  const origin = KOLKATA_ORIGINS[originIndex];
  const straightKm =
    selectedProp && origin ? haversineKm(origin.lat, origin.lng, selectedProp.lat, selectedProp.lng) : 0;
  const roadKm = (straightKm * 1.28).toFixed(1);
  const estMinutes = Math.max(8, Math.round(straightKm * 1.28 * 2.6));

  return (
    <div className="grid lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2 bg-[#0B1020] border border-slate-800 rounded-3xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <Compass className="w-5 h-5 text-amber-400" /> Live Kolkata Street & Satellite Navigator
            </h2>
            <p className="text-xs text-slate-400">
              Click any property pin ({properties.length} mapped) for street address & travel route.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Realistic Map Layer Switcher */}
            <div className="flex items-center bg-slate-900 border border-slate-700 rounded-xl p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setMapStyle('streets')}
                className={`px-2.5 py-1 rounded-lg font-semibold transition ${
                  mapStyle === 'streets' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                Street Map
              </button>
              <button
                type="button"
                onClick={() => setMapStyle('satellite')}
                className={`px-2.5 py-1 rounded-lg font-semibold transition ${
                  mapStyle === 'satellite' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                Satellite
              </button>
              <button
                type="button"
                onClick={() => setMapStyle('topo')}
                className={`px-2.5 py-1 rounded-lg font-semibold transition ${
                  mapStyle === 'topo' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                City Atlas
              </button>
            </div>

            <select
              value={originIndex}
              onChange={(e) => setOriginIndex(Number(e.target.value))}
              className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white"
            >
              {KOLKATA_ORIGINS.map((o, idx) => (
                <option key={o.name} value={idx}>
                  From: {o.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div ref={mapContainerRef} className="w-full h-[460px] rounded-2xl border border-slate-700 z-10 overflow-hidden" />
      </div>

      {/* Selected Property Route & Location Card */}
      <div className="bg-[#0B1020] border border-slate-800 rounded-3xl p-5 flex flex-col justify-between">
        {selectedProp ? (
          <div className="space-y-4">
            <img
              src={selectedProp.image_url}
              alt={selectedProp.title}
              className="w-full h-36 object-cover rounded-2xl border border-slate-800"
            />
            <div>
              <div className="text-xs text-amber-400 font-semibold flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5" /> {selectedProp.area_name}, Kolkata • {selectedProp.category}
              </div>
              <h3 className="text-lg font-bold text-white mt-0.5">{selectedProp.title}</h3>
              <p className="text-xs text-slate-400 mt-0.5">{selectedProp.street_address}</p>
              <div className="text-2xl font-black text-amber-400 mt-1">{selectedProp.price_display}</div>
            </div>

            {/* Step-by-Step How To Reach Box */}
            <div className="bg-slate-900 border border-cyan-500/30 rounded-2xl p-3.5 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-cyan-300">
                <span className="flex items-center gap-1.5">
                  <Navigation className="w-3.5 h-3.5" /> How to Go There
                </span>
                <span>{roadKm} km • ~{estMinutes} mins</span>
              </div>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                Start from <strong className="text-white">{origin.name}</strong> → Take{' '}
                <strong className="text-amber-300">{origin.transit}</strong> toward{' '}
                <strong className="text-white">{selectedProp.area_name}</strong> ({selectedProp.street_address}).
              </p>
              <a
                href={`https://www.google.com/maps/dir/?api=1&origin=${origin.lat},${origin.lng}&destination=${selectedProp.lat},${selectedProp.lng}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-400 hover:underline"
              >
                Open Turn-by-Turn GPS in Google Maps <ExternalLink className="w-3 h-3" />
              </a>
            </div>

            <div className="space-y-1.5">
              {(selectedProp.advantages || []).slice(0, 2).map((a, idx) => (
                <div key={idx} className="flex items-start gap-1.5 text-xs text-slate-300">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                  <span>{a}</span>
                </div>
              ))}
              {(selectedProp.drawbacks || []).slice(0, 1).map((d, idx) => (
                <div key={idx} className="flex items-start gap-1.5 text-xs text-slate-300">
                  <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
                  <span>{d}</span>
                </div>
              ))}
            </div>

            <button
              onClick={() => onSelectProperty(selectedProp)}
              className="w-full py-2.5 rounded-xl bg-amber-400 text-slate-950 font-bold text-xs hover:bg-amber-300 transition"
            >
              Inspect Reviews, Counter-Bid or Buy
            </button>
          </div>
        ) : (
          <div className="text-sm text-slate-400">Select any property pin on the map.</div>
        )}
      </div>
    </div>
  );
}
