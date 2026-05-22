# Label & Co. — Game Logic, Mechanics & Learning Objectives Report

---

## 1. GAME OVERVIEW

**Label & Co.** is an educational supply chain simulation game designed for Industrial Engineering students. It simulates a label/packaging manufacturing company where students manage the full supply chain — from demand forecasting and supplier procurement to production planning and delivery logistics.

**Core premise:** Students work in groups of 4, each taking one operational role in a company. They play 20 rounds of decision-making under uncertainty, time pressure, and interdependence. The group whose company accumulates the most money (net worth) at the end wins.

**Educational goal:** Teach supply chain management concepts through experiential learning — students don't just learn formulas, they feel the consequences of poor forecasting, bad supplier choices, capacity shortfalls, and inefficient routing in real time.

---

## 2. GAME SETUP

### Group Formation

- Students in the class form **groups of 4**
- Each group represents **one company** (Label & Co.)
- Each student picks **one role**:
  1. **Sales Manager**
  2. **Production Manager**
  3. **Purchasing Manager**
  4. **Logistics Manager**

### Device Setup

- Each player opens the game on **their own device** (laptop/tablet/phone)
- Each player sees **only their role's screen and decisions**
- Players must **communicate verbally** within their group to coordinate decisions (this is a core design element — mimicking real cross-departmental communication)

### Round Structure

- The game runs for **20 rounds**
- Each round has a **time limit** (set by the instructor)
- Within each round, all 4 players must submit their decisions
- The round advances only when all 4 roles have submitted
- Players are encouraged to discuss strategy before submitting

---

## 3. THE 4 ROLES — DETAILED BREAKDOWN

---

### 3.1 SALES MANAGER

**What they do:** Forecast customer demand and set pricing/marketing strategy.

**Decisions per round:**

1. **Choose a forecasting method:**
   - Moving Average (3-period)
   - Exponential Smoothing (alpha = 0.3)
2. **Enter a demand forecast** (number of units they expect to sell)
3. **Make 4 strategic decisions:**
   - Marketing investment (none / basic ₺5,000 / premium ₺15,000)
   - Pricing strategy (discount -10% / standard / premium +15%)
   - Logistics performance incentive (none / bonus ₺3,000)
   - Quality control investment (none / audit ₺2,000)

**What happens after submission:**

- The submitted forecast becomes the **next-round** locked forecast and planning target
- The submitted strategy becomes active next round and affects demand multiplier, pricing, bonuses, and strategic cost
- At round resolution, actual demand is generated from market trend, +0.5% growth, active strategy, and random variability
- **Forecast accuracy** is calculated against the forecast that was already active for the current round
- Revenue = units sold x unit price (₺59 x pricing multiplier)
- Strategic costs are deducted from revenue

**Key KPI:** Forecast Accuracy (%)

- 95%+ = Excellent
- 85-94% = Good
- Below 85% = Needs improvement

**How it affects other roles:**

- The submitted forecast becomes the next-round demand target that Production uses to set its next production goal
- Marketing/pricing decisions influence how much demand the company faces
- Strategic spending on quality/logistics signals desired support to other roles

**Mathematical methods:**

- **3-Period Moving Average:** F(t) = [D(t-1) + D(t-2) + D(t-3)] / 3
- **Exponential Smoothing:** F(t) = 0.3 x D(t-1) + 0.7 x F(t-1)
- **Forecast Error:** |Actual - Forecast| / Actual

---

### 3.2 PRODUCTION MANAGER

**What they do:** Plan how many units to manufacture and manage factory capacity.

**Decisions per round:**

1. **Set MPS (Master Production Schedule)** — how many units to produce (limited by capacity)
2. **Choose capacity investment:**
   - None (₺0)
   - Small: +100 units capacity (₺5,000)
   - Medium: +250 units capacity (₺10,000)
   - Large: +500 units capacity (₺18,000)
3. **View MRP output** — material requirements are auto-calculated

**What happens after submission:**

- MRP calculates raw material needs: boxes needed = MPS - box inventory, labels needed = MPS - label inventory
- **Crisis check:** 20% chance per round of a production crisis occurring
- Normal scrap rate: 2% of production is defective
- Actual production = MPS - scrap
- Production costs are calculated (materials + conversion + investment)

**Crisis scenarios (20% chance per round):**

