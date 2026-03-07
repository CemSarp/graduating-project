# 🛒 Purchasing Module — Formulas & Logic

## Overview

The **Purchasing Module** puts the student in the role of **Procurement Manager**. Each turn, the player orders raw materials (boxes and labels) from suppliers, manages a budget, and balances cost against reliability. After submission, supplier reliability and potential crises affect the actual received quantity.

**Source files:** `js/purchasing/PurchasingScreen.js`, `js/purchasing/PurchasingResultsScreen.js`

---

## Turn Flow

```
HomeScreen → PurchasingScreen → PurchasingResultsScreen → HomeScreen
```

1. **View System Data** — Material requirement for the turn, EOQ reference, current inventory
2. **Select Suppliers** — Choose supplier for boxes and labels (may differ)
3. **Enter Quantities** — Specify order quantity for each material
4. **Review Costs** — Auto-calculated cost preview with same-supplier discount
5. **Submit** — Crisis check (10%), reliability check, inventory updated
6. **View Results** — Order summary, shortages, financial breakdown

---

## Formulas

### 1. Dynamic Material Requirement

Material need changes each turn using a deterministic pseudo-random formula (seeded by turn number so every player gets the same requirement per turn).

```
Requirement(turn) = Base + Variance × PseudoRandom(turn)

Where:
  Base = 700 units
  Variance = 1300 (range: 700–2000)
  PseudoRandom(turn) = sin(turn × 999) × 0.5 + 0.5  (mapped to 0–1)
```

**Code:**
```javascript
getMaterialRequirement: (turn) => {
    const base = 700;
    const variance = 1300;
    const randomFactor = Math.sin(turn * 999) * 0.5 + 0.5;
    return Math.floor(base + (variance * randomFactor));
}
```

**Turn-by-turn requirements:**

| Turn | sin(turn × 999) | Factor (0–1) | Requirement |
|------|-----------------|--------------|-------------|
| 1 | sin(999) | varies | 700–2000 |
| 2 | sin(1998) | varies | 700–2000 |
| ... | ... | ... | ... |

---

### 2. Economic Order Quantity (EOQ)

A reference value shown to help the player decide order quantities. Not enforced — purely informational.

```
EOQ = √((2 × Demand × Ordering Cost) / Holding Cost)

Where:
  Demand = material requirement for the turn
  Ordering Cost = ₺100 (fixed per order)
  Holding Cost = ₺2 per unit per turn
```

**Code:**
```javascript
calculateEOQ: (demand) => {
    return Math.round(Math.sqrt((2 * demand * 100) / 2));
}
```

**Example:**
```
Demand = 1200
EOQ = √((2 × 1200 × 100) / 2) = √120,000 = 346 units
```

---

### 3. Order Cost Calculation

Each material order has a unit cost (from the supplier) plus a fixed ordering cost.

```
Order Cost = (Quantity × Unit Price) + Ordering Cost

Where:
  Ordering Cost = ₺100 (per material ordered)
```

**Total cost before discount:**
```
Raw Total = Box Order Cost + Label Order Cost
```

**Same-supplier discount:**
```
If both materials ordered from the SAME supplier AND both quantities > 0:
  Discount = Raw Total × 10%
  Final Cost = Raw Total - Discount
Else:
  Final Cost = Raw Total
```

**Code:**
```javascript
const calculateOrderCost = (order, material) => {
    const qty = parseInt(order.quantity) || 0;
    if (qty <= 0) return 0;
    const supplier = getSupplier(order.supplierId);
    if (!supplier) return 0;
    return (qty * supplier.prices[material]) + PURCHASING_CONFIG.orderingCost;
};

// Discount logic
const sameSupplier = boxOrder.supplierId && labelOrder.supplierId 
    && boxOrder.supplierId === labelOrder.supplierId;
const bothOrdered = boxQty > 0 && labelQty > 0;
const discount = (sameSupplier && bothOrdered) ? rawTotalCost * 0.10 : 0;
const finalTotalCost = rawTotalCost - discount;
```

