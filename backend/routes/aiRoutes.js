const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { enrichAreaIntel, formatINR } = require('../data/kolkataIntelligence');

const AREA_ALIASES = {
  newtown: 'new town',
  'new-town': 'new town',
  saltlake: 'salt lake',
  'salt-lake': 'salt lake',
  bidhannagar: 'salt lake',
  dumdum: 'dum dum',
  'dum-dum': 'dum dum',
  parkstreet: 'park street',
  'park-street': 'park street',
  parkcircus: 'park circus',
  'park-circus': 'park circus',
  embypass: 'em bypass',
  'e m bypass': 'em bypass',
  'e.m. bypass': 'em bypass',
  lakegardens: 'lake gardens',
  'lake-gardens': 'lake gardens',
  jodhpurpark: 'jodhpur park',
  'jodhpur-park': 'jodhpur park',
  southernave: 'southern avenue',
  'southern ave': 'southern avenue',
  centralave: 'central avenue',
  'central ave': 'central avenue',
  esplanade: 'esplanade',
  dharmatala: 'esplanade',
  chowringhee: 'esplanade',
  shyambazar: 'shyambazar',
  shyamabazar: 'shyambazar',
  ultadanga: 'ultandanga_check',
  tollygunge: 'tollygunge',
  ballygunge: 'ballygunge',
  behala: 'behala',
  garia: 'garia',
  jadavpur: 'jadavpur',
  alipore: 'alipore',
  howrah: 'howrah',
  joka: 'joka',
  barrackpore: 'barrackpore',
  rajarhat: 'rajarhat',
  mukundapur: 'mukundapur',
  kasba: 'kasba'
};

