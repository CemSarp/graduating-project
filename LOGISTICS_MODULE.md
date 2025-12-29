# 🚚 Logistics Module - VRP Simulation Documentation

## 📋 What This Module Does

The **Logistics Module** is a Vehicle Routing Problem (VRP) simulation where students play as Logistics Manager. This module focuses on optimizing transportation routes, managing vehicle capacity, and minimizing transportation costs.

---

## 🎯 Module Overview

### Key Features:
- **Interactive Turkey Map** - Visual route planning with customer locations
- **Customer Selection** - Choose which customers to visit
- **Route Distance Calculation** - Automatic calculation of total route distance
- **Transportation Cost Calculation** - Cost based on distance traveled
- **Capacity Management** - Vehicle capacity vs. customer demand
- **Efficiency KPI** - Measures how close your route cost is to optimal
- **Real-time Updates** - All calculations update as you modify the route

### Solo Mode Features:
✅ **Independent operation** - doesn't need other roles to work  
✅ **Fixed customer data** - uses predetermined customer coordinates and demands  
✅ **Interactive map** - click customers to build routes  
✅ **KPI tracking** - Logistics Efficiency Score calculation  
✅ **Cost breakdown** - Distance-based cost calculation  
✅ **Visual feedback** - Route visualization on map

---

## 🗺️ UI Components

### Left Column:
- **📍 Customer Coordinates and Fixed Demands**
  - List of all customers with their coordinates (x, y)
  - Fixed demand for each customer
  - Click to select/deselect customers
  - Shows which customers are selected

- **🚦 Transportation Speed**
  - Range slider: 40-100 km/h
  - Used for travel time calculation
  - Affects estimated delivery time

- **💸 Player Transportation Cost**
  - Automatically calculated from route distance
  - No manual input required
  - Updates in real-time

- **🚛 Vehicle Capacity**
  - Input field: 600-2000 units
  - Capacity utilization bar
  - Warning when capacity is exceeded

### Middle Column:
- **🗺️ Route Preview - Turkey Map**
  - Interactive SVG map of Turkey
  - Customer markers (clickable)
  - Route visualization with arrows
  - Route statistics (distance, time)
  - Route sequence list

### Right Column:
- **📊 Logistics Efficiency Indicator**
  - KPI definition and formula
  - Efficiency score percentage
  - Visual progress bar
  - Cost comparison

- **📦 Total Demand Summary**
  - Total demand for selected customers
  - Large display of total units

- **💰 Distance-Based Cost Calculation**
  - Total route distance
  - Cost formula breakdown
  - Estimated transportation cost
  - Cost components (base + distance)

---

## 🧮 Mathematics & Formulas

### 1. Route Distance Calculation

**Euclidean Distance Formula:**
```
Distance between two points = √[(x₂ - x₁)² + (y₂ - y₁)²] × KM_PER_UNIT

Where:
- (x₁, y₁) = coordinates of first customer
- (x₂, y₂) = coordinates of second customer
- KM_PER_UNIT = 10 (1 coordinate unit = 10 km)
```

**Total Route Distance:**
```
Total Distance = Σ(Distance between consecutive customers in route)

Example:
Route: M001 → M002 → M003
Total = Distance(M001, M002) + Distance(M002, M003)
```

**Code Implementation:**
```javascript
const KM_PER_UNIT = 10;
const calculateDistance = (x1, y1, x2, y2) => {
    const dx = x2 - x1;
    const dy = y2 - y1;
    return Math.sqrt(dx * dx + dy * dy) * KM_PER_UNIT;
};
```

---

### 2. Transportation Cost Calculation

**Cost Formula:**
```
Transportation Cost = Base Cost + (Total Distance × Cost per km)

Where:
- Base Cost = $5,000 (fixed cost for starting the route)
- Cost per km = $25
- Total Distance = sum of all segment distances in route
```

**Example:**
```
If route distance = 245.3 km:
Cost = $5,000 + (245.3 × $25)
Cost = $5,000 + $6,132.50
Cost = $11,132.50
```

