const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { PURPOSE_CATEGORIES, enrichAreaIntel, formatINR } = require('../data/kolkataIntelligence');

function hydrateProperty(row) {
  return {
    ...row,
    advantages: JSON.parse(row.advantages_json || '[]'),
    drawbacks: JSON.parse(row.drawbacks_json || '[]'),
    nearby_places: JSON.parse(row.nearby_places_json || '[]')
  };
}

function createNotification(userEmail, type, title, message, propertyId = null) {
  if (!userEmail) return;
  db.run(
    `INSERT INTO notifications (user_email, type, title, message, property_id)
     VALUES (?, ?, ?, ?, ?)`,
    [userEmail, type, title, message, propertyId],
    (err) => {
      if (err) console.error('Notification insert error:', err.message);
    }
  );
}

// GET /api/properties — Scan all Kolkata properties + return all 24 Kolkata localities & expanded categories
router.get('/', (req, res) => {
  const { area, purpose, category, q } = req.query;
  let sql = 'SELECT * FROM properties WHERE 1=1';
  const params = [];

  if (area && area !== 'All') {
    sql += ' AND area_name = ?';
    params.push(area);
  }
  if (purpose && purpose !== 'All') {
    sql += ' AND purpose = ?';
    params.push(purpose);
  }
  if (category && category !== 'All') {
    sql += ' AND category = ?';
    params.push(category);
  }
  if (q && q.trim()) {
    sql += ' AND (title LIKE ? OR area_name LIKE ? OR street_address LIKE ? OR category LIKE ? OR why_priced_reason LIKE ?)';
    const pattern = `%${q.trim()}%`;
    params.push(pattern, pattern, pattern, pattern, pattern);
  }

  sql += ' ORDER BY id DESC';

  db.all(sql, params, (err, propRows) => {
    if (err) return res.status(500).json({ error: err.message });
    db.all('SELECT * FROM kolkata_areas ORDER BY name ASC', [], (areaErr, areaRows) => {
      if (areaErr) return res.status(500).json({ error: areaErr.message });
      const areasMap = {};
      areaRows.forEach((row) => {
        areasMap[row.name] = enrichAreaIntel(row);
      });
      res.json({
        properties: propRows.map(hydrateProperty),
        areas: areasMap,
        purposeCategories: PURPOSE_CATEGORIES
      });
    });
  });
});

// GET /api/properties/meta/constructors
router.get('/meta/constructors', (req, res) => {
  db.all('SELECT * FROM constructors ORDER BY rating DESC, id ASC', [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ constructors: rows });
  });
});

// GET /api/properties/meta/notifications — Real user notifications (starts empty = 0 until events happen)
router.get('/meta/notifications', (req, res) => {
  const { email } = req.query;
  if (!email) {
    return res.json({ notifications: [], unreadCount: 0 });
  }
  db.all(
    'SELECT * FROM notifications WHERE user_email = ? ORDER BY id DESC',
    [email],
    (err, rows) => {
      if (err) return res.status(500).json({ error: err.message });
      const unreadCount = rows.filter((n) => !n.is_read).length;
      res.json({ notifications: rows, unreadCount });
    }
  );
});

// POST /api/properties/meta/notifications/mark-read
router.post('/meta/notifications/mark-read', (req, res) => {
  const { email, id } = req.body;
  if (!email) return res.status(400).json({ error: 'Email is required.' });
  if (id) {
    db.run('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_email = ?', [id, email], (err) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ success: true });
    });
  } else {
    db.run('UPDATE notifications SET is_read = 1 WHERE user_email = ?', [email], (err) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ success: true });
    });
  }
});

