const { useState, useEffect } = React;

// Game Constants
const GAME_CONFIG = {
    totalTurns: 6,
    baseCapacity: 1000,
    boxCost: 20,
    labelCost: 5,
    conversionCost: 15,
    scrapProbability: 0.05,
    scrapAmount: 0.02,
    holdingCost: 2,
};

// Logistics (VRP) Mock Config & Data
const LOGISTICS_CONFIG = {
    vehicleBaseCapacity: 1200,
    vehicleCapacityRange: [600, 2000],
    vehicleSpeedRange: [40, 100], // km/h
};

const LOGISTICS_CUSTOMERS = [
    { id: 'M001', name: 'M001', demand: 600, x: 10, y: 40 },
    { id: 'M002', name: 'M002', demand: 350, x: 25, y: 65 },
    { id: 'M003', name: 'M003', demand: 420, x: 55, y: 30 },
    { id: 'M004', name: 'M004', demand: 280, x: 70, y: 55 },
    { id: 'M005', name: 'M005', demand: 500, x: 85, y: 20 },
];

// Initial Game State
const initialGameState = {
    currentTurn: 1,
    capacity: 1000,
    inventory: {
        boxes: 500,
        labels: 500,
        finishedProducts: 200
    },
    systemRequirement: 2000, // Variable demand target (simulating Sales role)
    history: [
        { turn: 0, efficiency: 0.85, actualProduction: 850, scrap: 0 }
    ],
    totalCost: 0,
    cumulativeEfficiency: 0
};

// Crisis scenarios
const CRISIS_SCENARIOS = [
    {
        id: 1,
        name: "Label Printing Failure",
        effect: "Production cost increased by 50%",
        costMultiplier: 1.5
    },
    {
        id: 4,
        name: "Software Crash",
        effect: "Production occurs with 10% scrap rate",
        scrapIncrease: 0.10
    },
    {
        id: 8,
        name: "Double Machine Failure",
        effect: "Planned production is cancelled",
        productionCancel: true
    },
    {
        id: 9,
        name: "Box Folding Failure",
        effect: "20% of production goes to scrap",
        scrapIncrease: 0.20
    }
];