**Code Implementation:**
```javascript
const BASE_COST = 5000;
const COST_PER_KM = 25;
const calculatedTransportCost = BASE_COST + (totalRouteDistance * COST_PER_KM);
```

---

### 3. Travel Time Calculation

**Time Formula:**
```
Travel Time (hours) = Total Distance / Vehicle Speed

Time (hours:minutes) = floor(hours) : round((hours - floor(hours)) × 60)
```

**Example:**
```
If distance = 245.3 km and speed = 70 km/h:
Time = 245.3 / 70 = 3.504 hours
Time = 3 hours 30 minutes
```

**Code Implementation:**
```javascript
const totalTimeHours = vehicleSpeed > 0 ? totalDistance / vehicleSpeed : 0;
const hours = Math.floor(totalTimeHours);
const minutes = Math.round((totalTimeHours - hours) * 60);
```

---

### 4. Capacity Utilization

**Capacity Ratio:**
```
Capacity Ratio = Total Demand / Vehicle Capacity

Where:
- Total Demand = sum of demands from all selected customers
- Vehicle Capacity = selected vehicle capacity (600-2000 units)
```

**Capacity Status:**
- **Green** (≥80%): Good utilization
- **Yellow** (<80%): Low utilization
- **Red** (>100%): Capacity exceeded

**Code Implementation:**
```javascript
const capacityRatio = totalDemand / vehicleCapacity;
const capacityUtilization = Math.min(1, capacityRatio);
const exceedsCapacity = capacityRatio > 1;
```

---

### 5. Logistics Efficiency KPI

**Efficiency Formula:**
```
Efficiency = Estimated Minimum Cost / Player Transportation Cost

Where:
- Estimated Minimum Cost = BASE_COST + (Total Distance × 0.7 × COST_PER_KM)
  (Assumes optimal route is 70% of current route distance - heuristic for optimal TSP solution)
- Player Transportation Cost = BASE_COST + (Total Distance × COST_PER_KM)
```

**Efficiency Interpretation:**
- **Efficiency = 1.0 (100%)**: Player achieved optimal cost
- **Efficiency < 1.0**: Player cost is higher than optimal
- **Efficiency > 1.0**: Capped at 1.0 (100%)

**Example:**
```
If current route cost = $11,132.50
Estimated minimum cost = $5,000 + (245.3 × 0.7 × $25) = $9,292.75
Efficiency = $9,292.75 / $11,132.50 = 0.835 = 83.5%
```

**Code Implementation:**
```javascript
const estimatedMinimumCost = selectedCustomers.length > 1 
    ? (BASE_COST + (totalRouteDistance * 0.7 * COST_PER_KM))
    : BASE_COST;

const efficiency = playerCost > 0 && selectedCustomers.length > 1 
    ? Math.min(1, estimatedMinimumCost / playerCost) 
    : null;
```

---

## 📊 Customer Data Structure

### Customer Configuration:
```javascript
const LOGISTICS_CUSTOMERS = [
    { id: 'M001', name: 'M001', demand: 600, x: 10, y: 40 },
    { id: 'M002', name: 'M002', demand: 350, x: 25, y: 65 },
    { id: 'M003', name: 'M003', demand: 420, x: 55, y: 30 },
    { id: 'M004', name: 'M004', demand: 280, x: 70, y: 55 },
    { id: 'M005', name: 'M005', demand: 500, x: 85, y: 20 },
];
```

**Fields:**
- **id**: Unique customer identifier
- **name**: Customer name/ID
- **demand**: Fixed demand in units (only used by Logistics module)
- **x, y**: Coordinates on the map (0-100 scale)

---

## 🎮 Gameplay Flow

### Step-by-Step Process:

1. **Select Customers**
   - Click customer markers on the map or in the customer list
   - Selected customers are highlighted
   - Route is automatically drawn connecting selected customers

2. **Set Vehicle Parameters**
   - Choose vehicle capacity (600-2000 units)
   - Set transportation speed (40-100 km/h)
   - Check capacity utilization

3. **View Route Information**
   - See total route distance on map
   - View estimated travel time
   - Check transportation cost breakdown

