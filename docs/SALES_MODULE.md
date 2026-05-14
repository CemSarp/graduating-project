# 📊 Sales Module — Formulas & Logic

## Overview

The **Sales Module** puts the student in the role of **Demand Forecaster**. Each turn, the player analyzes historical demand data, selects a forecasting method, enters a demand prediction, and makes strategic business decisions for the **next** turn. The current turn is resolved using the forecast and strategy that were already locked in before the turn began.

**Source files:** `js/sales/SalesScreen.js`, `js/sales/SalesResultsScreen.js`, `js/shared/helpers.js`

---

## Turn Flow

```
HomeScreen → SalesScreen → SalesResultsScreen → HomeScreen
```

1. **View Data** — Historical demand (last 3 turns), market info, demand trend chart
2. **Choose Forecast Method** — Moving Average or Exponential Smoothing
3. **Enter Forecast** — Input demand prediction for Turn T+1
4. **Make Strategic Decisions** — Select the strategy that becomes active on Turn T+1
5. **Submit** — Save `nextDemandForecast` and `nextStrategicChoices`
6. **Round Summary** — Accuracy is measured against the active current-turn forecast

---

## Formulas

### 1. Moving Average Forecast

Takes the average of the last 3 periods of actual demand.

```
F_(t+1) = average of the latest demand history
```

**Code:**
```javascript
function calculateMovingAverage(demandHistory) {
    const recentDemands = demandHistory.slice(-3).map(d => d.demand);
    const sum = recentDemands.reduce((a, b) => a + b, 0);
    return Math.round(sum / recentDemands.length);
}
```

**Example:**
```
Demand history: [1500, 1650, 1800]
MA forecast = (1500 + 1650 + 1800) / 3 = 1650
```

---

### 2. Exponential Smoothing Forecast

Applies weighted smoothing where recent data is weighted more heavily.

```
F_t = α × D_(t-1) + (1 - α) × F_(t-1)

Where:
  α = 0.3 (smoothing constant)
  D = actual demand
  F = forecast
```

**Code:**
```javascript
function calculateExponentialSmoothing(demandHistory, alpha = 0.3) {
    let forecast = demandHistory[0].demand;
    for (let i = 1; i < demandHistory.length; i++) {
        forecast = alpha * demandHistory[i].demand + (1 - alpha) * forecast;
    }
    return Math.round(forecast);
}
```

**Example:**
```
History: [1500, 1650, 1800], α = 0.3
Step 1: F₁ = 1500 (initial)
Step 2: F₂ = 0.3 × 1650 + 0.7 × 1500 = 495 + 1050 = 1545
Step 3: F₃ = 0.3 × 1800 + 0.7 × 1545 = 540 + 1081.5 = 1622
```

---

### 3. Actual Demand Generation

At round resolution, actual demand is generated from the market trend and the **current** active strategy. The forecast submitted this turn is not scored until it becomes active on the next turn.

```
D_actual = F × (1 + Random × VariabilityRange)

Where:
  F = player's forecast
  Random = uniform random between -1 and +1
  VariabilityRange = 0.15 (±15%)
```

**Code:**
```javascript
function generateActualDemand(forecast, variability = 0.15) {
    const randomFactor = 1 + (Math.random() * 2 - 1) * variability;
    return Math.round(forecast * randomFactor);
}
```

**Example:**
```
Forecast = 1800, variability = 0.15
Random factor range: 0.85 to 1.15
Actual demand range: 1530 to 2070
```

---

### 4. Forecast Accuracy KPI

Measures how close the forecast was to actual demand. This is the primary KPI for the Sales module.

```
Accuracy = 1 - |D_actual - D_forecast| / D_actual

Result is clamped: max(0, Accuracy)
```

**Code:**
```javascript
function calculateForecastAccuracy(forecast, actualDemand) {
    const error = Math.abs(actualDemand - forecast);
    const accuracy = 1 - (error / actualDemand);
    return Math.max(0, accuracy);
}
```

**Example:**
```
Forecast = 1800, Actual = 1700
Error = |1700 - 1800| = 100
Accuracy = 1 - (100 / 1700) = 1 - 0.0588 = 0.9412 = 94.12%
```

---

### 5. Revenue Calculation

Revenue depends on actual demand and the pricing strategy selected.

```
Unit Price = Base Price × Price Multiplier
Revenue = D_actual × Unit Price

Where:
  Base Price = ₺25
  Price Multiplier depends on pricing strategy
```

**Pricing Strategy Options:**

| Strategy | Price Multiplier | Demand Impact | Effect |
|----------|-----------------|---------------|--------|
| Discount (-10%) | 0.90 | +8% demand | More volume, less per unit |
| Standard | 1.00 | 0% | No change |
| Premium (+15%) | 1.15 | -5% demand | Less volume, more per unit |

**Example:**
```
Actual demand = 1700, Strategy = Premium
Unit Price = 25 × 1.15 = ₺28.75
Revenue = 1700 × 28.75 = ₺48,875
```

---

### 6. Strategic Decision Costs

The player makes 4 strategic decisions, each with a cost. The total strategic cost is subtracted from profit.

```
Total Strategic Cost = Σ (cost of each selected option)
```

**Strategic Decision Options:**

| Category | Option | Cost | Effect |
|----------|--------|------|--------|
| **Marketing** | No Investment | ₺0 | No demand change |
| | Basic Campaign | ₺5,000 | +5% demand boost |
| | Premium Campaign | ₺15,000 | +12% demand boost |
| **Pricing** | Discount (-10%) | ₺0 | +8% demand, -10% price |
| | Standard | ₺0 | No change |
| | Premium (+15%) | ₺0 | -5% demand, +15% price |
| **Logistics Incentive** | No Incentive | ₺0 | No change |
| | Performance Bonus | ₺3,000 | +10% logistics efficiency (display) |
| **Quality Investment** | No Investment | ₺0 | Normal scrap rate |
| | Quality Audit | ₺2,000 | -2% production scrap (display) |

---

## Initial Configuration

```javascript
SALES_CONFIG = {
    initialDemandHistory: [
        { turn: -2, demand: 1500 },
        { turn: -1, demand: 1650 },
        { turn:  0, demand: 1800 }
    ],
    demandVariability: 0.15,  // ±15% randomness
    smoothingAlpha: 0.3,      // Exponential smoothing constant
    basePrice: 25,            // ₺25 per unit
    marketGrowthRate: 0.05    // 5% market growth per turn
}
```

---

## State Tracked

| Field | Description |
|-------|-------------|
| `demandHistory` | Array of past demand values (last 3 turns used) |
| `forecastHistory` | Array of all forecasts with accuracy and revenue |
| `currentForecast` | Active forecast for the current turn |
| `pendingForecast` | Forecast submitted for the next turn |
| `currentDemandForecast` | Top-level current demand target used by Production/Logistics |
| `nextDemandForecast` | Top-level next-turn forecast waiting for round advance |
| `actualDemand` | Generated actual demand for the turn |
| `forecastAccuracy` | KPI: 0–1 accuracy value |
| `strategicDecisions` | Active strategy for the current turn |
| `pendingStrategicDecisions` | Strategy submitted for the next turn |
| `revenue` | Revenue for the current turn |
| `totalRevenue` | Cumulative revenue across all turns |

---

**Created by**: Label & Co. Supply Chain Simulation Team  
**Module**: Sales Forecasting