| Crisis | Effect |
|--------|--------|
| Label Printing Failure | Production cost increased by 50% |
| Software Crash | Scrap rate jumps to 10% |
| Double Machine Failure | ALL production cancelled (total loss) |
| Box Folding Failure | Scrap rate jumps to 20% |

**Key KPI:** Production Efficiency = Capacity Utilization - Scrap Rate

- Capacity Utilization = Actual Production / Capacity
- Scrap Rate = Defective Units / MPS

**How it affects other roles:**

- Receives demand target FROM Sales Manager (what to produce)
- Receives raw materials FROM Purchasing Manager (boxes & labels)
- Sends finished products TO Logistics Manager (for delivery)
- Capacity investment decisions affect long-term production potential

**Mathematical methods:**

- **MPS (Master Production Schedule):** Determines planned production quantity per period
- **MRP (Material Requirements Planning):** Net requirement = Gross requirement - On-hand inventory
- **Capacity Planning:** Cumulative capacity = Base (1,000) + sum of all investments
- **Scrap/Yield Analysis:** Actual output = Planned - (Planned x Scrap Rate)

---

### 3.3 PURCHASING MANAGER

**What they do:** Select suppliers, order raw materials (boxes and labels), manage a procurement budget.

**Decisions per round:**

1. **Choose a supplier for boxes** (from 4 suppliers)
2. **Set box order quantity**
3. **Choose a supplier for labels** (can be different from boxes)
4. **Set label order quantity**
5. All decisions must fit within a **₺10,000 budget per round** (resets each round)

**The 4 suppliers:**

| Supplier | Box Price | Label Price | Lead Time | Quality | Reliability |
|----------|-----------|-------------|-----------|---------|-------------|
| Alpha Supplies | ₺10 | ₺5.00 | 1 round | 98% | 95% |
| Beta Materials | ₺9 | ₺4.50 | 2 rounds | 95% | 90% |
| Gamma Corp | ₺12 | ₺6.00 | 1 round | 99% | 99% |
| Delta Traders | ₺8 | ₺4.00 | 3 rounds | 90% | 85% |

**Key mechanic — Same-Supplier Discount:**
If both boxes AND labels are ordered from the **same supplier**, the total cost is reduced by **10%**. This creates a strategic tension: cheaper individual prices from different suppliers vs. the 10% bundling discount.

**What happens after submission:**

- Cost calculated: (quantity x unit price) + ₺100 ordering cost per material
- **Reliability check:** Each supplier has a % chance of full delivery. If delivery fails, only 70-90% of the order arrives
- **Crisis check:** 10% chance per round of a purchasing crisis

**Crisis scenarios (10% chance per round):**

| Crisis | Effect |
|--------|--------|
| Supplier Strike | All material prices increased by 50% |
| Logistics Delay | Extra ₺100 expedited shipping cost |
| Quality Control Failure | 20% of received materials rejected |

**How it affects other roles:**

- Supplies raw materials TO Production Manager
- Must anticipate Production's needs (MRP output)
- Budget constraints force trade-offs that the group must discuss

**Mathematical methods:**

- **EOQ (Economic Order Quantity):** EOQ = sqrt(2 x Demand x Ordering Cost / Holding Cost) = sqrt(100 x Demand). This is shown as a reference/suggestion — players can order any quantity
- **Supplier Evaluation:** Multi-criteria decision making (price vs. quality vs. reliability vs. lead time)
- **Total Cost of Ownership:** Cheapest supplier isn't always best when reliability and quality are factored in
- **Inventory Management:** Ending inventory = Starting + Received - Consumed. Shortages = max(0, Required - Available)

---

### 3.4 LOGISTICS MANAGER

**What they do:** Plan delivery routes to customers on an interactive map of Turkey, optimizing for distance and cost.

**Decisions per round:**

1. **Select which customers to serve** (click on map markers)
2. **Set vehicle capacity** (600 - 2,000 units, default 1,200)
3. **Set vehicle speed** (40 - 100 km/h, default 70)
4. **Plan the route sequence** — the order customers are visited matters

**The 5 customer locations (fixed on Turkey map):**

| Customer | Demand | Location |
|----------|--------|----------|
| M001 | 600 units | Western Turkey |
| M002 | 350 units | Northwestern Turkey |
| M003 | 420 units | Central Turkey |
| M004 | 280 units | East-Central Turkey |
| M005 | 500 units | Eastern Turkey |
| **Total** | **2,150 units** | |