// GET /api/properties/meta/history — Complete User Bid Lifecycle & Purchase Payment Receipts
router.get('/meta/history', (req, res) => {
  const { email } = req.query;
  const bidSql = `
    SELECT b.*, p.title AS property_title, p.area_name, p.street_address, p.price_display AS asking_display,
           p.price_inr AS asking_inr, p.seller_email, p.status AS property_status
    FROM bids b
    JOIN properties p ON b.property_id = p.id
    ${email ? 'WHERE b.buyer_email = ? OR p.seller_email = ?' : ''}
    ORDER BY b.updated_at DESC, b.id DESC
  `;
  const bidParams = email ? [email, email] : [];

  db.all(bidSql, bidParams, (bidErr, bids) => {
    if (bidErr) return res.status(500).json({ error: bidErr.message });

    const txSql = `
      SELECT * FROM transactions
      ${email ? 'WHERE buyer_email = ? OR seller_email = ?' : ''}
      ORDER BY id DESC
    `;
    const txParams = email ? [email, email] : [];

    db.all(txSql, txParams, (txErr, transactions) => {
      if (txErr) return res.status(500).json({ error: txErr.message });
      res.json({ bids, transactions });
    });
  });
});

// GET /api/properties/:id
router.get('/:id', (req, res) => {
  const propertyId = req.params.id;
  db.get('SELECT * FROM properties WHERE id = ?', [propertyId], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.status(404).json({ error: 'Property not found.' });

    db.all('SELECT * FROM reviews WHERE property_id = ? ORDER BY id DESC', [propertyId], (revErr, reviews) => {
      if (revErr) return res.status(500).json({ error: revErr.message });
      db.all('SELECT * FROM bids WHERE property_id = ? ORDER BY updated_at DESC, id DESC', [propertyId], (bidErr, bids) => {
        if (bidErr) return res.status(500).json({ error: bidErr.message });
        res.json({
          property: hydrateProperty(row),
          reviews,
          bids
        });
      });
    });
  });
});

