# 🏭 Label & Co. — Supply Chain Simulation Game

A **20-round supply chain simulation** (configurable) built for Industrial Engineering students. Players manage 4 independent supply chain roles — Sales, Production, Purchasing, and Logistics — each with its own decision-making, formulas, and KPI tracking.

---

## 🎯 What This Project Does

Students play as supply chain managers, making round-by-round decisions across 4 modules:

| Module | Role | Key Decisions | Primary KPI |
|--------|------|---------------|-------------|
| 📊 **Sales** | Demand Forecaster | Forecast demand, choose method, make strategic decisions | Forecast Accuracy |
| 🏭 **Production** | Production Planner | Set MPS, invest in capacity, review MRP | Efficiency Index |
| 🛒 **Purchasing** | Procurement Manager | Select suppliers, order materials, manage budget | Cost & Shortages |
| 🚚 **Logistics** | Route Planner | Select customers, optimize routes, manage capacity | Route Efficiency |

Modules are connected through a **one-round planning lag**. The current round uses the forecast and production goal that were already locked in, while Sales, Production, and Purchasing prepare the next round.

---

## 🚀 How to Run

### Method 1: Python HTTP Server (Recommended)
```bash
cd graduating-project-simulation-main
python -m http.server 8000
# Open browser: http://localhost:8000
```

### Method 2: VS Code Live Server
1. Open the project folder in VS Code
2. Right-click `index.html`
3. Select "Open with Live Server"

### Method 3: Any Static Server (Node.js)
```bash
npx serve .
```

> **Note:** Due to Babel's in-browser transpilation with multiple script files, opening `index.html` directly via `file://` may not work. Use a local HTTP server.

---

## 🚢 Vercel Deployment

This project is deployable as a static Vercel site with two small serverless API endpoints:

- `/api/runtime-config` reads Firebase web configuration from Vercel environment variables.
- `/api/verify-instructor-pin` verifies the instructor PIN server-side.

Set these environment variables in Vercel before deploying:

```bash
FIREBASE_API_KEY=
FIREBASE_AUTH_DOMAIN=
FIREBASE_PROJECT_ID=
FIREBASE_STORAGE_BUCKET=
FIREBASE_MESSAGING_SENDER_ID=
FIREBASE_APP_ID=
ADMIN_PIN=
```

Local Vercel testing:

```bash
npm install -g vercel
vercel link
vercel env pull .env.local
vercel dev
```

Production deploy:

```bash
vercel --prod
```

### Security Notes

- Do not commit `.env`, `.env.local`, or Vercel project files containing real environment values.
- The instructor PIN is no longer stored in frontend source. Configure it only as `ADMIN_PIN` in Vercel.
- Firebase web API keys are not private credentials, but they should not be hardcoded in the repository. The deployed browser still receives the Firebase web config at runtime because direct Firestore access requires it.
- Firestore security rules remain the real protection for database reads/writes. Restrict writes to the expected `sessions` shape and lock down any admin-only operations in your Firebase project.

---

## 📁 Project Structure

```
graduating-project-simulation-main/
│
├── index.html                          # Entry point — loads all scripts
├── app.js                              # Main App orchestrator (state + routing)
│
├── js/
│   ├── config/
│   │   └── gameConfig.js               # All constants, configs, initial state
│   │
│   ├── shared/
│   │   ├── helpers.js                  # Forecasting & utility functions
│   │   └── HomeScreen.js               # Home navigation screen
│   │
│   ├── sales/
│   │   ├── SalesScreen.js              # Sales forecasting interface
│   │   └── SalesResultsScreen.js       # Forecast accuracy results
│   │
│   ├── production/
│   │   ├── ProductionScreen.js         # MPS/MRP planning interface
│   │   ├── ResultsScreen.js            # Production round results
│   │   └── FinalSummary.js             # End-of-simulation summary
│   │
│   ├── purchasing/
│   │   ├── PurchasingScreen.js         # Supplier ordering interface
│   │   └── PurchasingResultsScreen.js  # Order results display
│   │
│   └── logistics/
│       ├── TurkeyMap.js                # SVG route map component
│       └── LogisticsScreen.js          # Route planning interface
│
├── docs/                               # Detailed module documentation
│   ├── SALES_MODULE.md                 # Sales formulas & logic
│   ├── PRODUCTION_MODULE.md            # Production formulas & logic
│   ├── PURCHASING_MODULE.md            # Purchasing formulas & logic
│   └── LOGISTICS_MODULE.md             # Logistics formulas & logic
│
├── ARCHITECTURE.md                     # Technical architecture & data flow
└── CHANGELOG.md                        # Detailed change history
```

---

## 🎮 How to Play

### Game Structure
The simulation runs for **20 rounds** by default. Each round, the player navigates to one or more modules from the Home Screen, makes decisions, and reviews results. New games start from a shared **Round 1 forecast of 1,800 units**, with enough finished goods to cover the opening demand target.

### Module Flows

**📊 Sales (per round):**
```
Home → View current demand trend → Choose advisor method → Enter next-round prediction →
Select strategic decisions → Submit next-round forecast/strategy → Home
```

**🏭 Production (per round):**
```
Home → Execute saved production goal → Enter next-round MPS → Choose investment →
Review next-round MRP → Submit → Home
```

**🛒 Purchasing (per round):**
```
Home → View Production's saved material target → Select suppliers → Enter quantities →
Review lead-time coverage and costs → Submit orders → Home
```

