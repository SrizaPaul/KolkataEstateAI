import React, { useEffect, useState } from 'react';
import {
  X,
  ShieldCheck,
  CheckCircle2,
  CreditCard,
  Smartphone,
  Landmark,
  FileCheck2,
  Lock,
  ArrowLeft,
  AlertCircle
} from 'lucide-react';
import { api } from '../services/api';

const PAYMENT_TABS = [
  { id: 'upi', label: 'UPI / QR', icon: Smartphone },
  { id: 'card', label: 'Card', icon: CreditCard },
  { id: 'netbanking', label: 'NetBanking', icon: Landmark },
  { id: 'escrow', label: 'RERA Escrow', icon: FileCheck2 }
];

export default function PaymentModal({ property, user, onClose, onSuccess, onRequireAuth }) {
  const [quote, setQuote] = useState(null);
  const [step, setStep] = useState('details'); // 'details' | 'otp' | 'receipt'
  const [payCategory, setPayCategory] = useState('upi');

  // Instrument inputs
  const [upiId, setUpiId] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [holderName, setHolderName] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');
  const [bankName, setBankName] = useState('HDFC Bank');
  const [accountRef, setAccountRef] = useState('');
  const [panNumber, setPanNumber] = useState('');

  // Gateway OTP state
  const [orderInfo, setOrderInfo] = useState(null);
  const [otpInput, setOtpInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState(null);

  useEffect(() => {
    if (!property) return;
    setStep('details');
    setError('');
    setReceipt(null);
    setOtpInput('');
    setOrderInfo(null);

    api
      .getPaymentQuote({
        area_name: property.area_name,
        amount_inr: property.price_inr,
        is_premium: Boolean(user?.is_premium)
      })
      .then(setQuote)
      .catch((err) => setError(err.message));
  }, [property, user?.is_premium]);

  if (!property) return null;

  const getMethodLabel = () => {
    if (payCategory === 'upi') return `UPI (${upiId.trim()})`;
    if (payCategory === 'card') {
      const clean = cardNumber.replace(/\s+/g, '');
      return `Card ending •••• ${clean.slice(-4)}`;
    }
    if (payCategory === 'netbanking') return `${bankName} NetBanking`;
    return `RERA Escrow RTGS (PAN ${panNumber.toUpperCase()})`;
  };

  const handleInitiateGateway = async (e) => {
    e.preventDefault();
    setError('');

    if (!user?.email) {
      setError('Please sign in or create an account before initiating a property payment.');
      return;
    }

    setLoading(true);
    try {
      const res = await api.initiatePayment({
        property_id: property.id,
        buyer_email: user.email,
        payment_category: payCategory,
        payment_details: {
          upi_id: upiId,
          card_number: cardNumber,
          holder_name: holderName,
          expiry,
          cvv,
          bank_name: bankName,
          account_ref: accountRef,
          pan_number: panNumber
        }
      });
      setOrderInfo(res);
      setStep('otp');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmOtpAndSettle = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.checkoutPayment({
        property_id: property.id,
        buyer_email: user.email,
        area_name: property.area_name,
        amount_inr: property.price_inr,
        is_premium: Boolean(user.is_premium),
        payment_method: getMethodLabel(),
        order_id: orderInfo.order_id,
        otp_code: otpInput
      });
      setReceipt(res);
      setStep('receipt');
      if (onSuccess) onSuccess(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-[#0B1020] border border-slate-700 rounded-3xl max-w-lg w-full p-6 space-y-5 shadow-2xl">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-400" /> KolkataEstate RERA Escrow Gateway
            </h3>
            <p className="text-[11px] text-slate-400">256-Bit Encrypted Property Settlement & OTP Authorization</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-full bg-slate-900 text-slate-300 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Step Indicator */}
        <div className="grid grid-cols-3 gap-2 text-[11px] font-bold">
          <div className={`py-1.5 px-2.5 rounded-lg text-center border ${step === 'details' ? 'bg-amber-400/20 border-amber-400 text-amber-300' : 'bg-slate-900 border-slate-800 text-slate-400'}`}>
            1. Payment Details
          </div>
          <div className={`py-1.5 px-2.5 rounded-lg text-center border ${step === 'otp' ? 'bg-amber-400/20 border-amber-400 text-amber-300' : 'bg-slate-900 border-slate-800 text-slate-400'}`}>
            2. Bank / UPI OTP
          </div>
          <div className={`py-1.5 px-2.5 rounded-lg text-center border ${step === 'receipt' ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300' : 'bg-slate-900 border-slate-800 text-slate-400'}`}>
            3. UTR Receipt
          </div>
        </div>

        {error && (
          <div className="flex items-start gap-2 text-xs text-rose-300 bg-rose-500/15 border border-rose-500/40 p-3 rounded-xl">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div className="flex-1">
              <div>{error}</div>
              {!user?.email && onRequireAuth && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onRequireAuth();
                  }}
                  className="mt-1.5 text-amber-400 font-bold underline"
                >
                  Sign In / Sign Up Now →
                </button>
              )}
            </div>
          </div>
        )}

        {/* STEP 3: SETTLED RECEIPT */}
        {step === 'receipt' && receipt && (
          <div className="bg-emerald-950/30 border border-emerald-500/40 rounded-2xl p-5 space-y-3">
            <div className="text-center space-y-1">
              <CheckCircle2 className="w-11 h-11 text-emerald-400 mx-auto" />
              <div className="text-lg font-extrabold text-white">Payment Authorized & Settled!</div>
              <div className="text-[11px] text-slate-300">{receipt.property_title} ({receipt.area_name})</div>
            </div>

            <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-3.5 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400">Receipt Reference</span>
                <span className="font-mono font-bold text-amber-300">{receipt.transaction_ref}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Bank UTR Number</span>
                <span className="font-mono text-emerald-300">{receipt.utr_number}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Payment Mode</span>
                <span className="text-white font-medium">{receipt.payment_method}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Platform Fee</span>
                <span className="text-slate-200">₹{receipt.platformFee.toLocaleString('en-IN')}</span>
              </div>
              <div className="border-t border-slate-800 pt-1.5 flex justify-between font-extrabold text-white">
                <span>Total Settled</span>
                <span className="text-amber-400">₹{receipt.totalPaid.toLocaleString('en-IN')}</span>
              </div>
            </div>

            <button
              onClick={onClose}
              className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs"
            >
              Done & View in History
            </button>
          </div>
        )}

        {/* STEP 1: INSTRUMENT SELECTION & VALIDATED INPUTS */}
        {step === 'details' && quote && (
          <form onSubmit={handleInitiateGateway} className="space-y-4">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-2 text-xs">
              <div className="flex justify-between text-slate-300">
                <span>Property ({property.area_name} • {quote.zoneTier.toUpperCase()} Zone)</span>
                <span className="font-bold text-white">₹{quote.baseAmount.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>
                  Platform Fee ({user?.is_premium ? 'Premium Waived 0%' : `${quote.feePercent}% Location Tier`})
                </span>
                <span className={user?.is_premium ? 'text-emerald-400 font-bold' : 'text-amber-400 font-bold'}>
                  ₹{quote.platformFee.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="border-t border-slate-800 pt-2 flex justify-between text-sm font-extrabold text-white">
                <span>Total Payable</span>
                <span className="text-amber-400">₹{quote.totalPayable.toLocaleString('en-IN')}</span>
              </div>
            </div>

            {/* Payment Method Tabs */}
            <div className="grid grid-cols-4 gap-1.5 bg-slate-950 p-1.5 rounded-xl border border-slate-800">
              {PAYMENT_TABS.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setPayCategory(id);
                    setError('');
                  }}
                  className={`py-2 px-1 rounded-lg text-[11px] font-bold flex flex-col items-center gap-1 transition ${
                    payCategory === id ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:bg-slate-900'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {label}
                </button>
              ))}
            </div>

            {/* Instrument-specific Real Fields */}
            {payCategory === 'upi' && (
              <div className="space-y-2 bg-slate-900/60 border border-slate-800 rounded-2xl p-3.5">
                <label className="text-xs font-semibold text-slate-300 block">
                  Enter Your UPI ID (GPay / PhonePe / Paytm / BHIM)
                </label>
                <input
                  type="text"
                  required
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="e.g. arjun.sen@okicici"
                  className="w-full bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none"
                />
                <p className="text-[11px] text-slate-400">
                  A collect request & 6-digit UPI authorization OTP will be triggered to verify your VPA.
                </p>
              </div>
            )}

            {payCategory === 'card' && (
              <div className="space-y-3 bg-slate-900/60 border border-slate-800 rounded-2xl p-3.5">
                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1">16-Digit Card Number</label>
                  <input
                    type="text"
                    required
                    maxLength={19}
                    value={cardNumber}
                    onChange={(e) => {
                      const digits = e.target.value.replace(/\D/g, '').slice(0, 16);
                      setCardNumber(digits.replace(/(.{4})/g, '$1 ').trim());
                    }}
                    placeholder="4532 8910 2345 6789"
                    className="w-full bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-3.5 py-2 text-xs text-white font-mono focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1">Cardholder Name</label>
                  <input
                    type="text"
                    required
                    value={holderName}
                    onChange={(e) => setHolderName(e.target.value)}
                    placeholder="Name printed on card"
                    className="w-full bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-300 block mb-1">Expiry (MM/YY)</label>
                    <input
                      type="text"
                      required
                      maxLength={5}
                      value={expiry}
                      onChange={(e) => setExpiry(e.target.value)}
                      placeholder="08/29"
                      className="w-full bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-3.5 py-2 text-xs text-white font-mono focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-300 block mb-1">CVV</label>
                    <input
                      type="password"
                      required
                      maxLength={4}
                      value={cvv}
                      onChange={(e) => setCvv(e.target.value.replace(/\D/g, ''))}
                      placeholder="•••"
                      className="w-full bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-3.5 py-2 text-xs text-white font-mono focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            )}

            {payCategory === 'netbanking' && (
              <div className="space-y-3 bg-slate-900/60 border border-slate-800 rounded-2xl p-3.5">
                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1">Select Bank</label>
                  <select
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white"
                  >
                    <option>HDFC Bank</option>
                    <option>State Bank of India (SBI)</option>
                    <option>ICICI Bank</option>
                    <option>Axis Bank</option>
                    <option>Kotak Mahindra Bank</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1">NetBanking Customer / User ID</label>
                  <input
                    type="text"
                    required
                    value={accountRef}
                    onChange={(e) => setAccountRef(e.target.value)}
                    placeholder="Enter bank customer ID"
                    className="w-full bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none"
                  />
                </div>
              </div>
            )}

            {payCategory === 'escrow' && (
              <div className="space-y-3 bg-slate-900/60 border border-slate-800 rounded-2xl p-3.5">
                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1">Buyer PAN Card Number (Mandatory for High-Value Registry)</label>
                  <input
                    type="text"
                    required
                    maxLength={10}
                    value={panNumber}
                    onChange={(e) => setPanNumber(e.target.value.toUpperCase())}
                    placeholder="ABCDE1234F"
                    className="w-full bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-3.5 py-2 text-xs text-white font-mono uppercase focus:outline-none"
                  />
                </div>
                <p className="text-[11px] text-slate-400">
                  Funds are held in KolkataEstate RERA-verified Escrow until title deed handover.
                </p>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-slate-950 font-extrabold text-xs flex items-center justify-center gap-2 transition"
            >
              <Lock className="w-4 h-4" />
              {loading ? 'Verifying Payment Details...' : `Proceed to OTP Verification (₹${quote.totalPayable.toLocaleString('en-IN')})`}
            </button>
          </form>
        )}

        {/* STEP 2: BANK / UPI 6-DIGIT OTP AUTHORIZATION */}
        {step === 'otp' && orderInfo && quote && (
          <form onSubmit={handleConfirmOtpAndSettle} className="space-y-4">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Gateway Order ID</span>
                <span className="font-mono font-bold text-amber-400">{orderInfo.order_id}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Instrument</span>
                <span className="text-white font-semibold">{getMethodLabel()}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Amount to Debit</span>
                <span className="text-emerald-400 font-extrabold">₹{quote.totalPayable.toLocaleString('en-IN')}</span>
              </div>
            </div>

            <div className="bg-indigo-950/40 border border-indigo-500/30 rounded-2xl p-4 space-y-2.5">
              <div className="text-xs text-indigo-200 leading-relaxed">
                {orderInfo.message}
              </div>
              <div className="text-[11px] text-amber-300 font-mono bg-slate-950/90 px-3 py-1.5 rounded-lg border border-slate-800">
                Sandbox Bank SMS OTP: <strong>{orderInfo.otp_hint}</strong>
              </div>

              <div>
                <label className="text-xs font-semibold text-white block mb-1">Enter 6-Digit Authorization OTP</label>
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={otpInput}
                  onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ''))}
                  placeholder="Enter 6-digit OTP"
                  className="w-full bg-slate-950 border border-slate-700 focus:border-emerald-400 rounded-xl px-4 py-3 text-center text-base tracking-[0.4em] font-mono font-bold text-white focus:outline-none"
                />
              </div>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setStep('details');
                  setError('');
                }}
                className="px-4 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-300 flex items-center gap-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back
              </button>
              <button
                type="submit"
                disabled={loading || otpInput.length !== 6}
                className="flex-1 py-3 rounded-xl bg-emerald-400 hover:bg-emerald-300 disabled:opacity-50 text-slate-950 font-extrabold text-xs transition"
              >
                {loading ? 'Settling Payment...' : `Authorize & Pay ₹${quote.totalPayable.toLocaleString('en-IN')}`}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
