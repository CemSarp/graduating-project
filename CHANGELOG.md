# 📋 Change Documentation — Modularization of `app.js`

## Overview

The original monolithic `app.js` file (3,128 lines) was refactored into **14 separate files** organized across **6 directories**. This document provides a comprehensive record of every change made, why it was made, and what each new file contains.

---

## What Changed

### Before (Monolithic)

```
graduating-project-simulation-main/
├── index.html          ← loads React, Babel, Tailwind via CDN
└── app.js              ← 3,128 lines (ALL code in one file)
```

Everything — constants, configurations, helper functions, 11 React components, and the main App orchestrator — lived in a single `app.js` file.

### After (Modular)

```
graduating-project-simulation-main/
├── index.html          ← updated: 13 <script> tags in dependency order
├── app.js              ← 280 lines (orchestrator only)
└── js/
    ├── config/
    │   └── gameConfig.js
    ├── shared/
    │   ├── helpers.js
    │   └── HomeScreen.js
    ├── sales/
    │   ├── SalesScreen.js
    │   └── SalesResultsScreen.js
    ├── production/
    │   ├── ProductionScreen.js
    │   ├── ResultsScreen.js
    │   └── FinalSummary.js
    ├── purchasing/
    │   ├── PurchasingScreen.js
    │   └── PurchasingResultsScreen.js
    └── logistics/
        ├── TurkeyMap.js
        └── LogisticsScreen.js
```

---

## Detailed File-by-File Changes

### 1. `index.html` — MODIFIED

**What changed:** The single `<script type="text/babel" src="app.js">` tag was replaced with **13 individual script tags**, one for each module file, loaded in strict dependency order.

**Why:** Each file depends on global variables and functions defined in earlier files. For example, `SalesScreen.js` uses `SALES_CONFIG` and `calculateMovingAverage()` which are defined in `gameConfig.js` and `helpers.js` respectively. Loading order matters.

**Load order:**
1. `js/config/gameConfig.js` — must be first (defines all constants)
2. `js/shared/helpers.js` — depends on `STRATEGIC_DECISIONS` from config
3. `js/shared/HomeScreen.js` — standalone component
4. `js/logistics/TurkeyMap.js` — must load before `LogisticsScreen.js`
5. `js/logistics/LogisticsScreen.js` — uses `TurkeyMap` component
6. `js/sales/SalesScreen.js` — uses config + helpers
7. `js/sales/SalesResultsScreen.js` — uses config
8. `js/production/ProductionScreen.js` — uses config
9. `js/production/ResultsScreen.js` — uses config
10. `js/production/FinalSummary.js` — standalone component
11. `js/purchasing/PurchasingScreen.js` — uses config + `SUPPLIERS`
12. `js/purchasing/PurchasingResultsScreen.js` — uses config
13. `app.js` — loaded last (references all components)

**Additions:** CSS styles for `.gradient-bg` and `.card-shadow` were moved into the `<style>` block of `index.html` (they were previously inline in components or implicitly available).

---

### 2. `js/config/gameConfig.js` — NEW

**Source lines from original `app.js`:** Lines 1–289

**Contains:**
| Item | Description |
|------|-------------|
| `useState`, `useEffect` | Destructured from `React` (global) |
| `GAME_CONFIG` | Core game constants: turns, costs, scrap rates |
| `LOGISTICS_CONFIG` | Vehicle capacity/speed ranges |
| `LOGISTICS_CUSTOMERS` | 5 customer locations with coordinates and demands |
| `SALES_CONFIG` | Initial demand history, variability, smoothing alpha, base price |
| `PURCHASING_CONFIG` | Ordering cost, budget limit, dynamic requirement function, EOQ formula |
| `SUPPLIERS` | Array of 4 suppliers with prices, lead times, quality, reliability |
| `PURCHASING_CRISES` | 3 purchasing crisis scenarios |
| `STRATEGIC_DECISIONS` | 4 strategic decision categories (marketing, pricing, logistics, quality) |
| `initialGameState` | Starting state object for the simulation |
| `CRISIS_SCENARIOS` | 4 production crisis scenarios |

**Why separated:** These are pure data/configuration with no UI logic. Every other module depends on these values, so they must load first.

---