**What happens after submission:**

- Route distance calculated using Euclidean distance between sequential customers
- Transportation cost = ₺5,000 (base) + total distance in km x ₺25/km
- Efficiency KPI compares player's route cost to an estimated optimal route (30% shorter heuristic)
- Capacity utilization = total customer demand / vehicle capacity

**Key KPI:** Logistics Efficiency (%)

- 90%+ = Excellent route
- 70-89% = Good, room for improvement
- Below 70% = Suboptimal

**How it affects other roles:**

- Receives finished products FROM Production (determines what can be delivered)
- Route efficiency affects delivery costs, impacting company profitability
- Vehicle capacity decisions must match production output

**Mathematical methods:**

- **VRP (Vehicle Routing Problem):** Simplified single-vehicle variant — a classic IE optimization problem
- **TSP (Traveling Salesman Problem):** Finding the shortest route visiting all selected customers
- **Euclidean Distance:** d = sqrt((x2-x1)^2 + (y2-y1)^2) x 10 km/unit
- **Capacity Planning:** Matching vehicle capacity to total delivery demand
- **Cost Optimization:** Minimizing base cost + variable (distance-based) cost

---

## 4. HOW THE ROLES CONNECT — SUPPLY CHAIN FLOW

```
    SALES MANAGER                    PURCHASING MANAGER
    (Demand Forecasting)             (Supplier Selection & Ordering)
         |                                    |
         | actual demand                      | raw materials
         | (production target)                | (boxes + labels)
         v                                    v
    PRODUCTION MANAGER <--------------------------+
    (MPS/MRP Planning, Capacity)
         |
         | finished products
         v
    LOGISTICS MANAGER
    (Route Planning & Delivery)
```

**Why communication matters:**

- Sales forecasts 1,800 units -> Production needs to plan MPS for ~1,800 -> Production needs ~1,800 boxes and labels -> Purchasing must order accordingly -> Logistics must have vehicle capacity for ~1,800 units
- If ANY role is misaligned, the chain breaks: over-ordering wastes budget, under-producing means lost sales, wrong vehicle capacity means failed deliveries
- The time limit forces quick but coordinated decisions — just like real operations

**Classroom fairness:** Classroom sessions use a shared deterministic demand seed based on the class code and round. This keeps random market noise and active city distribution comparable across teams, so net worth ranking rewards decisions rather than lucky demand rolls.

---

## 5. FINANCIAL SYSTEM

### 5.1 Primary Money — Company Net Worth (Determines Winner)

**Revenue (earned by Sales):**

```
Revenue per round = Units Sold x Unit Price
Unit Price = ₺59 x Pricing Multiplier
```

**Costs (incurred across all roles):**

| Cost Category | Role | Formula |
|---------------|------|---------|
| Strategic costs | Sales | Sum of marketing + logistics incentive + quality investment (₺0 to ₺20,000/round) |
| Material costs | Production | (Boxes needed x ₺20) + (Labels needed x ₺5) |
| Conversion costs | Production | Actual production x ₺15 x crisis multiplier |
| Capacity investment | Production | ₺0 / ₺5,000 / ₺10,000 / ₺18,000 |
| Procurement costs | Purchasing | Order quantities x supplier prices + ₺100 ordering cost +/- discounts +/- crises |
| Transportation costs | Logistics | ₺5,000 base + distance(km) x ₺25 |

**Net Worth = Cumulative Revenue - Cumulative Total Costs**

**Winning condition:** After 20 rounds, the group with the highest net worth wins.

---

### 5.2 Second Money — Strategic Investment Voting System

**Concept:** Every 4 rounds (after rounds 4, 8, 12, 16), the group receives a **strategic investment budget** — a separate pool of money that can ONLY be spent on one of 4 special upgrades. Each upgrade primarily benefits one role. The group must **vote/discuss** and choose ONE option together.

**Investment Budget:** ₺25,000 granted every 4 rounds (can only be spent on one option — use it or lose it)

**The 4 Investment Options:**

