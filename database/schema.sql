-- ============================================================================
-- KolkataEstate AI v4 — Full-Lifecycle Real Estate Relational Schema
-- ============================================================================

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    full_name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('user', 'constructor', 'admin')),
    is_premium INTEGER NOT NULL DEFAULT 0,
    ai_tokens_remaining INTEGER NOT NULL DEFAULT 5,
    wallet_cashback REAL NOT NULL DEFAULT 0.0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS kolkata_areas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT UNIQUE NOT NULL,
    region TEXT NOT NULL,
    zone_tier TEXT NOT NULL CHECK (zone_tier IN ('prime', 'mid', 'budget')),
    base_price_per_sqft INTEGER NOT NULL,
    platform_fee_percent REAL NOT NULL,
    metro_access TEXT NOT NULL,
    landmarks TEXT NOT NULL,
    waterlogging_risk TEXT NOT NULL,
    avg_appreciation_pct REAL NOT NULL,
    lat REAL NOT NULL,
    lng REAL NOT NULL
);

CREATE TABLE IF NOT EXISTS properties (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    area_name TEXT NOT NULL,
    street_address TEXT NOT NULL,
    purpose TEXT NOT NULL,
    category TEXT NOT NULL,
    price_inr INTEGER NOT NULL,
    price_display TEXT NOT NULL,
    area_sqft INTEGER NOT NULL,
    beds INTEGER DEFAULT 0,
    baths INTEGER DEFAULT 0,
    badge TEXT DEFAULT 'Verified',
    constructor_name TEXT,
    seller_email TEXT NOT NULL,
    image_url TEXT NOT NULL,
    why_priced_reason TEXT NOT NULL,
    advantages_json TEXT NOT NULL,
    drawbacks_json TEXT NOT NULL,
    nearby_places_json TEXT NOT NULL,
    lat REAL NOT NULL,
    lng REAL NOT NULL,
    bidding_closed INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'sold')),
    buyer_email TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS bids (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    property_id INTEGER NOT NULL,
    buyer_name TEXT NOT NULL,
    buyer_email TEXT NOT NULL,
    offered_price_inr INTEGER NOT NULL,
    seller_counter_inr INTEGER,
    last_actor TEXT NOT NULL DEFAULT 'buyer' CHECK (last_actor IN ('buyer', 'seller')),
    note TEXT,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'countered', 'accepted', 'discarded', 'closed')),
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (property_id) REFERENCES properties(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS reviews (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    property_id INTEGER NOT NULL,
    reviewer_name TEXT NOT NULL,
    rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
    is_profitable INTEGER NOT NULL DEFAULT 1,
    comment TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (property_id) REFERENCES properties(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    property_id INTEGER NOT NULL,
    property_title TEXT NOT NULL,
    area_name TEXT NOT NULL,
    street_address TEXT NOT NULL,
    buyer_email TEXT NOT NULL,
    seller_email TEXT,
    base_amount_inr INTEGER NOT NULL,
    platform_fee_inr INTEGER NOT NULL,
    cashback_earned_inr INTEGER NOT NULL DEFAULT 0,
    payment_method TEXT NOT NULL,
    transaction_ref TEXT UNIQUE NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (property_id) REFERENCES properties(id)
);

CREATE TABLE IF NOT EXISTS constructors (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    company_name TEXT NOT NULL,
    specialty TEXT NOT NULL,
    areas_served TEXT NOT NULL,
    rating REAL NOT NULL,
    completed_projects INTEGER NOT NULL,
    rate_per_sqft INTEGER NOT NULL,
    phone TEXT NOT NULL,
    email TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS notifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_email TEXT NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('listing_active', 'bid_placed', 'counter_bid', 'lower_bid', 'property_sold')),
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    property_id INTEGER,
    is_read INTEGER NOT NULL DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
