import React, { useEffect, useState } from 'react';
import {
  X,
  MapPin,
  CheckCircle2,
  AlertTriangle,
  Star,
  Gavel,
  CreditCard,
  Navigation,
  TrendingUp
} from 'lucide-react';
import { api } from '../services/api';

export default function PropertyModal({ property, user, onClose, onBookProperty, onViewOnMap, onRefresh }) {
  const [details, setDetails] = useState(null);
  const [bidAmount, setBidAmount] = useState('');
  const [bidNote, setBidNote] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [reviewProfitable, setReviewProfitable] = useState(true);
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    if (!property) return;
    api
      .getPropertyDetails(property.id)
      .then((res) => setDetails(res))
      .catch(() => setDetails({ property, reviews: [], bids: [] }));
  }, [property]);

  if (!property) return null;

  const reviews = details?.reviews || [];
  const bids = details?.bids || [];
  const isSoldOrClosed = property.status === 'sold' || Boolean(property.bidding_closed);

  const handlePlaceBid = async (e) => {
    e.preventDefault();
    const numericBid = Number(bidAmount);
    if (!numericBid || numericBid <= 0) return;
    try {
      const res = await api.submitBid(property.id, {
        buyer_name: user.full_name,
        buyer_email: user.email,
        offered_price_inr: numericBid,
        note: bidNote
      });
      setDetails((prev) => ({ ...prev, bids: res.bids }));
      setBidAmount('');
      setBidNote('');
      setFeedback('You have placed a bid! Notification sent to you and the property owner.');
      if (onRefresh) onRefresh();
    } catch (err) {
      setFeedback(err.message);
    }
  };

  const handleAddReview = async (e) => {
    e.preventDefault();
    if (!reviewComment.trim()) return;
    try {
      const res = await api.submitReview(property.id, {
        reviewer_name: user.full_name,
        rating: 5,
        is_profitable: reviewProfitable ? 1 : 0,
        comment: reviewComment
      });
      setDetails((prev) => ({ ...prev, reviews: res.reviews }));
      setReviewComment('');
      setFeedback('Your local buyer review has been published.');
      if (onRefresh) onRefresh();
    } catch (err) {
      setFeedback(err.message);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-[#0B1020] border border-slate-700 rounded-3xl max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
        <div className="relative h-56">
          <img src={property.image_url} alt={property.title} className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B1020] via-[#0B1020]/40 to-transparent" />
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 rounded-full bg-slate-950/80 text-white hover:bg-amber-400 hover:text-slate-950 transition"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="absolute bottom-4 left-6 right-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs text-amber-400 font-semibold">
                <MapPin className="w-4 h-4" /> {property.area_name}, Kolkata • {property.purpose} ({property.category})
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-white mt-1">{property.title}</h2>
              <p className="text-xs text-slate-300 mt-0.5">{property.street_address}</p>
            </div>
            <div className="text-right">
              <div className="text-2xl sm:text-3xl font-black text-amber-400">{property.price_display}</div>
              <div className="text-xs text-slate-300">{property.area_sqft} sq.ft • {property.constructor_name}</div>
            </div>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {feedback && (
            <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs font-medium">
              {feedback}
            </div>
          )}

          {/* Valuation + Advantages + Waterlogging Drawbacks */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-amber-400 font-bold text-sm">
                <TrendingUp className="w-4 h-4" /> AI Valuation Logic: Why This Price?
              </div>
              {onViewOnMap && (
                <button
                  onClick={() => {
                    onClose();
                    onViewOnMap(property);
                  }}
                  className="px-3 py-1 rounded-full bg-cyan-500/15 border border-cyan-400/40 text-cyan-300 text-xs font-semibold flex items-center gap-1.5 hover:bg-cyan-500/25"
                >
                  <Navigation className="w-3.5 h-3.5" /> Open Live Route Map
                </button>
              )}
            </div>
            <p className="text-sm text-slate-200 leading-relaxed">{property.why_priced_reason}</p>

            <div className="grid md:grid-cols-2 gap-4 pt-2">
              <div className="bg-emerald-950/30 border border-emerald-500/20 rounded-xl p-3.5 space-y-2">
                <div className="text-xs font-bold uppercase tracking-wider text-emerald-400">Key Advantages</div>
                {(property.advantages || []).map((adv, idx) => (
                  <div key={idx} className="flex items-start gap-2 text-xs text-slate-200">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{adv}</span>
                  </div>
                ))}
              </div>

              <div className="bg-rose-950/30 border border-rose-500/20 rounded-xl p-3.5 space-y-2">
                <div className="text-xs font-bold uppercase tracking-wider text-rose-400">
                  Drawbacks & Monsoon Waterlogging Check
                </div>
                {(property.drawbacks || []).map((con, idx) => (
                  <div key={idx} className="flex items-start gap-2 text-xs text-slate-200">
                    <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                    <span>{con}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Direct Booking OR Counter-Bidding */}
          <div className="grid md:grid-cols-2 gap-4">
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-3">
              <div className="text-sm font-bold text-white flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-amber-400" /> Direct Booking & Payment Gateway
              </div>
              <p className="text-xs text-slate-400">
                {user.is_premium
                  ? 'Monthly Premium Active: ₹0 platform fee + 0.5% instant wallet cashback. Receipt saved to History.'
                  : 'Standard User: Dynamic location-based platform fee applies. Receipt saved automatically to History.'}
              </p>
              <button
                onClick={() => onBookProperty(property)}
                disabled={property.status === 'sold'}
                className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-slate-950 font-bold text-sm transition"
              >
                {property.status === 'sold' ? 'Property Sold' : `Buy Now (${property.price_display})`}
              </button>
            </div>

            <form onSubmit={handlePlaceBid} className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-2.5">
              <div className="text-sm font-bold text-white flex items-center gap-2">
                <Gavel className="w-4 h-4 text-indigo-400" /> Place Counter-Bid (Saved to Bid History)
              </div>
              <div className="flex gap-2">
                <input
                  type="number"
                  disabled={isSoldOrClosed}
                  value={bidAmount}
                  onChange={(e) => setBidAmount(e.target.value)}
                  placeholder="Offer in ₹ (e.g. 7200000)"
                  className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                />
                <button
                  type="submit"
                  disabled={isSoldOrClosed}
                  className="px-4 py-2 rounded-xl bg-indigo-500 hover:bg-indigo-400 disabled:opacity-40 text-white text-xs font-semibold"
                >
                  {isSoldOrClosed ? 'Closed' : 'Send Bid'}
                </button>
              </div>
              <input
                type="text"
                disabled={isSoldOrClosed}
                value={bidNote}
                onChange={(e) => setBidNote(e.target.value)}
                placeholder="Optional note to owner (e.g. Ready for immediate registry)"
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white"
              />
              {bids.length > 0 && (
                <div className="text-[11px] text-slate-400">
                  Latest bid: <span className="text-indigo-300 font-semibold">₹{bids[0].offered_price_inr.toLocaleString('en-IN')}</span> • Status: <span className="uppercase text-amber-300">{bids[0].status}</span>
                </div>
              )}
            </form>
          </div>

          {/* Reviews */}
          <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-white flex items-center gap-2">
                <Star className="w-4 h-4 text-amber-400 fill-amber-400" /> Local Buyer Reviews & Profitability Verdict
              </h4>
              <span className="text-xs text-slate-400">{reviews.length} verified reviews</span>
            </div>

            <div className="space-y-2.5 max-h-40 overflow-y-auto pr-1">
              {reviews.map((rev) => (
                <div key={rev.id} className="bg-slate-950/80 border border-slate-800 rounded-xl p-3 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white">{rev.reviewer_name}</span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        rev.is_profitable
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                          : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                      }`}
                    >
                      {rev.is_profitable ? 'Profitable Investment' : 'Low ROI / Caution'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300">{rev.comment}</p>
                </div>
              ))}
            </div>

            <form onSubmit={handleAddReview} className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-slate-800">
              <input
                type="text"
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Share pros, cons & profitability of this locality..."
                className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
              />
              <select
                value={reviewProfitable ? '1' : '0'}
                onChange={(e) => setReviewProfitable(e.target.value === '1')}
                className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-200"
              >
                <option value="1">Verdict: Profitable</option>
                <option value="0">Verdict: Not Profitable</option>
              </select>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-amber-400 text-slate-950 font-bold text-xs hover:bg-amber-300"
              >
                Post Review
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
