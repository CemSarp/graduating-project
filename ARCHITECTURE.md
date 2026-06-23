# 🏗️ Project Architecture — Label & Co. Supply Chain Simulation

## 1. Project Overview

**Label & Co.** is a sophisticated supply chain simulation game built with React. It features an interconnected economy where decisions in one functional area directly impact the performance and constraints of others. 

The simulation runs across multiple rounds (default: 20), challenging players to manage four core modules:
- **📊 Sales**: Forecast demand, select growth strategies, and analyze market trends.
- **🏭 Production**: Plan production runs (MPS), manage material requirements (MRP), and invest in capacity.
- **🛒 Purchasing**: Manage supplier relationships, optimize order quantities (EOQ), and monitor budgets.
- **🚚 Logistics**: Optimize delivery routes across Turkey, manage vehicle constraints, and minimize transport costs.

The core game loop uses a one-round planning lag: Round T resolves the current demand and saved production goal, while Sales and Production submit plans for Round T+1 and Purchasing buys against Production's saved next-round material requirement.

---

## 2. Technology Stack

| Technology | Purpose | Implementation |
|------------|---------|----------------|
| **React 18** | UI components & state management | CDN-loaded (`unpkg.com`) |
| **Tailwind CSS** | Premium, utility-first styling | CDN-loaded (`cdn.tailwindcss.com`) |
| **Babel Standalone** | In-browser JSX transpilation | CDN-loaded (`unpkg.com`) |
| **Firebase** | Real-time Multiplayer Synchronization | Firestore SDK |

> [!NOTE]
> The project uses a **No-Build Architecture**. All React/JSX processing happens directly in the browser. Files share a global JavaScript namespace, requiring strict dependency loading in `index.html`.

---

## 3. Module Details & Current Features

### 📊 Sales & Forecasting (v1.x Enhanced)
The Sales module is the "engine" of the simulation, determining the demand that pulls materials through the supply chain.

**Core Update (Latest):**
- **Linear Regression Demand**: Base market demand is generated using a linear regression trend based on all available historical data.
- **Market Growth**: A default growth rate of **+0.5% per round** is applied to the trend.
- **Dynamic Forecasting**: Players can toggle "Change Parameters" to adjust their forecasting models:
    - *Moving Average*: Adjust window size from 1 to 10 periods.
    - *Exponential Smoothing*: Adjust smoothing factor (α) from 0.1 to 1.0.
- **Unified Strategy**: Four legacy categories simplified into a single **"Market Strategy"**:
    - *No Strategy (₺0)*: Standard market demand.
    - *Basic (₺5,000)*: +5% demand multiplier, standard price.
    - *Premium (₺15,000)*: +15% demand multiplier, premium price scaling.
- **Historical Scaling**: Starting history expanded to **10 randomized turns** (±10% variation) to provide a rich baseline for trend analysis.
- **Opening Forecast**: Every game starts with a Round 1 forecast of **1,800 units**.
- **UI Refinements**: Vertical graph expansion (`h-80`) and collapsable history list for a cleaner interface.

---

### 🏭 Production Planning
**Files:** `ProductionScreen.js`, `ResultsScreen.js`
- **Master Production Schedule (MPS)**: Quantity input restricted by current material availability (boxes/labels) and plant capacity.
- **Material Requirements Planning (MRP)**: Automatically calculates necessary components based on planned production.
- **Scrap & Efficiency**: Baseline 2% scrap, affected by "Quality" strategies and active "Factory Modernization" investments.

---

### 🛒 Purchasing & Procurement
**Files:** `PurchasingScreen.js`, `PurchasingResultsScreen.js`
- **Supplier Matrix**: 3 suppliers with varying prices (₺7–₺11 for boxes, ₺3.50–₺5.50 for labels), lead times (1–3 rounds), and bulk discounts.
- **Bundling Economy**: 10% discount when purchasing both boxes and labels from the same supplier in one round.
- **Inventory Management**: Integrated EOQ (Economic Order Quantity) reference to help players minimize holding costs.

---

### 🚚 Logistics Routing
**Files:** `TurkeyMap.js`, `LogisticsScreen.js`
- **Interactive SVG Map**: Real-time distance and route visualization between 5 major Turkish distribution hubs.
- **VRP Optimization**: Players must balance vehicle speed and capacity to maximize the Efficiency KPI (Optimal Cost / Player Cost).

