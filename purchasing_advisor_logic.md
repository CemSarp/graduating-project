# In-Depth Guide: The Purchasing Advisor Logic

The Purchasing Advisor is a sophisticated supply-chain analysis engine built directly into your game. It doesn't just guess numbers; it runs a sequence of academic operations management algorithms (specifically, the Economic Order Quantity model with quantity discounts and planned shortages).

To truly understand how the advisor arrives at its numbers, we must first look at the sequence of operations in a single game round.

---

## 1. The Game Flow & The "Timeline" Problem

Your game operates in a strict sequence across four modules every round:
1.  **Sales:** The player creates a demand forecast (`systemRequirement`).
2.  **Production:** The factory *instantly* produces goods based on the forecast, immediately consuming Raw Materials to output Finished Products.
3.  **Purchasing:** The purchasing manager must now decide what to buy.
4.  **Logistics:** The finished products are shipped to customers, fulfilling the actual market demand. 
5.  *(Round Resolution - Next Turn Begins)*

### Why this timeline matters
Because the Purchasing phase happens *after* Production, the current turn's manufacturing obligations are already finished. The purchasing manager is not buying for today; **they are buying for Tomorrow (Turn N+1).**

When the Purchasing screen opens, the manager is looking at a depleted warehouse. They must evaluate the remaining Raw Materials, the newly minted Finished Products, and the incoming trucks in transit. 

---

## 2. Step-by-Step Advisor Calculation

The function `calculatePurchaseAdvice` executes four distinct steps to generate the optimal order quantity.

### Step A: Understanding "Net Demand" 
Before the algorithm can optimize costs, it must figure out exactly how many raw materials the factory will logically require to survive the next turn.

1.  **Projected Next-Turn Demand:** Since it is buying for next turn, it estimates next turn's sales by looking at the current turn's forecast (`effectiveDemand = demand * 1.0`).
2.  **Surviving Finished Goods:** It looks at your current pile of Finished Goods. Because the Logistics phase hasn't physically sold them yet, it estimates how many will survive this current round's sales:
    `leftoverFinishedGoods = Math.max(0, finishedProducts - demand)`
3.  **Future Manufacturing Need:** If we are carrying over a buffer of finished goods to next turn, the factory doesn't need to produce as much. 
    `nextRoundRawNeed = Math.max(0, effectiveDemand - leftoverFinishedGoods)`
4.  **The Net Requirement (Net Demand):** Finally, we subtract the raw materials we already possess, as well as the materials currently sitting on trucks headed to our warehouse:
    `netDemand = Math.max(0, nextRoundRawNeed - currentStock - pendingArrivals)`

If your `netDemand` is `0`, the advisor goes to sleep and says "Stock covers demand."

### Step B: The Economic Order Quantity (EOQ) Mathematical Balancing Act
If `netDemand` is greater than 0, the advisor must decide *how much* to order. You might think it should just order exactly the `netDemand`, but this is financially inefficient.

The algorithm uses the standard academic **EOQ Formula:**
> $EOQ = \sqrt{ \frac{2 \times \text{Demand} \times \text{Setup Cost}}{\text{Holding Cost}} }$

This formula mathematically attempts to minimize a system's Total Cost by balancing two opposing factors:
*   **The Setup Cost (Ordering Cost - 1000₺):** Every time you place an order, you pay a flat fee. To minimize this, you want to order in massive batches very infrequently.
*   **The Holding Cost:** If you order massive batches, your warehouse fills up, and you pay heavy holding costs (1.5₺ per box per turn). To minimize this, you want to order small amounts very frequently.

### Step C: Evaluating Multi-Tier Discounts
Real-world suppliers muddy the EOQ math by offering discounts for massive orders. 

The algorithm evaluates every individual supplier and their specific discount tiers (e.g., 5% off at 1500 units). For each tier, it determines a `candidateQ` (Candidate Quantity):
1.  Is the theoretical EOQ big enough to unlock the discount naturally? If yes, it sets `candidateQ = EOQ`.
2.  If the EOQ is too small, it forces the batch size up to the `minQuantity` of the discount tier to mathematically test if the bulk unit savings outweigh the massive holding costs.

### Step D: The Stockout Penalty (The Urgency Engine)
This is where the algorithm dynamically accounts for supplier Lead Times without relying on hard filters.

Suppliers take different amounts of time to arrive (Alpha = 1 turn, Beta = 2 turns, Delta = 3 turns). When evaluating a slow supplier, the advisor calculates the expected **Stockout Penalty**:
1.  **Expected Missed Units:** It calculates how many units the factory requires during those missed delivery turns (`turnsMissed * D`).
2.  **The Survival Buffer:** It checks your warehouse to see if the factory will actually halt. It sums your remaining raw materials and the `leftoverFinishedGoods`.
3.  **The Unamortized Penalty Computation:** If the expected missing units exceed the survival buffer, it calculates the exact number of missed sales and multiplies it by the game's `lostSalesPenalty` (e.g., 10₺). This massive penalty is held as a flat financial hit.

### Step E: Standard Cost Per Turn Minimization (The Verdict)
For every `candidateQ` across every discount tier, the advisor tests it using the classic annualized Cost-Per-Turn objective formula:

> **Total Evaluated Cost Per Turn** = 
> (Demand * Unit Price) +
> (Setup Cost * [Demand / Q]) + 
> (Holding Cost * [Q / 2]) + 
> (Unamortized Stockout Penalty)

*Crucially, the massive Stockout Penalty is inserted as a direct hit. It is not amortized or softened by large batch sizes. If an order causes a stockout, its Total Evaluated Cost skyrockets!*

The algorithm simply finds the combination of Supplier and Batch Size ($Q$) that outputs the absolute lowest **Total Evaluated Cost Per Turn**, and passes that recommendation to the player via the Purchasing Screen.

---

## 3. How Player Decisions Affect the Advisor
Because the game modules are deeply interconnected, decisions downstream warp the advisor's algorithmic outcomes.

*   **Sales Forecasts:** If the Sales manager over-forecasts, `demand` skyrockets. The advisor panics, generates a massive `nextRoundRawNeed`, and recommends panic-buying from instantaneous Fast suppliers because the Stockout Penalty threatens to wreck the evaluation matrix.
*   **Production Scrap/Inefficiency:** If the Production manager generates excessive scrap, they consume raw materials without yielding Finished Goods. The `leftoverFinishedGoods` buffer plunges to zero, dissolving the factory's safety net and mathematically barring the Purchasing Advisor from selecting cheap, slow Delta Traders.
*   **Investments in Warehouse:** If a player buys a Warehouse Upgrade, the `Holding Cost` parameter drops. In the EOQ formula divisor, a smaller holding cost results in a drastically larger optimal batch size. The Advisor will instantly begin recommending much larger batch sizes.
