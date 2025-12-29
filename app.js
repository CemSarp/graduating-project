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

// Sales Configuration
const SALES_CONFIG = {
    initialDemandHistory: [
        { turn: -2, demand: 1500 },
        { turn: -1, demand: 1650 },
        { turn: 0, demand: 1800 }
    ],
    demandVariability: 0.15,  // ±15% randomness
    smoothingAlpha: 0.3,      // For exponential smoothing
    basePrice: 25,            // Base selling price per unit
    marketGrowthRate: 0.05    // 5% market growth per turn
};

// Purchasing Configuration
const PURCHASING_CONFIG = {
    orderingCost: 100, // Cost per order
    budgetLimit: 10000, // Initial budget per turn
    // Dynamic Requirement Function
    getMaterialRequirement: (turn) => {
        // Variable demand between 700 and 2000
        const base = 700;
        const variance = 1300; // 2000 - 700
        const randomFactor = Math.sin(turn * 999) * 0.5 + 0.5; // Pseudo-random 0-1
        return Math.floor(base + (variance * randomFactor));
    },
    calculateEOQ: (demand) => {
        // EOQ = Sqrt((2 * Demand * OrderingCost) / HoldingCost)
        return Math.round(Math.sqrt((2 * demand * 100) / 2));
    },
};

// Supplier Data
const SUPPLIERS = [
    {
        id: 1,
        name: "Alpha Supplies",
        prices: { boxes: 10, labels: 5 },
        leadTime: 1,
        quality: 0.98,
        reliability: 0.95
    },
    {
        id: 2,
        name: "Beta Materials",
        prices: { boxes: 9, labels: 4.5 },
        leadTime: 2,
        quality: 0.95,
        reliability: 0.90
    },
    {
        id: 3,
        name: "Gamma Corp",
        prices: { boxes: 12, labels: 6 },
        leadTime: 1,
        quality: 0.99,
        reliability: 0.99
    },
    {
        id: 4,
        name: "Delta Traders",
        prices: { boxes: 8, labels: 4 },
        leadTime: 3,
        quality: 0.90,
        reliability: 0.85
    }
];

// Purchasing Crisis Scenarios
const PURCHASING_CRISES = [
    {
        id: 1,
        name: "Supplier Strike",
        effect: "Material prices increased by 50%",
        priceMultiplier: 1.5
    },
    {
        id: 2,
        name: "Logistics Delay",
        effect: "Expedited shipping required (+500% Ordering Cost)",
        orderingCostMultiplier: 5
    },
    {
        id: 3,
        name: "Quality Control Failure",
        effect: "20% of received materials rejected",
        quantityMultiplier: 0.8
    }
];