| Option | Cost | Benefits | Primary Beneficiary |
|--------|------|----------|-------------------|
| **Market Research Package** | ₺25,000 | Reduces demand variability from +/-15% by 5 percentage points for the next 4 rounds, with a hard floor of +/-5%. Gives Sales more stable market outcomes. | Sales Manager |
| **Factory Modernization** | ₺25,000 | Reduces base scrap rate from 2% to 0.5% AND reduces crisis probability from 20% to 10% for the next 4 rounds. | Production Manager |
| **Supplier Partnership Program** | ₺25,000 | All supplier reliability increases by 10% (capped at 99%) AND purchasing budget increases to ₺15,000/round for the next 4 rounds. | Purchasing Manager |
| **Fleet Upgrade** | ₺25,000 | Base transportation cost drops from ₺5,000 to ₺2,500 AND cost per km drops from ₺25 to ₺15 for the next 4 rounds. | Logistics Manager |

**How voting works:**

1. After rounds 4, 8, 12, 16 — a special "Investment Round" screen appears
2. All 4 players see the 4 options with descriptions
3. Each player votes for their preferred option
4. The option with the most votes wins (ties broken randomly or by a designated team leader)
5. The chosen upgrade applies for the next 4 rounds, then expires

**Why this creates interesting dynamics:**

- Each player naturally wants the upgrade for THEIR role
- But the group wins or loses TOGETHER — so they must think about what helps the COMPANY most
- A team with high scrap rates should pick Factory Modernization even if the Sales player wants Market Research
- This teaches **cross-functional decision making** and **resource allocation under constraints**
- Mirrors real corporate budget allocation meetings where departments compete for investment dollars

**Investment timeline across 20 rounds:**

```
Rounds 1-4:    Normal play
Round 4 end:   Investment Vote #1 -> chosen upgrade active rounds 5-8
Rounds 5-8:    Play with upgrade #1 active
Round 8 end:   Investment Vote #2 -> chosen upgrade active rounds 9-12
Rounds 9-12:   Play with upgrade #2 active
Round 12 end:  Investment Vote #3 -> chosen upgrade active rounds 13-16
Rounds 13-16:  Play with upgrade #3 active
Round 16 end:  Investment Vote #4 -> chosen upgrade active rounds 17-20
Rounds 17-20:  Play with upgrade #4 active -> GAME ENDS
```

---

## 6. CRISIS SYSTEM — RANDOMNESS & RISK MANAGEMENT

Crises introduce real-world uncertainty. Players cannot prevent them but can prepare by maintaining buffer inventory, choosing reliable suppliers, or investing in capacity.

### Production Crises (20% chance per round)

| Crisis | Effect | IE Lesson |
|--------|--------|-----------|
| Label Printing Failure | Cost +50% | Equipment maintenance & contingency planning |
| Software Crash | 10% scrap rate | IT systems dependency in manufacturing |
| Double Machine Failure | Production cancelled entirely | Catastrophic failure & business continuity |
| Box Folding Failure | 20% scrap rate | Quality control & process monitoring |

### Purchasing Crises (10% chance per round)

| Crisis | Effect | IE Lesson |
|--------|--------|-----------|
| Supplier Strike | Prices +50% | Supply chain risk & supplier diversification |
| Logistics Delay | +₺100 expedited shipping | Lead time variability & safety stock |
| Quality Failure | 20% of materials rejected | Incoming quality inspection |

---

## 7. INDUSTRIAL ENGINEERING LEARNING OBJECTIVES

### 7.1 Demand Forecasting (Sales Role)

- **Moving Average method** — understanding smoothing of noisy demand data
- **Exponential Smoothing** — understanding recency weighting (alpha parameter)
- **Forecast error measurement** — MAPE-style accuracy metrics
- **Demand uncertainty** — experiencing the gap between forecast and reality
- **Pricing elasticity** — trade-off between price and volume

### 7.2 Production & Operations Planning (Production Role)

- **MPS (Master Production Schedule)** — translating demand into production plans
- **MRP (Material Requirements Planning)** — calculating raw material needs from production plans
- **Capacity planning** — investment decisions for long-term capability
- **Scrap/yield management** — dealing with defective output
- **Production cost analysis** — material, conversion, and overhead costs
- **Risk management** — responding to equipment failures and crises

### 7.3 Procurement & Supply Chain Management (Purchasing Role)

- **EOQ (Economic Order Quantity)** — optimal batch sizing under ordering and holding costs
- **Supplier evaluation & selection** — multi-criteria decision making (cost, quality, reliability, lead time)
- **Total Cost of Ownership** — cheapest supplier is not always the best supplier
- **Budget constraint optimization** — maximizing material procurement within fixed budget
- **Supply risk management** — reliability failures, crises, quality rejections
- **Volume discounts** — same-supplier bundling incentive (10% discount)

