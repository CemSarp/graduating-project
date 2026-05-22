# 🚚 Logistics Module — Formulas & Logic

## Overview

The **Logistics Module** puts the student in the role of **Route Planner** solving a simplified Vehicle Routing Problem (VRP). Logistics always serves the **current** round's active customer demand. Sales and Production plans submitted during the same round are future-facing and do not change the current logistics map until the next round starts.

**Source files:** `js/logistics/LogisticsScreen.js`, `js/logistics/TurkeyMap.js`

---

## Module Flow

Logistics is the current-round execution module. The map reads `gameState.activeDemands`, which is generated when a forecast becomes active at the start of a round.

```
HomeScreen → LogisticsScreen → Submit Logistics Plan → HomeScreen
```

1. **Select Customers** — Click map markers or customer list to toggle selection
2. **Set Vehicle Parameters** — Capacity (600–2000 units) and speed (40–100 km/h)
3. **View Route** — SVG map draws route connecting selected customers in order
4. **Analyze Costs** — Distance-based cost calculation updates in real-time
5. **Monitor Efficiency** — KPI compares player cost to estimated optimal cost

---

## Formulas

### 1. Route Distance Calculation

Uses Euclidean distance between consecutive customers, scaled by a km-per-unit factor.

```
Distance(A, B) = √[(x_B - x_A)² + (y_B - y_A)²] × KM_PER_UNIT

Where:
  KM_PER_UNIT = 10 (1 coordinate unit = 10 km)
```

**Total route distance:**
```
Total Distance = Σ Distance(Customer_i, Customer_(i+1))
                 for i = 1 to n-1
```

**Code:**
```javascript
const KM_PER_UNIT = 10;
const calculateDistance = (x1, y1, x2, y2) => {
    const dx = x2 - x1;
    const dy = y2 - y1;
    return Math.sqrt(dx * dx + dy * dy) * KM_PER_UNIT;
};
```

**Example:**
```
M001 (10, 40) → M002 (25, 65)
dx = 25 - 10 = 15
dy = 65 - 40 = 25
Distance = √(225 + 625) × 10 = √850 × 10 = 29.15 × 10 = 291.5 km
```

---

### 2. Transportation Cost

A linear cost model combining a fixed base cost with a per-kilometer variable cost.

```
Transportation Cost = Base Cost + (Total Distance × Cost per km)

Where:
  Base Cost = $5,000 (fixed, regardless of distance)
  Cost per km = $25
```

**Code:**
```javascript
const BASE_COST = 5000;
const COST_PER_KM = 25;
const calculatedTransportCost = BASE_COST + (totalRouteDistance * COST_PER_KM);
```

**Example:**
```
Route distance = 752.5 km
Cost = $5,000 + (752.5 × $25) = $5,000 + $18,812.50 = $23,812.50
```

---

### 3. Travel Time Estimation

Calculated from total distance and the player-set vehicle speed.

```
Travel Time (hours) = Total Distance / Vehicle Speed

Display format:
  Hours = floor(Total Time)
  Minutes = round((Total Time - Hours) × 60)
```

**Code:**
```javascript
const totalTimeHours = vehicleSpeed > 0 ? totalDistance / vehicleSpeed : 0;
const hours = Math.floor(totalTimeHours);
const minutes = Math.round((totalTimeHours - hours) * 60);
```

**Example:**
```
Distance = 752.5 km, Speed = 70 km/h
Time = 752.5 / 70 = 10.75 hours = 10h 45m
```

---

### 4. Vehicle Capacity Utilization

Measures whether the vehicle can carry all selected customer demands.

```
Capacity Ratio = Total Demand / Vehicle Capacity
Capacity Utilization = min(1.0, Capacity Ratio)

Exceeds Capacity = (Capacity Ratio > 1.0)
```

**Visual indicators:**
- 🟢 Green (≥80%): Good utilization
- 🟡 Yellow (<80%): Underutilized
- 🔴 Red (>100%): Capacity exceeded

**Code:**
```javascript
const totalDemand = selectedCustomers.reduce((sum, c) => sum + c.demand, 0);
const capacityRatio = totalDemand / vehicleCapacity;
const exceedsCapacity = capacityRatio > 1;
```

**Example:**
```
Selected: M001 (600) + M002 (350) + M003 (420) = 1,370 units
Vehicle capacity = 1200
Ratio = 1370 / 1200 = 1.142 → Red (14.2% over)
```

---

### 5. Logistics Efficiency KPI