// Home Screen Component
function HomeScreen({ onStartTurn, currentTurn, totalTurns, onGoToLogistics }) {
    return (
        <div className="min-h-screen gradient-bg flex items-center justify-center p-6">
            <div className="bg-white rounded-3xl card-shadow p-12 max-w-2xl w-full">
                <div className="text-center">
                    <h1 className="text-5xl font-bold text-gray-800 mb-4">Label & Co.</h1>
                    <h2 className="text-2xl text-gray-600 mb-8">Supply Chain Simulation</h2>

                    <div className="bg-purple-50 rounded-2xl p-8 mb-8">
                        <p className="text-lg text-gray-700 mb-4">
                            As the <span className="font-bold text-purple-600">Production Manager</span>, your tasks are:
                        </p>
                        <ul className="text-left text-gray-700 space-y-2 mb-6">
                            <li>✅ Efficiently utilize production capacity</li>
                            <li>✅ Calculate material requirements</li>
                            <li>✅ Optimize production plans</li>
                            <li>✅ Minimize scrap and waste</li>
                        </ul>
                        <p className="text-sm text-gray-600 italic border-l-4 border-purple-400 pl-4">
                            NOTE: Your decisions do not directly affect other roles.
                            Your success depends entirely on the Efficiency Index KPI.
                        </p>
                    </div>

                    <div className="bg-gray-100 rounded-xl p-6 mb-8">
                        <p className="text-3xl font-bold text-gray-800">
                            Turn {currentTurn} / {totalTurns}
                        </p>
                        <div className="w-full bg-gray-300 rounded-full h-3 mt-4">
                            <div
                                className="gradient-bg h-3 rounded-full transition-all duration-500"
                                style={{ width: `${(currentTurn / totalTurns) * 100}%` }}
                            ></div>
                        </div>
                    </div>

                    <div className="space-y-4">
                        <button
                            onClick={onStartTurn}
                            className="w-full gradient-bg text-white font-bold text-xl px-12 py-4 rounded-full hover:shadow-2xl transform hover:scale-105 transition-all duration-300"
                        >
                            {currentTurn === 1 ? 'Start Production Simulation' : 'Next Turn'}
                        </button>
                        
                        <button
                            onClick={onGoToLogistics}
                            className="w-full bg-blue-600 text-white font-bold text-xl px-12 py-4 rounded-full hover:bg-blue-700 hover:shadow-2xl transform hover:scale-105 transition-all duration-300"
                        >
                            🚚 Go to Logistics Module
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

// Turkey Map Component for Route Visualization
function TurkeyMap({ customers, selectedCustomers, onCustomerClick, routeOrder, vehicleSpeed }) {
    // Map dimensions - reduced height to minimize vertical space
    const mapWidth = 500;
    const mapHeight = 400;
    
    // Coordinate bounds - find actual min/max from customer coordinates
    const customerX = customers.map(c => c.x);
    const customerY = customers.map(c => c.y);
    const minX = Math.min(...customerX) - 5; // Add small padding
    const maxX = Math.max(...customerX) + 5;
    const minY = Math.min(...customerY) - 5;
    const maxY = Math.max(...customerY) + 5;
    
    // Scale coordinates to map dimensions with tighter bounds
    const scaleX = (x) => ((x - minX) / (maxX - minX)) * (mapWidth - 40) + 20;
    const scaleY = (y) => ((y - minY) / (maxY - minY)) * (mapHeight - 40) + 20;
    
    // Calculate distance between two points (Euclidean distance)
    // Assuming coordinates are in a scale where 1 unit ≈ 10 km (adjust as needed)
    const KM_PER_UNIT = 10;
    const calculateDistance = (x1, y1, x2, y2) => {
        const dx = x2 - x1;
        const dy = y2 - y1;
        return Math.sqrt(dx * dx + dy * dy) * KM_PER_UNIT;
    };
    
    // Calculate total route distance and time
    const routeSequence = routeOrder || selectedCustomers;
    let totalDistance = 0;
    
    if (routeSequence.length > 1) {
        for (let i = 0; i < routeSequence.length - 1; i++) {
            const customer1 = LOGISTICS_CUSTOMERS.find(c => c.id === routeSequence[i]);
            const customer2 = LOGISTICS_CUSTOMERS.find(c => c.id === routeSequence[i + 1]);
            if (customer1 && customer2) {
                totalDistance += calculateDistance(
                    customer1.x, customer1.y,
                    customer2.x, customer2.y
                );
            }
        }
    }
    
    // Calculate total time in hours
    const totalTimeHours = vehicleSpeed > 0 ? totalDistance / vehicleSpeed : 0;
    const hours = Math.floor(totalTimeHours);
    const minutes = Math.round((totalTimeHours - hours) * 60);
    
    // Major roads (simplified road network connecting major cities)
    const roads = [
        // Horizontal highways
        { x1: 20, y1: 25, x2: 80, y2: 25 },  // North highway (Istanbul-Ankara)
        { x1: 15, y1: 45, x2: 85, y2: 45 },  // Central highway (West-East)
        { x1: 25, y1: 65, x2: 75, y2: 65 },  // South highway
        // Vertical highways
        { x1: 25, y1: 20, x2: 25, y2: 80 },  // West highway (Coast)
        { x1: 50, y1: 20, x2: 50, y2: 75 },  // Central vertical (Ankara-Antalya)
        { x1: 70, y1: 25, x2: 70, y2: 70 },  // East highway
        // Diagonal connections
        { x1: 25, y1: 30, x2: 70, y2: 55 },  // Northwest to Southeast
        { x1: 70, y1: 30, x2: 20, y2: 65 },  // Northeast to Southwest
    ];
    
    return (
        <div className="w-full">
            {/* Route Statistics */}
            {routeSequence.length > 1 && (
                <div className="mb-3 p-3 bg-white rounded-lg border border-gray-200 shadow-sm">
                    <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                            <p className="text-xs text-gray-500 mb-1">Total Route Distance</p>
                            <p className="text-lg font-bold text-blue-600">{totalDistance.toFixed(1)} km</p>
                        </div>
                        <div>
                            <p className="text-xs text-gray-500 mb-1">Estimated Travel Time</p>
                            <p className="text-lg font-bold text-green-600">
                                {hours > 0 ? `${hours}h ` : ''}{minutes}m
                            </p>
                            <p className="text-xs text-gray-400">@ {vehicleSpeed} km/h</p>
                        </div>
                    </div>
                </div>
            )}
            
            <div className="w-full" style={{ borderRadius: '0' }}>
                <svg
                    width="100%"
                    height={mapHeight}
                    viewBox={`0 0 ${mapWidth} ${mapHeight}`}
                    className="bg-gradient-to-br from-blue-50 to-green-50"
                    style={{ maxHeight: '400px', minHeight: '300px', display: 'block' }}
                    preserveAspectRatio="xMidYMid meet"
                >
                {/* Map background - entire area */}
                <rect
                    width={mapWidth}
                    height={mapHeight}
                    fill="#e8f4f8"
                />
                
                {/* Roads */}
                {roads.map((road, idx) => (
                    <line
                        key={`road-${idx}`}
                        x1={scaleX(road.x1)}
                        y1={scaleY(road.y1)}
                        x2={scaleX(road.x2)}
                        y2={scaleY(road.y2)}
                        stroke="#cbd5e0"
                        strokeWidth="3"
                        strokeDasharray="5,5"
                        opacity="0.6"
                    />
                ))}
                
                {/* Route lines (connecting selected customers in order) */}
                {routeSequence.length > 1 && routeSequence.map((customerId, index) => {
                    if (index === 0) return null;
                    const prevCustomer = LOGISTICS_CUSTOMERS.find(c => c.id === routeSequence[index - 1]);
                    const currentCustomer = LOGISTICS_CUSTOMERS.find(c => c.id === customerId);
                    if (!prevCustomer || !currentCustomer) return null;
                    
                    return (
                        <line
                            key={`route-${index}`}
                            x1={scaleX(prevCustomer.x)}
                            y1={scaleY(prevCustomer.y)}
                            x2={scaleX(currentCustomer.x)}
                            y2={scaleY(currentCustomer.y)}
                            stroke="#667eea"
                            strokeWidth="3"
                            markerEnd="url(#arrowhead)"
                            opacity="0.8"
                        />
                    );
                })}
                
                {/* Arrow marker definition */}
                <defs>
                    <marker
                        id="arrowhead"
                        markerWidth="10"
                        markerHeight="10"
                        refX="9"
                        refY="3"
                        orient="auto"
                    >
                        <polygon points="0 0, 10 3, 0 6" fill="#667eea" />
                    </marker>
                </defs>
                
                {/* Customer markers */}
                {customers.map((customer) => {
                    const isSelected = selectedCustomers.includes(customer.id);
                    const routeIndex = routeSequence.indexOf(customer.id);
                    const isInRoute = routeIndex !== -1;
                    
                    return (
                        <g key={customer.id}>
                            {/* Customer circle */}
                            <circle
                                cx={scaleX(customer.x)}
                                cy={scaleY(customer.y)}
                                r={isSelected ? 12 : 8}
                                fill={isSelected ? (isInRoute ? "#667eea" : "#48bb78") : "#e2e8f0"}
                                stroke={isSelected ? "#2d3748" : "#718096"}
                                strokeWidth={isSelected ? 2 : 1}
                                className="cursor-pointer hover:opacity-80"
                                onClick={() => onCustomerClick(customer.id)}
                            />
                            
                            {/* Route number label */}
                            {isInRoute && (
                                <text
                                    x={scaleX(customer.x)}
                                    y={scaleY(customer.y) - 18}
                                    textAnchor="middle"
                                    className="text-xs font-bold fill-purple-700 pointer-events-none"
                                    fontSize="12"
                                >
                                    {routeIndex + 1}
                                </text>
                            )}
                            
                            {/* Customer label */}
                            <text
                                x={scaleX(customer.x)}
                                y={scaleY(customer.y) + 25}
                                textAnchor="middle"
                                className="text-xs font-semibold fill-gray-700 pointer-events-none"
                                fontSize="10"
                            >
                                {customer.name}
                            </text>
                        </g>
                    );
                })}
                </svg>
            </div>
            
            {/* Legend */}
            <div className="mt-3 flex flex-wrap gap-4 text-xs text-gray-600">
                <div className="flex items-center gap-2">
                    <div className="w-4 h-4 rounded-full bg-green-400 border-2 border-gray-700"></div>
                    <span>Selected</span>
                </div>
                <div className="flex items-center gap-2">
                    <div className="w-4 h-4 rounded-full bg-purple-500 border-2 border-gray-700"></div>
                    <span>In Route</span>
                </div>
                <div className="flex items-center gap-2">
                    <div className="w-4 h-4 rounded-full bg-gray-300 border border-gray-500"></div>
                    <span>Not Selected</span>
                </div>
            </div>
        </div>
    );
}

// Logistics Screen (VRP Mode) - UI Only
function LogisticsScreen({ onBackToHome }) {
    const [vehicleCapacity, setVehicleCapacity] = useState(LOGISTICS_CONFIG.vehicleBaseCapacity);
    const [vehicleSpeed, setVehicleSpeed] = useState(70);
    const [selectedCustomers, setSelectedCustomers] = useState(LOGISTICS_CUSTOMERS.map(c => c.id));

    const totalDemand = LOGISTICS_CUSTOMERS
        .filter(c => selectedCustomers.includes(c.id))
        .reduce((sum, c) => sum + c.demand, 0);

    const capacityRatio = totalDemand / vehicleCapacity; // Actual ratio (can exceed 1)
    const capacityUtilization = Math.min(1, capacityRatio); // For bar width (max 100%)
    const exceedsCapacity = capacityRatio > 1;

    // Calculate total route distance
    const KM_PER_UNIT = 10; // 1 coordinate unit = 10 km
    const calculateDistance = (x1, y1, x2, y2) => {
        const dx = x2 - x1;
        const dy = y2 - y1;
        return Math.sqrt(dx * dx + dy * dy) * KM_PER_UNIT;
    };

    let totalRouteDistance = 0;
    if (selectedCustomers.length > 1) {
        for (let i = 0; i < selectedCustomers.length - 1; i++) {
            const customer1 = LOGISTICS_CUSTOMERS.find(c => c.id === selectedCustomers[i]);
            const customer2 = LOGISTICS_CUSTOMERS.find(c => c.id === selectedCustomers[i + 1]);
            if (customer1 && customer2) {
                totalRouteDistance += calculateDistance(
                    customer1.x, customer1.y,
                    customer2.x, customer2.y
                );
            }
        }
    }

    // Calculate transportation cost based on distance
    // Cost formula: Base cost + (Distance × Cost per km)
    const BASE_COST = 5000; // Base cost for starting the route
    const COST_PER_KM = 25; // Cost per kilometer
    const calculatedTransportCost = BASE_COST + (totalRouteDistance * COST_PER_KM);

    // Calculate theoretical minimum cost (optimal route - shortest possible distance)
    // This is calculated as the minimum spanning tree or optimal TSP solution
    // For simplicity, we'll use a heuristic: minimum cost if we could visit all customers with optimal route
    // We'll estimate it as 70% of the current route cost (assuming current route is not optimal)
    const estimatedMinimumCost = selectedCustomers.length > 1 
        ? (BASE_COST + (totalRouteDistance * 0.7 * COST_PER_KM))
        : BASE_COST;

    // Use calculated cost for efficiency (player cost is now automatically calculated from distance)
    const playerCost = calculatedTransportCost;
    // Efficiency formula: Minimum Cost / Player Cost (closer to 1 is better)
    // Efficiency = 1 means player achieved optimal cost
    // Efficiency < 1 means player cost is higher than optimal
    const efficiency = playerCost > 0 && selectedCustomers.length > 1 
        ? Math.min(1, estimatedMinimumCost / playerCost) 
        : null;

    const toggleCustomer = (id) => {
        setSelectedCustomers((prev) =>
            prev.includes(id) ? prev.filter(cId => cId !== id) : [...prev, id]
        );
    };

    return (
        <div className="min-h-screen bg-gray-50 p-6">
            {/* Header */}
            <div className="max-w-7xl mx-auto mb-6">
                <div className="bg-white rounded-xl card-shadow p-6 flex justify-between items-center">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-800">🚚 Logistics</h1>
                        <p className="text-gray-600 mt-1">
                            Create transportation plan with customer coordinates, fixed demands, and vehicle capacity.
                        </p>
                    </div>
                    <button
                        onClick={onBackToHome}
                        className="bg-gray-200 text-gray-700 px-6 py-2 rounded-lg hover:bg-gray-300 transition-colors"
                    >
                        ← Home
                    </button>
                </div>
            </div>

            <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left Column – Customer List & Demands */}
                <div className="space-y-6">
                    <div className="bg-white rounded-xl card-shadow p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">
                            📍 Customer Coordinates and Fixed Demands
                        </h3>
                        <p className="text-xs text-gray-500 mb-3">
                            This customer list and demands are only used by the <strong>Logistics Module</strong>.
                        </p>
                        <div className="space-y-2">
                            {LOGISTICS_CUSTOMERS.map((customer) => (
                                <button
                                    key={customer.id}
                                    onClick={() => toggleCustomer(customer.id)}
                                    className={`w-full flex items-center justify-between px-3 py-2 rounded-lg border text-sm transition-all ${
                                        selectedCustomers.includes(customer.id)
                                            ? 'bg-blue-50 border-blue-300'
                                            : 'bg-white border-gray-200 hover:border-blue-200'
                                    }`}
                                >
                                    <div className="text-left">
                                        <p className="font-semibold text-gray-800">{customer.name}</p>
                                        <p className="text-[11px] text-gray-500">
                                            Demand: {customer.demand} units
                                        </p>
                                    </div>
                                    <div className="text-right text-[11px] text-gray-500">
                                        (x: {customer.x}, y: {customer.y})
                                    </div>
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="bg-white rounded-xl card-shadow p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">🚦 Transportation Speed</h3>
                        <label className="block text-gray-700 text-sm font-medium mb-2">
                            Vehicle Speed (km/h)
                        </label>
                        <input
                            type="range"
                            className="w-full"
                            min={LOGISTICS_CONFIG.vehicleSpeedRange[0]}
                            max={LOGISTICS_CONFIG.vehicleSpeedRange[1]}
                            value={vehicleSpeed}
                            onChange={(e) => setVehicleSpeed(Number(e.target.value))}
                        />
                        <div className="flex justify-between text-xs text-gray-500 mt-1">
                            <span>{LOGISTICS_CONFIG.vehicleSpeedRange[0]} km/s</span>
                            <span>{vehicleSpeed} km/s</span>
                            <span>{LOGISTICS_CONFIG.vehicleSpeedRange[1]} km/s</span>
                        </div>

                        <p className="text-xs text-gray-500 mt-4 italic">
                            Note: In this demo, speed is only shown as a decision parameter; full VRP calculation will be added in later stages.
                        </p>
                    </div>

                    <div className="bg-white rounded-xl card-shadow p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">🚛 Vehicle Capacity</h3>
                        <label className="block text-gray-700 text-sm font-medium mb-2">
                            Vehicle Capacity (units)
                        </label>
                        <input
                            type="number"
                            className="w-full border-2 border-gray-300 rounded-lg px-4 py-3 text-lg focus:border-purple-500 focus:outline-none"
                            value={vehicleCapacity}
                            min={LOGISTICS_CONFIG.vehicleCapacityRange[0]}
                            max={LOGISTICS_CONFIG.vehicleCapacityRange[1]}
                            onChange={(e) => setVehicleCapacity(Number(e.target.value) || LOGISTICS_CONFIG.vehicleCapacityRange[0])}
                        />
                        <p className="text-xs text-gray-500 mt-1">
                            Range: {LOGISTICS_CONFIG.vehicleCapacityRange[0]} – {LOGISTICS_CONFIG.vehicleCapacityRange[1]} units
                        </p>

                        <div className="mt-6">
                            <p className="text-sm text-gray-600 mb-2">Capacity Utilization</p>
                            <div className="w-full bg-gray-200 rounded-full h-4">
                                <div
                                    className={`h-4 rounded-full ${
                                        exceedsCapacity
                                            ? 'bg-red-500'
                                            : capacityUtilization < 0.8
                                            ? 'bg-yellow-400'
                                            : 'bg-green-500'
                                    }`}
                                    style={{ width: `${Math.min(100, capacityUtilization * 100)}%` }}
                                ></div>
                            </div>
                            <p className={`text-xs mt-1 font-medium ${
                                exceedsCapacity ? 'text-red-600' : 'text-gray-500'
                            }`}>
                                Total demand / vehicle capacity = {totalDemand} / {vehicleCapacity}
                                {exceedsCapacity && (
                                    <span className="block text-red-600 font-bold mt-1">
                                        ⚠️ Capacity exceeded! ({((capacityRatio - 1) * 100).toFixed(1)}% over)
                                    </span>
                                )}
                            </p>
                        </div>
                    </div>
                </div>

                {/* Middle Column – Route Preview */}
                <div className="space-y-6">

                    <div className="bg-white rounded-xl card-shadow p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">🗺️ Route Preview - Turkey Map</h3>
                        <p className="text-xs text-gray-500 mb-3">
                            Click on customer markers on the map to select/deselect them. The route will be drawn automatically.
                        </p>
                        
                        {/* Interactive Turkey Map */}
                        <div className="w-full">
                            <TurkeyMap
                                customers={LOGISTICS_CUSTOMERS}
                                selectedCustomers={selectedCustomers}
                                onCustomerClick={toggleCustomer}
                                routeOrder={selectedCustomers}
                                vehicleSpeed={vehicleSpeed}
                            />
                        </div>
                        
                        {/* Route Summary List */}
                        {selectedCustomers.length > 0 && (
                            <div className="mt-4 pt-4 border-t border-gray-200">
                                <p className="text-xs font-semibold text-gray-700 mb-2">Route Sequence:</p>
                                <div className="space-y-1 max-h-32 overflow-y-auto">
                                    {selectedCustomers.map((id, index) => {
                                        const customer = LOGISTICS_CUSTOMERS.find(c => c.id === id);
                                        if (!customer) return null;
                                        return (
                                            <div
                                                key={id}
                                                className="flex items-center justify-between px-2 py-1 bg-gray-50 rounded text-xs"
                                            >
                                                <div className="flex items-center gap-2">
                                                    <span className="w-4 h-4 rounded-full bg-purple-500 text-white flex items-center justify-center text-[9px] font-bold">
                                                        {index + 1}
                                                    </span>
                                                    <span className="font-semibold text-gray-800">{customer.name}</span>
                                                </div>
                                                <span className="text-[10px] text-gray-500">
                                                    {customer.demand} units
                                                </span>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Right Column – KPI & Route Preview */}
                <div className="space-y-6">
                    <div className="bg-white rounded-xl card-shadow p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">📊 Logistics Efficiency Indicator</h3>

                        <div className="mb-4">
                            <p className="text-sm text-gray-700 mb-1">KPI Definition:</p>
                            <p className="text-sm text-gray-600">
                                <strong>Efficiency</strong> ={' '}
                                <span className="font-mono">
                                    (Minimum Transportation Cost) / (Player Transportation Cost)
                                </span>
                            </p>
                        </div>

                        <div className="bg-gray-50 rounded-lg p-4 mb-4 border border-gray-200">
                            <p className="text-xs font-mono text-gray-700 mb-1">
                                Estimated Minimum Cost ≈ ${estimatedMinimumCost.toLocaleString('en-US')}
                            </p>
                            <p className="text-xs font-mono text-gray-700">
                                Player Transportation Cost = ${playerCost.toLocaleString('en-US')}
                            </p>
                            <p className="text-xs text-gray-500 mt-2 italic">
                                (Automatically calculated from route distance)
                            </p>
                        </div>

                        {efficiency !== null && selectedCustomers.length > 1 ? (
                            <div className="space-y-3">
                                <div className="flex justify-between items-center">
                                    <span className="text-sm text-gray-600">Logistics Efficiency Score:</span>
                                    <span className="text-2xl font-bold text-purple-600">
                                        {(efficiency * 100).toFixed(2)}%
                                    </span>
                                </div>
                                <div className="w-full bg-gray-200 rounded-full h-5">
                                    <div
                                        className={`h-5 rounded-full flex items-center justify-center text-xs text-white font-bold ${
                                            efficiency >= 0.9
                                                ? 'bg-green-500'
                                                : efficiency >= 0.7
                                                ? 'bg-yellow-500'
                                                : 'bg-red-500'
                                        }`}
                                        style={{ width: `${Math.min(100, efficiency * 100)}%` }}
                                    >
                                        {(efficiency * 100).toFixed(2)}%
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <p className="text-xs text-gray-400 mt-2">
                                Select at least 2 customers to calculate route and efficiency score.
                            </p>
                        )}

                        <div className="mt-4 p-4 bg-blue-50 rounded-lg border-l-4 border-blue-400">
                            <p className="text-xs text-blue-800">
                                Goal: Get player transportation cost as close as possible to theoretical minimum
                                (<strong>the closer the ratio is to 1, the better</strong>).
                            </p>
                        </div>
                    </div>

                    <div className="bg-white rounded-xl card-shadow p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">📦 Total Demand Summary</h3>
                        <div className="p-4 bg-green-50 rounded-lg border border-green-200">
                            <p className="text-xs text-gray-600 mb-1">Total demand for selected customers:</p>
                            <p className="text-3xl font-bold text-green-700">{totalDemand} units</p>
                        </div>
                    </div>

                    <div className="bg-white rounded-xl card-shadow p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">💰 Distance-Based Cost Calculation</h3>
                        
                        <div className="mb-4">
                            <div className="flex justify-between items-center mb-2">
                                <span className="text-sm text-gray-600">Total Route Distance:</span>
                                <span className="text-lg font-bold text-blue-600">
                                    {totalRouteDistance.toFixed(1)} km
                                </span>
                            </div>
                            
                            <div className="bg-gray-50 rounded-lg p-3 mb-3 border border-gray-200">
                                <p className="text-xs text-gray-600 mb-2">Cost Formula:</p>
                                <p className="text-xs font-mono text-gray-700 mb-1">
                                    Cost = Base Cost + (Distance × Cost/km)
                                </p>
                                <p className="text-xs font-mono text-gray-700">
                                    = ${BASE_COST.toLocaleString('en-US')} + ({totalRouteDistance.toFixed(1)} × ${COST_PER_KM})
                                </p>
                            </div>

                            <div className="p-4 bg-purple-50 rounded-lg border-2 border-purple-200">
                                <p className="text-xs text-gray-600 mb-1">Estimated Transportation Cost:</p>
                                <p className="text-2xl font-bold text-purple-700">
                                    ${calculatedTransportCost.toLocaleString('en-US')}
                                </p>
                            </div>
                        </div>

                        <div className="mt-4 pt-4 border-t border-gray-200">
                            <p className="text-xs text-gray-500 mb-2">Cost Breakdown:</p>
                            <div className="space-y-2 text-xs">
                                <div className="flex justify-between">
                                    <span className="text-gray-600">Base Cost:</span>
                                    <span className="font-semibold">${BASE_COST.toLocaleString('en-US')}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-gray-600">Distance Cost ({totalRouteDistance.toFixed(1)} km × ${COST_PER_KM}):</span>
                                    <span className="font-semibold">${(totalRouteDistance * COST_PER_KM).toLocaleString('en-US')}</span>
                                </div>
                                <div className="flex justify-between pt-2 border-t border-gray-200">
                                    <span className="text-gray-700 font-semibold">Total:</span>
                                    <span className="text-purple-700 font-bold">${calculatedTransportCost.toLocaleString('en-US')}</span>
                                </div>
                            </div>
                        </div>

                        <div className="mt-4 p-3 bg-yellow-50 rounded-lg border-l-4 border-yellow-400">
                            <p className="text-xs text-yellow-800">
                                <strong>Note:</strong> As route distance increases, transportation cost increases proportionally. 
                                Optimize your route to minimize total distance and cost.
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

// Production MRP Screen
function ProductionScreen({ gameState, onSubmitDecision, onBackToHome }) {
    const [mpsQuantity, setMpsQuantity] = useState('');
    const [capacityInvestment, setCapacityInvestment] = useState(0);
    const [showCalculations, setShowCalculations] = useState(false);

    // System-provided production requirement (changes each turn - simulating Sales/Demand role)
    const systemRequirement = gameState.systemRequirement;
    
    // Current inventory
    const { boxes, labels, finishedProducts } = gameState.inventory;
    const currentCapacity = gameState.capacity;
    
    // Calculate material requirements (MRP)
    const calculateMRP = (mpsQty) => {
        const qty = parseInt(mpsQty) || 0;
        return {
            boxesNeeded: Math.max(0, qty - boxes),
            labelsNeeded: Math.max(0, qty - labels)
        };
    };
    
    const mrp = calculateMRP(mpsQuantity);
    
    // Capacity investment options
    const capacityOptions = [
        { value: 0, label: 'No Investment', increase: 0, cost: 0 },
        { value: 1, label: 'Small (+100)', increase: 100, cost: 5000 },
        { value: 2, label: 'Medium (+250)', increase: 250, cost: 10000 },
        { value: 3, label: 'Large (+500)', increase: 500, cost: 18000 }
    ];
    
    const selectedOption = capacityOptions[capacityInvestment];
    const newCapacity = currentCapacity + selectedOption.increase;
    
    // Validation
    const mpsValue = parseInt(mpsQuantity) || 0;
    const isValid = mpsValue > 0 && mpsValue <= newCapacity;
    const showWarning = mpsValue > currentCapacity && mpsValue <= newCapacity;
    
    const handleSubmit = () => {
        if (isValid) {
            onSubmitDecision({
                mpsQuantity: mpsValue,
                capacityInvestment: selectedOption,
                mrp: mrp
            });
        }
    };
    
    return (
        <div className="min-h-screen bg-gray-50 p-6">
            {/* Header */}
            <div className="max-w-7xl mx-auto mb-6">
                <div className="bg-white rounded-xl card-shadow p-6 flex justify-between items-center">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-800">🏭 Production Planning (MRP)</h1>
                        <p className="text-gray-600 mt-1">Turn {gameState.currentTurn} / {GAME_CONFIG.totalTurns}</p>
                    </div>
                    <button
                        onClick={onBackToHome}
                        className="bg-gray-200 text-gray-700 px-6 py-2 rounded-lg hover:bg-gray-300 transition-colors"
                    >
                        ← Home
                    </button>
                </div>
            </div>

            <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left Column - System Info & Inventory */}
                <div className="space-y-6">
                    {/* System Requirement */}
                    <div className="bg-white rounded-xl card-shadow p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">📋 System Requirements</h3>
                        <div className="bg-blue-50 border-2 border-blue-200 rounded-lg p-4">
                            <p className="text-sm text-gray-600 mb-2">Production Target (Turn {gameState.currentTurn}):</p>
                            <p className="text-4xl font-bold text-blue-600">{systemRequirement}</p>
                            <p className="text-sm text-gray-500 mt-1">units/turn</p>
                        </div>
                        <p className="text-xs text-gray-500 mt-3 italic">
                            Demand forecast from Sales team. This changes each turn based on market conditions.
                        </p>
                    </div>

                    {/* Current Capacity */}
                    <div className="bg-white rounded-xl card-shadow p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">⚡ Current Capacity</h3>
                        <div className="mb-4">
                            <div className="flex justify-between mb-2">
                                <span className="text-gray-600">Available Capacity:</span>
                                <span className="font-bold text-gray-800">{currentCapacity} units</span>
                            </div>
                            <div className="w-full bg-gray-200 rounded-full h-4">
                                <div
                                    className="bg-gradient-to-r from-green-400 to-green-600 h-4 rounded-full flex items-center justify-center text-xs text-white font-bold"
                                    style={{ width: '100%' }}
                                >
                                    {currentCapacity}
                                </div>
                            </div>
                        </div>

                        {mpsValue > 0 && (
                            <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                                <p className="text-sm text-gray-600 mb-2">Planned Usage:</p>
                                <div className="flex justify-between items-center">
                                    <span className="font-bold text-lg">{mpsValue} / {currentCapacity}</span>
                                    <span className={`font-bold ${mpsValue <= currentCapacity ? 'text-green-600' : 'text-red-600'}`}>
                                        {((mpsValue / currentCapacity) * 100).toFixed(1)}%
                                    </span>
                                </div>
                                <div className="w-full bg-gray-300 rounded-full h-3 mt-2">
                                    <div
                                        className={`h-3 rounded-full ${mpsValue <= currentCapacity ? 'bg-green-500' : 'bg-red-500'}`}
                                        style={{ width: `${Math.min((mpsValue / currentCapacity) * 100, 100)}%` }}
                                    ></div>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Current Inventory */}
                    <div className="bg-white rounded-xl card-shadow p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">📦 Current Inventory</h3>
                        <div className="space-y-3">
                            <div className="flex justify-between items-center p-3 bg-amber-50 rounded-lg">
                                <span className="text-gray-700">📦 Boxes:</span>
                                <span className="font-bold text-amber-700">{boxes} units</span>
                            </div>
                            <div className="flex justify-between items-center p-3 bg-blue-50 rounded-lg">
                                <span className="text-gray-700">🏷️ Labels:</span>
                                <span className="font-bold text-blue-700">{labels} units</span>
                            </div>
                            <div className="flex justify-between items-center p-3 bg-green-50 rounded-lg">
                                <span className="text-gray-700">✅ Finished Products:</span>
                                <span className="font-bold text-green-700">{finishedProducts} units</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Middle Column - Decision Inputs */}
                <div className="space-y-6">
                    {/* MPS Input */}
                    <div className="bg-white rounded-xl card-shadow p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">📊 MPS (Master Production Schedule)</h3>

                        <div className="mb-6">
                            <label className="block text-gray-700 font-medium mb-2">
                                Production Quantity (MPS)
                            </label>
                            <input
                                type="number"
                                value={mpsQuantity}
                                onChange={(e) => setMpsQuantity(e.target.value)}
                                className="w-full border-2 border-gray-300 rounded-lg px-4 py-3 text-lg focus:border-purple-500 focus:outline-none"
                                placeholder="Enter production quantity"
                                min="0"
                                max={newCapacity}
                            />
                            <p className="text-xs text-gray-500 mt-1">
                                Maximum: {newCapacity} units
                            </p>
                        </div>

                        {mpsValue > 0 && (
                            <div className={`p-4 rounded-lg ${mpsValue <= currentCapacity ? 'bg-green-50 border-2 border-green-200' : showWarning ? 'bg-yellow-50 border-2 border-yellow-300' : 'bg-red-50 border-2 border-red-200'}`}>
                                {mpsValue <= currentCapacity ? (
                                    <p className="text-green-700 font-medium">✅ Capacity is sufficient!</p>
                                ) : showWarning ? (
                                    <p className="text-yellow-700 font-medium">⚠️ Capacity investment required!</p>
                                ) : (
                                    <p className="text-red-700 font-medium">❌ Insufficient capacity!</p>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Capacity Investment */}
                    <div className="bg-white rounded-xl card-shadow p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">💰 Capacity Investment</h3>

                        <div className="space-y-3">
                            {capacityOptions.map((option) => (
                                <button
                                    key={option.value}
                                    onClick={() => setCapacityInvestment(option.value)}
                                    className={`w-full p-4 rounded-lg border-2 transition-all ${
                                        capacityInvestment === option.value
                                            ? 'border-purple-500 bg-purple-50'
                                            : 'border-gray-200 hover:border-purple-300'
                                    }`}
                                >
                                    <div className="flex justify-between items-center">
                                        <div className="text-left">
                                            <p className="font-bold text-gray-800">{option.label}</p>
                                            {option.increase > 0 && (
                                                <p className="text-sm text-gray-600">+{option.increase} units</p>
                                            )}
                                        </div>
                                        <div className="text-right">
                                            <p className="font-bold text-purple-600">
                                                ${option.cost.toLocaleString('en-US')}
                                            </p>
                                        </div>
                                    </div>
                                </button>
                            ))}
                        </div>

                        {capacityInvestment > 0 && (
                            <div className="mt-4 p-4 bg-purple-50 rounded-lg">
                                <p className="text-sm text-gray-600 mb-2">New Total Capacity:</p>
                                <p className="text-2xl font-bold text-purple-600">
                                    {currentCapacity} → {newCapacity} units
                                </p>
                            </div>
                        )}
                    </div>

                    {/* Submit Button */}
                    <button
                        onClick={handleSubmit}
                        disabled={!isValid}
                        className={`w-full py-4 rounded-xl font-bold text-lg transition-all ${
                            isValid
                                ? 'gradient-bg text-white hover:shadow-2xl transform hover:scale-105'
                                : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                        }`}
                    >
                        {isValid ? 'Confirm Decision and Continue' : 'Please enter a valid MPS'}
                    </button>
                </div>

                {/* Right Column - MRP Calculations */}
                <div className="space-y-6">
                    {/* MRP Calculation */}
                    <div className="bg-white rounded-xl card-shadow p-6">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-lg font-bold text-gray-800">🧮 MRP Calculation</h3>
                            <button
                                onClick={() => setShowCalculations(!showCalculations)}
                                className="text-purple-600 text-sm font-medium hover:underline"
                            >
                                {showCalculations ? 'Hide' : 'Show Details'}
                            </button>
                        </div>

                        {mpsValue > 0 ? (
                            <div className="space-y-4">
                                {showCalculations && (
                                    <div className="bg-gray-50 rounded-lg p-4 mb-4 border border-gray-200">
                                        <p className="text-sm font-mono text-gray-700 mb-2">
                                            <strong>Box Requirement:</strong>
                                        </p>
                                        <p className="text-xs font-mono text-gray-600 mb-1">
                                            = MPS × 1 - Current Stock
                                        </p>
                                        <p className="text-xs font-mono text-gray-600 mb-3">
                                            = {mpsValue} × 1 - {boxes}
                                        </p>

                                        <p className="text-sm font-mono text-gray-700 mb-2">
                                            <strong>Label Requirement:</strong>
                                        </p>
                                        <p className="text-xs font-mono text-gray-600 mb-1">
                                            = MPS × 1 - Current Stock
                                        </p>
                                        <p className="text-xs font-mono text-gray-600">
                                            = {mpsValue} × 1 - {labels}
                                        </p>
                                    </div>
                                )}

                                <div className="space-y-3">
                                    <div className="p-4 bg-amber-50 rounded-lg border-2 border-amber-200">
                                        <p className="text-sm text-gray-600 mb-1">Box Needed:</p>
                                        <p className="text-2xl font-bold text-amber-700">
                                            {mrp.boxesNeeded} units
                                        </p>
                                        <p className="text-xs text-gray-500 mt-1">
                                            ({mpsValue} required - {boxes} available)
                                        </p>
                                    </div>

                                    <div className="p-4 bg-blue-50 rounded-lg border-2 border-blue-200">
                                        <p className="text-sm text-gray-600 mb-1">Labels Needed:</p>
                                        <p className="text-2xl font-bold text-blue-700">
                                            {mrp.labelsNeeded} units
                                        </p>
                                        <p className="text-xs text-gray-500 mt-1">
                                            ({mpsValue} required - {labels} available)
                                        </p>
                                    </div>
                                </div>

                                <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 rounded">
                                    <p className="text-sm text-yellow-800">
                                        <strong>📝 Note:</strong> These material requirements will be communicated to the Purchasing role.
                                    </p>
                                </div>
                            </div>
                        ) : (
                            <div className="text-center py-8">
                                <p className="text-gray-400 text-sm">
                                    Enter MPS quantity to see MRP calculation
                                </p>
                            </div>
                        )}
                    </div>

                    {/* Historical Performance */}
                    <div className="bg-white rounded-xl card-shadow p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">📈 Historical Performance</h3>

                        {gameState.history.length > 1 ? (
                            <div className="space-y-3">
                                {gameState.history.slice(-3).reverse().map((record, index) => (
                                    <div key={index} className="p-3 bg-gray-50 rounded-lg">
                                        <div className="flex justify-between items-center mb-2">
                                            <span className="text-sm font-medium text-gray-600">
                                                Turn {record.turn}
                                            </span>
                                            <span className={`text-sm font-bold ${
                                                record.efficiency >= 0.8 ? 'text-green-600' :
                                                record.efficiency >= 0.6 ? 'text-yellow-600' : 'text-red-600'
                                            }`}>
                                                {(record.efficiency * 100).toFixed(1)}%
                                            </span>
                                        </div>
                                        <div className="grid grid-cols-2 gap-2 text-xs">
                                            <div>
                                                <p className="text-gray-500">Production:</p>
                                                <p className="font-medium">{record.actualProduction}</p>
                                            </div>
                                            <div>
                                                <p className="text-gray-500">Scrap:</p>
                                                <p className="font-medium">{record.scrap}</p>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="text-center py-8">
                                <p className="text-gray-400 text-sm">
                                    No performance history yet
                                </p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

// Results Screen
function ResultsScreen({ gameState, turnResults, onContinue }) {
    const { mpsQuantity, actualProduction, scrap, efficiency, costs, crisis } = turnResults;
    
    return (
        <div className="min-h-screen bg-gray-50 p-6">
            <div className="max-w-5xl mx-auto">
                {/* Header */}
                <div className="bg-white rounded-xl card-shadow p-6 mb-6">
                    <h1 className="text-3xl font-bold text-gray-800 text-center">
                        Turn {gameState.currentTurn} Results
                    </h1>
                </div>

                {/* Crisis Alert */}
                {crisis && (
                    <div className="bg-red-50 border-2 border-red-300 rounded-xl p-6 mb-6">
                        <div className="flex items-start">
                            <span className="text-3xl mr-4">⚠️</span>
                            <div>
                                <h3 className="text-xl font-bold text-red-700 mb-2">Crisis: {crisis.name}</h3>
                                <p className="text-red-600">{crisis.effect}</p>
                            </div>
                        </div>
                    </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                    {/* Production Results */}
                    <div className="bg-white rounded-xl card-shadow p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">🏭 Production Results</h3>

                        <div className="space-y-4">
                            <div className="p-4 bg-blue-50 rounded-lg">
                                <p className="text-sm text-gray-600 mb-1">Planned Production (MPS):</p>
                                <p className="text-3xl font-bold text-blue-600">{mpsQuantity}</p>
                            </div>

                            <div className="p-4 bg-green-50 rounded-lg">
                                <p className="text-sm text-gray-600 mb-1">Actual Production:</p>
                                <p className="text-3xl font-bold text-green-600">{actualProduction}</p>
                            </div>

                            {scrap > 0 && (
                                <div className="p-4 bg-red-50 rounded-lg">
                                    <p className="text-sm text-gray-600 mb-1">Scrap/Waste:</p>
                                    <p className="text-3xl font-bold text-red-600">{scrap}</p>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* KPI Results */}
                    <div className="bg-white rounded-xl card-shadow p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">📊 Efficiency KPI</h3>

                        <div className="mb-6">
                            <div className="flex justify-between mb-2">
                                <span className="text-gray-600">Efficiency Index:</span>
                                <span className="font-bold text-2xl text-purple-600">
                                    {(efficiency * 100).toFixed(1)}%
                                </span>
                            </div>
                            <div className="w-full bg-gray-200 rounded-full h-6">
                                <div
                                    className={`h-6 rounded-full flex items-center justify-center text-sm text-white font-bold transition-all duration-500 ${
                                        efficiency >= 0.8 ? 'bg-green-500' :
                                        efficiency >= 0.6 ? 'bg-yellow-500' : 'bg-red-500'
                                    }`}
                                    style={{ width: `${efficiency * 100}%` }}
                                >
                                    {(efficiency * 100).toFixed(1)}%
                                </div>
                            </div>
                        </div>

                        <div className="space-y-2 text-sm">
                            <div className="flex justify-between p-3 bg-gray-50 rounded">
                                <span className="text-gray-600">Capacity Utilization:</span>
                                <span className="font-bold">
                                    {actualProduction} / {gameState.capacity}
                                </span>
                            </div>
                            <div className="flex justify-between p-3 bg-gray-50 rounded">
                                <span className="text-gray-600">Scrap Rate:</span>
                                <span className="font-bold text-red-600">
                                    {((scrap / mpsQuantity) * 100).toFixed(2)}%
                                </span>
                            </div>
                        </div>

                        <div className="mt-6 p-4 bg-purple-50 rounded-lg border-2 border-purple-200">
                            <p className="text-sm text-gray-700">
                                <strong>Formula:</strong> Efficiency = (Actual / Capacity) - Scrap Rate
                            </p>
                        </div>
                    </div>
                </div>

                {/* Cost Breakdown */}
                <div className="bg-white rounded-xl card-shadow p-6 mb-6">
                    <h3 className="text-lg font-bold text-gray-800 mb-4">💰 Cost Breakdown</h3>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div className="p-4 bg-amber-50 rounded-lg text-center">
                            <p className="text-xs text-gray-600 mb-1">Material</p>
                            <p className="text-xl font-bold text-amber-700">
                                ${costs.material.toLocaleString('en-US')}
                            </p>
                        </div>
                        <div className="p-4 bg-blue-50 rounded-lg text-center">
                            <p className="text-xs text-gray-600 mb-1">Conversion</p>
                            <p className="text-xl font-bold text-blue-700">
                                ${costs.conversion.toLocaleString('en-US')}
                            </p>
                        </div>
                        <div className="p-4 bg-green-50 rounded-lg text-center">
                            <p className="text-xs text-gray-600 mb-1">Capacity Investment</p>
                            <p className="text-xl font-bold text-green-700">
                                ${costs.investment.toLocaleString('en-US')}
                            </p>
                        </div>
                        <div className="p-4 bg-purple-50 rounded-lg text-center border-2 border-purple-300">
                            <p className="text-xs text-gray-600 mb-1">Total Cost</p>
                            <p className="text-xl font-bold text-purple-700">
                                ${costs.total.toLocaleString('en-US')}
                            </p>
                        </div>
                    </div>
                </div>

                {/* Performance Chart */}
                <div className="bg-white rounded-xl card-shadow p-6 mb-6">
                    <h3 className="text-lg font-bold text-gray-800 mb-4">📈 Efficiency Trend</h3>
                    <div className="space-y-2">
                        {gameState.history.filter(h => h.turn > 0).map((record, index) => (
                            <div key={index} className="flex items-center gap-3">
                                <span className="text-sm font-medium text-gray-600 w-16">Turn {record.turn}</span>
                                <div className="flex-1 bg-gray-200 rounded-full h-8 relative">
                                    <div
                                        className={`h-8 rounded-full flex items-center justify-end pr-3 transition-all duration-500 ${
                                            record.efficiency >= 0.8 ? 'bg-green-500' :
                                            record.efficiency >= 0.6 ? 'bg-yellow-500' : 'bg-red-500'
                                        }`}
                                        style={{ width: `${record.efficiency * 100}%` }}
                                    >
                                        <span className="text-white text-sm font-bold">{(record.efficiency * 100).toFixed(1)}%</span>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Continue Button */}
                <div className="text-center">
                    <button
                        onClick={onContinue}
                        className="gradient-bg text-white font-bold text-xl px-12 py-4 rounded-full hover:shadow-2xl transform hover:scale-105 transition-all duration-300"
                    >
                        {gameState.currentTurn < GAME_CONFIG.totalTurns ? 'Next Turn' : 'Finish Simulation'}
                    </button>
                </div>
            </div>
        </div>
    );
}

// Final Summary Screen
function FinalSummary({ gameState, onRestart }) {
    const avgEfficiency = gameState.history.length > 1
        ? gameState.history.slice(1).reduce((sum, h) => sum + h.efficiency, 0) / (gameState.history.length - 1)
        : 0;
    
    const totalProduction = gameState.history.slice(1).reduce((sum, h) => sum + h.actualProduction, 0);
    const totalScrap = gameState.history.slice(1).reduce((sum, h) => sum + h.scrap, 0);
    
    return (
        <div className="min-h-screen gradient-bg flex items-center justify-center p-6">
            <div className="bg-white rounded-3xl card-shadow p-12 max-w-4xl w-full">
                <div className="text-center mb-8">
                    <h1 className="text-5xl font-bold text-gray-800 mb-4">🎉 Simulation Complete!</h1>
                    <p className="text-xl text-gray-600">6-Turn Performance Summary</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                    <div className="p-6 bg-purple-50 rounded-xl text-center">
                        <p className="text-gray-600 mb-2">Average Efficiency</p>
                        <p className="text-4xl font-bold text-purple-600">
                            {(avgEfficiency * 100).toFixed(1)}%
                        </p>
                    </div>
                    <div className="p-6 bg-green-50 rounded-xl text-center">
                        <p className="text-gray-600 mb-2">Total Production</p>
                        <p className="text-4xl font-bold text-green-600">
                            {totalProduction}
                        </p>
                    </div>
                    <div className="p-6 bg-red-50 rounded-xl text-center">
                        <p className="text-gray-600 mb-2">Total Scrap</p>
                        <p className="text-4xl font-bold text-red-600">
                            {totalScrap}
                        </p>
                    </div>
                </div>

                <div className="bg-gray-50 rounded-xl p-6 mb-8">
                    <h3 className="text-xl font-bold text-gray-800 mb-4">Turn-by-Turn Performance</h3>
                    <div className="grid grid-cols-6 gap-3">
                        {gameState.history.filter(h => h.turn > 0).map((record, index) => {
                            const maxValue = Math.max(...gameState.history.filter(h => h.turn > 0).map(h => h.actualProduction + h.scrap));
                            const productionHeight = (record.actualProduction / maxValue) * 200;
                            const scrapHeight = (record.scrap / maxValue) * 200;
                            return (
                                <div key={index} className="flex flex-col items-center">
                                    <div className="flex-1 flex flex-col justify-end items-center w-full" style={{ height: '200px' }}>
                                        <div className="w-full bg-green-500 rounded-t" style={{ height: `${productionHeight}px` }}>
                                            <div className="text-xs text-white text-center pt-1 font-bold">{record.actualProduction}</div>
                                        </div>
                                        {record.scrap > 0 && (
                                            <div className="w-full bg-red-500" style={{ height: `${scrapHeight}px` }}>
                                                <div className="text-xs text-white text-center pt-1 font-bold">{record.scrap}</div>
                                            </div>
                                        )}
                                    </div>
                                    <div className="mt-2 text-sm font-medium text-gray-700">Turn {record.turn}</div>
                                </div>
                            );
                        })}
                    </div>
                    <div className="flex justify-center gap-6 mt-4">
                        <div className="flex items-center gap-2">
                            <div className="w-4 h-4 bg-green-500 rounded"></div>
                            <span className="text-sm text-gray-600">Production</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <div className="w-4 h-4 bg-red-500 rounded"></div>
                            <span className="text-sm text-gray-600">Scrap</span>
                        </div>
                    </div>
                </div>

                <div className="bg-blue-50 border-l-4 border-blue-500 p-6 mb-8">
                    <h4 className="font-bold text-blue-800 mb-2">📊 Final Evaluation</h4>
                    <p className="text-blue-700">
                        {avgEfficiency >= 0.8
                            ? "Excellent! You operated with very high efficiency. Your production planning is optimized."
                            : avgEfficiency >= 0.6
                            ? "Good! You demonstrated efficient work. Small improvements can make it even better."
                            : "Room for Improvement. Capacity planning and scrap control can be enhanced."}
                    </p>
                </div>

                <div className="text-center">
                    <button
                        onClick={onRestart}
                        className="gradient-bg text-white font-bold text-xl px-12 py-4 rounded-full hover:shadow-2xl transform hover:scale-105 transition-all duration-300"
                    >
                        Start New Simulation
                    </button>
                </div>
            </div>
        </div>
    );
}

// Main App Component
function App() {
    const [screen, setScreen] = useState('home'); // 'home', 'production', 'results', 'final'
    const [gameState, setGameState] = useState(initialGameState);
    const [turnResults, setTurnResults] = useState(null);

    const handleStartTurn = () => {
        setScreen('production');
    };

    const handleSubmitDecision = (decision) => {
        // Calculate results
        const { mpsQuantity, capacityInvestment, mrp } = decision;

        // Random crisis (20% chance)
        const crisis = Math.random() < 0.2 ? CRISIS_SCENARIOS[Math.floor(Math.random() * CRISIS_SCENARIOS.length)] : null;

        // Generate random values for next turn (simulating other roles' decisions)
        // Materials from Purchasing role: 400-900 boxes, 400-800 labels
        const nextBoxSupply = Math.floor(Math.random() * 500) + 400; // 400-900
        const nextLabelSupply = Math.floor(Math.random() * 400) + 400; // 400-800

        // Production target from Sales/Demand role: 1500-2500 units
        const nextSystemRequirement = Math.floor(Math.random() * 1000) + 1500; // 1500-2500
        
        // Calculate actual production with potential scrap
        let scrapRate = 0.02; // Normal scrap rate is 2%
        let costMultiplier = 1;
        let productionCancelled = false;

        if (crisis) {
            if (crisis.scrapIncrease) scrapRate = crisis.scrapIncrease; // Crisis sets the scrap rate
            if (crisis.costMultiplier) costMultiplier = crisis.costMultiplier;
            if (crisis.productionCancel) productionCancelled = true;
        }
        
        let actualProduction = mpsQuantity;
        let scrap = 0;
        
        if (productionCancelled) {
            actualProduction = 0;
            scrap = mpsQuantity;
        } else {
            // Always apply scrap rate (either normal 5% or crisis-increased rate)
            scrap = Math.floor(mpsQuantity * scrapRate);
            actualProduction = mpsQuantity - scrap;
        }
        
        // Calculate efficiency
        const newCapacity = gameState.capacity + capacityInvestment.increase;
        const capacityUtilization = actualProduction / newCapacity;
        const fireRate = scrap / mpsQuantity;
        const efficiency = Math.max(0, capacityUtilization - fireRate);
        
        // Calculate costs
        const materialCost = (mrp.boxesNeeded * GAME_CONFIG.boxCost + mrp.labelsNeeded * GAME_CONFIG.labelCost);
        const conversionCost = (actualProduction * GAME_CONFIG.conversionCost * costMultiplier);
        const investmentCost = capacityInvestment.cost;
        const totalCost = materialCost + conversionCost + investmentCost;
        
        const results = {
            mpsQuantity,
            actualProduction,
            scrap,
            efficiency,
            costs: {
                material: materialCost,
                conversion: conversionCost,
                investment: investmentCost,
                total: totalCost
            },
            crisis
        };
        
        // Update game state
        // Inventory replenishes each turn with variable amounts (simulating Purchasing role)
        const newInventory = {
            boxes: nextBoxSupply, // Random supply from Purchasing (400-900)
            labels: nextLabelSupply, // Random supply from Purchasing (400-800)
            finishedProducts: gameState.inventory.finishedProducts + actualProduction
        };
        
        const newHistory = [...gameState.history, {
            turn: gameState.currentTurn,
            efficiency,
            actualProduction,
            scrap
        }];
        
        setGameState({
            ...gameState,
            capacity: newCapacity,
            inventory: newInventory,
            systemRequirement: nextSystemRequirement, // Update demand target for next turn
            history: newHistory,
            totalCost: gameState.totalCost + totalCost
        });
        
        setTurnResults(results);
        setScreen('results');
    };

    const handleContinue = () => {
        if (gameState.currentTurn < GAME_CONFIG.totalTurns) {
            setGameState({
                ...gameState,
                currentTurn: gameState.currentTurn + 1
            });
            setScreen('home');
        } else {
            setScreen('final');
        }
    };

    const handleRestart = () => {
        setGameState(initialGameState);
        setTurnResults(null);
        setScreen('home');
    };

    const handleBackToHome = () => {
        setScreen('home');
    };

    const handleGoToLogistics = () => {
        setScreen('logistics');
    };

    return (
        <div>
            {screen === 'home' && (
                <HomeScreen 
                    onStartTurn={handleStartTurn}
                    currentTurn={gameState.currentTurn}
                    totalTurns={GAME_CONFIG.totalTurns}
                    onGoToLogistics={handleGoToLogistics}
                />
            )}
            {screen === 'production' && (
                <ProductionScreen 
                    gameState={gameState}
                    onSubmitDecision={handleSubmitDecision}
                    onBackToHome={handleBackToHome}
                />
            )}
            {screen === 'logistics' && (
                <LogisticsScreen 
                    onBackToHome={handleBackToHome}
                />
            )}
            {screen === 'results' && (
                <ResultsScreen 
                    gameState={gameState}
                    turnResults={turnResults}
                    onContinue={handleContinue}
                />
            )}
            {screen === 'final' && (
                <FinalSummary 
                    gameState={gameState}
                    onRestart={handleRestart}
                />
            )}
        </div>
    );
}

// Render the app
const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<App />);
