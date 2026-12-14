# KolkataEstate AI — Full-Stack Real Estate Intelligence & Marketplace

A complete, production-structured full-stack web application covering **all of Kolkata** (24+ major localities across North, South, East, Central, EM Bypass & West Kolkata), interactive Leaflet + OpenStreetMap route navigation, full-lifecycle buyer/seller counter-bidding, and complete transaction/bid history tracking.

## Key Features Implemented

1. **24+ Kolkata Localities & Expanded Real Estate Categories**
   - Covers **New Town, Salt Lake, Alipore, Ballygunge, EM Bypass, Rajarhat, Tollygunge, Jadavpur, Garia, Park Circus, Behala, Dum Dum, Howrah (Shibpur/Maidan), Joka, Sonarpur, Madhyamgram, Southern Avenue, Lake Gardens, Jodhpur Park, Kasba, Mukundapur, Ultadanga, Shyambazar, Esplanade**.
   - **4 Purposes** (`Residential`, `Commercial`, `Industrial`, `Personal / Land`) with **16 specialized property types** (`1BHK/2BHK Flat`, `3BHK/4BHK Apartment`, `Studio / Single Room`, `Independent House`, `Luxury Villa / Bungalow`, `G+2 Townhouse`, `Retail Shop`, `Showroom`, `Office Space`, `Commercial Complex`, `Warehouse / Godown`, `Light Factory`, `Cold Storage`, `Freehold Residential Plot`, `Commercial Land`, `Covered Garage / Parking`).
2. **Searchable City/Area Selector Everywhere**
   - Replaced static 6-pill restrictions with an instant **searchable autocomplete locality selector** on the Home scanner, Sell Land form, and Multi-Location Compare engine so users can compare any Kolkata localities side by side.
3. **Real Interactive Street Map + Turn-by-Turn Directions (`Leaflet + OpenStreetMap`)**
   - Uses real Kolkata GPS coordinates (`lat`, `lng`), street names, Metro stations, malls, and arterial roads, plus live route polylines and distance/travel-time directions from Howrah Station, Sealdah, Esplanade, Airport, or Sector V.
4. **Full Sell & Counter-Bidding Lifecycle**
   - Sellers enter exact street address, locality, purpose, category, price, and size—watching the **live mini-map pin auto-locate** (and draggable/clickable to fine-tune exact plot coordinates).
   - Newly listed properties immediately appear on the **Home page** and inside **My Listed Properties** under the Sell tab.
   - Full negotiation loop: Buyers submit bids → Sellers see incoming bids in the Sell dashboard and can **Accept**, **Counter-Bid back**, **Discard**, or **Close Bidding**; Buyers can accept seller counter-offers or counter again.
5. **History & Receipts Ledger (`History` Tab)**
   - Dedicated **History & Activity Ledger** tracking every placed/received bid with live negotiation status timelines (`Pending → Countered → Accepted → Purchased`) and full **Payment Receipts** (Transaction ID, base price, dynamic/waived platform fee, cashback earned, payment method, and timestamp).

## Quick Start

### 1. Start the Backend (`http://localhost:5000`)
```bash
cd backend
npm install
npm start
```
*(Important: Delete any older `database/kolkata_estate.db` file before starting `npm start` so all 58 properties across all 24 Kolkata localities—including Alipore, Commercial shops/showrooms, Industrial warehouses, and Land plots—load cleanly.)*

### 2. Start the Frontend (`http://localhost:5173`)
```bash
cd frontend
npm install
npm run dev
```