4. **Optimize Route**
   - Try different customer combinations
   - Minimize total distance to reduce cost
   - Maximize efficiency score

5. **Monitor Efficiency**
   - Check Logistics Efficiency Score
   - Compare your cost to estimated minimum
   - Aim for efficiency close to 100%

---

## 🗺️ Map Visualization

### Map Features:
- **Turkey Outline**: Simplified SVG representation
- **Road Network**: Dashed lines showing major highways
- **Customer Markers**: 
  - Green = Selected but not in route
  - Purple = Selected and in route (with route number)
  - Gray = Not selected
- **Route Lines**: Purple arrows connecting customers in sequence
- **Route Numbers**: Displayed above customers showing visit order

### Coordinate System:
- Map uses 0-100 coordinate system
- 1 coordinate unit = 10 km
- Map automatically scales to fit customer locations
- Dynamic bounds based on selected customers

---

## 💡 Key Concepts

### Vehicle Routing Problem (VRP):
The Logistics module implements a simplified VRP where:
- **Objective**: Minimize total transportation cost
- **Constraints**: 
  - Vehicle capacity must meet total demand
  - Must visit all selected customers
  - Route must be connected (visit customers in sequence)

### Route Optimization:
- **Shorter routes** = Lower costs
- **Optimal route** = Shortest possible path visiting all customers
- **Efficiency** measures how close you are to optimal

### Cost Components:
1. **Base Cost**: Fixed cost regardless of distance ($5,000)
2. **Distance Cost**: Variable cost based on kilometers traveled ($25/km)

---

## 📈 Example Scenario

### Scenario: Visit 3 Customers

**Selected Customers:**
- M001 (600 units) at (10, 40)
- M002 (350 units) at (25, 65)
- M003 (420 units) at (55, 30)

**Calculations:**

1. **Total Demand:**
   ```
   Total = 600 + 350 + 420 = 1,370 units
   ```

2. **Route Distance:**
   ```
   Distance(M001→M002) = √[(25-10)² + (65-40)²] × 10
                        = √[225 + 625] × 10
                        = √850 × 10
                        = 29.15 × 10 = 291.5 km
   
   Distance(M002→M003) = √[(55-25)² + (30-65)²] × 10
                        = √[900 + 1225] × 10
                        = √2125 × 10
                        = 46.10 × 10 = 461.0 km
   
   Total Distance = 291.5 + 461.0 = 752.5 km
   ```

3. **Transportation Cost:**
   ```
   Cost = $5,000 + (752.5 × $25)
       = $5,000 + $18,812.50
       = $23,812.50
   ```

4. **Travel Time (at 70 km/h):**
   ```
   Time = 752.5 / 70 = 10.75 hours
       = 10 hours 45 minutes
   ```

5. **Efficiency:**
   ```
   Estimated Minimum = $5,000 + (752.5 × 0.7 × $25)
                    = $5,000 + $13,168.75
                    = $18,168.75
   
   Efficiency = $18,168.75 / $23,812.50
             = 0.763 = 76.3%
   ```

---

## 🔧 Technical Implementation

### Technology Stack:
- **Frontend**: React 18 (via CDN)
- **Styling**: Tailwind CSS (via CDN)
- **Maps**: SVG (custom implementation)
- **State**: React useState hooks
- **No Backend**: All calculations run in browser

### Key Components:
1. **LogisticsScreen**: Main component with all UI and logic
2. **TurkeyMap**: SVG map component with route visualization
3. **Route Calculation**: Real-time distance and cost calculation
4. **Efficiency Calculation**: KPI computation and display

---

## 📝 Notes

- **Customer data** (coordinates and demands) is only used by the Logistics module
- **Route order** follows the selection order in the customer list
- **Efficiency calculation** assumes optimal route is 70% of current route distance
- **All costs** are automatically calculated - no manual input required
- **Map visualization** updates in real-time as customers are selected/deselected

---

**Created by**: Başar Erses
**Course**: Industrial Engineering Supply Chain Simulation    
**Part of**: Logistics Simulation 