// POST /api/properties — Customer lists land/property with exact street address & verified map GPS pin
router.post('/', (req, res) => {
  const {
    title,
    area_name = 'New Town',
    street_address = '',
    purpose = 'Personal / Land',
    category = 'Freehold Residential Plot',
    price_inr,
    area_sqft,
    beds = 0,
    baths = 0,
    lat,
    lng,
    constructor_name = 'Owner Direct Listing',
    seller_email = 'arjun@kolkataestate.in'
  } = req.body;

  if (!title || !price_inr || !area_sqft || !street_address.trim()) {
    return res.status(400).json({ error: 'Title, street address, price, and area sq.ft are required.' });
  }

  db.get('SELECT * FROM kolkata_areas WHERE name = ?', [area_name], (areaErr, areaRow) => {
    if (areaErr) return res.status(500).json({ error: areaErr.message });

    const intel = areaRow
      ? enrichAreaIntel(areaRow)
      : {
          lat: 22.5726,
          lng: 88.3639,
          whyExpensive: `Located in ${area_name}, Kolkata.`,
          pros: ['Verified Kolkata locality', 'Direct owner listing'],
          cons: ['Verify local municipal drainage'],
          landmarks: `${area_name} Main Road`
        };

    const ratePerSqft = Math.round(Number(price_inr) / Number(area_sqft));
    const priceDisplay = formatINR(Number(price_inr));
    const whyPriced = `Listed at ₹${ratePerSqft.toLocaleString('en-IN')}/sq.ft at ${street_address.trim()}. ${intel.whyExpensive}`;
    const defaultNearby = JSON.stringify([
      { name: `${area_name} Metro / Transit`, type: 'Metro', dist: '600 m' },
      { name: intel.landmarks.split(',')[0] || `${area_name} Bazar`, type: 'Landmark', dist: '450 m' },
      { name: street_address.trim().slice(0, 28), type: 'Road', dist: 'On Road' }
    ]);

    const finalLat = lat !== undefined && lat !== null ? Number(lat) : intel.lat;
    const finalLng = lng !== undefined && lng !== null ? Number(lng) : intel.lng;

    db.run(
      `INSERT INTO properties
        (title, area_name, street_address, purpose, category, price_inr, price_display, area_sqft, beds, baths, badge, constructor_name, seller_email, image_url, why_priced_reason, advantages_json, drawbacks_json, nearby_places_json, lat, lng)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        title.trim(),
        area_name,
        street_address.trim(),
        purpose,
        category,
        Number(price_inr),
        priceDisplay,
        Number(area_sqft),
        Number(beds),
        Number(baths),
        'Owner Verified Pin',
        constructor_name,
        seller_email,
        'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=900&q=80',
        whyPriced,
        JSON.stringify(intel.pros),
        JSON.stringify(intel.cons),
        defaultNearby,
        finalLat,
        finalLng
      ],
      function (err) {
        if (err) return res.status(500).json({ error: err.message });
        const newPropId = this.lastID;

        // Notify the seller that their property is now ACTIVE on the marketplace
        createNotification(
          seller_email,
          'listing_active',
          'Property Listing is Now ACTIVE',
          `Your property "${title.trim()}" (${priceDisplay}) in ${area_name} is now live and active for buyers and bidding.`,
          newPropId
        );

        db.get('SELECT * FROM properties WHERE id = ?', [newPropId], (getErr, row) => {
          if (getErr) return res.status(500).json({ error: getErr.message });
          res.status(201).json({ property: hydrateProperty(row) });
        });
      }
    );
  });
});

// POST /api/properties/:id/bids — Buyer submits an initial or updated counter-bid
router.post('/:id/bids', (req, res) => {
  const propertyId = req.params.id;
  const { buyer_name, buyer_email, offered_price_inr, note = '' } = req.body;
  if (!buyer_name || !offered_price_inr) {
    return res.status(400).json({ error: 'Buyer name and offered price are required.' });
  }

  db.get('SELECT * FROM properties WHERE id = ?', [propertyId], (pErr, prop) => {
    if (pErr || !prop) return res.status(404).json({ error: 'Property not found.' });
    if (prop.bidding_closed || prop.status === 'sold') {
      return res.status(400).json({ error: 'Bidding is closed for this property.' });
    }

    const numericOffer = Number(offered_price_inr);
    const effectiveBuyerEmail = buyer_email || 'buyer@kolkataestate.in';

    db.run(
      `INSERT INTO bids (property_id, buyer_name, buyer_email, offered_price_inr, last_actor, note, status)
       VALUES (?, ?, ?, ?, 'buyer', ?, 'pending')`,
      [propertyId, buyer_name, effectiveBuyerEmail, numericOffer, note],
      function (err) {
        if (err) return res.status(500).json({ error: err.message });

        // 1) Notify the buyer who placed the bid
        createNotification(
          effectiveBuyerEmail,
          'bid_placed',
          'You Have Placed a Bid',
          `You placed a bid of ${formatINR(numericOffer)} on "${prop.title}" (${prop.area_name}). Waiting for owner response.`,
          prop.id
        );

        // 2) Notify property owner that someone has counter-bid on their property
        const isLower = numericOffer < Number(prop.price_inr);
        createNotification(
          prop.seller_email,
          isLower ? 'lower_bid' : 'counter_bid',
          'Someone Has Counter-Bid on Your Property',
          isLower
            ? `${buyer_name} placed a counter-bid of ${formatINR(numericOffer)} (below your asking price of ${prop.price_display}) on "${prop.title}". Open Sell & Bids to Accept, Close, Counter Again, or Discard.`
            : `${buyer_name} placed a counter-bid of ${formatINR(numericOffer)} on "${prop.title}". Open Sell & Bids to Accept, Close, Counter Again, or Discard.`,
          prop.id
        );

        db.all('SELECT * FROM bids WHERE property_id = ? ORDER BY updated_at DESC, id DESC', [propertyId], (listErr, bids) => {
          if (listErr) return res.status(500).json({ error: listErr.message });
          res.status(201).json({ bids });
        });
      }
    );
  });
});

// POST /api/properties/:id/bids/:bidId/action — Seller or Buyer: accept | counter | discard | close
router.post('/:id/bids/:bidId/action', (req, res) => {
  const { id: propertyId, bidId } = req.params;
  const { action, counter_price_inr, actor = 'seller', note = '', is_premium = false, seller_email } = req.body;

  db.get('SELECT * FROM bids WHERE id = ? AND property_id = ?', [bidId, propertyId], (err, bid) => {
    if (err || !bid) return res.status(404).json({ error: 'Bid not found.' });

    db.get('SELECT * FROM properties WHERE id = ?', [propertyId], (propErr, property) => {
      if (propErr || !property) return res.status(404).json({ error: 'Property not found.' });

      if (action === 'discard') {
        db.run(
          'UPDATE bids SET status = ?, last_actor = ?, note = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
          ['discarded', actor, note || 'Offer discarded', bidId],
          () => {
            if (actor === 'seller' && bid.buyer_email) {
              createNotification(
                bid.buyer_email,
                'counter_bid',
                'Your Bid Was Discarded by Owner',
                `The owner of "${property.title}" discarded your bid of ${formatINR(bid.offered_price_inr)}.`,
                property.id
              );
            }
            res.json({ message: 'Bid discarded.' });
          }
        );
        return;
      }

      if (action === 'close') {
        db.run('UPDATE properties SET bidding_closed = 1 WHERE id = ?', [propertyId]);
        db.run(
          'UPDATE bids SET status = ?, last_actor = ?, note = ?, updated_at = CURRENT_TIMESTAMP WHERE property_id = ? AND status IN ("pending", "countered")',
          ['closed', 'seller', note || 'Bidding closed by owner', propertyId],
          () => {
            if (bid.buyer_email) {
              createNotification(
                bid.buyer_email,
                'counter_bid',
                'Bidding Closed on Property',
                `Bidding on "${property.title}" has been closed by the owner.`,
                property.id
              );
            }
            res.json({ message: 'Bidding closed for this property.' });
          }
        );
        return;
      }

      if (action === 'counter') {
        const nextPrice = Number(counter_price_inr);
        if (!nextPrice || nextPrice <= 0) {
          return res.status(400).json({ error: 'Valid counter-offer amount is required.' });
        }
        if (actor === 'seller') {
          db.run(
            'UPDATE bids SET seller_counter_inr = ?, last_actor = ?, note = ?, status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
            [nextPrice, 'seller', note || `Seller countered at ${formatINR(nextPrice)}`, 'countered', bidId],
            () => {
              // Notify the buyer that the seller countered their bid
              createNotification(
                bid.buyer_email,
                'counter_bid',
                'Seller Countered Your Bid',
                `The owner of "${property.title}" sent a counter-offer of ${formatINR(nextPrice)} against your bid of ${formatINR(bid.offered_price_inr)}.`,
                property.id
              );
              // Confirm to seller that their counter-offer was sent
              createNotification(
                property.seller_email,
                'bid_placed',
                'You Sent a Counter-Offer',
                `You countered ${bid.buyer_name}'s bid on "${property.title}" with ${formatINR(nextPrice)}.`,
                property.id
              );
              res.json({ message: `Counter-offer of ₹${nextPrice.toLocaleString('en-IN')} sent to buyer.` });
            }
          );
        } else {
          const isLower = nextPrice < Number(property.price_inr);
          db.run(
            'UPDATE bids SET offered_price_inr = ?, last_actor = ?, note = ?, status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
            [nextPrice, 'buyer', note || `Buyer countered at ${formatINR(nextPrice)}`, 'pending', bidId],
            () => {
              // Notify buyer of their revised bid
              createNotification(
                bid.buyer_email,
                'bid_placed',
                'You Have Placed a Counter-Bid',
                `You countered with ${formatINR(nextPrice)} on "${property.title}". Waiting for seller response.`,
                property.id
              );
              // Notify the seller that someone has counter-bid on their property
              createNotification(
                property.seller_email,
                isLower ? 'lower_bid' : 'counter_bid',
                'Someone Has Counter-Bid on Your Property',
                `${bid.buyer_name} countered with ${formatINR(nextPrice)} on "${property.title}". Open Sell & Bids to Accept, Close, Counter Again, or Discard.`,
                property.id
              );
              res.json({ message: `Your revised bid of ₹${nextPrice.toLocaleString('en-IN')} has been sent to the seller.` });
            }
          );
        }
        return;
      }

      if (action === 'accept') {
        const agreedPrice =
          bid.status === 'countered' && bid.seller_counter_inr ? bid.seller_counter_inr : bid.offered_price_inr;

        db.get('SELECT platform_fee_percent FROM kolkata_areas WHERE name = ?', [property.area_name], (aErr, areaRow) => {
          const feePct = areaRow ? areaRow.platform_fee_percent : 1.8;
          const platformFee = is_premium ? 0 : Math.round((agreedPrice * feePct) / 100);
          const cashback = is_premium ? Math.round(agreedPrice * 0.005) : 0;

          db.run('UPDATE bids SET status = ?, last_actor = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [
            'accepted',
            actor,
            bidId
          ]);
          db.run(
            'UPDATE properties SET price_inr = ?, price_display = ?, status = ?, bidding_closed = 1, buyer_email = ? WHERE id = ?',
            [agreedPrice, formatINR(agreedPrice), 'sold', bid.buyer_email, propertyId]
          );

          const effectiveSeller = seller_email || property.seller_email;
          if (is_premium && effectiveSeller) {
            db.run('UPDATE users SET wallet_cashback = wallet_cashback + ? WHERE email = ?', [cashback, effectiveSeller]);
          }

          // Notify both seller and buyer that the bid/property is SOLD
          createNotification(
            effectiveSeller,
            'property_sold',
            'Your Property is SOLD!',
            `Congratulations! "${property.title}" has been sold to ${bid.buyer_name} at ${formatINR(agreedPrice)}.`,
            property.id
          );
          createNotification(
            bid.buyer_email,
            'property_sold',
            'Your Bid Was Accepted — Property Sold to You!',
            `Your bid of ${formatINR(agreedPrice)} for "${property.title}" was accepted and marked as SOLD.`,
            property.id
          );

          res.json({
            message: is_premium
              ? `Deal accepted at ₹${agreedPrice.toLocaleString('en-IN')}! ₹0 platform fee & ₹${cashback.toLocaleString('en-IN')} cashback credited.`
              : `Deal accepted at ₹${agreedPrice.toLocaleString('en-IN')}! Standard ${feePct}% platform fee (₹${platformFee.toLocaleString('en-IN')}) applies.`,
            agreedPrice,
            platformFee,
            cashback
          });
        });
        return;
      }

      res.status(400).json({ error: 'Unknown bid action.' });
    });
  });
});

// POST /api/properties/:id/reviews
router.post('/:id/reviews', (req, res) => {
  const propertyId = req.params.id;
  const { reviewer_name, rating = 5, is_profitable = 1, comment } = req.body;
  if (!reviewer_name || !comment) {
    return res.status(400).json({ error: 'Reviewer name and comment are required.' });
  }

  db.run(
    'INSERT INTO reviews (property_id, reviewer_name, rating, is_profitable, comment) VALUES (?, ?, ?, ?, ?)',
    [propertyId, reviewer_name, Number(rating), is_profitable ? 1 : 0, comment.trim()],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      db.all('SELECT * FROM reviews WHERE property_id = ? ORDER BY id DESC', [propertyId], (listErr, reviews) => {
        if (listErr) return res.status(500).json({ error: listErr.message });
        res.status(201).json({ reviews });
      });
    }
  );
});

module.exports = router;