### 7.4 Logistics & Distribution (Logistics Role)

- **Vehicle Routing Problem (VRP)** — classic combinatorial optimization
- **Traveling Salesman Problem (TSP)** — route sequencing minimization
- **Fleet capacity planning** — matching vehicle size to delivery demand
- **Transportation cost modeling** — fixed + variable cost structures
- **Network optimization** — geographic distribution and route efficiency

### 7.5 Cross-Cutting IE Competencies (All Roles)

- **Supply chain integration** — understanding how upstream/downstream decisions propagate
- **Communication & coordination** — cross-functional teamwork under time pressure
- **Decision making under uncertainty** — crises, demand randomness, supplier reliability
- **Resource allocation** — strategic investment voting (second money system)
- **Systems thinking** — individual optimization vs. system-wide optimization
- **Cost-benefit analysis** — every decision has financial consequences
- **Bullwhip effect awareness** — small demand changes amplify through the supply chain

---

## 8. TECHNICAL FORMULAS SUMMARY

### Forecasting

```
Moving Average:        F(t) = [D(t-1) + D(t-2) + D(t-3)] / 3
Exponential Smoothing: F(t) = 0.3 * D(t-1) + 0.7 * F(t-1)
Actual Demand:         D = F * (1 + random * 0.15),  random in [-1, +1]
Forecast Accuracy:     A = 1 - |D_actual - D_forecast| / D_actual
```

### Production

```
MRP (Net Requirement):   Need = max(0, MPS - Current Inventory)
Scrap:                   Defective = MPS * Scrap Rate  (normal 2%, crisis up to 20%)
Actual Production:       Output = MPS - Defective
Capacity Utilization:    CU = Actual Production / Current Capacity
Production Efficiency:   E = Capacity Utilization - Scrap Rate
Production Cost:         C = Material Cost + (Output * 15 * crisis multiplier) + Investment
```

### Purchasing

```
EOQ:                     Q* = sqrt(2 * Demand * 100 / 2) = sqrt(100 * Demand)
Order Cost:              C = (Quantity * Unit Price) + 100
Same-Supplier Discount:  If same supplier for both: Total * 0.90
Reliability Failure:     If random > reliability: receive 70-90% of order
Ending Inventory:        I = max(0, Starting + Received - Required)
Shortage:                S = max(0, Required - Starting - Received)
```

### Logistics

```
Distance:                d(A,B) = sqrt((x2-x1)^2 + (y2-y1)^2) * 10 km
Transport Cost:          C = 5,000 + (Total Distance * 25)
Travel Time:             T = Total Distance / Vehicle Speed
Capacity Utilization:    CU = Total Customer Demand / Vehicle Capacity
Efficiency:              E = Estimated Minimum Cost / Player Cost
```

---

## 9. COMPLETE ROUND-BY-ROUND FLOW

```
ROUND START (time limit begins)
|
+-- All 4 players see their role's screen simultaneously
+-- Players TALK to each other to coordinate
|
+-- SALES MANAGER:
|   1. Reviews demand history (last 3 periods)
|   2. Picks forecasting method
|   3. Enters demand forecast for NEXT round
|   4. Makes strategic decisions for NEXT round
|   5. Submits -> next forecast/strategy are saved
|   * Current round still uses the forecast locked before the round began
|
+-- PRODUCTION MANAGER:
|   1. Executes the saved production goal for the current round
|   2. Checks current inventory (boxes, labels, finished products)
|   3. Sets MPS quantity for NEXT round (limited by capacity)
|   4. Reviews next-round MRP output (material needs calculated automatically)
|   5. Chooses capacity investment level
|   6. Submits -> crisis check applies to current saved goal, next goal is saved
|   * Tells Purchasing: "I need X boxes and Y labels for the saved next-round goal"
|
+-- PURCHASING MANAGER:
|   1. Sees Production's saved material target and current inventory
|   2. Reviews EOQ suggestion
|   3. Selects supplier + quantity for boxes
|   4. Selects supplier + quantity for labels
|   5. Checks target-round coverage, cost, warehouse capacity, and lead time
|   6. Submits -> crisis check (10%) -> orders enter pending pipeline
|
+-- LOGISTICS MANAGER:
|   1. Sees customer locations on Turkey map
|   2. Selects which current-round customers to serve
|   3. Plans route sequence (click order matters)
|   4. Adjusts vehicle capacity and speed
|   5. Submits -> route distance and cost calculated
|   6. Sees results: efficiency, cost, travel time
|
+-- ALL 4 SUBMITTED -> Round advances
|
+-- [Every 4 rounds]: INVESTMENT VOTE
|   All 4 players see 4 upgrade options
|   Each votes -> winning option active for next 4 rounds
|
NEXT ROUND STARTS
```

