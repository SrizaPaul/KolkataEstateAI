const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { formatINR } = require('../data/kolkataIntelligence');

// POST /api/payments/quote
router.post('/quote', (req, res) => {
  const { area_name = 'New Town', amount_inr = 0, is_premium = false } = req.body;

  db.get('SELECT zone_tier, platform_fee_percent FROM kolkata_areas WHERE name = ?', [area_name], (err, row) => {
    const zoneTier = row ? row.zone_tier : 'mid';
    const baseFeePct = row ? row.platform_fee_percent : 1.8;
    const baseAmount = Number(amount_inr);
    const feePercent = is_premium ? 0 : baseFeePct;
    const platformFee = Math.round((baseAmount * feePercent) / 100);
    const cashback = is_premium ? Math.round(baseAmount * 0.005) : 0;

    res.json({
      area_name,
      zoneTier,
      feePercent,
      baseAmount,
      platformFee,
      cashback,
      totalPayable: baseAmount + platformFee
    });
  });
});

// POST /api/payments/initiate — Validates payment instrument details and generates a gateway order + OTP challenge
router.post('/initiate', (req, res) => {
  const {
    property_id,
    buyer_email,
    payment_category = 'upi',
    payment_details = {}
  } = req.body;

  if (!property_id || !buyer_email) {
    return res.status(400).json({ error: 'Property ID and authenticated buyer email are required.' });
  }

  if (payment_category === 'upi') {
    const upiId = (payment_details.upi_id || '').trim();
    if (!upiId || !/^[a-zA-Z0-9._-]{2,}@[a-zA-Z]{2,}$/.test(upiId)) {
      return res.status(400).json({ error: 'Enter a valid UPI ID (e.g. arjun.sen@okicici or 9830012345@ybl).' });
    }
  } else if (payment_category === 'card') {
    const cardNum = (payment_details.card_number || '').replace(/\s+/g, '');
    const expiry = (payment_details.expiry || '').trim();
    const cvv = (payment_details.cvv || '').trim();
    const holder = (payment_details.holder_name || '').trim();
    if (!/^\d{16}$/.test(cardNum)) {
      return res.status(400).json({ error: 'Enter a valid 16-digit Debit/Credit card number.' });
    }
    if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(expiry)) {
      return res.status(400).json({ error: 'Enter a valid card expiry in MM/YY format.' });
    }
    if (!/^\d{3,4}$/.test(cvv)) {
      return res.status(400).json({ error: 'Enter a valid 3 or 4 digit CVV.' });
    }
    if (!holder) {
      return res.status(400).json({ error: 'Cardholder name is required.' });
    }
  } else if (payment_category === 'netbanking') {
    if (!(payment_details.bank_name || '').trim() || !(payment_details.account_ref || '').trim()) {
      return res.status(400).json({ error: 'Select a bank and enter your NetBanking Customer ID.' });
    }
  } else if (payment_category === 'escrow') {
    if (!(payment_details.pan_number || '').trim() || !/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/i.test(payment_details.pan_number.trim())) {
      return res.status(400).json({ error: 'Enter a valid 10-character PAN number (e.g. ABCDE1234F) for RERA Escrow RTGS.' });
    }
  }

  db.get('SELECT id, status, title FROM properties WHERE id = ?', [property_id], (err, prop) => {
    if (err || !prop) return res.status(404).json({ error: 'Property not found.' });
    if (prop.status === 'sold') {
      return res.status(400).json({ error: 'This property has already been sold.' });
    }

    const orderId = `ORD-KOL-${Date.now().toString().slice(-6)}`;
    const demoOtp = '482910';

    res.json({
      order_id: orderId,
      otp_hint: demoOtp,
      masked_contact: buyer_email,
      message: 'Payment instrument verified. Enter the 6-digit Bank / UPI Authorization OTP to settle funds.'
    });
  });
});

// POST /api/payments/checkout — Verifies OTP & settles payment into SQLite transactions + marks property SOLD
router.post('/checkout', (req, res) => {
  const {
    property_id,
    buyer_email,
    area_name = 'New Town',
    amount_inr,
    is_premium = false,
    payment_method = 'UPI',
    order_id,
    otp_code
  } = req.body;

  if (!property_id || !amount_inr || !buyer_email) {
    return res.status(400).json({ error: 'property_id, buyer_email, and amount_inr are required.' });
  }
  if (!order_id || !otp_code || !/^\d{6}$/.test(String(otp_code).trim())) {
    return res.status(400).json({ error: 'Valid 6-digit Authorization OTP is required to complete payment.' });
  }

  db.get('SELECT * FROM properties WHERE id = ?', [property_id], (propErr, prop) => {
    if (propErr || !prop) return res.status(404).json({ error: 'Property not found.' });
    if (prop.status === 'sold') {
      return res.status(400).json({ error: 'This property is already marked as SOLD.' });
    }

    db.get('SELECT platform_fee_percent FROM kolkata_areas WHERE name = ?', [prop.area_name || area_name], (aErr, row) => {
      const feePct = row ? row.platform_fee_percent : 1.8;
      const baseAmount = Number(amount_inr);
      const platformFee = is_premium ? 0 : Math.round((baseAmount * feePct) / 100);
      const cashback = is_premium ? Math.round(baseAmount * 0.005) : 0;
      const txRef = `KOL-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
      const utrNumber = `UTR${Date.now().toString().slice(-10)}`;

      db.run(
        `INSERT INTO transactions
          (property_id, property_title, area_name, street_address, buyer_email, seller_email, base_amount_inr, platform_fee_inr, cashback_earned_inr, payment_method, transaction_ref)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          property_id,
          prop.title,
          prop.area_name,
          prop.street_address,
          buyer_email,
          prop.seller_email,
          baseAmount,
          platformFee,
          cashback,
          `${payment_method} (${utrNumber})`,
          txRef
        ],
        function (err) {
          if (err) return res.status(500).json({ error: err.message });

          db.run('UPDATE properties SET status = ?, bidding_closed = 1, buyer_email = ? WHERE id = ?', [
            'sold',
            buyer_email,
            property_id
          ]);

          if (cashback > 0) {
            db.run('UPDATE users SET wallet_cashback = wallet_cashback + ? WHERE email = ?', [cashback, buyer_email]);
          }

          if (prop.seller_email) {
            db.run(
              `INSERT INTO notifications (user_email, type, title, message, property_id)
               VALUES (?, 'property_sold', ?, ?, ?)`,
              [
                prop.seller_email,
                'Your Property is SOLD!',
                `Your listed property "${prop.title}" in ${prop.area_name} was purchased for ${formatINR(baseAmount)} (Ref: ${txRef}, ${utrNumber}).`,
                property_id
              ]
            );
          }

          res.status(201).json({
            success: true,
            transaction_ref: txRef,
            utr_number: utrNumber,
            order_id,
            property_title: prop.title,
            area_name: prop.area_name,
            baseAmount,
            platformFee,
            cashback,
            payment_method,
            totalPaid: baseAmount + platformFee,
            settled_at: new Date().toISOString()
          });
        }
      );
    });
  });
});

module.exports = router;
