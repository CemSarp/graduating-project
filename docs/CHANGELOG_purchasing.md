# Recent Updates & Changelog (Multiplayer & Purchasing Overhaul)

## 1. True Multiplayer Round Synchronization
- **Completed Modules Tracking:** The game now accurately tracks which of the 4 roles (Sales, Production, Purchasing, Logistics) have submitted their decisions for the current round.
- **Unified Advance Round:** The `Advance to Next Round` button only appears on the Home Screen once *all 4 roles* have successfully submitted their plans. Individual modules no longer advance the round on their own.
- **UI Progress Indicators:** The Home Screen buttons now disable themselves and turn into green checkmarks (`✅ [Role] Plan Submitted`) once a player finishes their specific module, giving clear feedback on who is still holding up the round.

## 2. Dynamic Material Requirement sync
- **Deterministic Demand Calculation:** Purchasing no longer generates its own random material requirement using a sine wave formula.
- **Synced with Production:** The material requirement for Purchasing now matches `productionMRP`, the explicit next-round goal saved by Production, creating a true interdependent supply chain loop without a hidden demand buffer.

## 3. Supplier Lead Times & Pending Orders
- **Removed RNG Failure:** The frustrating (and unrealistic) supplier "Reliability" percentage (where 15% of orders would randomly fail) has been completely removed.
- **Realistic Lead Times:** Suppliers now have guaranteed delivery times (ranging from 1 to 3 rounds). Cheaper suppliers typically take longer, requiring the Purchasing role to plan their inventory 2 or 3 rounds in advance rather than buying last-minute.
- **Pending Orders System:** Orders are now placed into a `pendingOrders` queue and automatically arrive in the warehouse at the start of their designated arrival round.
- **Updated Supplier Data:** The 4 base suppliers have been rebalanced to emphasize the trade-off between price and delivery speed. 

## 4. Holding Costs & Inventory Limits
- **Holding Costs:** Storing boxes and labels now incurs a holding cost applied *per unit, per round* at the end of every round.
- **Warehouse Capacity Limits:** The warehouse has a strict maximum capacity (starting at 2,000 units). 
- **Overflow Penalty:** Any inventory exceeding the warehouse capacity at the end of the round incurs a harsh `₺5 per unit` overflow penalty on top of regular holding costs.

## 5. Persistent Warehouse Construction
- **Warehouse Investment System:** Players can permanently expand their capacity and reduce their holding cost rates by building warehouse upgrades.
- **Construction Wait Times:**
  - **Normal Upgrade (₺2,500):** +25% Capacity, -10% Holding Cost (Takes **3 rounds** to build).
  - **Large Upgrade (₺6,000):** +50% Capacity, -20% Holding Cost (Takes **5 turns** to build).
- **Active Construction Tracking:** The UI dynamically shows "🚧 Construction in Progress" and counts down the remaining rounds until the expansion is ready. Only one upgrade can be built at a time.