The primary performance metric. Compares the player's route cost against an estimated minimum cost.

```
Estimated Minimum Cost = Base Cost + (Total Distance × 0.7 × Cost per km)
Player Cost = Base Cost + (Total Distance × Cost per km)

Efficiency = min(1.0, Estimated Minimum Cost / Player Cost)
```

The 0.7 factor assumes an optimal route would be 30% shorter than the player's current route order (a heuristic approximation of the TSP optimal solution).

**Code:**
```javascript
const estimatedMinimumCost = selectedCustomers.length > 1 
    ? (BASE_COST + (totalRouteDistance * 0.7 * COST_PER_KM))
    : BASE_COST;

const efficiency = playerCost > 0 && selectedCustomers.length > 1 
    ? Math.min(1, estimatedMinimumCost / playerCost) 
    : null;
```

**Efficiency interpretation:**

| Score | Meaning |
|-------|---------|
| 🟢 ≥90% | Excellent route planning |
| 🟡 70–89% | Good, room for improvement |
| 🔴 <70% | Suboptimal route — try reordering |

**Example:**
```
Route distance = 752.5 km
Player Cost = $5,000 + (752.5 × $25) = $23,812.50
Minimum Cost = $5,000 + (752.5 × 0.7 × $25) = $18,168.75
Efficiency = $18,168.75 / $23,812.50 = 0.763 = 76.3%
```

---

## Customer Data

Fixed customer locations with predetermined demands (used only by Logistics module).

| Customer | Demand | X | Y | Description |
|----------|--------|---|---|-------------|
| M001 | 600 units | 10 | 40 | High demand, far west |
| M002 | 350 units | 25 | 65 | Medium demand, southwest |
| M003 | 420 units | 55 | 30 | Medium demand, central north |
| M004 | 280 units | 70 | 55 | Low demand, east-central |
| M005 | 500 units | 85 | 20 | High demand, far east |

**Total demand (all 5):** 2,150 units

---

## Map Visualization

The `TurkeyMap` component renders an interactive SVG:

| Element | Visual | Interaction |
|---------|--------|-------------|
| **Customer markers** | Circles (gray/green/purple) | Click to select/deselect |
| **Route lines** | Purple arrows between customers | Auto-drawn in selection order |
| **Route numbers** | Numbers above markers | Show visit sequence |
| **Roads** | Dashed gray lines | Background context only |
| **Route statistics** | Distance & time display | Updates in real-time |

**Marker colors:**
- ⚫ Gray: Not selected
- 🟢 Green: Selected (not yet in route)
- 🟣 Purple: Selected and in route (numbered)

---

## Vehicle Parameters

| Parameter | Range | Default | Purpose |
|-----------|-------|---------|---------|
| **Capacity** | 600–2,000 units | 1,200 | Constrains how much demand can be served |
| **Speed** | 40–100 km/h | 70 km/h | Affects travel time estimation |

---

## Worked Example

### Scenario: Visit M001, M002, M003

**Step 1: Total demand**
```
600 + 350 + 420 = 1,370 units
```

**Step 2: Route distance**
```
M001→M002: √[(25-10)² + (65-40)²] × 10 = √850 × 10 = 291.5 km
M002→M003: √[(55-25)² + (30-65)²] × 10 = √2125 × 10 = 461.0 km
Total: 752.5 km
```

**Step 3: Transportation cost**
```
$5,000 + (752.5 × $25) = $23,812.50
```

**Step 4: Travel time (at 70 km/h)**
```
752.5 / 70 = 10h 45m
```

**Step 5: Efficiency KPI**
```
Minimum cost = $5,000 + (752.5 × 0.7 × $25) = $18,168.75
Efficiency = $18,168.75 / $23,812.50 = 76.3%
```

---

## Key Concepts

### Vehicle Routing Problem (VRP)
The optimization problem of finding the most efficient set of routes to serve all customers. In this module, it's simplified to a single-vehicle Traveling Salesman Problem (TSP) variant.

- **Objective:** Minimize total transportation cost
- **Constraints:** Vehicle capacity must cover total demand
- **Decision:** Which customers to visit and in what order

### Route Optimization Tips
1. Visit geographically close customers consecutively
2. Avoid long diagonal crossings
3. Plan routes in a clockwise or counterclockwise sweep
4. Check capacity utilization — don't exceed vehicle capacity

---

**Created by**: Label & Co. Supply Chain Simulation Team  
**Module**: Logistics (VRP)
