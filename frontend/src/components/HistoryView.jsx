import React, { useEffect, useState } from 'react';
import { History, Gavel, Receipt, CheckCircle2, RefreshCw, XCircle } from 'lucide-react';
import { api } from '../services/api';

export default function HistoryView({ user, onRefreshGlobal }) {
  const [bids, setBids] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [buyerCounterInputs, setBuyerCounterInputs] = useState({});
  const [statusMsg, setStatusMsg] = useState('');

  const loadHistory = async () => {
    try {
      const res = await api.getHistory(user.email);
      setBids(res.bids || []);
      setTransactions(res.transactions || []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadHistory();
  }, [user.email]);

  const handleBuyerCounterAction = async (bid, action) => {
    try {
      const res = await api.bidAction(bid.property_id, bid.id, {
        action,
        counter_price_inr: Number(buyerCounterInputs[bid.id] || 0),
        actor: 'buyer',
        is_premium: Boolean(user.is_premium)
      });
      setStatusMsg(res.message);
      loadHistory();
      if (onRefreshGlobal) onRefreshGlobal();
    } catch (err) {
      setStatusMsg(err.message);
    }
  };

  return (
    <div className="space-y-8">
      {statusMsg && (
        <div className="p-3.5 rounded-2xl bg-amber-400/15 border border-amber-400/40 text-amber-200 text-xs">
          {statusMsg}
        </div>
      )}

      {/* Section 1: Saved Bid Negotiation History & Live Process Tracker */}
      <div className="bg-[#0B1020] border border-slate-800 rounded-3xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <Gavel className="w-5 h-5 text-indigo-400" /> Saved Bidding & Negotiation History
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Track every bid you placed or received, seller counter-offers, and live negotiation status.
            </p>
          </div>
          <span className="text-xs text-slate-400">{bids.length} records</span>
        </div>

        {bids.length === 0 ? (
          <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 text-xs text-slate-400">
            No bids placed or received yet for {user.email}.
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {bids.map((b) => (
              <div key={b.id} className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs text-amber-400 font-semibold">{b.area_name}, Kolkata</div>
                    <div className="text-sm font-bold text-white">{b.property_title}</div>
                    <div className="text-[11px] text-slate-400">{b.street_address}</div>
                  </div>
                  <span
                    className={`text-[10px] font-bold uppercase px-2.5 py-1 rounded-full ${
                      b.status === 'accepted'
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        : b.status === 'countered'
                        ? 'bg-amber-400/20 text-amber-300 border border-amber-400/30'
                        : b.status === 'discarded' || b.status === 'closed'
                        ? 'bg-rose-500/20 text-rose-300'
                        : 'bg-indigo-500/20 text-indigo-300'
                    }`}
                  >
                    {b.status}
                  </span>
                </div>

                {/* Process Timeline */}
                <div className="grid grid-cols-3 gap-2 bg-slate-950 p-3 rounded-xl border border-slate-800 text-xs">
                  <div>
                    <div className="text-[10px] text-slate-400">Asking Price</div>
                    <div className="font-bold text-slate-200">{b.asking_display}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400">Buyer Offer</div>
                    <div className="font-bold text-amber-400">₹{b.offered_price_inr.toLocaleString('en-IN')}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400">Seller Counter</div>
                    <div className="font-bold text-indigo-300">
                      {b.seller_counter_inr ? `₹${b.seller_counter_inr.toLocaleString('en-IN')}` : '—'}
                    </div>
                  </div>
                </div>

                {b.note && <div className="text-xs text-slate-300">Latest Update: {b.note}</div>}

                {/* If Seller Countered, Buyer can Accept, Counter Again, or Discard right from History */}
                {b.status === 'countered' && b.buyer_email === user.email && (
                  <div className="pt-2 border-t border-slate-800 space-y-2">
                    <div className="text-[11px] text-amber-300 font-semibold">
                      Seller countered at ₹{b.seller_counter_inr.toLocaleString('en-IN')}. Respond below:
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="number"
                        value={buyerCounterInputs[b.id] || ''}
                        onChange={(e) => setBuyerCounterInputs({ ...buyerCounterInputs, [b.id]: e.target.value })}
                        placeholder="New counter ₹..."
                        className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                      />
                      <button
                        onClick={() => handleBuyerCounterAction(b, 'counter')}
                        className="px-3 py-1.5 rounded-lg bg-indigo-500 text-white text-xs font-semibold flex items-center gap-1"
                      >
                        <RefreshCw className="w-3 h-3" /> Counter Again
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => handleBuyerCounterAction(b, 'accept')}
                        className="py-1.5 rounded-lg bg-emerald-500 text-slate-950 font-bold text-xs flex items-center justify-center gap-1"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Accept Counter
                      </button>
                      <button
                        onClick={() => handleBuyerCounterAction(b, 'discard')}
                        className="py-1.5 rounded-lg bg-rose-500/20 text-rose-300 border border-rose-500/30 font-semibold text-xs flex items-center justify-center gap-1"
                      >
                        <XCircle className="w-3.5 h-3.5" /> Discard
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Section 2: Purchased Properties & Saved Payment Receipts */}
      <div className="bg-[#0B1020] border border-slate-800 rounded-3xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <Receipt className="w-5 h-5 text-emerald-400" /> Purchased Properties & Payment Receipts
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Permanent ledger of every property bought or sold with transaction reference IDs and platform fee breakdown.
            </p>
          </div>
          <span className="text-xs text-slate-400">{transactions.length} receipts</span>
        </div>

        {transactions.length === 0 ? (
          <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 text-xs text-slate-400">
            No completed property purchases recorded yet for {user.email}.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 uppercase text-[10px]">
                  <th className="py-3 px-3">Receipt Ref</th>
                  <th className="py-3 px-3">Property & Location</th>
                  <th className="py-3 px-3">Property Price</th>
                  <th className="py-3 px-3">Platform Fee</th>
                  <th className="py-3 px-3">Cashback</th>
                  <th className="py-3 px-3">Payment Mode</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {transactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-900/60">
                    <td className="py-3 px-3 font-mono font-bold text-amber-400">{tx.transaction_ref}</td>
                    <td className="py-3 px-3">
                      <div className="font-bold text-white">{tx.property_title}</div>
                      <div className="text-[11px] text-slate-400">
                        {tx.area_name} • {tx.street_address}
                      </div>
                    </td>
                    <td className="py-3 px-3 font-bold text-white">₹{tx.base_amount_inr.toLocaleString('en-IN')}</td>
                    <td className="py-3 px-3 text-slate-300">
                      {tx.platform_fee_inr === 0 ? (
                        <span className="text-emerald-400 font-bold">₹0 (Waived)</span>
                      ) : (
                        `₹${tx.platform_fee_inr.toLocaleString('en-IN')}`
                      )}
                    </td>
                    <td className="py-3 px-3 text-emerald-400 font-semibold">
                      +₹{(tx.cashback_earned_inr || 0).toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 px-3 text-slate-300">{tx.payment_method}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