### 3. `js/shared/helpers.js` — NEW

**Source lines from original `app.js`:** Lines 291–350

**Contains 6 utility functions:**
| Function | Purpose |
|----------|---------|
| `calculateMovingAverage(demandHistory)` | 3-period moving average forecast |
| `calculateExponentialSmoothing(demandHistory, alpha)` | Exponential smoothing forecast (α=0.3) |
| `generateActualDemand(forecast, variability)` | Adds ±15% randomness to forecast |
| `calculateForecastAccuracy(forecast, actualDemand)` | KPI: 1 - |error|/actual |
| `getTotalStrategicCost(strategicChoices)` | Sums costs of all selected strategic options |
| `getPriceMultiplier(strategicChoices)` | Gets price multiplier from pricing strategy |

**Why separated:** These are pure mathematical functions with no React/UI dependencies. They're used by both `SalesScreen` and the `App` orchestrator.

**Dependencies:** `getTotalStrategicCost` and `getPriceMultiplier` reference the `STRATEGIC_DECISIONS` array from `gameConfig.js`.

---

### 4. `js/shared/HomeScreen.js` — NEW

**Source lines from original `app.js`:** Lines 352–422

**Contains:** The `HomeScreen` React component — the main landing page with 4 navigation buttons (Sales, Production, Purchasing, Logistics), turn counter, and progress bar.

**Props received:** `onStartTurn`, `currentTurn`, `totalTurns`, `onGoToLogistics`, `onGoToSales`, `onGoToPurchasing`

**Why separated:** It's a shared navigation component, not specific to any module.

---

### 5. `js/sales/SalesScreen.js` — NEW

**Source lines from original `app.js`:** Lines 1016–1424

**Contains:** The `SalesScreen` component (≈410 lines) — the full sales forecasting interface including:
- Historical demand data display
- Market information panel
- Demand trend bar chart visualization
- Strategic decisions selector (4 categories)
- Forecast method selection (Moving Average / Exponential Smoothing)
- Forecast input with formula display
- Decision cost summary

**Dependencies:** Uses `GAME_CONFIG`, `SALES_CONFIG`, `STRATEGIC_DECISIONS` from config, and `calculateMovingAverage`, `calculateExponentialSmoothing`, `getTotalStrategicCost`, `getPriceMultiplier` from helpers.

---

### 6. `js/sales/SalesResultsScreen.js` — NEW

**Source lines from original `app.js`:** Lines 1951–2175

**Contains:** The `SalesResultsScreen` component (≈225 lines) — displays after a sales forecast is submitted:
- Forecast vs. Actual comparison
- Forecast accuracy KPI with progress bar
- Revenue & financial summary
- Strategic decisions impact display
- Accuracy trend across turns

---

### 7. `js/production/ProductionScreen.js` — NEW

**Source lines from original `app.js`:** Lines 1426–1781

**Contains:** The `ProductionScreen` component (≈355 lines) — production planning interface:
- System requirement display
- MPS (Master Production Schedule) input
- Capacity utilization display with progress bar
- Current inventory overview (boxes, labels, finished products)
- Capacity investment options (No/Small/Medium/Large)
- MRP calculation with show/hide details
- Historical performance display

**Contains inline:** The `calculateMRP()` function is defined inside the component as it's only used there.

---

### 8. `js/production/ResultsScreen.js` — NEW

**Source lines from original `app.js`:** Lines 1783–1949

**Contains:** The `ResultsScreen` component (≈170 lines) — production turn results:
- Crisis alert display
- Production results (planned vs actual vs scrap)
- Efficiency KPI with progress bar and formula
- Cost breakdown (material, conversion, investment, total)
- Efficiency trend chart across turns

---

### 9. `js/production/FinalSummary.js` — NEW

**Source lines from original `app.js`:** Lines 2177–2273

**Contains:** The `FinalSummary` component (≈95 lines) — end-of-simulation summary:
- Average efficiency, total production, total scrap
- Turn-by-turn stacked bar chart (production + scrap)
- Final evaluation message based on average efficiency

---

### 10. `js/purchasing/PurchasingScreen.js` — NEW

**Source lines from original `app.js`:** Lines 2275–2616