---

## 4. System Foundations

### Data Persistence
Single-player sessions run in-memory, meaning that refreshing the browser resets the game. However, multiplayer sessions are persisted in real-time in the Cloud Firestore database, allowing players to reconnect and resume the game seamlessly.

### Cross-Role Integration
The simulation is fully integrated:
- **Sales → Next Round**: Sales forecasts Round T+1 demand and chooses the strategy that becomes active next round.
- **Production → Purchasing**: Production executes the saved current goal, then saves the next MPS/MRP target for Purchasing.
- **Purchasing → Production**: Supplier lead times determine whether orders arrive in time for the saved production target.
- **Logistics → Current Round**: Logistics distributes only the active current-round customer demand.
- **Sales → Logistics**: Logistics strategic investments reduce transport costs per km.

The important state fields are:
- `currentDemandForecast` / `nextDemandForecast`
- `currentStrategicChoices` / `nextStrategicChoices`
- `production.currentGoal` / `production.nextGoal` / `production.lastExecutedGoal`
- `productionMRP`, which is the explicit material target Purchasing reads.
- `demandScenarioSeed` / `demandScenarioHistory`, which make classroom demand scenarios deterministic and comparable across teams.

### Classroom Demand Fairness
Single-player and independent multiplayer sessions keep normal random demand noise. Classroom sessions use the class code as a deterministic seed for actual demand noise and active logistics city distribution. Teams in the same class therefore face the same random scenario for the same round and shared inputs, while their own forecast amount, strategy, production, purchasing, and logistics choices still determine their performance and net worth.

### Investment System
Every 4 rounds, players enter an **Investment Vote Screen** to spend ₺25,000 on long-term structural improvements:
- **Factory Modernization**: permanent capacity boost and scrap reduction.
- **Market Research**: reduction in demand volatility (noise).
- **Supplier Partnership**: reduced material costs and faster lead times.
- **Fleet Upgrade**: reduced logistics transport costs.

---

## 5. Changelog & Project Evolution

### v1.1 — Sales Enhancement & Market Growth
- **Demand Math**: Switched to Linear Regression for trend-based demand generation.
- **Growth Rate**: Fixed market growth rate at 0.5%.
- **Parameters**: Added dynamic slider inputs for Moving Average and Exponential Smoothing.
- **UX**: Implemented collapsable history list and expanded trend visualization.
- **Randomization**: Added ±10% noise to initial historical demand to ensure unique game starts.

### v1.2 — Next-Round Workflow
- Sales forecasts and strategy now become active on the following round.
- Production executes the previously saved goal and saves a new next-round goal.
- Purchasing reads Production's explicit MRP target and no longer applies a hidden demand buffer.
- Firestore round submission and round resolution now guard against stale or duplicate writes.
- Classroom games use a shared deterministic demand scenario seed so ranking by net worth is not driven by lucky demand rolls.

### v1.0 — Modularization & Architecture Refactor
- Refactored monolithic 3,128-line `app.js` into **14 separate files**.
- Organized codebase into `config/`, `shared/`, `sales/`, `production/`, `purchasing/`, and `logistics/`.
- Updated `index.html` with explicit dependency injection order.

### v0.9 — Inter-Module Connectivity
- Implemented `financials` system for real-time cost/revenue tracking.
- Created `InfoSidebar` for persistent inventory/KPI monitoring.
- Added active material constraints (Production requires actual inventory from Purchasing).
- Implemented grading system (A–F) based on final Net Worth.

---

## 6. Project Structure

```text
graduating-project-simulation/
├── index.html              # Entry point & Dependency Loader
├── app.js                  # Main Orchestrator & State Manager
├── ARCHITECTURE.md         # This Documentation
└── js/
    ├── config/             # Constants & Initial States
    ├── shared/             # Helpers & Generic UI (Lobby, Sidebar, Vote)
    ├── sales/              # Sales & Forecasting Screens
    ├── production/         # Production & MRP Screens
    ├── purchasing/         # Supplier & Procurement Screens
    └── logistics/          # Route Planning & Map SVGs
```