---

## 10. INFORMATION SIDEBAR — COMPANY DATA PANELS

Every role's screen includes a collapsible sidebar on the left side. It contains 8 icon-based panels that give players access to real-time company data. All 8 panels are visible to every role — transparency is a design choice so players can self-serve information without always needing to ask teammates.

### Sidebar Layout

The sidebar appears as a vertical strip of icons. Clicking an icon opens a slide-out panel with the relevant data. Only one panel is open at a time.

### The 8 Information Panels

**1. Company Overview (Building icon)**

- Current net worth (cumulative revenue minus cumulative costs)
- Revenue vs. costs bar chart per round
- Profit or loss for the current round
- Net worth trend line across all played turns

**2. Inventory Monitor (Warehouse/Box icon)**

- Current raw material levels: boxes and labels (numeric + simple bar visual)
- Current finished products count
- Shortage alerts: if any material is below the upcoming MRP requirement, show a red warning
- Round-over-round inventory change (went up or down since last round)

**3. Demand Intelligence (Line Chart icon)**

- Historical demand table: last 3-5 rounds of forecast vs. actual demand
- Forecast accuracy percentage per round
- Visual trend: is demand generally rising, falling, or flat?
- Current round's actual demand (after Sales submits)

**4. Production Status (Factory/Gear icon)**

- Current production capacity (base + all cumulative investments)
- Last round's actual output vs. planned MPS
- Scrap rate history (per round)
- Capacity utilization percentage per round
- List of capacity investments made (which rounds, how much)

**5. Supply Pipeline (Truck icon)**

- Pending orders: what was ordered, from which supplier, expected delivery round (based on lead time)
- What arrived this round: quantities actually received (after reliability check)
- Supplier usage history: which suppliers were used each round
- Any delivery failures flagged (partial deliveries due to reliability)

**6. Delivery Performance (Map Pin icon)**

- Last route summary: customers served, total distance, cost
- Transport cost per round trend
- Customers served count per round
- Delivery efficiency percentage per round

**7. Crisis Log (Warning/Shield icon)**

- Chronological list of every crisis that occurred
- For each: round number, crisis name, type (production or purchasing), and financial impact
- Total cumulative crisis cost
- Turns since last crisis

**8. Investment Status (Star/Diamond icon)**

- Currently active strategic investment (name + description), or "None active"
- Turns remaining on current investment
- Next investment vote round number
- History of all past investment votes: what was chosen each time

### Sidebar Behavior

- Sidebar is collapsed by default (shows only icons, approximately 48px wide)
- Clicking an icon slides out the data panel (approximately 320px wide)
- Clicking the same icon again or clicking elsewhere collapses it
- Data refreshes automatically after each round submission
- On mobile/small screens, sidebar overlays the main content as a drawer

---

## 11. WHY THE GAME WORKS AS A LEARNING TOOL

1. **Experiential learning** — Students don't just read about EOQ or MRP; they USE them and see consequences
2. **Time pressure** — Forces quick decision-making, mimicking real operational environments
3. **Interdependence** — No role can succeed alone; teaches supply chain as a SYSTEM
4. **Uncertainty** — Crises and demand variability teach risk management naturally
5. **Competition** — Groups competing for highest net worth creates motivation and engagement
6. **Communication** — Verbal coordination requirement teaches cross-functional collaboration
7. **Trade-offs** — Every decision has costs and benefits (cheap supplier = unreliable, high capacity = expensive)
8. **Strategic thinking** — Investment voting teaches resource allocation and negotiation
9. **Progressive complexity** — Early rounds are learning; later rounds compound past decisions
10. **Real IE tools** — Moving Average, Exponential Smoothing, MPS, MRP, EOQ, VRP are all standard IE curriculum topics applied in realistic context