**Contains:** The `PurchasingScreen` component (≈340 lines) — supplier ordering interface:
- System-provided data (material requirement, EOQ reference)
- Current inventory display
- Box and label order forms with supplier selection
- Cost preview with same-supplier discount logic
- Order history from previous turns
- Supplier comparison table
- MRP calculation with show/hide toggle

**Contains inline:** `getSupplier()` and `calculateOrderCost()` helper functions.

---

### 11. `js/purchasing/PurchasingResultsScreen.js` — NEW

**Source lines from original `app.js`:** Lines 2618–2745

**Contains:** The `PurchasingResultsScreen` component (≈125 lines) — order results:
- Material shortage alerts
- Crisis alert (purchasing-specific)
- Detailed order summary per material (ordered, received, starting inv, needed, shortage, ending inv)
- Financial summary (subtotal, discount, total)

---

### 12. `js/logistics/TurkeyMap.js` — NEW

**Source lines from original `app.js`:** Lines 424–642

**Contains:** The `TurkeyMap` SVG component (≈220 lines) — interactive route visualization:
- SVG-based map with coordinate scaling
- Road network visualization (dashed lines)
- Customer markers (clickable circles)
- Route lines with arrow markers between selected customers
- Route statistics (total distance, estimated travel time)
- Distance calculation using Euclidean distance × 10km/unit

---

### 13. `js/logistics/LogisticsScreen.js` — NEW

**Source lines from original `app.js`:** Lines 644–1014

**Contains:** The `LogisticsScreen` component (≈370 lines) — VRP logistics interface:
- Customer list with coordinates and demands
- Vehicle speed slider
- Vehicle capacity input with utilization bar
- Route preview using `TurkeyMap` component
- Route sequence display
- Logistics efficiency KPI (optimal cost / actual cost ratio)
- Distance-based cost calculation with formula breakdown

---

### 14. `app.js` — MODIFIED (3,128 → 280 lines)

**What was kept:** Only the `App()` function component and the `ReactDOM.createRoot().render()` call.

**What was removed:** All constants, configurations, helper functions, and screen components (moved to their respective files).

**The App component contains:**
- State management: `screen`, `gameState`, `turnResults`, `salesResults`
- 10 handler functions:
  - `handleStartTurn()` — navigates to production
  - `handleSubmitDecision()` — processes production decisions with crisis logic
  - `handleContinue()` — advances turns or ends simulation
  - `handleRestart()` — resets game state
  - `handleBackToHome()` — returns to home screen
  - `handleGoToLogistics()` / `handleGoToSales()` / `handleGoToPurchasing()` — navigation
  - `handleSalesDecision()` — processes sales forecasts
  - `handlePurchasingDecision()` — processes purchasing orders with crisis + reliability logic
  - `handlePurchasingContinue()` — advances purchasing turn
- Screen routing via conditional rendering

---

## What Did NOT Change

- **Zero logic modifications:** All game mechanics, formulas, calculations, crisis probabilities, and KPI computations are identical to the original
- **Zero UI changes:** All Tailwind CSS classes, layouts, and visual elements remain unchanged
- **No new dependencies:** Still uses the same CDN-loaded React 18, ReactDOM, Babel, and Tailwind CSS
- **No build system added:** The project continues to use in-browser Babel transpilation

---

## Technical Constraint: CDN + Babel Architecture

Since this project uses `<script type="text/babel">` for in-browser transpilation (no webpack, Vite, or other bundler), the modularization approach had to work within these constraints:

1. **No `import`/`export` statements** — Babel's in-browser transpiler with CDN scripts doesn't support ES module syntax across files
2. **Global scope sharing** — All functions and constants are defined in the global scope and available to any script loaded after them
3. **Load order is critical** — `index.html` must load scripts in dependency order (config → helpers → components → orchestrator)
4. **`useState`/`useEffect` destructured once** — In `gameConfig.js`, making them globally available to all component files

---

## Verification Summary

| Test | Result |
|------|--------|
| All 13 scripts load (HTTP 200) | ✅ |
| Home Screen renders | ✅ |
| Sales module renders & navigates | ✅ |
| Production module renders & navigates | ✅ |
| Purchasing module renders & navigates | ✅ |
| Logistics module + map renders & navigates | ✅ |
| Browser console errors | None |