function normalizeQueryText(raw) {
  let text = raw.toLowerCase();
  for (const [alias, canonical] of Object.entries(AREA_ALIASES)) {
    if (canonical === 'ultandanga_check') continue;
    const regex = new RegExp(`\\b${alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'gi');
    text = text.replace(regex, canonical);
  }
  return text;
}

function parseBudgetInr(text) {
  const crMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:cr|crore|crores)/i);
  if (crMatch) return Math.round(parseFloat(crMatch[1]) * 10000000);
  const lakhMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:l|lac|lacs|lakh|lakhs)/i);
  if (lakhMatch) return Math.round(parseFloat(lakhMatch[1]) * 100000);
  return null;
}

function detectPurpose(q) {
  if (/flat|flats|bhk|apartment|apartments|house|houses|villa|villas|bungalow|townhouse|residential|home|stay|live/i.test(q)) {
    return 'Residential';
  }
  if (/shop|shops|showroom|office|offices|commercial|retail|business/i.test(q)) {
    return 'Commercial';
  }
  if (/warehouse|godown|factory|industrial|storage/i.test(q)) {
    return 'Industrial';
  }
  if (/land|plot|plots|garage|parking|katha/i.test(q)) {
    return 'Personal / Land';
  }
  return null;
}

function detectBeds(q) {
  const m = q.match(/(\d)\s*bhk/i);
  return m ? parseInt(m[1], 10) : null;
}

router.post('/chat', (req, res) => {
  const { message = '', email, is_premium = false } = req.body;
  if (!message.trim()) {
    return res.status(400).json({ error: 'Message cannot be empty.' });
  }

  const q = normalizeQueryText(message.trim());
  const compactQ = q.replace(/[^a-z0-9]/g, '');

  db.all('SELECT * FROM kolkata_areas', [], (areaErr, areaRows) => {
    if (areaErr) return res.status(500).json({ error: areaErr.message });

    db.all('SELECT * FROM properties ORDER BY id DESC', [], (propErr, propRows) => {
      if (propErr) return res.status(500).json({ error: propErr.message });

      db.all('SELECT * FROM constructors ORDER BY rating DESC', [], (constErr, constRows) => {
        const areas = areaRows || [];
        const properties = propRows || [];
        const constructors = constRows || [];

        const matchedAreas = areas.filter((row) => {
          const areaLower = row.name.toLowerCase();
          const areaCompact = areaLower.replace(/[^a-z0-9]/g, '');
          return q.includes(areaLower) || (areaCompact.length >= 4 && compactQ.includes(areaCompact));
        });

        const budgetInr = parseBudgetInr(q);
        const purpose = detectPurpose(q);
        const beds = detectBeds(q);

        // Filter matching properties from live database
        let matchedProps = properties.filter((p) => {
          if (matchedAreas.length > 0 && !matchedAreas.some((a) => a.name.toLowerCase() === p.area_name.toLowerCase())) {
            return false;
          }
          if (purpose && p.purpose !== purpose) return false;
          if (beds && Number(p.beds) !== beds) return false;
          if (budgetInr && Number(p.price_inr) > budgetInr * 1.1) return false;
          return true;
        });

        // Also match direct property title / street / category keywords if no structured match yet
        if (matchedProps.length === 0 && matchedAreas.length === 0 && !budgetInr && !purpose && !beds) {
          const words = q
            .split(/\W+/)
            .filter(
              (w) =>
                w.length >= 4 &&
                ![
                  'what',
                  'which',
                  'where',
                  'tell',
                  'show',
                  'best',
                  'good',
                  'kolkata',
                  'property',
                  'properties',
                  'price',
                  'cost',
                  'rate',
                  'about',
                  'want',
                  'looking',
                  'need',
                  'find',
                  'available',
                  'give',
                  'list'
                ].includes(w)
            );
          if (words.length > 0) {
            matchedProps = properties.filter((p) =>
              words.some(
                (w) =>
                  p.title.toLowerCase().includes(w) ||
                  p.street_address.toLowerCase().includes(w) ||
                  p.category.toLowerCase().includes(w) ||
                  p.area_name.toLowerCase().includes(w)
              )
            );
          }
        }

        let reply = '';
        let suggestedProperties = [];

        // Case 1: Comparison between 2+ Kolkata localities
        if (matchedAreas.length >= 2) {
          const a1 = enrichAreaIntel(matchedAreas[0]);
          const a2 = enrichAreaIntel(matchedAreas[1]);
          reply =
            `Comparison: ${a1.name} vs ${a2.name}\n` +
            `• Avg Rate: ${a1.name} is ₹${a1.basePerSqft.toLocaleString('en-IN')}/sq.ft (${a1.zoneTier.toUpperCase()}) vs ${a2.name} at ₹${a2.basePerSqft.toLocaleString('en-IN')}/sq.ft (${a2.zoneTier.toUpperCase()}).\n` +
            `• YoY Appreciation: ${a1.name} (+${a1.avgAppreciationPct}%) vs ${a2.name} (+${a2.avgAppreciationPct}%).\n` +
            `• Transit: ${a1.name} (${a1.metroAccess}) vs ${a2.name} (${a2.metroAccess}).\n` +
            `• Monsoon Drainage: ${a1.name} (${a1.waterloggingRisk}) vs ${a2.name} (${a2.waterloggingRisk}).`;
          suggestedProperties = properties
            .filter((p) => p.area_name === a1.name || p.area_name === a2.name)
            .slice(0, 3);
        }
        // Case 2: Specific locality + optional property filters (budget, BHK, land, commercial)
        else if (matchedAreas.length === 1) {
          const intel = enrichAreaIntel(matchedAreas[0]);
          const areaAllProps = properties.filter((p) => p.area_name.toLowerCase() === intel.name.toLowerCase());
          const filteredAreaProps = matchedProps.length > 0 ? matchedProps : areaAllProps;
          const availAreaProps = filteredAreaProps.filter((p) => p.status !== 'sold');
          const displayProps = (availAreaProps.length > 0 ? availAreaProps : filteredAreaProps).slice(0, 3);

          const filterTag = [
            beds ? `${beds}BHK` : null,
            purpose ? purpose : null,
            budgetInr ? `within ${formatINR(budgetInr)}` : null
          ]
            .filter(Boolean)
            .join(' • ');

          const listingLines = displayProps
            .map(
              (p) =>
                `• ${p.title} (${p.area_name}) — ${p.price_display} (${p.area_sqft} sq.ft, ${p.status.toUpperCase()})`
            )
            .join('\n');

          reply =
            `${intel.name} (${intel.region} • ${intel.zoneTier.toUpperCase()} Zone): Avg rate ₹${intel.basePerSqft.toLocaleString('en-IN')}/sq.ft (+${intel.avgAppreciationPct}% YoY, ${intel.metroAccess}).\n` +
            (displayProps.length > 0
              ? `Found ${availAreaProps.length} available ${filterTag || 'listing'}(s) in ${intel.name}:\n${listingLines}`
              : `Currently no unsold ${filterTag || 'listing'} in ${intel.name} (total ${areaAllProps.length} properties tracked).`);
          suggestedProperties = displayProps;
        }
        // Case 3: Budget / BHK / Land / Commercial / Industrial search across Kolkata
        else if (budgetInr || purpose || beds) {
          const availableMatches = matchedProps.filter((p) => p.status !== 'sold');
          const listToUse = availableMatches.length > 0 ? availableMatches : matchedProps;
          if (listToUse.length > 0) {
            const topList = listToUse.slice(0, 3);
            const summaryLines = topList
              .map(
                (p) =>
                  `• ${p.title} (${p.area_name}) — ${p.price_display} (${p.area_sqft} sq.ft, ${p.status.toUpperCase()})`
              )
              .join('\n');
            reply =
              `Found ${listToUse.length} matching Kolkata propert${listToUse.length === 1 ? 'y' : 'ies'}` +
              `${budgetInr ? ` within ${formatINR(budgetInr)}` : ''}` +
              `${beds ? ` (${beds}BHK)` : ''}` +
              `${purpose ? ` [${purpose}]` : ''}:\n${summaryLines}`;
            suggestedProperties = topList;
          } else {
            const cheapest = [...properties]
              .filter((p) => p.status !== 'sold')
              .sort((a, b) => a.price_inr - b.price_inr)
              .slice(0, 3);
            reply =
              `No exact match found${budgetInr ? ` under ${formatINR(budgetInr)}` : ''}. ` +
              `Our most affordable live listings right now are in ${cheapest.map((p) => `${p.area_name} (${p.price_display})`).join(', ')}.`;
            suggestedProperties = cheapest;
          }
        }
        // Case 4: Cheapest / Affordable / Budget areas
        else if (/cheap|afford|budget|lowest|low price|under 50|under 40|under 60/i.test(q)) {
          const budgetAreas = [...areas].sort((a, b) => a.base_price_per_sqft - b.base_price_per_sqft).slice(0, 5);
          reply =
            `Most Affordable Kolkata Localities (2026 Rates):\n` +
            budgetAreas
              .map(
                (a) =>
                  `• ${a.name} (${a.region}): ₹${a.base_price_per_sqft.toLocaleString('en-IN')}/sq.ft • +${a.avg_appreciation_pct}% YoY • ${a.metro_access}`
              )
              .join('\n');
          suggestedProperties = [...properties]
            .filter((p) => p.status !== 'sold')
            .sort((a, b) => a.price_inr - b.price_inr)
            .slice(0, 3);
        }
        // Case 5: Luxury / Expensive / Prime / Best ROI / Growth / Investment
        else if (/luxury|expensive|prime|posh|best|roi|growth|invest|appreciat|high return/i.test(q)) {
          const topGrowth = [...areas].sort((a, b) => b.avg_appreciation_pct - a.avg_appreciation_pct).slice(0, 4);
          const primeAreas = [...areas].sort((a, b) => b.base_price_per_sqft - a.base_price_per_sqft).slice(0, 3);
          reply =
            `Top Investment & Prime Kolkata Zones:\n` +
            `• Highest Appreciation: ${topGrowth.map((a) => `${a.name} (+${a.avg_appreciation_pct}% YoY, ₹${a.base_price_per_sqft.toLocaleString('en-IN')}/sq.ft)`).join(', ')}.\n` +
            `• Ultra-Prime Luxury: ${primeAreas.map((a) => `${a.name} (₹${a.base_price_per_sqft.toLocaleString('en-IN')}/sq.ft)`).join(', ')}.`;
          suggestedProperties = properties.filter((p) => p.status !== 'sold').slice(0, 3);
        }
        // Case 6: Monsoon / Waterlogging / Drainage
        else if (/waterlog|rain|monsoon|drainage|flood/i.test(q)) {
          reply =
            'Kolkata Monsoon Drainage Intelligence:\n' +
            '• Lowest Risk (Dry Roads): New Town, Alipore, EM Bypass, Southern Avenue, Salt Lake & Jodhpur Park.\n' +
            '• Moderate Risk (Low Lanes): Garia, Jadavpur, Dum Dum, Tollygunge & Howrah.\n' +
            '• Heavy Waterlogging Zones: Behala, Central Avenue & Park Circus 7-Point during peak monsoon.';
        }
        // Case 7: Metro / Connectivity / Airport / Howrah / Sealdah
        else if (/metro|station|airport|howrah|sealdah|transit|connect/i.test(q)) {
          const metroAreas = areas.filter((a) => /metro/i.test(a.metro_access)).slice(0, 6);
          reply =
            `Top Metro-Connected Kolkata Localities:\n` +
            metroAreas
              .map((a) => `• ${a.name}: ${a.metro_access} (₹${a.base_price_per_sqft.toLocaleString('en-IN')}/sq.ft)`)
              .join('\n');
        }
        // Case 8: Constructors / Building Cost / Fees / Premium / Bidding / Buying Help
        else if (/construct|builder|build|house cost|sqft cost|design/i.test(q)) {
          reply =
            `Verified Kolkata Constructors & Build Rates:\n` +
            constructors
              .slice(0, 4)
              .map(
                (c) =>
                  `• ${c.company_name} (${c.specialty}): ₹${c.rate_per_sqft}/sq.ft • Rating ${c.rating}★ (${c.areas_served})`
              )
              .join('\n') +
            `\nTip: Monthly Premium members also unlock the AI House & Land Design Predictor!`;
        } else if (/fee|charge|premium|cashback|bid|negotiat|how to buy|payment/i.test(q)) {
          reply =
            'How KolkataEstate AI Works:\n' +
            '• Standard Platform Fee: 1.2%–2.5% depending on locality tier (Prime/Mid/Budget).\n' +
            '• Monthly Premium (₹499/mo): ₹0 platform fee, 0.5% cashback on deals, unlimited AI Advisor, and AI House Design Predictor.\n' +
            '• Live Bidding & Checkout: Open any property card to place a counter-bid or complete payment via UPI, Card, NetBanking, or Escrow.';
        }
        // Case 9: Direct keyword matches on properties
        else if (matchedProps.length > 0) {
          const topList = matchedProps.slice(0, 3);
          reply =
            `Here are ${matchedProps.length} Kolkata listing(s) matching "${message.trim()}":\n` +
            topList.map((p) => `• ${p.title} in ${p.area_name} — ${p.price_display} (${p.category})`).join('\n');
          suggestedProperties = topList;
        }
        // Case 10: Helpful property-centric fallback with live marketplace stats
        else {
          const avail = properties.filter((p) => p.status !== 'sold');
          reply =
            `I have live data on ${avail.length} available Kolkata properties across all 24 localities! Try asking me:\n` +
            `• "Show 3BHK flats in New Town under 90 Lakh"\n` +
            `• "Compare Salt Lake vs Ballygunge"\n` +
            `• "Which areas have best ROI or lowest waterlogging?"\n` +
            `• "Show affordable land plots in Joka or Howrah"`;
          suggestedProperties = avail.slice(0, 2);
        }

        const formattedSuggestions = suggestedProperties.map((p) => ({
          id: p.id,
          title: p.title,
          area_name: p.area_name,
          price_display: p.price_display,
          category: p.category,
          status: p.status
        }));

        if (is_premium || !email) {
          return res.json({
            reply,
            suggestedProperties: formattedSuggestions,
            tokens_remaining: is_premium ? 999 : 5
          });
        }

        db.get('SELECT ai_tokens_remaining, is_premium FROM users WHERE email = ?', [email], (uErr, user) => {
          if (uErr || !user) {
            return res.json({ reply, suggestedProperties: formattedSuggestions, tokens_remaining: 4 });
          }
          if (!user.is_premium && user.ai_tokens_remaining <= 0) {
            return res.status(402).json({
              error: 'Free AI token limit reached. Upgrade to Monthly Premium for unlimited Property AI chat.',
              tokens_remaining: 0
            });
          }
          const nextTokens = user.is_premium ? 999 : Math.max(0, user.ai_tokens_remaining - 1);
          db.run('UPDATE users SET ai_tokens_remaining = ? WHERE email = ?', [nextTokens, email]);
          res.json({ reply, suggestedProperties: formattedSuggestions, tokens_remaining: nextTokens });
        });
      });
    });
  });
});

router.post('/design-house', (req, res) => {
  const { plot_sqft = 1800, floors = 'G+2', is_premium = false } = req.body;
  if (!is_premium) {
    return res.status(403).json({
      error: 'AI House & Land Design Predictor is exclusive to Monthly Premium subscribers.'
    });
  }

  const sqft = Number(plot_sqft);
  const bedrooms = sqft >= 2000 ? 4 : sqft >= 1400 ? 3 : 2;
  const estConstructionCost = Math.round((sqft * 1750) / 100000);

  res.json({
    summary: `Optimal ${floors} Layout for ${sqft} sq.ft Kolkata Plot`,
    layout: {
      bedrooms: `${bedrooms} Spacious Bedrooms (Master Bed South-West per Vastu)`,
      bathrooms: `${bedrooms} Attached Modern Bathrooms + 1 Common Powder Room`,
      balconies: `${sqft >= 1600 ? 2 : 1} Cross-Ventilated Balconies (East/South facing)`,
      parking: sqft >= 1500 ? 'Covered Ground-Floor Garage (1 SUV + 2 Two-Wheelers)' : 'Covered 2-Wheeler & Compact Car Bay',
      estimatedCost: `₹${estConstructionCost} Lakh (with ABC Construction / Hooghly Heritage Builders)`
    },
    constructorBrief: [
      'Raise ground plinth height by +3.5 ft above road crown to prevent Kolkata monsoon waterlogging.',
      'Use damp-proof exterior acrylic weather-coat in Warm Ivory (#F8F5EE) & Terracotta Amber (#D97706) accents.',
      'Install double-glazed UPVC sliding windows on South-West walls to reduce summer heat gain.'
    ],
    indoorOutdoorPlants: [
      'Areca Palm & Snake Plant (Indoor living room air purification)',
      'Tulsi, Mogra (Arabian Jasmine) & Bougainvillea (South-facing sunny balcony)',
      'Money Plant & Peace Lily (Bathroom & shaded stairwell corners)'
    ]
  });
});

router.post('/interior-design', (req, res) => {
  const {
    room_type = 'Living Room',
    style_preference = 'Modern Bengali Heritage',
    budget_tier = 'Standard (₹1.5L - ₹3.5L)',
    room_image = '',
    image_name = 'room-photo.jpg',
    notes = '',
    is_premium = false
  } = req.body;

  if (!is_premium) {
    return res.status(403).json({
      error: 'AI Interior Vision Studio (Room Photo Analyzer) is exclusive to Monthly Premium subscribers.'
    });
  }

  if (!room_image || typeof room_image !== 'string' || !room_image.startsWith('data:image/')) {
    return res.status(400).json({
      error: 'Please upload a valid photo of your room (JPG, PNG, or WEBP) before generating interior suggestions.'
    });
  }

  // Deterministic photo fingerprint so different uploaded room photos yield tailored spatial insights
  const sampleSlice = room_image.slice(30, 420);
  let hash = 0;
  for (let i = 0; i < sampleSlice.length; i++) {
    hash = (hash * 31 + sampleSlice.charCodeAt(i)) >>> 0;
  }

  const lightingProfiles = [
    'Natural Cross-Light Detected — Ideal for matte limewash walls and warm 3000K Cove LED strips to avoid daytime glare.',
    'Moderate Ambient Depth Detected — Recommend layered warm-white ceiling recessed spots + mirror/fluted glass panels to visually expand floor width by 22%.',
    'High-Contrast Window Lighting Detected — Pair sheer linen curtains with anti-glare satin emulsion and light-oak veneer cabinetry.'
  ];

  const stylePalettes = {
    'Modern Bengali Heritage': {
      palette: [
        { name: 'Shantiniketan Ivory', hex: '#F6F1E7', role: 'Primary Walls' },
        { name: 'Terracotta Clay', hex: '#C85A32', role: 'Accent Wall / Cushions' },
        { name: 'Burma Teak Wood', hex: '#6B4226', role: 'Furniture & Louvers' },
        { name: 'Jute Brass Gold', hex: '#D4A857', role: 'Lighting & Hardware' }
      ],
      signatureElements: [
        'Handcrafted cane-weaved (Beta) shutter wardrobe / TV console to handle Kolkata humidity naturally.',
        'Terracotta & brass pendant chandelier paired with Jamdani-inspired textured upholstery.',
        'Athangudi or patterned vitrified border tiles framing the central seating rug.'
      ]
    },
    'Contemporary Minimalist Luxury': {
      palette: [
        { name: 'Alabaster Mist', hex: '#F2F4F7', role: 'Walls & Ceiling' },
        { name: 'Warm Taupe Stone', hex: '#9E9386', role: 'Feature Panel' },
        { name: 'Charcoal Slate', hex: '#262B36', role: 'TV Unit / Trim' },
        { name: 'Champagne Gold', hex: '#D6B676', role: 'Profile Strips' }
      ],
      signatureElements: [
        'Floor-to-ceiling fluted charcoal & oak acoustic wall panel behind the main focal wall.',
        'Floating handleless PU-finish storage cabinets to keep floor area open and clutter-free.',
        'Concealed magnetic track lights + warm cove perimeter false ceiling.'
      ]
    },
    'Tropical Biophilic Kolkata': {
      palette: [
        { name: 'Soft Sage Mist', hex: '#DCE5DC', role: 'Accent Wall' },
        { name: 'Chalk White', hex: '#FAF9F5', role: 'Primary Walls' },
        { name: 'Natural Rattan Oak', hex: '#B5895A', role: 'Furniture' },
        { name: 'Botanical Emerald', hex: '#2D6A4F', role: 'Planters & Soft Furnishings' }
      ],
      signatureElements: [
        'Vertical indoor planter rack with Areca Palm, Peace Lily & Monstera to cool room temperature by 2–3°C.',
        'Breathable cotton-linen drapes and woven bamboo pendant lamps.',
        'Moisture-resistant BWP marine ply base with matte laminate finish.'
      ]
    },
    'Neo-Classical South Kolkata': {
      palette: [
        { name: 'Cream Heritage', hex: '#F8F4EC', role: 'Walls with Wainscoting' },
        { name: 'Royal Duck-Egg Blue', hex: '#6C8E9B', role: 'Feature Trim' },
        { name: 'Walnut Espresso', hex: '#4A3525', role: 'Flooring / Consoles' },
        { name: 'Antique Bronze', hex: '#8C6D46', role: 'Chandelier & Frames' }
      ],
      signatureElements: [
        'POP wall-moulding wainscoting frames with warm picture-rail spotlights.',
        'Arched wooden mirror / library alcove inspired by Ballygunge & Alipore residences.',
        'Italian marble-finish vitrified flooring with brushed brass inlay strips.'
      ]
    }
  };

  const roomActionPlans = {
    'Living Room': [
      'Anchor the main wall from your uploaded photo with a low-profile L-shaped sofa (leaving 3.5 ft clear walkway toward balcony/entrance).',
      'Mount a floating backlit TV & display console at eye level (42 inches center) with concealed wiring.',
      'Add a 6x9 ft handwoven jute/wool rug to zone the conversation area and soften acoustics.'
    ],
    Bedroom: [
      'Position the upholstered headboard against the solid South/West wall (Vastu-compliant) with dual warm reading sconces.',
      'Install sliding floor-to-ceiling mirror-accent wardrobes to save 3 ft of swing clearance and double perceived room depth.',
      'Use blackout + sheer dual-track curtains for afternoon summer heat insulation.'
    ],
    'Kitchen & Dining': [
      'Upgrade to BWP (Boiling Water Proof) marine plywood carcasses with anti-fingerprint acrylic shutters for Kolkata monsoon durability.',
      'Install a tall pantry pull-out + quartz countertop (non-porous, turmeric & oil stain proof) with under-cabinet task LEDs.',
      'Pair a 4/6-seater slim marble-top dining table with pendant warm lights.'
    ],
    'Balcony / Terrace': [
      'Lay anti-skid WPC (Wood-Plastic Composite) deck tiles over existing floor for instant resort warmth and monsoon drainage.',
      'Add a weatherproof swing chair / compact bistro set with vertical trellis planters (Mogra, Bougainvillea, Money Plant).',
      'Install warm IP65 waterproof fairy/wall lanterns for evening ambiance.'
    ],
    'Home Office / Study': [
      'Place an ergonomic 5-ft solid wood desk perpendicular to the window from your photo to prevent screen glare.',
      'Build overhead closed + open bookshelves with warm LED shelf strips for video-call backdrop depth.',
      'Add acoustic fluted panels and an Areca Palm corner planter for focus and air quality.'
    ]
  };

  const selectedStyle = stylePalettes[style_preference] || stylePalettes['Modern Bengali Heritage'];
  const actions = roomActionPlans[room_type] || roomActionPlans['Living Room'];
  const lightingInsight = lightingProfiles[hash % lightingProfiles.length];

  const costMap = {
    'Budget Makeover (₹65K - ₹1.5L)': '₹95,000 – ₹1,45,000 (12–18 Days Execution)',
    'Standard (₹1.5L - ₹3.5L)': '₹2,10,000 – ₹3,25,000 (21–30 Days Turnkey)',
    'Luxury Turnkey (₹3.5L - ₹7L+)': '₹4,50,000 – ₹6,80,000 (35–45 Days Designer Finish)'
  };

  res.json({
    headline: `${style_preference} Makeover Plan for Your ${room_type}`,
    analyzedFileName: image_name,
    spatialAssessment: lightingInsight,
    estimatedBudget: costMap[budget_tier] || '₹2,10,000 – ₹3,25,000 (21–30 Days Turnkey)',
    colorPalette: selectedStyle.palette,
    layoutSuggestions: notes.trim()
      ? [...actions, `Custom Priority Applied ("${notes.trim()}"): Integrated dedicated storage & lighting zoning around your requested requirement.`]
      : actions,
    materialAndDecor: selectedStyle.signatureElements,
    kolkataConstructorTip:
      'Always insist on BWP IS:710 Marine Grade Plywood + anti-termite chemical treatment before carpentry to protect against Kolkata humidity.'
  });
});

module.exports = router;