**🚚 Logistics (current round):**
```
Home → Select current-round customers on map → Deploy fleet →
View route, cost, and efficiency → Submit delivery plan → Home
```

---

## 🧮 Key Formulas Summary

### Sales
| Formula | Expression |
|---------|------------|
| Moving Average | `F_(t+1) = average of recent demand history (window size 1 to 10)` |
| Exponential Smoothing | `F_(t+1) = α × D_t + (1-α) × F_t`, α = 0.1 to 1.0 (default 0.3) |
| Forecast Accuracy | `1 - |D_actual - D_forecast| / D_actual` |
| Revenue | `Units Sold × Base Price × Price Multiplier` |

### Production
| Formula | Expression |
|---------|------------|
| Current Execution | `Run saved Production.currentGoal for the current round` |
| Next-Round MRP | `Net Need = max(0, Next MPS - Projected Stock After Current Execution)` |
| Efficiency | `(Actual Production / Capacity) - (Scrap / MPS)` |
| Total Cost | `Conversion Cost + Investment Cost + Finished Goods Holding Cost` |

### Purchasing
| Formula | Expression |
|---------|------------|
| Planning Target | `ProductionMRP.mpsQuantity` for the saved next-round production goal |
| EOQ | `√((2 × Production Target × Ordering Cost) / Holding Cost)` |
| Order Cost | `(Qty × Unit Price) + ₺1,000` per material ordered |
| Same-Supplier Discount | `Total × 10%` if both materials ordered from same supplier |

### Logistics
| Formula | Expression |
|---------|------------|
| Distance | `√((x₂-x₁)² + (y₂-y₁)²) × 10 km` |
| Cost | `Base Cost + Distance × Cost/km × Speed Factor` (depends on truck type) |
| Efficiency | `Theoretical Minimum Cost / Deployed Fleet Cost` |

> For detailed formulas, worked examples, and complete logic explanations, see the individual module docs in the `docs/` folder.

---

## 🎲 Crisis System

Random events add uncertainty to Production and Purchasing modules.

**Production Crises (20% chance per round):**
| Crisis | Effect |
|--------|--------|
| Label Printing Failure | +50% conversion cost |
| Software Crash | 10% scrap rate |
| Double Machine Failure | All production cancelled |
| Box Folding Failure | 20% scrap rate |

**Purchasing Crises (10% chance per round):**
| Crisis | Effect |
|--------|--------|
| Supplier Strike | +50% material prices |
| Logistics Delay | +₺500 expedited shipping flat charge |
| Quality Control Failure | 20% of materials rejected |

---

## 🛠 Technology Stack

| Technology | Purpose | How Loaded |
|------------|---------|------------|
| React 18 | UI components & state | CDN (unpkg.com) |
| ReactDOM 18 | DOM rendering | CDN (unpkg.com) |
| Babel Standalone | In-browser JSX transpilation | CDN (unpkg.com) |
| Tailwind CSS | Utility-first styling | CDN (cdn.tailwindcss.com) |

**No build system required.** No Node.js, npm, webpack, or Vite needed. All transpilation happens in the browser.

---

## 📊 Initial Game Parameters

| Parameter | Value |
|-----------|-------|
| Total rounds | 20 (default) |
| Starting capacity | 1,000 units |
| Starting boxes | 2,000 units |
| Starting labels | 2,000 units |
| Starting finished products | 2,500 units |
| Base selling price | ₺59/unit |
| Box cost (purchasing) | ₺7 - ₺11 / unit (supplier-dependent) |
| Label cost (purchasing) | ₺3.50 - ₺5.50 / unit (supplier-dependent) |
| Conversion cost | ₺12/unit |
| Starting Net Worth | ₺100,000 |
| Demand variability | ±15% |

---

## 📝 Documentation Index

| Document | Contents |
|----------|----------|
| [SALES_MODULE.md](docs/SALES_MODULE.md) | Sales forecasting formulas, strategic decisions, accuracy KPI |
| [PRODUCTION_MODULE.md](docs/PRODUCTION_MODULE.md) | MRP, efficiency, cost calculations, crisis scenarios |
| [PURCHASING_MODULE.md](docs/PURCHASING_MODULE.md) | EOQ, supplier reliability, ordering costs, budget management |
| [LOGISTICS_MODULE.md](docs/LOGISTICS_MODULE.md) | VRP distance, transportation cost, route efficiency KPI |
| [ARCHITECTURE.md](ARCHITECTURE.md) | File structure, data flow diagrams, guides for adding features |
| [CHANGELOG.md](CHANGELOG.md) | Detailed record of modularization changes |

---

## 🔄 Future Improvements

- **Backend integration** (Django + PostgreSQL) for persistent game state
- **Multi-player support** with real-time role coordination
- **User authentication** and leaderboards
- **Data persistence** (save/load games, prevent refresh reset)
- **Professor admin panel** for scenario configuration
- **Full VRP solver** for Logistics module (currently uses heuristic approximation)

---

## 🐛 Known Limitations

- Single-player runs in-memory — refreshing the browser resets the game (Multiplayer sessions are persisted in Firestore)
- No user authentication
- Crisis effects are simplified (single event per round)

---

**Course:** Industrial Engineering — Supply Chain Simulation  
**Created by:** Ali Murat Gültekin & Başar Erses & Cem Sarp Takım
