# Project Swachh: Jabalpur

> A bilingual (English & हिंदी), zero-cost civic sanitation dashboard built to empower citizens and municipal sanitation teams in **Jabalpur, Madhya Pradesh**.

---

## Project Overview & Problem Statement

Rapid urban expansion across Jabalpur—from residential corridors like **Badanpur** and **Shakti Nagar** to commercial hubs like **Wright Town**, **Sadar**, and **Napier Town**—places continuous pressure on municipal solid waste collection and source segregation workflows:

- **Delayed Hotspot Visibility:** Overflowing community bins in dense wards such as **Badanpur** and **Shakti Nagar** often go unprioritized until residents report them across fragmented channels.
- **Lack of Citizen Feedback Loops:** Without transparent tracking IDs, citizens cannot verify whether reported sanitation issues have been scheduled or cleared.
- **Poor Source Segregation:** Mixing wet kitchen organics, dry recyclables, and hazardous household items (batteries, e-waste, medical waste) reduces Material Recovery Facility (MRF) recovery rates and increases Narmada watershed contamination risks.
- **Language & Usability Barriers:** Effective civic platforms must work seamlessly in both **English** and **Hindi (हिंदी)** across desktop and mobile phones.

**Project Swachh: Jabalpur** unifies citizen reporting, simulated AI waste sorting, municipal truck route optimization, and ward-level impact analytics into one accessible, privacy-first web application.

---

## Core Features Breakdown

### 0. Unified Home Summary Dashboard (Default Landing View)
- Opens directly on the **Home** (`होम`) tab featuring a civic hero banner (*"Project Swachh: Reimagining Jabalpur Sanitation"*), live Open-Meteo weather & sanitation risk badge, and pulsing `LIVE` indicator.
- **At-a-Glance 4-Card Summary Grid:** Live **Active Garbage Hotspots** (*Overflowing vs. Cleared*), **Citizen Reports Today** (with latest reported locality), **Fleet & Route Status** (active trucks + estimated fuel saved), and **My Swachh Points** (balance + civic badge rank).
- **Interactive Mini-Previews & Quick Actions:** Top 3 urgent overflowing localities (**Mini Hotspot Snapshot**) with **View Full Map →**, **Recent Citizen Activity Feed** with live relative timestamps and **+ Report Waste**, and one-click shortcut cards for **AI Waste Sorter** and **Admin Route Optimizer**, plus a clear **Simulated Prototype Data** notice.

### 1. Bilingual English / Hindi UI (`EN / हिंदी`)
- Prominent top-bar language toggle switches **every** heading, tab, form label, placeholder, ward name, map popup, sorter tip, route summary, and Chart.js chart label between English and natural Hindi without losing or resetting session state.

### 2. Interactive Jabalpur Hotspot Map (18 Localities across 5 Zones)
- Built with **Leaflet.js** and free **OpenStreetMap** tiles centered on Jabalpur (`23.1815, 79.9864`).
- Covers **18 verified Jabalpur localities across 5 municipal zones** with accurate coordinates and Hindi (Devanagari) localization:
  - **West & Shakti Nagar Zone (`पश्चिम व शक्ति नगर ज़ोन`):** Badanpur, Shakti Nagar, Garha, Madan Mahal, Tilwara Ghat
  - **Central & Commercial Zone (`मध्य व व्यावसायिक ज़ोन`):** Wright Town, Napier Town, Civic Center / Marhatal, Russel Chowk, Gol Bazar
  - **South & Cantt Zone (`दक्षिण व कैंट ज़ोन`):** Sadar Bazar, Gwarighat, Rampur
  - **North & Adhartal Zone (`उत्तर व अधारताल ज़ोन`):** Adhartal, Ranjhi, Gohalpur
  - **New Jabalpur & Vijay Nagar Zone (`नया जबलपुर व विजय नगर ज़ोन`):** Vijay Nagar, Dhanwantari Nagar
- Includes a **"Filter by Zone"** pill bar (`All Zones`, `West / Garha`, `Central`, `South / Cantt`, `North / Adhartal`, `Vijay Nagar`), status filter pills, and quick-jump locality chips.

