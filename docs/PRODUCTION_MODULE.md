# 🏭 Production Module — Formulas & Logic

## Overview

The **Production Module** puts the student in the role of **Production Planner**. Each round, the module executes the production goal that was saved previously, then the player sets a new Master Production Schedule (MPS) for the next round. That next-round MPS becomes the explicit MRP target Purchasing sees.

**Source files:** `js/production/ProductionScreen.js`, `js/production/ResultsScreen.js`, `js/production/FinalSummary.js`

---

## Round Flow

```
HomeScreen → ProductionScreen → ResultsScreen → HomeScreen (repeat 6 rounds) → FinalSummary
```

1. **View System Data** — Current demand, saved goal executing now, capacity, and inventory levels
2. **Execute Saved Goal** — The current `production.currentGoal` runs using available materials/capacity
3. **Choose Capacity Investment** — None, Small, Medium, or Large
4. **Set Next MPS** — Enter the production goal for Round T+1
5. **Review MRP** — Auto-calculated material needs after current execution
6. **Submit** — Save `production.nextGoal` and `productionMRP` for Purchasing

---

## Formulas

### 1. Material Requirements Planning (MRP)

Calculates how many raw materials are needed for the **next** planned production goal after the current saved goal consumes materials.

```
Net Box Requirement  = Next MPS × 1 - Projected Box Stock After Current Execution
Net Label Requirement = Next MPS × 1 - Projected Label Stock After Current Execution

Net Requirement = max(0, Gross Requirement - Available Stock)
```

**Code (inside ProductionScreen):**
```javascript
const calculateMRP = () => {
    const grossBoxes = mpsQuantity * 1;   // 1 box per unit
    const grossLabels = mpsQuantity * 1;  // 1 label per unit
    return {
        grossBoxes,
        grossLabels,
        netBoxes: Math.max(0, grossBoxes - gameState.inventory.boxes),
        netLabels: Math.max(0, grossLabels - gameState.inventory.labels),
        boxesNeeded: Math.max(0, grossBoxes - gameState.inventory.boxes),
        labelsNeeded: Math.max(0, grossLabels - gameState.inventory.labels)
    };
};
```

**Example:**
```
MPS = 900, Box stock = 500, Label stock = 500
Net Boxes  = max(0, 900 - 500) = 400 boxes needed
Net Labels = max(0, 900 - 500) = 400 labels needed
```

---

### 2. Production Execution

On submit, the current saved goal is executed with potential scrap. The MPS typed by the player is not produced immediately; it is saved for the next round.

```
Normal case:
  Scrap = MPS × Scrap Rate      (default 2%)
  Actual Production = MPS - Scrap

Crisis case:
  Scrap rate may increase (10% or 20%) or production may be cancelled entirely
```

**Crisis effects applied in `app.js`:**
```javascript
let scrapRate = 0.02;  // Normal: 2%

if (crisis) {
    if (crisis.scrapIncrease) scrapRate = crisis.scrapIncrease;  // 10% or 20%
    if (crisis.costMultiplier) costMultiplier = crisis.costMultiplier;  // 1.5x
    if (crisis.productionCancel) productionCancelled = true;  // all scrap
}
```

**Example (normal):**
```
MPS = 900
Scrap = 900 × 0.02 = 18 units
Actual Production = 900 - 18 = 882 units
```

**Example (crisis: Box Folding Failure):**
```
MPS = 900, scrapIncrease = 0.20
Scrap = 900 × 0.20 = 180 units
Actual Production = 900 - 180 = 720 units
```

---

### 3. Efficiency KPI

The primary performance metric for the Production module. Combines capacity utilization and scrap rate.

```
Capacity Utilization = Actual Production / Current Capacity
Scrap Rate (Fire Rate) = Scrap / MPS
Efficiency = Capacity Utilization - Scrap Rate

Efficiency = max(0, (Actual Production / Capacity) - (Scrap / MPS))
```

**Code (in `app.js`):**
```javascript
const newCapacity = gameState.capacity + capacityInvestment.increase;
const capacityUtilization = actualProduction / newCapacity;
const fireRate = scrap / mpsQuantity;
const efficiency = Math.max(0, capacityUtilization - fireRate);
```

