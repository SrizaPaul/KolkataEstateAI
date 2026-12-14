import React, { useState } from 'react';
import {
  Crown,
  Check,
  Sparkles,
  Compass,
  Paintbrush,
  Flower2,
  Camera,
  Upload,
  Sofa,
  Palette,
  Lightbulb,
  Image as ImageIcon,
  X
} from 'lucide-react';
import { api } from '../services/api';

export default function PremiumView({ user, onUserUpdated }) {
  const [plotSqft, setPlotSqft] = useState(1800);
  const [floors, setFloors] = useState('G+2');
  const [designPlan, setDesignPlan] = useState(null);
  const [message, setMessage] = useState('');

  // Interior Design Room Photo Analyzer state
  const [roomType, setRoomType] = useState('Living Room');
  const [stylePreference, setStylePreference] = useState('Modern Bengali Heritage');
  const [budgetTier, setBudgetTier] = useState('Standard (₹1.5L - ₹3.5L)');
  const [roomNotes, setRoomNotes] = useState('');
  const [roomImageData, setRoomImageData] = useState('');
  const [roomImageName, setRoomImageName] = useState('');
  const [interiorPlan, setInteriorPlan] = useState(null);
  const [interiorLoading, setInteriorLoading] = useState(false);

  const handleUpgrade = async () => {
    try {
      const res = await api.upgradePremium(user.email);
      onUserUpdated(res.user);
      setMessage(res.message);
    } catch (err) {
      setMessage(err.message);
    }
  };

  const handlePredictDesign = async (e) => {
    e.preventDefault();
    try {
      const res = await api.generateHouseDesign({
        plot_sqft: plotSqft,
        floors,
        is_premium: Boolean(user.is_premium)
      });
      setDesignPlan(res);
      setMessage('');
    } catch (err) {
      setMessage(err.message);
    }
  };

  const handleRoomFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setMessage('Please select a valid room image file (JPG, PNG, or WEBP).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setRoomImageData(reader.result);
      setRoomImageName(file.name);
      setMessage('');
    };
    reader.readAsDataURL(file);
  };

  const handleAnalyzeInterior = async (e) => {
    e.preventDefault();
    if (!roomImageData) {
      setMessage('Please upload a picture of your room first to generate AI interior design suggestions.');
      return;
    }
    setInteriorLoading(true);
    try {
      const res = await api.analyzeRoomInterior({
        room_type: roomType,
        style_preference: stylePreference,
        budget_tier: budgetTier,
        room_image: roomImageData,
        image_name: roomImageName,
        notes: roomNotes,
        is_premium: Boolean(user.is_premium)
      });
      setInteriorPlan(res);
      setMessage('');
    } catch (err) {
      setMessage(err.message);
    } finally {
      setInteriorLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-[#1c1509] via-[#13192e] to-[#0B1020] border border-amber-400/40 rounded-3xl p-6 sm:p-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
        <div className="space-y-3 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/20 text-amber-300 text-xs font-bold">
            <Crown className="w-4 h-4" /> KOLKATAESTATE AI MONTHLY PREMIUM
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
            Zero Platform Fees. Unlimited AI. Smart House & Interior Architect.
          </h2>
          <div className="grid sm:grid-cols-2 gap-2 text-xs text-slate-200 pt-1">
            <div className="flex items-center gap-2">
              <Check className="w-4 h-4 text-amber-400" /> ₹0 Platform Charge on all land & flat bookings
            </div>
            <div className="flex items-center gap-2">
              <Check className="w-4 h-4 text-amber-400" /> Unlimited AI Property Chatbot tokens
            </div>
            <div className="flex items-center gap-2">
              <Check className="w-4 h-4 text-amber-400" /> 0.5% Cashback when selling or buying property
            </div>
            <div className="flex items-center gap-2">
              <Check className="w-4 h-4 text-amber-400" /> AI House Blueprint & Room Photo Interior Studio
            </div>
          </div>
        </div>

        <div className="bg-slate-950/90 border border-slate-800 rounded-2xl p-5 text-center min-w-[230px] space-y-3">
          <div className="text-xs text-slate-400">Monthly Membership</div>
          <div className="text-3xl font-black text-amber-400">
            ₹499<span className="text-xs font-normal text-slate-400">/mo</span>
          </div>
          <button
            onClick={handleUpgrade}
            disabled={Boolean(user.is_premium)}
            className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:bg-emerald-500 disabled:text-slate-950 text-slate-950 font-bold text-xs transition"
          >
            {user.is_premium ? 'Premium Active ✓' : 'Activate Monthly Premium'}
          </button>
        </div>
      </div>

      {message && (
        <div className="p-3.5 rounded-xl bg-amber-400/15 border border-amber-400/40 text-amber-200 text-xs">
          {message}
        </div>
      )}

      {/* Section 1: AI Interior Vision Studio (Upload Room Picture -> Interior Design Suggestions) */}
      <div className="bg-[#0B1020] border border-indigo-500/30 rounded-3xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Camera className="w-5 h-5 text-indigo-400" /> AI Interior Design Studio (Upload Your Room Photo)
            </h3>
            <p className="text-xs text-slate-400">
              Upload a real picture of your living room, bedroom, kitchen, or balcony to get tailored Kolkata interior layouts, color palettes, lighting, and furniture suggestions.
            </p>
          </div>
          {!user.is_premium && (
            <span className="text-xs px-3 py-1 rounded-full bg-rose-500/15 text-rose-300 border border-rose-500/30">
              Premium Feature
            </span>
          )}
        </div>

        <form onSubmit={handleAnalyzeInterior} className="grid lg:grid-cols-12 gap-5 items-start">
          {/* Room Photo Upload & Preview Box */}
          <div className="lg:col-span-5">
            <label className="text-xs font-semibold text-slate-300 block mb-2">
              1. Upload Room Picture *
            </label>
            {!roomImageData ? (
              <label className="flex flex-col items-center justify-center h-56 rounded-2xl border-2 border-dashed border-slate-700 hover:border-indigo-400 bg-slate-950/70 hover:bg-slate-900/80 cursor-pointer p-5 text-center transition">
                <Upload className="w-8 h-8 text-indigo-400 mb-2" />
                <span className="text-xs font-bold text-white">Click to upload your room photo</span>
                <span className="text-[11px] text-slate-400 mt-1">Supports JPG, PNG, WEBP (Living Room, Bedroom, Kitchen, Balcony)</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleRoomFileChange}
                  className="hidden"
                />
              </label>
            ) : (
              <div className="relative rounded-2xl overflow-hidden border border-indigo-400/50 bg-slate-950">
                <img
                  src={roomImageData}
                  alt="Uploaded room preview"
                  className="w-full h-56 object-cover"
                />
                <div className="p-2.5 bg-slate-950/95 border-t border-slate-800 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-[11px] text-emerald-400 truncate">
                    <ImageIcon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{roomImageName}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setRoomImageData('');
                      setRoomImageName('');
                      setInteriorPlan(null);
                    }}
                    className="inline-flex items-center gap-1 text-[11px] text-rose-300 hover:text-rose-200 px-2 py-1 rounded-lg bg-rose-500/15"
                  >
                    <X className="w-3 h-3" /> Change Photo
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Room Preferences & Submit */}
          <div className="lg:col-span-7 space-y-4">
            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <label className="text-xs text-slate-400 block mb-1">2. Room Type</label>
                <select
                  value={roomType}
                  onChange={(e) => setRoomType(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2.5 text-xs text-white"
                >
                  <option value="Living Room">Living Room</option>
                  <option value="Bedroom">Bedroom</option>
                  <option value="Kitchen & Dining">Kitchen & Dining</option>
                  <option value="Balcony / Terrace">Balcony / Terrace</option>
                  <option value="Home Office / Study">Home Office / Study</option>
                </select>
              </div>

              <div>
                <label className="text-xs text-slate-400 block mb-1">3. Interior Theme</label>
                <select
                  value={stylePreference}
                  onChange={(e) => setStylePreference(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2.5 text-xs text-white"
                >
                  <option value="Modern Bengali Heritage">Modern Bengali Heritage</option>
                  <option value="Contemporary Minimalist Luxury">Contemporary Minimalist Luxury</option>
                  <option value="Tropical Biophilic Kolkata">Tropical Biophilic Kolkata</option>
                  <option value="Neo-Classical South Kolkata">Neo-Classical South Kolkata</option>
                </select>
              </div>

              <div>
                <label className="text-xs text-slate-400 block mb-1">4. Makeover Budget</label>
                <select
                  value={budgetTier}
                  onChange={(e) => setBudgetTier(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2.5 text-xs text-white"
                >
                  <option value="Budget Makeover (₹65K - ₹1.5L)">Budget Makeover (₹65K - ₹1.5L)</option>
                  <option value="Standard (₹1.5L - ₹3.5L)">Standard (₹1.5L - ₹3.5L)</option>
                  <option value="Luxury Turnkey (₹3.5L - ₹7L+)">Luxury Turnkey (₹3.5L - ₹7L+)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-xs text-slate-400 block mb-1">
                5. Optional Custom Request (e.g., "Need study corner", "Keep existing sofa", "Vastu Mandir shelf")
              </label>
              <input
                type="text"
                value={roomNotes}
                onChange={(e) => setRoomNotes(e.target.value)}
                placeholder="Describe any specific requirement for this room..."
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white"
              />
            </div>

            <button
              type="submit"
              disabled={interiorLoading}
              className="px-5 py-3 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-400 hover:to-purple-400 text-white font-bold text-xs transition shadow-lg shadow-indigo-500/20"
            >
              {interiorLoading ? 'Analyzing Room Photo...' : 'Analyze Room Picture & Generate Interior Suggestions ✨'}
            </button>
          </div>
        </form>

        {interiorPlan && (
          <div className="bg-slate-950/90 border border-indigo-500/30 rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <div>
                <div className="text-xs font-bold text-indigo-400 uppercase tracking-wider">
                  Analyzed Photo: {interiorPlan.analyzedFileName}
                </div>
                <h4 className="text-base font-extrabold text-white">{interiorPlan.headline}</h4>
              </div>
              <span className="px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-bold">
                Est. Execution: {interiorPlan.estimatedBudget}
              </span>
            </div>

            <div className="p-3 rounded-xl bg-indigo-500/10 border border-indigo-500/25 text-xs text-indigo-200 flex items-start gap-2">
              <Lightbulb className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span>
                <strong>Photo Lighting & Space Assessment:</strong> {interiorPlan.spatialAssessment}
              </span>
            </div>

            {/* Recommended Color Swatches */}
            <div>
              <div className="text-xs font-bold text-amber-400 flex items-center gap-1.5 mb-2">
                <Palette className="w-4 h-4" /> Recommended Wall & Material Color Palette
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {interiorPlan.colorPalette.map((swatch, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-2.5 bg-slate-900 border border-slate-800 rounded-xl p-2.5"
                  >
                    <span
                      className="w-8 h-8 rounded-lg border border-white/20 shrink-0"
                      style={{ backgroundColor: swatch.hex }}
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white truncate">{swatch.name}</div>
                      <div className="text-[10px] text-slate-400 truncate">
                        {swatch.role} • {swatch.hex}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-2">
                <div className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
                  <Sofa className="w-4 h-4" /> Furniture & Space Layout Suggestions
                </div>
                <ul className="text-xs text-slate-200 space-y-1.5">
                  {interiorPlan.layoutSuggestions.map((item, i) => (
                    <li key={i}>• {item}</li>
                  ))}
                </ul>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-2">
                <div className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
                  <Paintbrush className="w-4 h-4" /> Signature Finishes & Kolkata Weather Tip
                </div>
                <ul className="text-xs text-slate-200 space-y-1.5">
                  {interiorPlan.materialAndDecor.map((item, i) => (
                    <li key={i}>• {item}</li>
                  ))}
                  <li className="text-amber-300 font-semibold pt-1">
                    ★ Constructor Tip: {interiorPlan.kolkataConstructorTip}
                  </li>
                </ul>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Section 2: AI House & Land Design Predictor (Constructor Blueprint) */}
      <div className="bg-[#0B1020] border border-slate-800 rounded-3xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-400" /> AI House & Land Design Predictor (Constructor Blueprint)
            </h3>
            <p className="text-xs text-slate-400">
              Predict optimal rooms, bathrooms, balconies, Vastu colors & plants to instruct your constructor.
            </p>
          </div>
          {!user.is_premium && (
            <span className="text-xs px-3 py-1 rounded-full bg-rose-500/15 text-rose-300 border border-rose-500/30">
              Premium Feature
            </span>
          )}
        </div>

        <form onSubmit={handlePredictDesign} className="flex flex-wrap items-end gap-3">
          <div>
            <label className="text-xs text-slate-400 block mb-1">Plot Size (sq.ft)</label>
            <input
              type="number"
              value={plotSqft}
              onChange={(e) => setPlotSqft(e.target.value)}
              className="bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="text-xs text-slate-400 block mb-1">Building Floors</label>
            <select
              value={floors}
              onChange={(e) => setFloors(e.target.value)}
              className="bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-white"
            >
              <option value="G+1">G+1 Duplex</option>
              <option value="G+2">G+2 Family Home</option>
              <option value="G+3">G+3 Apartment Floor</option>
            </select>
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white font-bold text-xs transition"
          >
            Generate Constructor Design Brief
          </button>
        </form>

        {designPlan && (
          <div className="grid md:grid-cols-3 gap-4 pt-2">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-2">
              <div className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
                <Compass className="w-4 h-4" /> Room & Balcony Allocation
              </div>
              <ul className="text-xs text-slate-200 space-y-1.5">
                <li>• {designPlan.layout.bedrooms}</li>
                <li>• {designPlan.layout.bathrooms}</li>
                <li>• {designPlan.layout.balconies}</li>
                <li>• {designPlan.layout.parking}</li>
                <li className="text-emerald-400 font-semibold">• Est. Cost: {designPlan.layout.estimatedCost}</li>
              </ul>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-2">
              <div className="text-xs font-bold text-indigo-400 flex items-center gap-1.5">
                <Paintbrush className="w-4 h-4" /> Colors & Constructor Notes
              </div>
              <ul className="text-xs text-slate-200 space-y-1.5">
                {designPlan.constructorBrief.map((note, i) => (
                  <li key={i}>• {note}</li>
                ))}
              </ul>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-2">
              <div className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
                <Flower2 className="w-4 h-4" /> Recommended Home & Balcony Plants
              </div>
              <ul className="text-xs text-slate-200 space-y-1.5">
                {designPlan.indoorOutdoorPlants.map((plant, i) => (
                  <li key={i}>• {plant}</li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
