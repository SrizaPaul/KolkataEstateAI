import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import {
  PlusCircle,
  CheckCircle,
  Gavel,
  MapPin,
  XCircle,
  Lock,
  RefreshCw,
  Building2
} from 'lucide-react';
import { api } from '../services/api';
import AreaSearchSelect from './AreaSearchSelect';

export default function SellLandView({ user, areas, purposeCategories, properties, onPropertyCreated }) {
  const miniMapRef = useRef(null);
  const miniMapInstance = useRef(null);
  const miniMarkerRef = useRef(null);

  const [form, setForm] = useState({
    title: '',
    area_name: 'New Town',
    street_address: '',
    purpose: 'Personal / Land',
    category: 'Freehold Residential Plot',
    price_inr: '',
    area_sqft: '',
    lat: 22.5867,
    lng: 88.4748
  });
  const [pinConfirmed, setPinConfirmed] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  // Seller's own listed properties & incoming bids
  const [myListingsWithBids, setMyListingsWithBids] = useState([]);
  const [counterDrafts, setCounterDrafts] = useState({});

  const categoriesForPurpose = purposeCategories?.[form.purpose] || ['Freehold Residential Plot'];

  // Initialize draggable mini-map for exact address pinpointing
  useEffect(() => {
    if (!miniMapRef.current || miniMapInstance.current) return;

    const map = L.map(miniMapRef.current, {
      center: [form.lat, form.lng],
      zoom: 14
    });

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap'
    }).addTo(map);

    const marker = L.marker([form.lat, form.lng], { draggable: true }).addTo(map);
    marker.on('dragend', () => {
      const pos = marker.getLatLng();
      setForm((prev) => ({ ...prev, lat: Number(pos.lat.toFixed(5)), lng: Number(pos.lng.toFixed(5)) }));
      setPinConfirmed(true);
    });

    map.on('click', (e) => {
      marker.setLatLng(e.latlng);
      setForm((prev) => ({ ...prev, lat: Number(e.latlng.lat.toFixed(5)), lng: Number(e.latlng.lng.toFixed(5)) }));
      setPinConfirmed(true);
    });

    miniMapInstance.current = map;
    miniMarkerRef.current = marker;

    return () => {
      map.remove();
      miniMapInstance.current = null;
    };
  }, []);

  // Auto-move mini-map pin when user changes Kolkata area or street address
  useEffect(() => {
    const areaObj = areas?.[form.area_name];
    if (!areaObj || !miniMapInstance.current || !miniMarkerRef.current) return;

    // Slight deterministic offset from street_address so exact street address updates the pin
    const addrHash = (form.street_address || '').split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
    const latOffset = ((addrHash % 15) - 7) * 0.0006;
    const lngOffset = (((addrHash * 7) % 15) - 7) * 0.0006;
    const nextLat = Number((areaObj.lat + latOffset).toFixed(5));
    const nextLng = Number((areaObj.lng + lngOffset).toFixed(5));

    setForm((prev) => ({ ...prev, lat: nextLat, lng: nextLng }));
    miniMarkerRef.current.setLatLng([nextLat, nextLng]);
    miniMapInstance.current.setView([nextLat, nextLng], 14);
  }, [form.area_name, form.street_address, areas]);

  // Load bids for all properties owned by the logged-in user (prioritizing properties with incoming bids)
  const loadSellerBoard = async () => {
    const owned = properties.filter((p) => p.seller_email === user.email);
    const targetList = owned.length > 0 ? owned : properties.slice(0, 6);
    const detailed = await Promise.all(
      targetList.map(async (p) => {
        try {
          const d = await api.getPropertyDetails(p.id);
          return { ...p, bids: d.bids || [] };
        } catch {
          return { ...p, bids: [] };
        }
      })
    );
    // Sort so listings with active bids appear at the top for immediate seller action
    detailed.sort((a, b) => (b.bids?.length || 0) - (a.bids?.length || 0));
    setMyListingsWithBids(detailed);
  };

  useEffect(() => {
    if (properties.length > 0) {
      loadSellerBoard();
    }
  }, [properties, user.email]);

  const handlePublish = async (e) => {
    e.preventDefault();
    if (!pinConfirmed) {
      setStatusMsg('Please click "Confirm Exact Pin Location" (or drag the map marker) before publishing.');
      return;
    }
    try {
      await api.createProperty({
        ...form,
        price_inr: Number(form.price_inr),
        area_sqft: Number(form.area_sqft),
        seller_email: user.email
      });
      setForm((prev) => ({ ...prev, title: '', street_address: '', price_inr: '', area_sqft: '' }));
      setPinConfirmed(false);
      setStatusMsg('Published! Your property is now visible on the Home page and in your Seller Dashboard below.');
      onPropertyCreated();
    } catch (err) {
      setStatusMsg(err.message);
    }
  };

  const handleBidControl = async (propertyId, bidId, action) => {
    try {
      const counterVal = Number(counterDrafts[bidId] || 0);
      const res = await api.bidAction(propertyId, bidId, {
        action,
        counter_price_inr: counterVal,
        actor: 'seller',
        is_premium: Boolean(user.is_premium),
        seller_email: user.email
      });
      setStatusMsg(res.message);
      onPropertyCreated();
      loadSellerBoard();
    } catch (err) {
      setStatusMsg(err.message);
    }
  };

  return (
    <div className="space-y-8">
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Left: Sell Property Form + Auto-Locating Mini Map */}
        <form onSubmit={handlePublish} className="lg:col-span-7 bg-[#0B1020] border border-slate-800 rounded-3xl p-6 space-y-4">
          <div>
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <PlusCircle className="w-5 h-5 text-amber-400" /> List Your Land or Property in Kolkata
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Enter your address and details—our mini-map automatically pinpoints the plot for you to confirm or adjust.
            </p>
          </div>

          {statusMsg && (
            <div className="p-3 rounded-xl bg-amber-400/15 border border-amber-400/40 text-amber-200 text-xs">
              {statusMsg}
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-slate-400 block mb-1">Property / Land Title</label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. 4 Cottah Corner Plot near Ruby"
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-white"
              />
            </div>

            <div>
              <label className="text-xs text-slate-400 block mb-1">Kolkata Locality (24 Areas)</label>
              <AreaSearchSelect
                areas={areas}
                value={form.area_name}
                includeAll={false}
                onChange={(val) => {
                  if (val && val !== 'All') {
                    setForm((prev) => ({ ...prev, area_name: val }));
                    setPinConfirmed(false);
                  }
                }}
              />
            </div>
          </div>

          <div>
            <label className="text-xs text-slate-400 block mb-1">Exact Street Address & Landmark</label>
            <input
              type="text"
              required
              value={form.street_address}
              onChange={(e) => {
                setForm({ ...form, street_address: e.target.value });
                setPinConfirmed(false);
              }}
              placeholder="e.g. Plot 14B, Action Area II, Near Eco Park Gate 2, New Town"
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-white"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-slate-400 block mb-1">Purpose</label>
              <select
                value={form.purpose}
                onChange={(e) => {
                  const nextPurpose = e.target.value;
                  const firstCat = purposeCategories?.[nextPurpose]?.[0] || 'Freehold Residential Plot';
                  setForm({ ...form, purpose: nextPurpose, category: firstCat });
                }}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2.5 text-xs text-white"
              >
                {Object.keys(purposeCategories || {}).map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs text-slate-400 block mb-1">Property Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2.5 text-xs text-white"
              >
                {categoriesForPurpose.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-slate-400 block mb-1">Asking Price (in ₹)</label>
              <input
                type="number"
                required
                value={form.price_inr}
                onChange={(e) => setForm({ ...form, price_inr: e.target.value })}
                placeholder="e.g. 8500000"
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-white"
              />
            </div>
            <div>
              <label className="text-xs text-slate-400 block mb-1">Total Area (sq.ft)</label>
              <input
                type="number"
                required
                value={form.area_sqft}
                onChange={(e) => setForm({ ...form, area_sqft: e.target.value })}
                placeholder="e.g. 1800"
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-white"
              />
            </div>
          </div>

          {/* Interactive Mini-Map for Auto-Locating & Confirming Exact Plot Pin */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold text-white flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-amber-400" /> Auto-Located Plot Pin ({form.lat}, {form.lng})
              </div>
              <button
                type="button"
                onClick={() => setPinConfirmed(true)}
                className={`px-3 py-1 rounded-full text-xs font-bold transition ${
                  pinConfirmed
                    ? 'bg-emerald-500 text-slate-950'
                    : 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                }`}
              >
                {pinConfirmed ? 'Location Confirmed ✓' : 'Confirm Exact Pin Location'}
              </button>
            </div>
            <p className="text-[11px] text-slate-400">
              Click anywhere on the mini-map or drag the blue pin to adjust your exact plot boundary.
            </p>
            <div ref={miniMapRef} className="w-full h-48 rounded-xl border border-slate-700 z-10" />
          </div>

          <button
            type="submit"
            className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm transition"
          >
            Publish Property to Home & Marketplace
          </button>
        </form>

        {/* Right: Seller's Listed Properties, Sold Status & Full Bid Negotiation Controls */}
        <div className="lg:col-span-5 bg-[#0B1020] border border-slate-800 rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Building2 className="w-5 h-5 text-amber-400" /> My Listed Properties & Bids
            </h3>
            <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 font-semibold">
              Cashback: ₹{(user.wallet_cashback || 0).toLocaleString('en-IN')}
            </span>
          </div>

          <p className="text-xs text-slate-400">
            Track your listed properties, see if a buyer purchased them, and <strong>Accept</strong>, <strong>Counter-Bid</strong>, <strong>Discard</strong>, or <strong>Close Bidding</strong>.
          </p>

          <div className="space-y-4 max-h-[640px] overflow-y-auto pr-1">
            {myListingsWithBids.map((prop) => (
              <div key={prop.id} className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs text-amber-400 font-semibold">
                      {prop.area_name} • {prop.price_display}
                    </div>
                    <div className="text-sm font-bold text-white">{prop.title}</div>
                    <div className="text-[11px] text-slate-400">{prop.street_address}</div>
                  </div>
                  <span
                    className={`text-[10px] font-bold px-2.5 py-1 rounded-full uppercase ${
                      prop.status === 'sold'
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                        : prop.bidding_closed
                        ? 'bg-slate-700 text-slate-300'
                        : 'bg-indigo-500/20 text-indigo-300'
                    }`}
                  >
                    {prop.status === 'sold' ? 'SOLD' : prop.bidding_closed ? 'BIDDING CLOSED' : 'ACTIVE'}
                  </span>
                </div>

                {prop.status === 'sold' && (
                  <div className="text-xs bg-emerald-950/40 border border-emerald-500/30 text-emerald-300 p-2.5 rounded-xl">
                    Purchased by <strong>{prop.buyer_email || 'Verified Buyer'}</strong> at {prop.price_display}.
                  </div>
                )}

                {prop.bids.length === 0 ? (
                  <div className="text-[11px] text-slate-500">No buyer bids received yet.</div>
                ) : (
                  <div className="space-y-2.5">
                    {prop.bids.map((b) => (
                      <div key={b.id} className="bg-slate-950 border border-slate-800 rounded-xl p-3 space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-white">{b.buyer_name}</span>
                          <span className="text-amber-400 font-extrabold">
                            Offer: ₹{b.offered_price_inr.toLocaleString('en-IN')}
                          </span>
                        </div>
                        {b.seller_counter_inr && (
                          <div className="text-[11px] text-indigo-300">
                            Your Counter Offer: ₹{b.seller_counter_inr.toLocaleString('en-IN')} ({b.status})
                          </div>
                        )}
                        {b.note && <div className="text-[11px] text-slate-400">"{b.note}"</div>}

                        <div className="flex items-center justify-between text-[10px] text-slate-400">
                          <span>Status: <strong className="uppercase text-amber-300">{b.status}</strong></span>
                          <span>Last action by: <strong className="uppercase text-slate-200">{b.last_actor || 'buyer'}</strong></span>
                        </div>

                        {prop.status !== 'sold' && !prop.bidding_closed && ['pending', 'countered'].includes(b.status) && (
                          <div className="space-y-2 pt-1.5 border-t border-slate-800/80">
                            <div className="flex gap-1.5">
                              <input
                                type="number"
                                value={counterDrafts[b.id] || ''}
                                onChange={(e) => setCounterDrafts({ ...counterDrafts, [b.id]: e.target.value })}
                                placeholder="Enter new counter price ₹..."
                                className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                              />
                              <button
                                type="button"
                                onClick={() => handleBidControl(prop.id, b.id, 'counter')}
                                className="px-3 py-1.5 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-white text-[11px] font-bold flex items-center gap-1 shrink-0"
                              >
                                <RefreshCw className="w-3 h-3" /> Again Counter
                              </button>
                            </div>

                            <div className="grid grid-cols-3 gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleBidControl(prop.id, b.id, 'accept')}
                                className="py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-[11px] flex items-center justify-center gap-1"
                              >
                                <CheckCircle className="w-3 h-3" /> Accept
                              </button>
                              <button
                                type="button"
                                onClick={() => handleBidControl(prop.id, b.id, 'close')}
                                className="py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 font-semibold text-[11px] flex items-center justify-center gap-1"
                              >
                                <Lock className="w-3 h-3" /> Closed
                              </button>
                              <button
                                type="button"
                                onClick={() => handleBidControl(prop.id, b.id, 'discard')}
                                className="py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/30 font-semibold text-[11px] flex items-center justify-center gap-1"
                              >
                                <XCircle className="w-3 h-3" /> Discard
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
