# Label & Co. - Production MRP Simulation Demo

A **6-turn supply chain simulation game** focusing on the **Production Planning (MRP)** module for Industrial Engineering students.

## 🎯 What This Demo Does

This is a working demo of the **Production Role** from your full simulation project. Students will:
- Manage production capacity (1000 units base capacity)
- Make Master Production Schedule (MPS) decisions
- Calculate Material Requirements Planning (MRP)
- Handle capacity investments
- Deal with random production crises
- Track efficiency KPI over 6 turns

## 📁 Project Structure

```
production-mrp-demo/
├── index.html          # Main HTML file
├── app.js              # React application (all game logic)
└── README.md           # This file
```

## 🚀 How to Run

### Method 1: Direct File Opening (Easiest)
1. Open your file explorer
2. Navigate to the `production-mrp-demo` folder
3. Double-click `index.html`
4. The game will open in your default browser

### Method 2: Using Python HTTP Server (Recommended)
1. Open terminal/command prompt
2. Navigate to the project folder:
   ```bash
   cd production-mrp-demo
   ```
3. Start a simple HTTP server:
   ```bash
   # Python 3
   python -m http.server 8000
   
   # Python 2
   python -m SimpleHTTPServer 8000
   ```
4. Open your browser and go to: `http://localhost:8000`

### Method 3: Using VS Code Live Server
1. Open the `production-mrp-demo` folder in VS Code
2. Right-click on `index.html`
3. Select "Open with Live Server"

## 🎮 How to Play

### Turn Flow:
1. **Home Screen**: See current turn (1-6), click "Start Turn"
2. **Production Screen**: 
   - View system requirements (2000 units target)
   - Check current capacity and inventory
   - Enter MPS (production quantity)
   - Optionally invest in capacity
   - See MRP calculations (material needs)
   - Submit decision
3. **Results Screen**: 
   - View production results
   - See efficiency KPI
   - Check cost breakdown
   - Random crisis might occur (20% chance)
   - Continue to next turn
4. **Final Summary** (after Turn 6):
   - Overall performance statistics
   - Average efficiency
   - Total production vs. scrap

## 📊 Key Features

### ✅ Implemented Features:
- **6-turn game loop** with state persistence
- **Production capacity management** with investment options
- **MRP calculations** (Material Requirements Planning)
  - Boxes needed = MPS - Current Box Stock
  - Labels needed = MPS - Current Label Stock
- **Efficiency KPI tracking**
  - Formula: (Actual Production / Capacity) - Scrap Rate
- **Random crisis system** (4 production-related crises)
- **Cost tracking**:
  - Material costs
  - Conversion costs
  - Investment costs
- **Visual charts** showing efficiency trends
- **Responsive UI** with Tailwind CSS

### 📦 Mock Data:
- Starting inventory: 500 boxes, 500 labels, 200 finished products
- Base capacity: 1000 units/turn
- System requirement: 2000 units (fixed)
- Material costs: Boxes (20 TL), Labels (5 TL)
- Conversion cost: 15 TL/unit

### 🎲 Crisis Scenarios (20% chance per turn):
1. **Etiket Baskı Arızası**: +50% conversion cost
2. **Yazılım Çökmesi**: +10% scrap rate
3. **Çifte Makine Arızası**: Production cancelled
4. **Kutu Katlama Arızası**: +20% scrap rate

## 🛠 Technical Stack

- **Frontend**: React 18 (CDN)
- **Styling**: Tailwind CSS (CDN)
- **Charts**: Recharts (CDN)
- **State Management**: React useState hooks
- **No Backend**: All calculations run in browser
- **No Build Process**: Pure HTML/JS (no npm needed)

## 📝 Game Logic Highlights

### MRP Calculation:
```javascript
Net Box Need = MPS × 1 - Current Box Stock
Net Label Need = MPS × 1 - Current Label Stock
```

### Efficiency Formula:
```javascript
Efficiency = (Actual Production / Current Capacity) - Scrap Rate
```

### Capacity Investment Options:
- No Investment: +0 capacity, 0 TL
- Small: +100 capacity, 5,000 TL
- Medium: +250 capacity, 10,000 TL
- Large: +500 capacity, 18,000 TL

## 🎨 UI Screens

1. **Home Screen**: Gradient background, turn progress, role instructions
2. **Production Screen**: 
   - Left: System info, capacity gauge, inventory
   - Middle: MPS input, capacity investment
   - Right: MRP calculations, historical performance
3. **Results Screen**: Production results, KPI, cost breakdown, efficiency chart
4. **Final Summary**: Overall statistics, performance evaluation, restart option

## 🔄 For Full Project (Next Steps)

### To Add Backend (Django):
1. Create Django project
2. Create models: `GameSession`, `Turn`, `Decision`, `Results`
3. Create API endpoints:
   - `POST /api/game/start/` - Create new game
   - `GET /api/game/{id}/` - Get game state
   - `POST /api/turn/submit/` - Submit turn decision
   - `GET /api/turn/{id}/results/` - Get turn results
4. Replace frontend hardcoded data with API calls

### To Add PostgreSQL:
```python
# models.py example
class GameSession(models.Model):
    created_at = models.DateTimeField(auto_now_add=True)
    current_turn = models.IntegerField(default=1)
    capacity = models.IntegerField(default=1000)
    # ... more fields

class TurnDecision(models.Model):
    game_session = models.ForeignKey(GameSession, on_delete=models.CASCADE)
    turn_number = models.IntegerField()
    mps_quantity = models.IntegerField()
    # ... more fields
```

### To Add Other Roles:
- Create similar screens for Sales, Purchasing, Logistics
- Each role has independent KPI tracking
- Final ROA calculation combines all KPIs

## 🐛 Known Limitations (Demo Version)

- Inventory doesn't decrease (unlimited stock)
- No connection to other roles (Sales, Purchasing, Logistics)
- Crisis effects are simplified
- No user authentication
- No data persistence (refresh = reset)
- Fixed system requirement (2000 units every turn)

## 📧 Questions?

This demo demonstrates:
✅ Full game loop (6 turns)
✅ Production planning decisions
✅ MRP calculations
✅ Efficiency KPI tracking
✅ Crisis system
✅ Visual charts and reporting

Ready to expand to full multi-role simulation!

---

**Created for**: CS Graduation Project  
**Course**: Industrial Engineering Supply Chain Simulation  
**Demo Version**: Production MRP Module  
**Date**: December 2024
