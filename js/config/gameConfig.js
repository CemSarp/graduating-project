const { useState, useEffect } = React;

// Game Constants
const GAME_CONFIG = {
    totalTurns: 20,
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
    budgetLimit: 10000, // Minimum budget per turn; actual budget is dynamic (25% of net worth)
    holdingCostPerUnit: 3, // ₺3 per unit per turn (starting rate)
    overflowPenaltyPerUnit: 5, // ₺5 extra per unit over warehouse capacity
    calculateEOQ: (demand, holdingCost) => {
        // EOQ = Sqrt((2 * Demand * OrderingCost) / HoldingCost)
        const hc = holdingCost || 3;
        return Math.round(Math.sqrt((2 * demand * 100) / hc));
    },
    // Warehouse upgrades with construction times
    warehouseUpgrades: {
        normal: {
            name: 'Normal Upgrade',
            capacityBoost: 0.25,    // +25% capacity
            holdingCostReduction: 0.10, // -10% holding cost
            cost: 2500,
            constructionTurns: 3    // takes 3 turns to build
        },
        large: {
            name: 'Large Upgrade',
            capacityBoost: 0.50,    // +50% capacity
            holdingCostReduction: 0.20, // -20% holding cost
            cost: 6000,
            constructionTurns: 5    // takes 5 turns to build
        }
    }
};

// Supplier Data
// Lead times differ per material — each supplier specializes differently
const SUPPLIERS = [
    {
        id: 1,
        name: "Alpha Supplies",
        prices: { boxes: 10, labels: 6 },
        leadTime: { boxes: 1, labels: 2 },
    },
    {
        id: 2,
        name: "Beta Materials",
        prices: { boxes: 9, labels: 4 },
        leadTime: { boxes: 2, labels: 1 },
    },
    {
        id: 3,
        name: "Gamma Corp",
        prices: { boxes: 12, labels: 7 },
        leadTime: { boxes: 1, labels: 1 },
    },
    {
        id: 4,
        name: "Delta Traders",
        prices: { boxes: 7, labels: 3.5 },
        leadTime: { boxes: 3, labels: 2 },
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
                effect: '+10% logistics efficiency',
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
                effect: '-2% production scrap',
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
    // Centralized inventory acts as the single source of truth for all materials.
    inventory: {
        boxes: 2000,
        labels: 2000,
        finishedProducts: 1000
    },
    systemRequirement: 2000, // Variable demand target (simulating Sales role)
    // Track which roles have submitted their decisions this turn
    completedModules: {
        sales: false,
        production: false,
        purchasing: false,
        logistics: false
    },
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
        budget: 10000,
        history: [],
        totalCost: 0,
        pendingOrders: [],
        warehouseCapacity: 2000,
        holdingCostRate: 3,       // current effective holding cost per unit
        upgradeCount: 0,          // how many times upgraded
        activeConstruction: null, // tracked as { type: 'normal'|'large', arrivalTurn: number }
        totalHoldingCost: 0
    },
    // Unified financial system tracking all revenue and costs
    financials: {
        netWorth: 100000, // Starting capital ₺100,000
        revenueHistory: [],  // { turn, sales, total }
        costHistory: [],     // { turn, production, purchasing, logistics, strategic, total }
        netWorthHistory: [{ turn: 0, netWorth: 100000 }]
    },
    // Logistics tracking across turns
    logistics: {
        history: [],     // { turn, routeDistance, transportCost, efficiency, customerCount }
        totalCost: 0
    },
    // Chronological crisis log across all roles
    crisisLog: [],
    // Production MRP output for purchasing to read
    productionMRP: {
        boxesNeeded: 0,
        labelsNeeded: 0,
        mpsQuantity: 0
    },
    // Investment voting system
    investment: {
        activeInvestment: null,  // { id, name, startTurn, endTurn, effects }
        history: [],             // past investments
        lastVoteTurn: 0          // last turn voting happened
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

// Investment Options — available every 4 rounds
const INVESTMENT_OPTIONS = [
    {
        id: 'market_research',
        name: 'Market Research',
        description: 'Detailed market analysis reduces demand uncertainty',
        cost: 25000,
        duration: 4,
        icon: '📊',
        effects: {
            demandVariabilityReduction: 0.05  // Reduce demand variability from ±15% to ±10%
        }
    },
    {
        id: 'factory_modernization',
        name: 'Factory Modernization',
        description: 'New equipment increases capacity and reduces scrap',
        cost: 25000,
        duration: 4,
        icon: '🏭',
        effects: {
            capacityBonus: 200,      // +200 capacity
            scrapReduction: 0.01     // -1% scrap rate
        }
    },
    {
        id: 'supplier_partnership',
        name: 'Supplier Partnership',
        description: 'Strategic partnership reduces material costs and lead times',
        cost: 25000,
        duration: 4,
        icon: '🤝',
        effects: {
            materialCostReduction: 0.15, // -15% material costs
            leadTimeReduction: 1          // -1 turn lead time (min 1)
        }
    },
    {
        id: 'fleet_upgrade',
        name: 'Fleet Upgrade',
        description: 'Modern vehicles reduce transportation costs',
        cost: 25000,
        duration: 4,
        icon: '🚛',
        effects: {
            transportCostReduction: 0.20  // -20% logistics cost
        }
    }
];