**Example:**
```
Box order: 400 from Alpha (₺10/unit)  → (400 × 10) + 100 = ₺4,100
Label order: 400 from Alpha (₺5/unit) → (400 × 5) + 100  = ₺2,100
Raw Total = ₺6,200
Same supplier discount (10%) = ₺620
Final Cost = ₺5,580
```

---

### 4. Supplier Reliability (Probabilistic Delivery)

After submission, each supplier's reliability determines whether the full order is delivered.

```
For each material order:
  Roll random [0, 1]
  If random < supplier.reliability → Full delivery (100%)
  If random ≥ supplier.reliability → Partial delivery (70-90%)

Partial delivery factor = 0.70 + random × 0.20  (uniform 70%–90%)
Received Quantity = floor(Ordered × Partial Factor)
```

**Code (in `app.js`):**
```javascript
if (orders.boxes.supplier) {
    const isReliable = Math.random() < orders.boxes.supplier.reliability;
    if (!isReliable) {
        const failureFactor = 0.7 + (Math.random() * 0.2);
        effectiveBoxQty = Math.floor(effectiveBoxQty * failureFactor);
    }
}
```

**Example (Alpha Supplies, 95% reliability):**
```
Order: 400 boxes from Alpha (reliability = 0.95)
95% chance: Receive 400 boxes (full delivery)
5% chance:  Receive 280–360 boxes (70–90% of order)
```

---

### 5. Inventory Update

After orders are processed, inventory is updated based on effective received quantity and material requirement.

```
Ending Inventory = max(0, Starting Inventory + Received Quantity - Requirement)
Shortage = max(0, Requirement - (Starting Inventory + Received Quantity))
```

**Code (in `app.js`):**
```javascript
const newBoxes = Math.max(0, 
    gameState.purchasing.inventory.boxes + effectiveBoxQty - requirement);
const boxShortage = Math.max(0, 
    requirement - (gameState.purchasing.inventory.boxes + effectiveBoxQty));
```

**Example:**
```
Starting Boxes = 500, Received = 400, Requirement = 1200
Ending = max(0, 500 + 400 - 1200) = max(0, -300) = 0
Shortage = max(0, 1200 - 900) = 300 boxes short
```

---

## Supplier Data

| Supplier | Box Price | Label Price | Lead Time | Quality | Reliability |
|----------|-----------|-------------|-----------|---------|-------------|
| **Alpha Supplies** | ₺10 | ₺5 | 1 turn | 98% | 95% |
| **Beta Materials** | ₺9 | ₺4.50 | 2 turns | 95% | 90% |
| **Gamma Corp** | ₺12 | ₺6 | 1 turn | 99% | 99% |
| **Delta Traders** | ₺8 | ₺4 | 3 turns | 90% | 85% |

**Trade-off:** Cheapest supplier (Delta, ₺8/box) has lowest reliability (85%). Most reliable (Gamma, 99%) costs most (₺12/box).

---

## Crisis Scenarios

**Probability:** 10% chance per turn (independent of production crises)

| # | Crisis Name | Effect | Game Impact |
|---|-------------|--------|-------------|
| 1 | **Supplier Strike** | +50% material prices | `finalTotalCost × 1.5` |
| 2 | **Logistics Delay** | Expedited shipping required | `finalTotalCost + ₺100` (ordering cost multiplier) |
| 3 | **Quality Control Failure** | 20% of materials rejected | `effectiveQty × 0.8` |

Crisis effects are applied **after** the player submits but **before** reliability checks (except for quantity-reducing crises, which override reliability).

---

## Budget & Reset

```
Budget per turn: ₺10,000
Budget resets each turn after purchasing is complete
If order cost > budget: Order blocked (validation prevents submission)
```

---

## Initial Configuration

```javascript
PURCHASING_CONFIG = {
    orderingCost: 100,     // ₺100 fixed cost per order
    budgetLimit: 10000,    // ₺10,000 per turn
    getMaterialRequirement: (turn) => { ... },  // 700–2000 units
    calculateEOQ: (demand) => { ... }           // Reference only
}
```

**Starting Inventory:**
- Boxes: 500 units
- Labels: 500 units

---

**Created by**: Label & Co. Supply Chain Simulation Team  
**Module**: Purchasing Management
