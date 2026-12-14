const PURPOSE_CATEGORIES = {
  Residential: [
    '1BHK/2BHK Flat',
    '3BHK/4BHK Apartment',
    'Studio / Single Room',
    'Independent House',
    'Luxury Villa / Bungalow',
    'G+2 Townhouse'
  ],
  Commercial: [
    'Retail Shop',
    'Showroom',
    'Office Space',
    'Commercial Complex'
  ],
  Industrial: [
    'Warehouse / Godown',
    'Light Factory',
    'Cold Storage'
  ],
  'Personal / Land': [
    'Freehold Residential Plot',
    'Commercial Land',
    'Covered Garage / Parking'
  ]
};

function buildHistory(base2026, growthPct) {
  const g = 1 + growthPct / 100;
  return [
    { year: '2022', avgRate: Math.round(base2026 / Math.pow(g, 4)) },
    { year: '2023', avgRate: Math.round(base2026 / Math.pow(g, 3)) },
    { year: '2024', avgRate: Math.round(base2026 / Math.pow(g, 2)) },
    { year: '2025', avgRate: Math.round(base2026 / g) },
    { year: '2026', avgRate: base2026 },
    { year: '2027 (Est)', avgRate: Math.round(base2026 * g) },
    { year: '2028 (Est)', avgRate: Math.round(base2026 * Math.pow(g, 2)) }
  ];
}

function enrichAreaIntel(areaRow) {
  return {
    name: areaRow.name,
    region: areaRow.region,
    zoneTier: areaRow.zone_tier,
    basePerSqft: areaRow.base_price_per_sqft,
    feePercent: areaRow.platform_fee_percent,
    metroAccess: areaRow.metro_access,
    landmarks: areaRow.landmarks,
    waterloggingRisk: areaRow.waterlogging_risk,
    avgAppreciationPct: areaRow.avg_appreciation_pct,
    lat: areaRow.lat,
    lng: areaRow.lng,
    whyExpensive: `${areaRow.name} (${areaRow.region}) averages ₹${areaRow.base_price_per_sqft.toLocaleString('en-IN')}/sq.ft due to ${areaRow.metro_access} and proximity to ${areaRow.landmarks}.`,
    pros: [
      `Transit: ${areaRow.metro_access}`,
      `Key Landmarks: ${areaRow.landmarks}`,
      `Projected Growth: +${areaRow.avg_appreciation_pct}% YoY`
    ],
    cons: [
      `Monsoon Drainage: ${areaRow.waterlogging_risk}`,
      `${areaRow.platform_fee_percent}% standard platform fee (₹0 for Premium)`
    ],
    history: buildHistory(areaRow.base_price_per_sqft, areaRow.avg_appreciation_pct)
  };
}

function formatINR(amount) {
  if (amount >= 10000000) {
    return `₹${(amount / 10000000).toFixed(2)} Cr`;
  }
  return `₹${(amount / 100000).toFixed(1).replace(/\.0$/, '')} Lakh`;
}

module.exports = { PURPOSE_CATEGORIES, enrichAreaIntel, formatINR };