// Strategic Decision Options
const STRATEGIC_DECISIONS = [
    {
        id: 'marketing',
        question: 'Marketing Investment Strategy',
        description: 'Invest in marketing to boost demand',
        options: [
            {
                value: 'none',
                label: 'No Investment (₺0)',
                effect: 'No change to demand',
                demandImpact: 0,
                cost: 0
            },
            {
                value: 'basic',
                label: 'Basic Campaign (₺5,000)',
                effect: '+5% demand boost',
                demandImpact: 0.05,
                cost: 5000
            },
            {
                value: 'premium',
                label: 'Premium Campaign (₺15,000)',
                effect: '+12% demand boost',
                demandImpact: 0.12,
                cost: 15000
            }
        ]
    },
    {
        id: 'pricing',
        question: 'Pricing Strategy',
        description: 'Adjust product pricing to optimize revenue',
        options: [
            {
                value: 'discount',
                label: 'Discount Pricing (-10%)',
                effect: '+8% demand, -10% revenue per unit',
                demandImpact: 0.08,
                priceMultiplier: 0.9
            },
            {
                value: 'standard',
                label: 'Standard Pricing',
                effect: 'No change',
                demandImpact: 0,
                priceMultiplier: 1.0
            },
            {
                value: 'premium',
                label: 'Premium Pricing (+15%)',
                effect: '-5% demand, +15% revenue per unit',
                demandImpact: -0.05,
                priceMultiplier: 1.15
            }
        ]
    },
    {
        id: 'logistics_support',
        question: 'Logistics Performance Incentive',
        description: 'Pay drivers extra for faster delivery',
        options: [
            {
                value: 'none',
                label: 'No Incentive',
                effect: 'No change to logistics efficiency',
                logisticsImpact: 0,
                cost: 0
            },
            {
                value: 'bonus',
                label: 'Performance Bonus (+₺3,000)',
                effect: '+10% logistics efficiency (display only)',
                logisticsImpact: 0.10,
                cost: 3000
            }
        ]
    },
    {
        id: 'quality_investment',
        question: 'Quality Control Investment',
        description: 'Invest in quality to reduce production scrap',
        options: [
            {
                value: 'none',
                label: 'No Investment',
                effect: 'Normal scrap rate',
                scrapReduction: 0,
                cost: 0
            },
            {
                value: 'basic',
                label: 'Quality Audit (₺2,000)',
                effect: '-2% production scrap (display only)',
                scrapReduction: 0.02,
                cost: 2000
            }
        ]
    }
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
    cumulativeEfficiency: 0,
    salesData: {
        demandHistory: SALES_CONFIG.initialDemandHistory,
        forecastHistory: [],
        currentForecast: null,
        actualDemand: null,
        forecastAccuracy: null,
        strategicDecisions: {
            marketing: 'none',
            pricing: 'standard',
            logistics_support: 'none',
            quality_investment: 'none'
        },
        revenue: 0,
        totalRevenue: 0
    },
    purchasing: {
        currentTurn: 1,
        inventory: {
            boxes: 500,
            labels: 500
        },
        budget: 10000,
        history: [],
        totalCost: 0
    }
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

// Helper Functions for Sales Forecasting

// Calculate Moving Average forecast
function calculateMovingAverage(demandHistory) {
    const recentDemands = demandHistory.slice(-3).map(d => d.demand);
    const sum = recentDemands.reduce((a, b) => a + b, 0);
    return Math.round(sum / recentDemands.length);
}

// Calculate Exponential Smoothing forecast
function calculateExponentialSmoothing(demandHistory, alpha = 0.3) {
    if (demandHistory.length < 2) return demandHistory[0].demand;

    let forecast = demandHistory[0].demand;
    for (let i = 1; i < demandHistory.length; i++) {
        forecast = alpha * demandHistory[i].demand + (1 - alpha) * forecast;
    }
    return Math.round(forecast);
}

// Generate actual demand with randomness
function generateActualDemand(forecast, variability = 0.15) {
    const randomFactor = 1 + (Math.random() * 2 - 1) * variability; // ±15%
    return Math.round(forecast * randomFactor);
}

// Calculate forecast accuracy KPI
function calculateForecastAccuracy(forecast, actualDemand) {
    const error = Math.abs(actualDemand - forecast);
    const accuracy = 1 - (error / actualDemand);
    return Math.max(0, accuracy); // Ensure non-negative
}

// Get total strategic decision cost
function getTotalStrategicCost(strategicChoices) {
    let total = 0;
    Object.entries(strategicChoices).forEach(([key, value]) => {
        const decision = STRATEGIC_DECISIONS.find(d => d.id === key);
        if (!decision) return;

        const option = decision.options.find(o => o.value === value);
        if (!option) return;

        total += option.cost || 0;
    });
    return total;
}

// Get price multiplier from pricing strategy
function getPriceMultiplier(strategicChoices) {
    const pricingDecision = STRATEGIC_DECISIONS.find(d => d.id === 'pricing');
    if (!pricingDecision) return 1.0;

    const selectedOption = pricingDecision.options.find(
        o => o.value === strategicChoices.pricing
    );
    if (!selectedOption) return 1.0;

    return selectedOption.priceMultiplier || 1.0;
}

// Home Screen Component
function HomeScreen({ onStartTurn, currentTurn, totalTurns, onGoToLogistics, onGoToSales, onGoToPurchasing }) {
    return (
        <div className="min-h-screen gradient-bg flex items-center justify-center p-6">
            <div className="bg-white rounded-3xl card-shadow p-12 max-w-2xl w-full">
                <div className="text-center">
                    <h1 className="text-5xl font-bold text-gray-800 mb-4">Label & Co.</h1>
                    <h2 className="text-2xl text-gray-600 mb-8">Supply Chain Simulation</h2>

                    <div className="bg-purple-50 rounded-2xl p-8 mb-8">
                        <p className="text-lg text-gray-700 mb-4">
                            Explore the <span className="font-bold text-purple-600">Supply Chain Modules</span>:
                        </p>
                        <ul className="text-left text-gray-700 space-y-2 mb-6">
                            <li>📊 <strong>Sales:</strong> Forecast demand and make strategic decisions</li>
                            <li>🏭 <strong>Production:</strong> Optimize production planning (MRP)</li>
                            <li>🛒 <strong>Purchasing:</strong> Manage suppliers and material orders</li>
                            <li>🚚 <strong>Logistics:</strong> Design efficient delivery routes (VRP)</li>
                        </ul>
                        <p className="text-sm text-gray-600 italic border-l-4 border-purple-400 pl-4">
                            NOTE: Each module operates independently.
                            Your decisions in each role affect only that role's KPIs.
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
                            onClick={onGoToSales}
                            className="w-full bg-green-600 text-white font-bold text-xl px-12 py-4 rounded-full hover:bg-green-700 hover:shadow-2xl transform hover:scale-105 transition-all duration-300"
                        >
                            📊 Go to Sales Forecasting Module
                        </button>

                        <button
                            onClick={onStartTurn}
                            className="w-full gradient-bg text-white font-bold text-xl px-12 py-4 rounded-full hover:shadow-2xl transform hover:scale-105 transition-all duration-300"
                        >
                            🏭 {currentTurn === 1 ? 'Go to Production Module' : 'Go to Production Module'}
                        </button>

                        <button
                            onClick={onGoToPurchasing}
                            className="w-full bg-orange-600 text-white font-bold text-xl px-12 py-4 rounded-full hover:bg-orange-700 hover:shadow-2xl transform hover:scale-105 transition-all duration-300"
                        >
                            🛒 Go to Purchasing Module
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

// Sales Forecasting Screen
function SalesScreen({ gameState, onSubmitDecision, onBackToHome }) {
    const [forecastValue, setForecastValue] = useState('');
    const [forecastMethod, setForecastMethod] = useState('moving_average');
    const [strategicChoices, setStrategicChoices] = useState({
        marketing: 'none',
        pricing: 'standard',
        logistics_support: 'none',
        quality_investment: 'none'
    });
    const [showMethodDetails, setShowMethodDetails] = useState(false);

    // Safety check: ensure salesData exists with all required properties
    const salesData = (gameState && gameState.salesData) || {
        demandHistory: SALES_CONFIG.initialDemandHistory,
        forecastHistory: [],
        strategicDecisions: {
            marketing: 'none',
            pricing: 'standard',
            logistics_support: 'none',
            quality_investment: 'none'
        }
    };

    // Calculate suggested forecast based on method
    const suggestedForecast = forecastMethod === 'moving_average'
        ? calculateMovingAverage(salesData.demandHistory)
        : calculateExponentialSmoothing(salesData.demandHistory, SALES_CONFIG.smoothingAlpha);

    // Calculate total strategic cost
    const totalStrategicCost = getTotalStrategicCost(strategicChoices);

    // Get price multiplier
    const priceMultiplier = getPriceMultiplier(strategicChoices);

    // Calculate potential revenue
    const potentialRevenue = forecastValue
        ? parseInt(forecastValue) * SALES_CONFIG.basePrice * priceMultiplier
        : 0;

    const handleSubmit = () => {
        if (forecastValue && parseInt(forecastValue) > 0) {
            onSubmitDecision({
                forecast: parseInt(forecastValue),
                forecastMethod,
                strategicChoices
            });
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 p-6">
            {/* Header */}
            <div className="max-w-7xl mx-auto mb-6">
                <div className="bg-white rounded-xl card-shadow p-6 flex justify-between items-center">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-800">📊 Sales Forecasting</h1>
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
                {/* Left Column - Historical Data & Market Info */}
                <div className="space-y-6">
                    {/* Historical Demand Data */}
                    <div className="bg-white rounded-xl card-shadow p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">
                            📊 Historical Demand Data
                        </h3>
                        <div className="space-y-3">
                            {salesData.demandHistory.map((record, index) => (
                                <div key={index} className="p-3 bg-blue-50 rounded-lg">
                                    <div className="flex justify-between">
                                        <span className="text-gray-600">Turn {record.turn}:</span>
                                        <span className="font-bold text-blue-700">
                                            {record.demand} units
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                        <p className="text-xs text-gray-500 mt-3 italic">
                            Use this historical data to forecast Turn {gameState.currentTurn} demand
                        </p>
                    </div>

                    {/* Market Information */}
                    <div className="bg-white rounded-xl card-shadow p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">
                            📈 Market Information
                        </h3>
                        <div className="space-y-2 text-sm">
                            <div className="flex justify-between p-2 bg-gray-50 rounded">
                                <span className="text-gray-600">Market Growth Rate:</span>
                                <span className="font-bold text-green-600">+5% per turn</span>
                            </div>
                            <div className="flex justify-between p-2 bg-gray-50 rounded">
                                <span className="text-gray-600">Base Price:</span>
                                <span className="font-bold">₺{SALES_CONFIG.basePrice}</span>
                            </div>
                            <div className="flex justify-between p-2 bg-gray-50 rounded">
                                <span className="text-gray-600">Demand Volatility:</span>
                                <span className="font-bold text-yellow-600">±15%</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Middle Column - Demand Trend & Strategic Decisions */}
                <div className="space-y-6">
                    {/* Demand Trend Visualization */}
                    <div className="bg-white rounded-xl card-shadow p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">
                            📈 Demand Trend
                        </h3>

                        <div className="flex items-end justify-around h-48 bg-gray-50 rounded-lg p-4">
                            {salesData.demandHistory.map((record, index) => {
                                const forecastNum = parseInt(forecastValue) || 0;
                                const allValues = [...salesData.demandHistory.map(r => r.demand), forecastNum].filter(v => v > 0);
                                const minDemand = Math.min(...allValues);
                                const maxDemand = Math.max(...allValues);

                                // Use fixed pixel heights for better visibility (100-160px range)
                                const range = maxDemand - minDemand;
                                const heightPx = range > 0
                                    ? 100 + ((record.demand - minDemand) / range) * 60
                                    : 130;

                                return (
                                    <div className="flex flex-col items-center" key={index}>
                                        <div className="text-xs font-bold text-gray-700 mb-1">
                                            {record.demand}
                                        </div>
                                        <div
                                            className="w-16 bg-gradient-to-t from-blue-500 to-blue-300 rounded-t transition-all duration-300"
                                            style={{ height: `${heightPx}px` }}
                                        ></div>
                                        <div className="text-xs text-gray-500 mt-2">
                                            T{record.turn}
                                        </div>
                                    </div>
                                );
                            })}

                            {/* Forecast prediction bar */}
                            {forecastValue && parseInt(forecastValue) > 0 && (
                                <div className="flex flex-col items-center">
                                    <div className="text-xs font-bold text-purple-700 mb-1">
                                        {forecastValue}
                                    </div>
                                    <div
                                        className="w-16 bg-gradient-to-t from-purple-500 to-purple-300 rounded-t border-2 border-dashed border-purple-600 transition-all duration-300"
                                        style={{
                                            height: `${(() => {
                                                const forecastNum = parseInt(forecastValue);
                                                const allValues = [...salesData.demandHistory.map(r => r.demand), forecastNum].filter(v => v > 0);
                                                const minDemand = Math.min(...allValues);
                                                const maxDemand = Math.max(...allValues);
                                                const range = maxDemand - minDemand;

                                                return range > 0
                                                    ? 100 + ((forecastNum - minDemand) / range) * 60
                                                    : 130;
                                            })()}px`
                                        }}
                                    ></div>
                                    <div className="text-xs text-purple-600 mt-2 font-bold">
                                        Forecast
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Strategic Decisions */}
                    <div className="bg-white rounded-xl card-shadow p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">
                            💡 Strategic Decisions
                        </h3>
                        <p className="text-xs text-gray-500 mb-2">
                            Make strategic choices that could impact other departments
                        </p>
                        <p className="text-xs text-purple-600 font-semibold mb-4 italic">
                            (Display only - for demo purposes)
                        </p>

                        <div className="space-y-4">
                            {STRATEGIC_DECISIONS.map((decision) => (
                                <div key={decision.id} className="border border-gray-200 rounded-lg p-3">
                                    <h4 className="font-bold text-gray-800 mb-1 text-sm">
                                        {decision.question}
                                    </h4>
                                    <p className="text-xs text-gray-500 mb-2">
                                        {decision.description}
                                    </p>

                                    <div className="space-y-2">
                                        {decision.options.map((option) => (
                                            <button
                                                key={option.value}
                                                onClick={() => setStrategicChoices({
                                                    ...strategicChoices,
                                                    [decision.id]: option.value
                                                })}
                                                className={`w-full p-2 rounded-lg border-2 transition-all text-left ${
                                                    strategicChoices[decision.id] === option.value
                                                        ? 'border-purple-500 bg-purple-50'
                                                        : 'border-gray-200 hover:border-purple-300'
                                                }`}
                                            >
                                                <div className="flex justify-between items-start">
                                                    <div>
                                                        <p className="font-semibold text-xs text-gray-800">
                                                            {option.label}
                                                        </p>
                                                        <p className="text-[10px] text-gray-600 mt-1">
                                                            {option.effect}
                                                        </p>
                                                    </div>
                                                    {option.cost > 0 && (
                                                        <span className="text-xs font-bold text-red-600">
                                                            ₺{option.cost.toLocaleString()}
                                                        </span>
                                                    )}
                                                </div>
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Right Column - Forecast Method, Input & Summary */}
                <div className="space-y-6">
                    {/* Forecast Method Selection */}
                    <div className="bg-white rounded-xl card-shadow p-6">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-lg font-bold text-gray-800">
                                🧮 Forecast Method
                            </h3>
                            <button
                                onClick={() => setShowMethodDetails(!showMethodDetails)}
                                className="text-purple-600 text-sm font-medium hover:underline"
                            >
                                {showMethodDetails ? 'Hide' : 'Show'} Formula
                            </button>
                        </div>

                        <div className="space-y-3">
                            <button
                                onClick={() => setForecastMethod('moving_average')}
                                className={`w-full p-4 rounded-lg border-2 transition-all ${
                                    forecastMethod === 'moving_average'
                                        ? 'border-purple-500 bg-purple-50'
                                        : 'border-gray-200 hover:border-purple-300'
                                }`}
                            >
                                <p className="font-bold text-gray-800">Moving Average</p>
                                <p className="text-xs text-gray-600 mt-1">
                                    Average of last 3 turns
                                </p>
                            </button>

                            <button
                                onClick={() => setForecastMethod('exponential_smoothing')}
                                className={`w-full p-4 rounded-lg border-2 transition-all ${
                                    forecastMethod === 'exponential_smoothing'
                                        ? 'border-purple-500 bg-purple-50'
                                        : 'border-gray-200 hover:border-purple-300'
                                }`}
                            >
                                <p className="font-bold text-gray-800">Exponential Smoothing</p>
                                <p className="text-xs text-gray-600 mt-1">
                                    Weighted recent data (α=0.3)
                                </p>
                            </button>
                        </div>

                        {showMethodDetails && (
                            <div className="mt-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
                                {forecastMethod === 'moving_average' ? (
                                    <div>
                                        <p className="text-sm font-mono text-gray-700 mb-2">
                                            F_t = (D_t-1 + D_t-2 + D_t-3) / 3
                                        </p>
                                        {salesData.demandHistory.length >= 3 && (
                                            <p className="text-xs font-mono text-gray-600">
                                                = ({salesData.demandHistory[2].demand} + {salesData.demandHistory[1].demand} + {salesData.demandHistory[0].demand}) / 3
                                            </p>
                                        )}
                                        <p className="text-xs font-mono text-purple-600 mt-2 font-bold">
                                            Suggested: {suggestedForecast}
                                        </p>
                                    </div>
                                ) : (
                                    <div>
                                        <p className="text-sm font-mono text-gray-700 mb-2">
                                            F_t = α × D_t-1 + (1-α) × F_t-1
                                        </p>
                                        <p className="text-xs text-gray-600">
                                            α = {SALES_CONFIG.smoothingAlpha} (smoothing factor)
                                        </p>
                                        <p className="text-xs font-mono text-purple-600 mt-2 font-bold">
                                            Suggested: {suggestedForecast}
                                        </p>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Forecast Input */}
                    <div className="bg-white rounded-xl card-shadow p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">
                            📝 Your Forecast
                        </h3>

                        <label className="block text-gray-700 font-medium mb-2">
                            Demand Forecast for Turn {gameState.currentTurn}
                        </label>
                        <input
                            type="number"
                            value={forecastValue}
                            onChange={(e) => setForecastValue(e.target.value)}
                            className="w-full border-2 border-gray-300 rounded-lg px-4 py-3 text-lg focus:border-purple-500 focus:outline-none"
                            placeholder="Enter demand forecast"
                            min="0"
                        />
                        <p className="text-xs text-gray-500 mt-1">
                            Suggested: {suggestedForecast} units (range: {Math.floor(suggestedForecast * 0.85)} - {Math.ceil(suggestedForecast * 1.15)})
                        </p>

                        {forecastValue && parseInt(forecastValue) > 0 && (
                            <div className="mt-4 p-4 bg-blue-50 rounded-lg">
                                <p className="text-sm text-gray-600 mb-1">Potential Revenue:</p>
                                <p className="text-2xl font-bold text-blue-600">
                                    ₺{potentialRevenue.toLocaleString()}
                                </p>
                                <p className="text-xs text-gray-500 mt-1">
                                    ({forecastValue} units × ₺{(SALES_CONFIG.basePrice * priceMultiplier).toFixed(2)})
                                </p>
                            </div>
                        )}
                    </div>

                    {/* Strategic Decisions Summary */}
                    <div className="bg-white rounded-xl card-shadow p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">
                            💰 Decision Cost Summary
                        </h3>

                        <div className="space-y-2 text-sm">
                            {Object.entries(strategicChoices).map(([key, value]) => {
                                const decision = STRATEGIC_DECISIONS.find(d => d.id === key);
                                if (!decision) return null;

                                const option = decision.options.find(o => o.value === value);
                                if (!option || !option.cost || option.cost === 0) return null;

                                return (
                                    <div key={key} className="flex justify-between p-2 bg-gray-50 rounded">
                                        <span className="text-gray-600 text-xs">{decision.question}:</span>
                                        <span className="font-bold text-red-600 text-xs">
                                            ₺{(option.cost || 0).toLocaleString()}
                                        </span>
                                    </div>
                                );
                            })}
                        </div>

                        <div className="mt-4 pt-4 border-t border-gray-200">
                            <div className="flex justify-between">
                                <span className="font-bold text-gray-800">Total Investment:</span>
                                <span className="text-xl font-bold text-purple-600">
                                    ₺{(totalStrategicCost || 0).toLocaleString()}
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Submit Button */}
                    <button
                        onClick={handleSubmit}
                        disabled={!forecastValue || parseInt(forecastValue) <= 0}
                        className={`w-full py-4 rounded-xl font-bold text-lg transition-all ${
                            forecastValue && parseInt(forecastValue) > 0
                                ? 'gradient-bg text-white hover:shadow-2xl transform hover:scale-105'
                                : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                        }`}
                    >
                        {forecastValue && parseInt(forecastValue) > 0
                            ? 'Submit Forecast and Continue'
                            : 'Enter forecast to continue'}
                    </button>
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

// Sales Results Screen
function SalesResultsScreen({ gameState, turnResults, onContinue }) {
    const {
        forecast,
        forecastMethod,
        actualDemand,
        forecastError,
        forecastAccuracy,
        revenue,
        strategicDecisions,
        strategicCosts
    } = turnResults;

    return (
        <div className="min-h-screen bg-gray-50 p-6">
            <div className="max-w-5xl mx-auto">
                {/* Header */}
                <div className="bg-white rounded-xl card-shadow p-6 mb-6">
                    <h1 className="text-3xl font-bold text-gray-800 text-center">
                        Turn {gameState.currentTurn} - Sales Results
                    </h1>
                </div>

                {/* Forecast vs Actual */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                    <div className="bg-white rounded-xl card-shadow p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">
                            📊 Demand Forecast vs Actual
                        </h3>

                        <div className="space-y-4">
                            <div className="p-4 bg-blue-50 rounded-lg">
                                <p className="text-sm text-gray-600 mb-1">Your Forecast:</p>
                                <p className="text-3xl font-bold text-blue-600">{forecast}</p>
                            </div>

                            <div className="p-4 bg-green-50 rounded-lg">
                                <p className="text-sm text-gray-600 mb-1">Actual Demand:</p>
                                <p className="text-3xl font-bold text-green-600">{actualDemand}</p>
                            </div>

                            <div className={`p-4 rounded-lg ${
                                forecastError <= forecast * 0.05 ? 'bg-green-50' :
                                forecastError <= forecast * 0.10 ? 'bg-yellow-50' : 'bg-red-50'
                            }`}>
                                <p className="text-sm text-gray-600 mb-1">Forecast Error:</p>
                                <p className={`text-3xl font-bold ${
                                    forecastError <= forecast * 0.05 ? 'text-green-600' :
                                    forecastError <= forecast * 0.10 ? 'text-yellow-600' : 'text-red-600'
                                }`}>
                                    {forecastError} units
                                </p>
                                <p className="text-xs text-gray-500 mt-1">
                                    ({((forecastError / actualDemand) * 100).toFixed(1)}% deviation)
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* KPI Card */}
                    <div className="bg-white rounded-xl card-shadow p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">
                            🎯 Forecast Accuracy KPI
                        </h3>

                        <div className="mb-6">
                            <div className="flex justify-between mb-2">
                                <span className="text-gray-600">Accuracy Score:</span>
                                <span className="font-bold text-2xl text-purple-600">
                                    {(forecastAccuracy * 100).toFixed(1)}%
                                </span>
                            </div>
                            <div className="w-full bg-gray-200 rounded-full h-6">
                                <div
                                    className={`h-6 rounded-full flex items-center justify-center text-sm text-white font-bold transition-all duration-500 ${
                                        forecastAccuracy >= 0.95 ? 'bg-green-500' :
                                        forecastAccuracy >= 0.85 ? 'bg-yellow-500' : 'bg-red-500'
                                    }`}
                                    style={{ width: `${forecastAccuracy * 100}%` }}
                                >
                                    {(forecastAccuracy * 100).toFixed(1)}%
                                </div>
                            </div>
                        </div>

                        <div className="bg-purple-50 rounded-lg p-4 border-2 border-purple-200">
                            <p className="text-sm text-gray-700 mb-2">
                                <strong>Formula:</strong>
                            </p>
                            <p className="text-xs font-mono text-gray-600">
                                Accuracy = 1 - (|D_t - F_t| / D_t)
                            </p>
                            <p className="text-xs font-mono text-gray-600 mt-1">
                                = 1 - ({forecastError} / {actualDemand})
                            </p>
                            <p className="text-xs font-mono text-purple-600 mt-2">
                                = {(forecastAccuracy * 100).toFixed(1)}%
                            </p>
                        </div>

                        <div className="mt-4 p-3 bg-blue-50 rounded-lg">
                            <p className="text-sm text-blue-800">
                                {forecastAccuracy >= 0.95
                                    ? "🎉 Excellent! Your forecast was highly accurate!"
                                    : forecastAccuracy >= 0.85
                                    ? "✅ Good job! Forecast within acceptable range."
                                    : "⚠️ Forecast needs improvement. Review historical trends."}
                            </p>
                        </div>
                    </div>
                </div>

                {/* Revenue Card */}
                <div className="bg-white rounded-xl card-shadow p-6 mb-6">
                    <h3 className="text-lg font-bold text-gray-800 mb-4">
                        💰 Revenue & Financial Summary
                    </h3>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div className="p-4 bg-green-50 rounded-lg text-center">
                            <p className="text-xs text-gray-600 mb-1">Revenue</p>
                            <p className="text-xl font-bold text-green-700">
                                ₺{revenue.toLocaleString()}
                            </p>
                        </div>
                        <div className="p-4 bg-red-50 rounded-lg text-center">
                            <p className="text-xs text-gray-600 mb-1">Strategic Costs</p>
                            <p className="text-xl font-bold text-red-700">
                                ₺{strategicCosts.toLocaleString()}
                            </p>
                        </div>
                        <div className="p-4 bg-blue-50 rounded-lg text-center">
                            <p className="text-xs text-gray-600 mb-1">Net Contribution</p>
                            <p className="text-xl font-bold text-blue-700">
                                ₺{(revenue - strategicCosts).toLocaleString()}
                            </p>
                        </div>
                        <div className="p-4 bg-purple-50 rounded-lg text-center border-2 border-purple-300">
                            <p className="text-xs text-gray-600 mb-1">Units Sold</p>
                            <p className="text-xl font-bold text-purple-700">
                                {actualDemand}
                            </p>
                        </div>
                    </div>
                </div>

                {/* Strategic Decisions Impact */}
                <div className="bg-white rounded-xl card-shadow p-6 mb-6">
                    <h3 className="text-lg font-bold text-gray-800 mb-4">
                        💡 Strategic Decisions Impact (Display Only)
                    </h3>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {Object.entries(strategicDecisions).map(([key, value]) => {
                            const decision = STRATEGIC_DECISIONS.find(d => d.id === key);
                            const option = decision.options.find(o => o.value === value);

                            return (
                                <div key={key} className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                                    <p className="text-sm font-bold text-gray-800 mb-1">
                                        {decision.question}
                                    </p>
                                    <p className="text-xs text-gray-600 mb-2">
                                        Selected: <span className="font-semibold">{option.label}</span>
                                    </p>
                                    <p className="text-xs text-purple-600 italic">
                                        {option.effect}
                                    </p>
                                </div>
                            );
                        })}
                    </div>

                    <div className="mt-4 p-4 bg-yellow-50 rounded-lg border-l-4 border-yellow-400">
                        <p className="text-xs text-yellow-800">
                            <strong>Note:</strong> Strategic decision impacts are shown for demonstration purposes.
                            In the full simulation, these would affect Production, Logistics, and Purchasing modules.
                        </p>
                    </div>
                </div>

                {/* Accuracy Trend */}
                {gameState.salesData.forecastHistory.length > 0 && (
                    <div className="bg-white rounded-xl card-shadow p-6 mb-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">
                            📈 Forecast Accuracy Trend
                        </h3>
                        <div className="space-y-2">
                            {gameState.salesData.forecastHistory.map((record, index) => (
                                <div key={index} className="flex items-center gap-3">
                                    <span className="text-sm font-medium text-gray-600 w-16">
                                        Turn {record.turn}
                                    </span>
                                    <div className="flex-1 bg-gray-200 rounded-full h-8 relative">
                                        <div
                                            className={`h-8 rounded-full flex items-center justify-end pr-3 transition-all duration-500 ${
                                                record.accuracy >= 0.95 ? 'bg-green-500' :
                                                record.accuracy >= 0.85 ? 'bg-yellow-500' : 'bg-red-500'
                                            }`}
                                            style={{ width: `${record.accuracy * 100}%` }}
                                        >
                                            <span className="text-white text-sm font-bold">
                                                {(record.accuracy * 100).toFixed(1)}%
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Continue Button */}
                <div className="text-center">
                    <button
                        onClick={onContinue}
                        className="gradient-bg text-white font-bold text-xl px-12 py-4 rounded-full hover:shadow-2xl transform hover:scale-105 transition-all duration-300"
                    >
                        {gameState.currentTurn < GAME_CONFIG.totalTurns ? 'Continue' : 'Finish'}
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

// Purchasing Screen
function PurchasingScreen({ gameState, onSubmitDecision, onBackToHome }) {
    const [boxOrder, setBoxOrder] = useState({ supplierId: '', quantity: '' });
    const [labelOrder, setLabelOrder] = useState({ supplierId: '', quantity: '' });
    const [showMrp, setShowMrp] = useState(true);
    const [showEoqFormula, setShowEoqFormula] = useState(false);

    const currentTurn = gameState.purchasing.currentTurn;
    const { boxes: boxInventory, labels: labelInventory } = gameState.purchasing.inventory;
    const budget = gameState.purchasing.budget;

    // Dynamic Requirement
    const requirement = PURCHASING_CONFIG.getMaterialRequirement(currentTurn);

    // Helper to get supplier details
    const getSupplier = (id) => SUPPLIERS.find(s => s.id === parseInt(id));

    // Calculate Costs
    const calculateOrderCost = (order, material) => {
        const qty = parseInt(order.quantity) || 0;
        if (qty <= 0) return 0;
        const supplier = getSupplier(order.supplierId);
        if (!supplier) return 0;
        return (qty * supplier.prices[material]) + PURCHASING_CONFIG.orderingCost;
    };

    const boxCost = calculateOrderCost(boxOrder, 'boxes');
    const labelCost = calculateOrderCost(labelOrder, 'labels');
    const rawTotalCost = boxCost + labelCost;

    // Discount Logic
    const sameSupplier = boxOrder.supplierId && labelOrder.supplierId && boxOrder.supplierId === labelOrder.supplierId;
    const bothOrdered = (parseInt(boxOrder.quantity) || 0) > 0 && (parseInt(labelOrder.quantity) || 0) > 0;
    const discount = (sameSupplier && bothOrdered) ? rawTotalCost * 0.10 : 0;
    const finalTotalCost = rawTotalCost - discount;

    // Inventory Projections
    const boxQty = parseInt(boxOrder.quantity) || 0;
    const labelQty = parseInt(labelOrder.quantity) || 0;

    const endingBoxes = boxInventory + boxQty - requirement;
    const endingLabels = labelInventory + labelQty - requirement;

    const boxShortage = Math.max(0, requirement - (boxInventory + boxQty));
    const labelShortage = Math.max(0, requirement - (labelInventory + labelQty));

    // Validation
    const isValid = (boxQty > 0 || labelQty > 0) && finalTotalCost <= budget;
    const boxValid = boxQty === 0 || (boxQty > 0 && boxOrder.supplierId);
    const labelValid = labelQty === 0 || (labelQty > 0 && labelOrder.supplierId);

    const handleSubmit = () => {
        if (isValid && boxValid && labelValid) {
            onSubmitDecision({
                orders: {
                    boxes: { ...boxOrder, quantity: boxQty, cost: boxCost, supplier: getSupplier(boxOrder.supplierId) },
                    labels: { ...labelOrder, quantity: labelQty, cost: labelCost, supplier: getSupplier(labelOrder.supplierId) }
                },
                financials: {
                    rawTotal: rawTotalCost,
                    discount: discount,
                    finalTotal: finalTotalCost
                },
                projections: {
                    endingBoxes: Math.max(0, endingBoxes),
                    endingLabels: Math.max(0, endingLabels),
                    boxShortage,
                    labelShortage
                }
            });
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 p-6">
            {/* Header */}
            <div className="max-w-7xl mx-auto mb-6">
                <div className="bg-white rounded-xl card-shadow p-6 flex justify-between items-center">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-800">🛒 Purchasing Management</h1>
                        <p className="text-gray-600 mt-1">Turn {currentTurn} / {GAME_CONFIG.totalTurns} | Budget: <span className="font-bold text-green-600">₺{budget.toLocaleString()}</span></p>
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
                {/* Left Column - System Data & Inventory */}
                <div className="space-y-6">
                    {/* System Data */}
                    <div className="bg-white rounded-xl card-shadow p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">📋 System-Provided Data</h3>

                        <div className="bg-blue-50 border-2 border-blue-200 rounded-lg p-4 mb-4">
                            <p className="text-sm text-gray-600 mb-2">Fixed Material Need (per turn):</p>
                            <p className="text-4xl font-bold text-blue-600">{requirement}</p>
                            <p className="text-sm text-gray-500 mt-1">units/turn (Boxes & Labels)</p>
                        </div>

                        <div className="bg-purple-50 border-2 border-purple-200 rounded-lg p-4">
                            <div className="flex justify-between items-center mb-2">
                                <p className="text-sm text-gray-600">EOQ (Reference):</p>
                                <button
                                    onClick={() => setShowEoqFormula(!showEoqFormula)}
                                    className="text-xs text-purple-600 font-bold hover:underline"
                                >
                                    {showEoqFormula ? 'Hide formula' : 'Show formula'}
                                </button>
                            </div>
                            <p className="text-4xl font-bold text-purple-600">{PURCHASING_CONFIG.calculateEOQ(requirement)}</p>
                            <p className="text-sm text-gray-500 mt-1">optimal order quantity</p>

                            {showEoqFormula && (
                                <div className="mt-3 pt-3 border-t border-purple-200 text-xs text-purple-800 font-mono">
                                    <p>EOQ = √((2 × Demand × OrderCost) / HoldingCost)</p>
                                    <p className="mt-1">= √((2 × {requirement} × 100) / 2)</p>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Current Inventory */}
                    <div className="bg-white rounded-xl card-shadow p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">📦 Current Inventory</h3>
                        <div className="space-y-3">
                            <div className="p-4 bg-amber-50 rounded-lg border-2 border-amber-100 flex justify-between items-center">
                                <span className="text-gray-700 font-medium">📦 Boxes:</span>
                                <span className="text-xl font-bold text-amber-700">{boxInventory} units</span>
                            </div>
                            <div className="p-4 bg-blue-50 rounded-lg border-2 border-blue-100 flex justify-between items-center">
                                <span className="text-gray-700 font-medium">🏷️ Labels:</span>
                                <span className="text-xl font-bold text-blue-700">{labelInventory} units</span>
                            </div>
                        </div>
                        <p className="text-xs text-gray-500 mt-3 italic">
                            Inventory is updated after each turn using: (Starting + Order) - Fixed Need.
                        </p>
                    </div>
                </div>

                {/* Middle Column - Player Input */}
                <div className="space-y-6">
                    <div className="bg-white rounded-xl card-shadow p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">📝 Place Orders</h3>

                        {/* Boxes Input */}
                        <div className="mb-6 p-4 bg-amber-50 rounded-xl border border-amber-100">
                            <h4 className="font-bold text-amber-800 mb-3">📦 Order Boxes</h4>
                            <div className="space-y-3">
                                <select
                                    value={boxOrder.supplierId}
                                    onChange={(e) => setBoxOrder({ ...boxOrder, supplierId: e.target.value })}
                                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:border-amber-500 focus:outline-none bg-white"
                                >
                                    <option value="">-- Select Supplier --</option>
                                    {SUPPLIERS.map(s => (
                                        <option key={s.id} value={s.id}>{s.name} (₺{s.prices.boxes}/unit)</option>
                                    ))}
                                </select>
                                <input
                                    type="number"
                                    value={boxOrder.quantity}
                                    onChange={(e) => setBoxOrder({ ...boxOrder, quantity: e.target.value })}
                                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
                                    placeholder="Quantity"
                                    min="0"
                                />
                            </div>
                        </div>

                        {/* Labels Input */}
                        <div className="mb-6 p-4 bg-blue-50 rounded-xl border border-blue-100">
                            <h4 className="font-bold text-blue-800 mb-3">🏷️ Order Labels</h4>
                            <div className="space-y-3">
                                <select
                                    value={labelOrder.supplierId}
                                    onChange={(e) => setLabelOrder({ ...labelOrder, supplierId: e.target.value })}
                                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:border-blue-500 focus:outline-none bg-white"
                                >
                                    <option value="">-- Select Supplier --</option>
                                    {SUPPLIERS.map(s => (
                                        <option key={s.id} value={s.id}>{s.name} (₺{s.prices.labels}/unit)</option>
                                    ))}
                                </select>
                                <input
                                    type="number"
                                    value={labelOrder.quantity}
                                    onChange={(e) => setLabelOrder({ ...labelOrder, quantity: e.target.value })}
                                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                                    placeholder="Quantity"
                                    min="0"
                                />
                            </div>
                        </div>

                        {/* Preview */}
                        <div className="bg-gray-50 rounded-xl p-4 mb-6 border border-gray-200">
                            <div className="flex justify-between items-center mb-3">
                                <h4 className="font-bold text-gray-700 flex items-center">
                                    🔎 Cost Preview
                                </h4>
                                <button
                                    onClick={() => alert("Total Cost = (Box Qty * Box Price) + (Label Qty * Label Price) + Ordering Cost\n\nIf Same Supplier & Both > 0: Apply 10% Discount")}
                                    className="text-xs bg-gray-200 hover:bg-gray-300 px-2 py-1 rounded text-gray-700 transition-colors"
                                >
                                    Show Formula
                                </button>
                            </div>
                            <div className="space-y-1 text-sm">
                                <div className="flex justify-between">
                                    <span className="text-gray-600">Box Cost:</span>
                                    <span className="font-bold">₺{boxCost.toLocaleString()}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-gray-600">Label Cost:</span>
                                    <span className="font-bold">₺{labelCost.toLocaleString()}</span>
                                </div>
                                {discount > 0 && (
                                    <div className="flex justify-between text-green-600">
                                        <span className="font-bold">Same Supplier Discount (10%):</span>
                                        <span className="font-bold">-₺{discount.toLocaleString()}</span>
                                    </div>
                                )}
                                <div className="flex justify-between mt-2 pt-2 border-t border-gray-300">
                                    <span className="text-gray-800 font-bold">Total Cost:</span>
                                    <span className={`font-bold ${finalTotalCost > budget ? 'text-red-600' : 'text-purple-600'}`}>
                                        ₺{finalTotalCost.toLocaleString()}
                                    </span>
                                </div>
                                {finalTotalCost > budget && (
                                    <p className="text-xs text-red-600 font-bold text-right">Exceeds Budget!</p>
                                )}
                            </div>
                        </div>

                        <button
                            onClick={handleSubmit}
                            disabled={!isValid || !boxValid || !labelValid}
                            className={`w-full py-4 rounded-xl font-bold text-lg transition-all ${isValid && boxValid && labelValid
                                ? 'gradient-bg text-white hover:shadow-2xl transform hover:scale-105'
                                : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                                }`}
                        >
                            {isValid && boxValid && labelValid ? 'Confirm Orders' : 'Complete Form'}
                        </button>
                    </div>

                    {/* Order History */}
                    {gameState.purchasing.history.length > 0 && (
                        <div className="bg-white rounded-xl card-shadow p-6">
                            <h3 className="text-lg font-bold text-gray-800 mb-4">📜 Order History</h3>
                            <div className="space-y-3 max-h-60 overflow-y-auto">
                                {gameState.purchasing.history.map((h, i) => (
                                    <div key={i} className="p-3 bg-gray-50 rounded border border-gray-200 text-sm">
                                        <div className="flex justify-between font-bold text-gray-700 mb-1">
                                            <span>Turn {h.turn}</span>
                                            <span>₺{h.results.financials.finalTotal.toLocaleString()}</span>
                                        </div>
                                        <div className="text-gray-600 text-xs">
                                            Boxes: {h.results.orders.boxes.quantity} | Labels: {h.results.orders.labels.quantity}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                {/* Right Column - Supplier List & MRP */}
                <div className="space-y-6">
                    {/* Supplier List */}
                    <div className="bg-white rounded-xl card-shadow p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">🏷️ Supplier List</h3>
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm text-left text-gray-600">
                                <thead className="text-xs text-gray-700 uppercase bg-gray-50">
                                    <tr>
                                        <th className="px-2 py-2">Supplier</th>
                                        <th className="px-2 py-2">Box ₺</th>
                                        <th className="px-2 py-2">Lbl ₺</th>
                                        <th className="px-2 py-2">Lead</th>
                                        <th className="px-2 py-2">Rel</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {SUPPLIERS.map((s) => (
                                        <tr key={s.id} className="border-b hover:bg-gray-50">
                                            <td className="px-2 py-2 font-medium text-gray-900">{s.name}</td>
                                            <td className="px-2 py-2">₺{s.prices.boxes}</td>
                                            <td className="px-2 py-2">₺{s.prices.labels}</td>
                                            <td className="px-2 py-2">{s.leadTime}t</td>
                                            <td className="px-2 py-2">{(s.reliability * 100).toFixed(0)}%</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* MRP Calculation */}
                    <div className="bg-white rounded-xl card-shadow p-6">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-lg font-bold text-gray-800">🧮 MRP Calculation</h3>
                            <button onClick={() => setShowMrp(!showMrp)} className="text-purple-600 text-sm font-bold">
                                {showMrp ? 'Hide' : 'Show'}
                            </button>
                        </div>

                        {showMrp && (
                            <div className="space-y-4">
                                <div className="p-4 bg-gray-50 rounded-lg border border-gray-200 font-mono text-sm">
                                    <p className="font-bold text-gray-700 mb-2">Box Requirement:</p>
                                    <p>= Fixed Need - Current Stock</p>
                                    <p>= {requirement} - {boxInventory}</p>
                                    <p className="font-bold text-amber-600 mt-1">= {Math.max(0, requirement - boxInventory)} units needed</p>

                                    <div className="my-3 border-t border-gray-200"></div>

                                    <p className="font-bold text-gray-700 mb-2">Label Requirement:</p>
                                    <p>= Fixed Need - Current Stock</p>
                                    <p>= {requirement} - {labelInventory}</p>
                                    <p className="font-bold text-blue-600 mt-1">= {Math.max(0, requirement - labelInventory)} units needed</p>
                                </div>

                                <div className="p-3 bg-yellow-50 border-l-4 border-yellow-400 rounded">
                                    <p className="text-xs text-yellow-800">
                                        <strong>📝 Note:</strong> You can order both materials in the same turn. Same supplier = 10% Discount!
                                    </p>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

// Purchasing Results Screen
function PurchasingResultsScreen({ gameState, turnResults, onContinue }) {
    const { orders, financials, projections, crisis } = turnResults;
    const { boxes: boxOrder, labels: labelOrder } = orders;

    return (
        <div className="min-h-screen bg-gray-50 p-6">
            <div className="max-w-6xl mx-auto">
                <div className="bg-white rounded-xl card-shadow p-6 mb-6 text-center">
                    <h1 className="text-3xl font-bold text-gray-800">Turn {gameState.purchasing.currentTurn} Results</h1>
                </div>

                {/* Shortage Alerts */}
                {(projections.boxShortage > 0 || projections.labelShortage > 0) && (
                    <div className="bg-red-50 border-2 border-red-200 rounded-xl p-6 mb-6">
                        <div className="flex items-start">
                            <span className="text-3xl mr-4">⚠️</span>
                            <div>
                                <h3 className="text-xl font-bold text-red-700 mb-2">Material Shortage</h3>
                                {projections.boxShortage > 0 && (
                                    <p className="text-red-700">
                                        <strong>Boxes:</strong> Shortage of <span className="font-bold">{projections.boxShortage}</span> units.
                                    </p>
                                )}
                                {projections.labelShortage > 0 && (
                                    <p className="text-red-700">
                                        <strong>Labels:</strong> Shortage of <span className="font-bold">{projections.labelShortage}</span> units.
                                    </p>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {/* Crisis Alert */}
                {crisis && (
                    <div className="bg-yellow-50 border-2 border-yellow-300 rounded-xl p-6 mb-6 animate-pulse">
                        <div className="flex items-start">
                            <span className="text-3xl mr-4">⚡</span>
                            <div>
                                <h3 className="text-xl font-bold text-yellow-800 mb-2">Crisis: {crisis.name}</h3>
                                <p className="text-yellow-700">{crisis.effect}</p>
                            </div>
                        </div>
                    </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                    {/* Order Summaries */}
                    <div className="bg-white rounded-xl card-shadow p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">📦 Order Summary</h3>

                        {/* Box Order */}
                        <div className="mb-4 p-4 bg-amber-50 rounded-lg border border-amber-100">
                            <h4 className="font-bold text-amber-800 mb-2">Boxes</h4>
                            {boxOrder.quantity > 0 ? (
                                <div className="text-sm space-y-1">
                                    <div className="flex justify-between"><span>Supplier:</span> <span className="font-bold">{boxOrder.supplier.name}</span></div>
                                    <div className="flex justify-between"><span>Ordered:</span> <span className="font-bold">{boxOrder.quantity} units</span></div>
                                    <div className="flex justify-between"><span>Received:</span> <span className="font-bold">{boxOrder.quantity} units</span></div>
                                    <div className="flex justify-between border-t border-amber-200 pt-1 mt-1"><span>Starting Inv:</span> <span>{gameState.purchasing.inventory.boxes}</span></div>
                                    <div className="flex justify-between"><span>Needed:</span> <span>{PURCHASING_CONFIG.getMaterialRequirement(gameState.purchasing.currentTurn)}</span></div>
                                    <div className="flex justify-between text-red-600"><span>Shortage:</span> <span className="font-bold">{projections.boxShortage}</span></div>
                                    <div className="flex justify-between text-green-700 font-bold"><span>Ending Inv:</span> <span>{projections.endingBoxes}</span></div>
                                    <div className="flex justify-between border-t border-amber-200 pt-1 mt-1"><span>Cost:</span> <span className="font-bold">₺{boxOrder.cost.toLocaleString()}</span></div>
                                </div>
                            ) : (
                                <p className="text-sm text-gray-500 italic">No boxes ordered.</p>
                            )}
                        </div>

                        {/* Label Order */}
                        <div className="p-4 bg-blue-50 rounded-lg border border-blue-100">
                            <h4 className="font-bold text-blue-800 mb-2">Labels</h4>
                            {labelOrder.quantity > 0 ? (
                                <div className="text-sm space-y-1">
                                    <div className="flex justify-between"><span>Supplier:</span> <span className="font-bold">{labelOrder.supplier.name}</span></div>
                                    <div className="flex justify-between"><span>Ordered:</span> <span className="font-bold">{labelOrder.quantity} units</span></div>
                                    <div className="flex justify-between"><span>Received:</span> <span className="font-bold">{labelOrder.quantity} units</span></div>
                                    <div className="flex justify-between border-t border-blue-200 pt-1 mt-1"><span>Starting Inv:</span> <span>{gameState.purchasing.inventory.labels}</span></div>
                                    <div className="flex justify-between"><span>Needed:</span> <span>{PURCHASING_CONFIG.getMaterialRequirement(gameState.purchasing.currentTurn)}</span></div>
                                    <div className="flex justify-between text-red-600"><span>Shortage:</span> <span className="font-bold">{projections.labelShortage}</span></div>
                                    <div className="flex justify-between text-green-700 font-bold"><span>Ending Inv:</span> <span>{projections.endingLabels}</span></div>
                                    <div className="flex justify-between border-t border-blue-200 pt-1 mt-1"><span>Cost:</span> <span className="font-bold">₺{labelOrder.cost.toLocaleString()}</span></div>
                                </div>
                            ) : (
                                <p className="text-sm text-gray-500 italic">No labels ordered.</p>
                            )}
                        </div>
                    </div>

                    {/* Financials */}
                    <div className="bg-white rounded-xl card-shadow p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">💰 Financials</h3>

                        <div className="space-y-4">
                            <div className="flex justify-between p-3 bg-gray-50 rounded">
                                <span className="text-gray-700">Subtotal:</span>
                                <span className="font-bold text-gray-800">₺{financials.rawTotal.toLocaleString()}</span>
                            </div>

                            {financials.discount > 0 && (
                                <div className="flex justify-between p-3 bg-green-50 rounded border border-green-200">
                                    <span className="text-green-700 font-bold">Same Supplier Discount (10%):</span>
                                    <span className="font-bold text-green-700">-₺{financials.discount.toLocaleString()}</span>
                                </div>
                            )}

                            <div className="flex justify-between p-4 bg-purple-50 rounded-lg mt-4 border-2 border-purple-100">
                                <span className="text-xl font-bold text-purple-800">Total Cost:</span>
                                <span className="text-xl font-bold text-purple-800">₺{financials.finalTotal.toLocaleString()}</span>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="text-center">
                    <button
                        onClick={onContinue}
                        className="gradient-bg text-white font-bold text-xl px-12 py-4 rounded-full hover:shadow-2xl transform hover:scale-105 transition-all duration-300"
                    >
                        Next Turn
                    </button>
                </div>
            </div>
        </div>
    );
}

// Main App Component
function App() {
    const [screen, setScreen] = useState('home'); // 'home', 'production', 'sales', 'sales_results', 'logistics', 'results', 'final'
    const [gameState, setGameState] = useState(initialGameState);
    const [turnResults, setTurnResults] = useState(null);
    const [salesResults, setSalesResults] = useState(null);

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

    const handleGoToSales = () => {
        setScreen('sales');
    };

    const handleSalesDecision = (decision) => {
        const { forecast, forecastMethod, strategicChoices } = decision;

        // Generate actual demand (with randomness)
        const actualDemand = generateActualDemand(forecast, SALES_CONFIG.demandVariability);

        // Calculate KPIs
        const forecastError = Math.abs(actualDemand - forecast);
        const forecastAccuracy = calculateForecastAccuracy(forecast, actualDemand);

        // Calculate revenue
        const priceMultiplier = getPriceMultiplier(strategicChoices);
        const unitPrice = SALES_CONFIG.basePrice * priceMultiplier;
        const revenue = actualDemand * unitPrice;

        // Calculate strategic costs
        const strategicCosts = getTotalStrategicCost(strategicChoices);

        // Create results object
        const results = {
            forecast,
            forecastMethod,
            actualDemand,
            forecastError,
            forecastAccuracy,
            revenue,
            strategicDecisions: strategicChoices,
            strategicCosts
        };

        // Update game state
        const updatedSalesData = {
            ...gameState.salesData,
            forecastHistory: [
                ...gameState.salesData.forecastHistory,
                {
                    turn: gameState.currentTurn,
                    forecast,
                    actualDemand,
                    accuracy: forecastAccuracy,
                    revenue
                }
            ],
            demandHistory: [
                ...gameState.salesData.demandHistory,
                { turn: gameState.currentTurn, demand: actualDemand }
            ].slice(-3), // Keep only last 3 for next forecast
            currentForecast: forecast,
            actualDemand,
            forecastAccuracy,
            strategicDecisions: strategicChoices,
            revenue,
            totalRevenue: gameState.salesData.totalRevenue + revenue
        };

        setGameState({
            ...gameState,
            salesData: updatedSalesData,
            systemRequirement: actualDemand // Update production target
        });

        setSalesResults(results);
        setScreen('sales_results');
    };

    const handleGoToPurchasing = () => {
        setScreen('purchasing');
    };

    const handlePurchasingDecision = (decision) => {
        const { orders, financials, projections } = decision;

        // Crisis Logic (10% chance)
        const crisis = Math.random() < 0.10 ? PURCHASING_CRISES[Math.floor(Math.random() * PURCHASING_CRISES.length)] : null;

        // Apply Crisis Effects
        let finalTotalCost = financials.finalTotal;
        let effectiveBoxQty = orders.boxes.quantity;
        let effectiveLabelQty = orders.labels.quantity;

        if (crisis) {
            if (crisis.priceMultiplier) {
                finalTotalCost *= crisis.priceMultiplier;
            }
            if (crisis.orderingCostMultiplier) {
                finalTotalCost += 100;
            }
            if (crisis.quantityMultiplier) {
                effectiveBoxQty = Math.floor(effectiveBoxQty * crisis.quantityMultiplier);
                effectiveLabelQty = Math.floor(effectiveLabelQty * crisis.quantityMultiplier);
            }
        }

        // Apply Reliability (Probabilistic Delivery)
        if (!crisis || !crisis.quantityMultiplier) {
            if (orders.boxes.supplier) {
                const isReliable = Math.random() < orders.boxes.supplier.reliability;
                if (!isReliable) {
                    const failureFactor = 0.7 + (Math.random() * 0.2);
                    effectiveBoxQty = Math.floor(effectiveBoxQty * failureFactor);
                }
            }
            if (orders.labels.supplier) {
                const isReliable = Math.random() < orders.labels.supplier.reliability;
                if (!isReliable) {
                    const failureFactor = 0.7 + (Math.random() * 0.2);
                    effectiveLabelQty = Math.floor(effectiveLabelQty * failureFactor);
                }
            }
        }

        // Recalculate Inventory with effective quantities
        const requirement = PURCHASING_CONFIG.getMaterialRequirement(gameState.purchasing.currentTurn);
        const newBoxes = Math.max(0, gameState.purchasing.inventory.boxes + effectiveBoxQty - requirement);
        const newLabels = Math.max(0, gameState.purchasing.inventory.labels + effectiveLabelQty - requirement);

        // Recalculate Shortages
        const boxShortage = Math.max(0, requirement - (gameState.purchasing.inventory.boxes + effectiveBoxQty));
        const labelShortage = Math.max(0, requirement - (gameState.purchasing.inventory.labels + effectiveLabelQty));

        const results = {
            orders: {
                boxes: { ...orders.boxes, quantity: effectiveBoxQty },
                labels: { ...orders.labels, quantity: effectiveLabelQty }
            },
            financials: { ...financials, finalTotal: finalTotalCost },
            projections: {
                endingBoxes: newBoxes,
                endingLabels: newLabels,
                boxShortage,
                labelShortage
            },
            crisis
        };

        // Update History
        const newHistory = [...gameState.purchasing.history, {
            turn: gameState.purchasing.currentTurn,
            results: { ...results, costs: { total: finalTotalCost }, effectiveQuantity: effectiveBoxQty + effectiveLabelQty, orderQuantity: orders.boxes.quantity + orders.labels.quantity }
        }];

        setGameState({
            ...gameState,
            purchasing: {
                ...gameState.purchasing,
                inventory: {
                    boxes: newBoxes,
                    labels: newLabels
                },
                budget: gameState.purchasing.budget - finalTotalCost,
                history: newHistory,
                totalCost: gameState.purchasing.totalCost + finalTotalCost,
                currentTurn: gameState.purchasing.currentTurn < GAME_CONFIG.totalTurns ? gameState.purchasing.currentTurn : gameState.purchasing.currentTurn
            }
        });

        setTurnResults(results);
        setScreen('purchasing_results');
    };

    const handlePurchasingContinue = () => {
        if (gameState.purchasing.currentTurn < GAME_CONFIG.totalTurns) {
            setGameState({
                ...gameState,
                purchasing: {
                    ...gameState.purchasing,
                    currentTurn: gameState.purchasing.currentTurn + 1,
                    budget: PURCHASING_CONFIG.budgetLimit // Reset budget for next turn
                }
            });
            setScreen('home');
        } else {
            setScreen('home');
        }
    };

    return (
        <div>
            {screen === 'home' && (
                <HomeScreen
                    onStartTurn={handleStartTurn}
                    currentTurn={gameState.currentTurn}
                    totalTurns={GAME_CONFIG.totalTurns}
                    onGoToLogistics={handleGoToLogistics}
                    onGoToSales={handleGoToSales}
                    onGoToPurchasing={handleGoToPurchasing}
                />
            )}
            {screen === 'sales' && (
                <SalesScreen
                    gameState={gameState}
                    onSubmitDecision={handleSalesDecision}
                    onBackToHome={handleBackToHome}
                />
            )}
            {screen === 'sales_results' && (
                <SalesResultsScreen
                    gameState={gameState}
                    turnResults={salesResults}
                    onContinue={handleBackToHome}
                />
            )}
            {screen === 'production' && (
                <ProductionScreen
                    gameState={gameState}
                    onSubmitDecision={handleSubmitDecision}
                    onBackToHome={handleBackToHome}
                />
            )}
            {screen === 'purchasing' && (
                <PurchasingScreen
                    gameState={gameState}
                    onSubmitDecision={handlePurchasingDecision}
                    onBackToHome={handleBackToHome}
                />
            )}
            {screen === 'purchasing_results' && (
                <PurchasingResultsScreen
                    gameState={gameState}
                    turnResults={turnResults}
                    onContinue={handlePurchasingContinue}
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