### 3. Citizen Complaint & Tracking Portal (Searchable & Anti-Fake Protected)
- Features a **searchable, zone-grouped locality selector** covering all 18 Jabalpur localities across 5 zones, waste type selector (*Wet*, *Dry*, *Construction*, *Hazardous*), optional public landmark, description (15-character minimum), and mandatory waste photo evidence.
- Submitting generates a unique sequential Tracking ID (e.g., `#JBP-104`), drops a live pin onto the map, updates the **Track Complaints** table, and awards **+20 Swachh Points**.
- **Privacy by Design:** Zero personal identifiable information (phone numbers, emails, or home addresses) is requested or stored.

### 4. Smart Waste Sorter & Interactive 3D Smart Bin Visualizer
- Provides **4 one-click test presets** (*Plastic Bottle*, *Vegetable Peels*, *Old Battery*, *Cardboard Box*) plus local image upload/drag-and-drop.
- Features an interactive **Three.js 3D Rotating Municipal Dustbin** (`Blue` / `Green` / `Red`): classifying an item spins the 3D bin forward, pops open its hinged 3D lid, animates the waste parcel dropping inside with a particle burst, and displays disposal instructions (`PROTOTYPE SIMULATION`).

### 5. Municipal Admin: Zone-Aware Route Optimizer
- Dedicated **Admin: Route Optimizer** tab featuring a **Dispatch Zone** selector (*All Jabalpur* or a specific zone unit like **West Zone Truck #1**) and a **Generate Optimal Pickup Route** button directly on the Jabalpur map.
- Uses Haversine Nearest-Neighbor + 2-opt optimization starting from the central depot (`23.1686, 79.9318`) to connect active **Overflowing** pins in the selected zone (or city-wide) with a colored polyline.
- Displays assigned truck unit, total overflowing stops, estimated distance (`km`), simulated fuel saved (`%`), and step-by-step pickup order, plus **Mark Route Cleared** to update hotspots and matching citizen complaints to **Cleared**.

### 6. Jabalpur 3D Civic Digital Twin, 5-Zone Impact Dashboard & Anti-Cheat Gamification
- **3D Digital Twin (Three.js + OrbitControls):** Interactive 3D terrain of Jabalpur's 5 zones, a glowing blue **3D Narmada River** ribbon along the south edge, dynamic pulsing red 3D status towers scaling with overflowing reports (turning green when cleared), floating glassmorphism zone inspection cards on click, and a **Simulate 3D Truck Dispatch** animation along a glowing 3D route (`PROTOTYPE SIMULATION`).
- **Modern SaaS Bento Design & Night Command Center:** 12-column responsive Bento grid, frosted-glass sticky topbar with pill-shaped segmented tabs, `JetBrains Mono` telemetry readouts, skeleton shimmer weather loaders, sliding progress-bar toasts, animated number count-ups, and a **Light / Dark Mode** toggle that switches UI surfaces, CartoDB Dark Matter map tiles, Chart.js palettes, and Three.js 3D day/night lighting.
- **City Impact Tab:** Includes a **Filter by Zone** pill bar and **Chart.js** visualizations comparing monthly collection efficiency across all **5 Jabalpur zones** (*West / Garha*, *Central*, *South / Cantt*, *North / Adhartal*, *Vijay Nagar*), plus a live doughnut chart of reported waste types and 3 dynamic stat cards (*Total Hotspots Cleared*, *Average Pickup Time*, *Active Citizen Reporters*).
- **Civic Rank Card & 4 Tiers:** Progressive rank progression (**Level 1: Swachh Rookie**, **Level 2: Ward Guardian**, **Level 3: Narmada Eco-Warrior**, **Level 4: Jabalpur Cleanliness Champion**) with an animated XP progress bar.
- **Fair Point Rules & Anti-Farming Guardrails:**
  - `+25 pts` for submitting a valid, non-duplicate hotspot report.
  - `+10 pts` for classifying an item in the AI Waste Sorter (**capped at 3 times per session** to prevent spam farming).
  - `+5 pts` for upvoting/verifying an existing community report (one vote per report per session).
  - `+50 bonus pts` when an Admin marks the user's reported hotspot as **Cleared** in the Route Optimizer.
  - Includes a collapsible **Points Activity Log** with live relative timestamps.
- **Simulated Rewards Store & Ward Eco-Leaderboard:** Spend points on simulated Jabalpur perks (**100 pts:** *Free Compost Bag from Jabalpur Nursery*, **200 pts:** *20% Discount Voucher at Local Eco-Cafes*, **350 pts:** *Digital "Swachh Jabalpur" Volunteer Certificate* with downloadable SVG/printable preview modal), plus a **Top Cleanest & Most Active Wards** leaderboard that boosts the user's selected home ward score on every earned point (`PROTOTYPE SIMULATION`).

### 7. Live Jabalpur Weather, Air Quality & Sanitation Risk Feed (Open-Meteo + Online Backup)
- Connects to the free, zero-key **Open-Meteo Forecast API** and **Open-Meteo Air Quality API** (`latitude=23.1815, longitude=79.9864`) to fetch real-time temperature, humidity, precipitation, **US AQI**, and **PM2.5** for Jabalpur (with automatic online fallback to **wttr.in** for weather, `localStorage` caching, and static offline simulation fallback).
- Displays a live **Jabalpur Live Telemetry** bar in the top header with a pulsing `LIVE` badge, real-time **Jabalpur IST clock**, AQI pill, auto-updating sync timestamp, **Refresh Live** button, and **Simulate Rain Alert** toggle.
- **Smart Flood/Overflow Logic:** When precipitation or high humidity (`>= 75%`) is detected, low-lying Jabalpur localities (**Badanpur**, **Wright Town**, and **Garha**) are automatically flagged with a **High Overflow & Drain Blockage Risk** badge on the Hotspot Map and prioritized first in the **Admin: Route Optimizer**.

### 8. Real-Time Activity Feed, Cross-Tab Sync & Live Clocks
- Features a **REAL-TIME FEED** banner summarizing the latest weather/AQI sync, citizen ticket, waste sort, or route clearance with auto-updating relative timestamps.
- Uses browser `localStorage` with a `storage` event listener so submitting a citizen report in one open browser tab immediately updates the **Admin: Route Optimizer** map, **Track Complaints** table, and KPIs in another open tab without refreshing—complete with a live notification toast, Web Audio chime, and pulsing sync badge.

---

## Data Integrity & Anti-Fake Reporting

To prevent false civic alerts, spam submissions, and misleading municipal claims—and to comply strictly with hackathon data-safety standards—**Project Swachh: Jabalpur** enforces a multi-layer integrity framework:

### 1. Transparent Data Source Labeling (Zero Fake Claims)
Every card, map pin, chart, and telemetry readout is explicitly tagged with its origin badge (translated in both English and Hindi):
- **`LIVE PUBLIC DATA`** (Green Badge): Real-time Jabalpur temperature, humidity, precipitation, and air quality (`US AQI` / `PM2.5`) fetched live from the free, zero-key **Open-Meteo API** (or **wttr.in** backup).
- **`USER SUBMITTED`** (Blue Badge): Citizen complaints, map pins, and Swachh Points activity created interactively during the user's browser session.
- **`PROTOTYPE SIMULATION`** (Amber Badge): Pre-loaded baseline Jabalpur hotspot records, simulated truck fleet counts, simulated AI waste sorting, simulated route fuel savings, and baseline Chart.js ward analytics. No simulated number is presented as an official Jabalpur Municipal Corporation statistic.

### 2. Multi-Layer Anti-Fake & Spam Report Guards
1. **Jabalpur Geofence & Locality Whitelist:** Submissions are strictly restricted to verified Jabalpur municipal wards/localities within the Jabalpur bounding box (`23.10°–23.25° N, 79.86°–80.02° E`).
2. **200-Meter Duplicate Report Detector:** Before creating a ticket, the portal scans active *Overflowing* hotspots within **200 meters** for the same waste type. If a match exists, it blocks the duplicate entry and offers a **Upvote Existing Report** action instead.
3. **Mandatory Evidence & Minimum Detail:** Requires a waste evidence photo (upload or sample preview) plus a **15-character minimum description** before submission.
4. **30-Second Anti-Spam Cooldown:** Enforces a live 30-second submission cooldown timer persisted in `localStorage` to block rapid-fire bot/spam flooding.
5. **Community & Admin Verification Workflow:** New user submissions start as **`Pending Verification`** (`1` vote) and automatically promote to **`Verified Hotspot`** upon reaching **2 community upvotes** or **Admin Route confirmation**.
6. **Zero PII Collection:** No phone numbers, email addresses, or home addresses are ever requested or stored.

---

## Zero-Cost Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Structure & Styling** | Semantic **HTML5**, Modern **CSS3** (Responsive Grid + Mobile Bottom Tab Bar) |
| **Application Logic** | Vanilla **JavaScript (ES6+)** with `localStorage` cross-tab `storage` sync |
| **Live Public Data** | **Open-Meteo API** (primary) + **wttr.in JSON API** (online backup) + offline cache fallback |
| **Interactive Maps** | **Leaflet.js v1.9.4** + free **OpenStreetMap** tiles |
| **3D Digital Twin & Bin** | **Three.js (v0.128.0)** + **OrbitControls** (performance-paused on inactive tabs) |
| **Data Visualization** | **Chart.js v4.4.3** via CDN |
| **Typography** | Google Fonts (`Plus Jakarta Sans`, `Noto Sans Devanagari` & `JetBrains Mono`) |
| **Development Environment** | Built in **Google Antigravity** (Zero paid APIs, 100% client-side) |

---

## Step-by-Step Demo Walkthrough for Judges

1. **Explore the Jabalpur Hotspot Map (0:00 – 0:45):**
   - Point out the simulation disclaimer banner and the color-coded pins across **Badanpur**, **Shakti Nagar**, **Wright Town**, and **Sadar**.
   - Click the **`EN / हिंदी`** toggle in the top navigation bar to demonstrate instant, full-app Hindi localization, then switch back (or continue in Hindi).
2. **Submit a Citizen Complaint (0:45 – 1:30):**
   - Open **Report & Track**, select **Badanpur** or **Sadar**, choose a waste type, enter a short description, click **Attach Sample Photo**, and submit.
   - Highlight the newly generated Tracking ID (`#JBP-104`), the **+20 Swachh Points** toast notification (`120 → 140 Pts`), and click **View on Map** to show the new pin immediately plotted.
3. **Test the Simulated AI Waste Sorter (1:30 – 2:15):**
   - Switch to **Smart Waste Sorter**, click **Plastic Bottle** (**Blue Bin**) and **Old Battery** (**Red Bin**) to demonstrate instant bin guidance, Jabalpur tips, and **+20 Swachh Points** per sort (`140 → 180 Pts`).
   - Optionally redeem the **Narmada Eco-Warrior Badge** in **Eco-Rewards**.
4. **Run the Municipal Admin Route Optimizer (2:15 – 3:15):**
   - Open **Admin: Route Optimizer** and click **Generate Optimal Pickup Route** on the map.
   - Show the polyline starting at the **JMC Depot (`23.1686, 79.9318`)**, the estimated distance (`km`), simulated fuel savings (`%`), and the ordered stops including `#JBP-104`.
   - Click **Mark Route Cleared** to watch overflowing hotspots turn green (**Cleared**) and sync directly with the **Track Complaints** table.
5. **Inspect the City Impact Dashboard & Reset (3:15 – 4:00):**
   - Open **City Impact** to view the updated **Total Hotspots Cleared**, improved **Average Pickup Time**, **Active Citizen Reporters**, and both **Chart.js** visualizations.
   - Before the next judge demo, click **↺ Reset Demo Data** in the bottom footer to restore the original Jabalpur hotspots, complaints, and `120` Swachh Points.

---

## How to Run Locally

```bash
# Option 1: Open index.html directly in any modern browser

# Option 2: Serve locally with Python or Node
cd project-swachh-jabalpur
python -m http.server 8080
# Then open http://localhost:8080
```
