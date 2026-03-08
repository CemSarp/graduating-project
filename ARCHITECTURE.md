# 🏗️ Project Architecture — Label & Co. Supply Chain Simulation

## Table of Contents
1. [Project Overview](#project-overview)
2. [Technology Stack](#technology-stack)
3. [File Structure](#file-structure)
4. [Architecture Diagram](#architecture-diagram)
5. [How It Works](#how-it-works)
6. [Module Details](#module-details)
7. [Data Flow](#data-flow)
8. [Configuration Reference](#configuration-reference)
9. [Adding New Features](#adding-new-features)

---

## Project Overview

**Label & Co.** is a supply chain simulation game built with React. Players manage 4 independent modules across 6 turns:

| Module | Role | Key Decisions |
|--------|------|---------------|
| 📊 Sales | Demand Forecaster | Choose forecasting method, enter demand prediction, make strategic decisions |
| 🏭 Production | Production Planner | Set MPS quantity, invest in capacity, review MRP |
| 🛒 Purchasing | Procurement Manager | Select suppliers, order materials (boxes + labels), manage budget |
| 🚚 Logistics | Route Planner | Select customers, set vehicle capacity/speed, optimize routes |

Each module operates independently — decisions in one module affect only that module's KPIs.

---

## Technology Stack

| Technology | Purpose | How Loaded |
|------------|---------|------------|
| **React 18** | UI components & state management | CDN (`unpkg.com`) |
| **ReactDOM 18** | DOM rendering | CDN (`unpkg.com`) |
| **Babel Standalone** | In-browser JSX transpilation | CDN (`unpkg.com`) |
| **Tailwind CSS** | Utility-first styling | CDN (`cdn.tailwindcss.com`) |

> **Important:** There is no build system (no webpack, Vite, or Node.js required). All transpilation happens in the browser via Babel. Files share the global JavaScript scope.

---

## File Structure

```
graduating-project-simulation-main/
│
├── index.html                          # Entry point — loads all scripts
├── app.js                              # Main App component (orchestrator)
│
├── js/
│   ├── config/
│   │   └── gameConfig.js               # All constants, configs, initial state
│   │
│   ├── shared/
│   │   ├── helpers.js                  # Utility/math functions
│   │   └── HomeScreen.js               # Home navigation screen
│   │
│   ├── sales/
│   │   ├── SalesScreen.js              # Sales forecasting interface
│   │   └── SalesResultsScreen.js       # Forecast results display
│   │
│   ├── production/
│   │   ├── ProductionScreen.js         # MPS/MRP planning interface
│   │   ├── ResultsScreen.js            # Production turn results
│   │   └── FinalSummary.js             # End-of-simulation summary
│   │
│   ├── purchasing/
│   │   ├── PurchasingScreen.js         # Supplier ordering interface
│   │   └── PurchasingResultsScreen.js  # Order results display
│   │
│   └── logistics/
│       ├── TurkeyMap.js                # SVG map component
│       └── LogisticsScreen.js          # Route planning interface
│
├── CHANGELOG.md                        # Detailed change documentation
├── ARCHITECTURE.md                     # This file
├── README.md                           # Project README
└── LOGISTICS_MODULE.md                 # Logistics module documentation
```

### File Sizes

| File | Lines | Purpose |
|------|-------|---------|
| `gameConfig.js` | ~250 | All constants and initial state |
| `helpers.js` | ~60 | 6 utility functions |
| `HomeScreen.js` | ~75 | Home navigation component |
| `SalesScreen.js` | ~410 | Sales forecasting UI |
| `SalesResultsScreen.js` | ~225 | Sales results display |
| `ProductionScreen.js` | ~355 | Production planning UI |
| `ResultsScreen.js` | ~170 | Production results display |
| `FinalSummary.js` | ~95 | Simulation summary |
| `PurchasingScreen.js` | ~340 | Purchasing/ordering UI |
| `PurchasingResultsScreen.js` | ~125 | Purchasing results display |
| `TurkeyMap.js` | ~220 | SVG route map |
| `LogisticsScreen.js` | ~370 | Logistics route planning UI |
| `app.js` | ~280 | App orchestrator |
| **Total** | **~2,975** | |

---

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                       index.html                            │
│  Loads: React, ReactDOM, Babel, Tailwind CSS (via CDN)      │
│  Loads: 13 script files in dependency order                 │
└─────────────────────────┬───────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────┐
│              js/config/gameConfig.js                         │
│  GAME_CONFIG, SALES_CONFIG, PURCHASING_CONFIG,              │
│  LOGISTICS_CONFIG, SUPPLIERS, STRATEGIC_DECISIONS,          │
│  CRISIS_SCENARIOS, PURCHASING_CRISES, initialGameState      │
│  + React hooks: { useState, useEffect }                     │
└─────────────────────────┬───────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────┐
│              js/shared/helpers.js                            │
│  calculateMovingAverage, calculateExponentialSmoothing,      │
│  generateActualDemand, calculateForecastAccuracy,           │
│  getTotalStrategicCost, getPriceMultiplier                  │
└─────────────────────────┬───────────────────────────────────┘
                          │
            ┌─────────────┼─────────────┐
            ▼             ▼             ▼
   ┌──────────────┐ ┌──────────┐ ┌──────────────┐
   │   Sales      │ │Production│ │  Purchasing   │
   │ ┌──────────┐ │ │┌────────┐│ │ ┌──────────┐  │
   │ │SalesScr. │ │ ││Prod.Scr││ │ │Purch.Scr.│  │
   │ │SalesRes. │ │ ││Results ││ │ │Purch.Res.│  │
   │ └──────────┘ │ ││FinalSum││ │ └──────────┘  │
   └──────────────┘ │└────────┘│ └──────────────┘
                    └──────────┘
            ┌──────────────┐
            │  Logistics   │
            │ ┌──────────┐ │
            │ │TurkeyMap │ │
            │ │Logistics │ │
            │ │  Screen  │ │
            │ └──────────┘ │
            └──────────────┘
                    │
                    ▼
   ┌──────────────────────────────────────┐
   │           app.js (Orchestrator)      │
   │  App() component                    │
   │  - State: screen, gameState,        │
   │    turnResults, salesResults         │
   │  - 10 handler functions             │
   │  - Conditional screen rendering     │
   │  - ReactDOM.render()                │
   └──────────────────────────────────────┘
```

---

## How It Works

### 1. Page Load Sequence

When a user opens `index.html`:

1. **CDN libraries load** — React, ReactDOM, Babel, Tailwind CSS
2. **Babel processes each `<script type="text/babel">`** — transpiles JSX to JavaScript
3. **Scripts execute in order** — each one adds functions/variables to the global scope
4. **`app.js` runs last** — creates the `App` component and calls `ReactDOM.createRoot().render()`

### 2. Screen Navigation

The app uses a simple string-based routing system via `useState`:

```
screen state value  →  Component rendered
─────────────────────────────────────────
'home'              →  HomeScreen
'sales'             →  SalesScreen
'sales_results'     →  SalesResultsScreen
'production'        →  ProductionScreen
'results'           →  ResultsScreen
'final'             →  FinalSummary
'purchasing'        →  PurchasingScreen
'purchasing_results'→  PurchasingResultsScreen
'logistics'         →  LogisticsScreen
```

Navigation happens via handler functions that call `setScreen('target')`.

### 3. State Management

All game state lives in the `App` component via `useState(initialGameState)`:

```javascript
gameState = {
    currentTurn: 1,           // Current turn number (1-6)
    capacity: 1000,           // Production capacity
    inventory: {              // Material/product inventory
        boxes: 500,
        labels: 500,
        finishedProducts: 200
    },
    systemRequirement: 2000,  // Production target from demand
    history: [...],           // Turn-by-turn performance records
    totalCost: 0,             // Cumulative production cost
    salesData: {              // Sales module state
        demandHistory: [...],
        forecastHistory: [...],
        currentForecast: null,
        revenue: 0,
        totalRevenue: 0,
        ...
    },
    purchasing: {             // Purchasing module state
        currentTurn: 1,
        inventory: { boxes: 500, labels: 500 },
        budget: 10000,
        history: [...],
        totalCost: 0
    }
}
```

State is passed down to child components as props. Handler functions update state and trigger re-renders.

### 4. Turn Flow (per module)

Each module follows a 3-step pattern:

```
HomeScreen  →  [Module]Screen  →  [Module]ResultsScreen  →  HomeScreen
   (1)             (2)                    (3)                  (1)
```

**Step 1:** User clicks a module button on the HomeScreen
**Step 2:** User makes decisions (forecast, MPS, orders, routes)
**Step 3:** Results are calculated and displayed; user returns to home

---

## Module Details

### 📊 Sales Module

**Files:** `SalesScreen.js`, `SalesResultsScreen.js`

**Flow:**
1. View historical demand data (last 3 turns)
2. Choose forecasting method (Moving Average or Exponential Smoothing)
3. Enter demand forecast value
4. Select strategic decisions (marketing, pricing, logistics, quality)
5. Submit → actual demand generated with ±15% randomness
6. View results: forecast accuracy KPI, revenue, strategic costs

**Key Formulas:**
- Moving Average: `F_t = (D_t-1 + D_t-2 + D_t-3) / 3`
- Exponential Smoothing: `F_t = α × D_t-1 + (1-α) × F_t-1` (α = 0.3)
- Forecast Accuracy: `1 - |D_actual - D_forecast| / D_actual`

---

### 🏭 Production Module

**Files:** `ProductionScreen.js`, `ResultsScreen.js`, `FinalSummary.js`

**Flow:**
1. View system requirement (demand target) and current inventory
2. Enter MPS (Master Production Schedule) quantity
3. Optionally invest in capacity (+100/+250/+500 units)
4. View MRP calculation (material requirements)
5. Submit → production runs with potential crisis (20% chance)
6. View results: actual production, scrap, efficiency KPI, costs

**Key Formulas:**
- MRP: `Material Needed = MPS - Current Inventory`
- Scrap: `Scrap = MPS × Scrap Rate` (2% normal, up to 20% during crisis)
- Efficiency: `(Actual Production / Capacity) - (Scrap / MPS)`

**Crisis Events (20% probability):**
- Label Printing Failure: +50% production cost
- Software Crash: 10% scrap rate
- Double Machine Failure: all production cancelled
- Box Folding Failure: 20% scrap rate

---

### 🛒 Purchasing Module

**Files:** `PurchasingScreen.js`, `PurchasingResultsScreen.js`

**Flow:**
1. View material requirement and EOQ reference
2. Select supplier and quantity for boxes and labels
3. Preview costs (10% discount if same supplier for both)
4. Submit → crisis check (10% chance) + supplier reliability check
5. View results: order summary, shortages, financials

**Key Formulas:**
- EOQ: `√((2 × Demand × OrderingCost) / HoldingCost)`
- Material Requirement: dynamic function based on turn (700–2000 units)
- Cost: `(Qty × Unit Price) + Ordering Cost (₺100)` per material
- Same-supplier discount: 10% off total if both materials from same supplier

**4 Suppliers:**

| Supplier | Box Price | Label Price | Lead Time | Reliability |
|----------|-----------|-------------|-----------|-------------|
| Alpha Supplies | ₺10 | ₺5 | 1 turn | 95% |
| Beta Materials | ₺9 | ₺4.50 | 2 turns | 90% |
| Gamma Corp | ₺12 | ₺6 | 1 turn | 99% |
| Delta Traders | ₺8 | ₺4 | 3 turns | 85% |

---

### 🚚 Logistics Module

**Files:** `TurkeyMap.js`, `LogisticsScreen.js`

**Flow:**
1. View customer list with coordinates and fixed demands
2. Select/deselect customers on the interactive map
3. Set vehicle capacity and speed
4. View route on SVG map with distance calculations
5. See logistics efficiency KPI and cost breakdown

**Key Formulas:**
- Distance: Euclidean distance × 10 km/unit
- Transport Cost: `Base Cost (₺5,000) + Distance × ₺25/km`
- Efficiency: `Minimum Cost / Player Cost`
- Minimum Cost: `Base Cost + (Distance × 0.7 × Cost/km)` (theoretical 30% shorter optimal route)

**5 Customers:**

| Customer | Demand | Coordinates |
|----------|--------|-------------|
| M001 | 600 units | (10, 40) |
| M002 | 350 units | (25, 65) |
| M003 | 420 units | (55, 30) |
| M004 | 280 units | (70, 55) |
| M005 | 500 units | (85, 20) |

---

## Data Flow

```
┌──────────────────────────────────────────────────────────┐
│                    App (Orchestrator)                     │
│                                                          │
│  gameState ──────────────────┐                           │
│       │                      │                           │
│       │  ┌─── props ───┐    │  ┌─── props ───┐          │
│       ▼  ▼              │    ▼  ▼              │         │
│  ┌────────────┐    ┌────┴───────────┐    ┌─────┴──────┐  │
│  │ SalesScreen│    │ProductionScreen│    │PurchScreen  │  │
│  └─────┬──────┘    └──────┬─────────┘    └──────┬─────┘  │
│        │ onSubmit         │ onSubmit             │ onSub. │
│        ▼                  ▼                      ▼        │
│  handleSalesDecision handleSubmitDecision handlePurchDec  │
│        │                  │                      │        │
│        ▼                  ▼                      ▼        │
│  setGameState()      setGameState()        setGameState() │
│  setSalesResults()   setTurnResults()      setTurnResults()│
│  setScreen()         setScreen()           setScreen()    │
│        │                  │                      │        │
│        ▼                  ▼                      ▼        │
│  SalesResults       ResultsScreen        PurchResults     │
│   Screen              Screen              Screen          │
└──────────────────────────────────────────────────────────┘
```

---

## Configuration Reference

All configuration is centralized in `js/config/gameConfig.js`. To modify game parameters:

| Parameter | Location | Default | Description |
|-----------|----------|---------|-------------|
| Number of turns | `GAME_CONFIG.totalTurns` | 6 | Total simulation turns |
| Base capacity | `GAME_CONFIG.baseCapacity` | 1000 | Starting production capacity |
| Box cost | `GAME_CONFIG.boxCost` | ₺20 | Cost per box in production |
| Label cost | `GAME_CONFIG.labelCost` | ₺5 | Cost per label in production |
| Conversion cost | `GAME_CONFIG.conversionCost` | ₺15 | Cost per unit produced |
| Demand variability | `SALES_CONFIG.demandVariability` | 0.15 | ±15% demand randomness |
| Smoothing alpha | `SALES_CONFIG.smoothingAlpha` | 0.3 | Exponential smoothing factor |
| Base selling price | `SALES_CONFIG.basePrice` | ₺25 | Revenue per unit sold |
| Ordering cost | `PURCHASING_CONFIG.orderingCost` | ₺100 | Fixed cost per order |
| Budget per turn | `PURCHASING_CONFIG.budgetLimit` | ₺10,000 | Purchasing budget limit |
| Vehicle base capacity | `LOGISTICS_CONFIG.vehicleBaseCapacity` | 1200 | Default vehicle capacity |

---

## Adding New Features

### Adding a New Supplier

Edit `SUPPLIERS` array in `js/config/gameConfig.js`:

```javascript
{
    id: 5,
    name: "Epsilon Ltd",
    prices: { boxes: 11, labels: 5.5 },
    leadTime: 2,
    quality: 0.97,
    reliability: 0.92
}
```

### Adding a New Strategic Decision

Add to `STRATEGIC_DECISIONS` array in `js/config/gameConfig.js`:

```javascript
{
    id: 'new_decision_id',
    question: 'Decision Question',
    description: 'Description text',
    options: [
        { value: 'option1', label: 'Option 1', effect: 'Effect text', cost: 0 },
        { value: 'option2', label: 'Option 2', effect: 'Effect text', cost: 5000 }
    ]
}
```

Then update `initialGameState.salesData.strategicDecisions` with the default value.

### Adding a New Module Screen

1. Create `js/[module]/NewScreen.js`
2. Define the component function (no import/export needed)
3. Add a `<script type="text/babel" src="js/[module]/NewScreen.js">` tag in `index.html` (before `app.js`)
4. Add a screen string and handler in `app.js`
5. Add the conditional render in the `App` return JSX

### Adding a New Crisis Scenario

Add to `CRISIS_SCENARIOS` (production) or `PURCHASING_CRISES` (purchasing) in `js/config/gameConfig.js`:

```javascript
{
    id: 10,
    name: "Crisis Name",
    effect: "Description of what happens",
    costMultiplier: 1.3  // or scrapIncrease, productionCancel, etc.
}
```