**Example:**
```
Capacity = 1000, MPS = 900, Actual = 882, Scrap = 18
Utilization = 882 / 1000 = 0.882
Scrap Rate = 18 / 900 = 0.02
Efficiency = 0.882 - 0.02 = 0.862 = 86.2%
```

---

### 4. Cost Calculation

Three cost components are summed for total production cost each round.

```
Material Cost    = (Boxes Needed × Box Cost) + (Labels Needed × Label Cost)
Conversion Cost  = Actual Production × Conversion Cost Rate × Crisis Multiplier
Investment Cost  = Selected Capacity Investment Cost
────────────────────────────────────────────────────────────
Total Cost       = Material + Conversion + Investment
```

**Parameters:**
- Box Cost: ₺20/unit
- Label Cost: ₺5/unit
- Conversion Cost: ₺15/unit
- Crisis multiplier: 1.0 (normal) or 1.5 (Label Printing Failure)

**Code (in `app.js`):**
```javascript
const materialCost = (mrp.boxesNeeded * GAME_CONFIG.boxCost + 
                      mrp.labelsNeeded * GAME_CONFIG.labelCost);
const conversionCost = (actualProduction * GAME_CONFIG.conversionCost * costMultiplier);
const investmentCost = capacityInvestment.cost;
const totalCost = materialCost + conversionCost + investmentCost;
```

**Example:**
```
Boxes needed = 400, Labels needed = 400, Actual production = 882
Material:   (400 × 20) + (400 × 5) = 8,000 + 2,000 = ₺10,000
Conversion: 882 × 15 × 1.0 = ₺13,230
Investment: ₺0 (no investment)
Total:      ₺23,230
```

---

### 5. Capacity Investment Options

Players can invest to increase production capacity permanently.

| Option | Capacity Increase | Cost | New Capacity (from 1000) |
|--------|-------------------|------|-------------------------|
| No Investment | +0 | ₺0 | 1,000 |
| Small | +100 | ₺5,000 | 1,100 |
| Medium | +250 | ₺10,000 | 1,250 |
| Large | +500 | ₺18,000 | 1,500 |

Capacity increases are **cumulative** across rounds. If you invest Small in round 1 and Medium in round 2, your capacity becomes 1,350.

---

## Crisis Scenarios

**Probability:** 20% chance per round (random)

| # | Crisis Name | Effect | Game Impact |
|---|-------------|--------|-------------|
| 1 | **Label Printing Failure** | +50% conversion cost | Cost multiplier: 1.5× |
| 2 | **Software Crash** | 10% scrap rate | Scrap = MPS × 0.10 |
| 3 | **Double Machine Failure** | Production cancelled | All MPS becomes scrap |
| 4 | **Box Folding Failure** | 20% scrap rate | Scrap = MPS × 0.20 |

Crisis effects are **mutually exclusive** — only one crisis can occur per round.

---

## Final Summary Calculation

After round 6, the `FinalSummary` component aggregates performance:

```
Average Efficiency = Σ(efficiency per round) / number of rounds played
Total Production   = Σ(actual production per round)
Total Scrap        = Σ(scrap per round)
```

**Performance Evaluation:**

| Avg Efficiency | Rating |
|----------------|--------|
| ≥ 85% | "Excellent! You're a supply chain master!" |
| ≥ 65% | "Good performance! Room for improvement." |
| < 65% | "Keep practicing! Supply chain management is challenging." |

---

## Initial Configuration

```javascript
GAME_CONFIG = {
    totalTurns: 6,
    baseCapacity: 1000,
    boxCost: 20,          // ₺20 per box
    labelCost: 5,         // ₺5 per label
    conversionCost: 15,   // ₺15 per produced unit
    scrapProbability: 0.05,
    scrapAmount: 0.02,    // 2% normal scrap rate
    holdingCost: 2
}
```

**Starting Inventory:**
- Boxes: 500 units
- Labels: 500 units
- Finished Products: 200 units

---

**Created by**: Label & Co. Supply Chain Simulation Team  
**Module**: Production Planning (MRP)
