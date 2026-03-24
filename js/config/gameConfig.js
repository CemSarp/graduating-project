const { useState, useEffect } = React;

// =============================================================================
// GAME CONFIGURATION
// =============================================================================
// All static game rules are organized under the GameConfig namespace.
// Each module has its own sub-object. To tune the simulation, edit values here.
// At the bottom of this file, backwards-compatible shims retain the old global
// names so that no other files need to change.
// =============================================================================

const GameConfig = {

    // -------------------------------------------------------------------------
    // CORE — Global game constants shared across all modules
    // -------------------------------------------------------------------------
    core: {
        totalTurns: 20,
        baseCapacity: 1000,         // Units of production capacity
        boxCost: 20,                // ₺ cost per box consumed in production
        labelCost: 5,               // ₺ cost per label consumed in production
        conversionCost: 15,         // ₺ cost to assemble one finished unit
        scrapProbability: 0.05,     // 5% chance of a scrap event per turn
        scrapAmount: 0.02,          // 2% of batch scrapped when event fires
    },

    // -------------------------------------------------------------------------
    // SALES — Demand model, pricing, and strategic decision options
    // -------------------------------------------------------------------------
    sales: {
        initialDemandHistory: [
            { turn: -2, demand: 1500 },
            { turn: -1, demand: 1650 },
            { turn: 0, demand: 1800 }
        ],
        demandVariability: 0.15,    // ±15% stochastic noise per turn
        smoothingAlpha: 0.3,        // Exponential-smoothing α factor
        basePrice: 25,              // ₺ selling price per unit (before multipliers)
        marketGrowthRate: 0.05,     // +5% market growth applied to demand each turn

        // Strategic decisions players make before submitting a sales forecast.
        // Each decision has a list of options with cost and gameplay impact.
        strategicDecisions: [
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
        ]
    },

    // -------------------------------------------------------------------------
    // PURCHASING — Budget rules, warehouse, suppliers, and crises
    // -------------------------------------------------------------------------
    purchasing: {
        orderingCost: 100,          // ₺ fixed cost per purchase order placed
        budgetLimit: 10000,         // Minimum budget per turn (floor for dynamic budget)
        budgetNetWorthRatio: 0.25,  // Actual budget = max(budgetLimit, netWorth × this)
        holdingCostPerUnit: 1.25,   // ₺ blended default (for backwards compat); use per-material below
        holdingCostBox: 1.5,        // ₺ per box held in warehouse per turn
        holdingCostLabel: 1.0,      // ₺ per label held in warehouse per turn
        overflowPenaltyPerUnit: 5,  // ₺ extra per unit stored beyond warehouse capacity

        // EOQ formula: sqrt(2 * D * S / H)
        calculateEOQ: (demand, holdingCost) => {
            const hc = holdingCost || GameConfig.purchasing.holdingCostPerUnit;
            return Math.round(Math.sqrt((2 * demand * GameConfig.purchasing.orderingCost) / hc));
        },

        // Warehouse upgrade tiers — players choose and pay construction time
        warehouseUpgrades: {
            normal: {
                name: 'Normal Upgrade',
                capacityBoost: 0.20,        // +20% warehouse capacity
                holdingCostReduction: 0.05, // -5% holding cost rate
                cost: 2500,
                constructionTurns: 3
            },
            large: {
                name: 'Large Upgrade',
                capacityBoost: 0.40,        // +40% warehouse capacity
                holdingCostReduction: 0.10, // -10% holding cost rate
                cost: 6000,
                constructionTurns: 5
            }
        },

        // Available raw material suppliers.
        // Lead times differ per material — each supplier specializes differently.
        suppliers: [
            {
                id: 1,
                name: 'Alpha Supplies',
                prices: { boxes: 10, labels: 6 },
                leadTime: { boxes: 1, labels: 2 }
            },
            {
                id: 2,
                name: 'Beta Materials',
                prices: { boxes: 9, labels: 4 },
                leadTime: { boxes: 2, labels: 1 }
            },
            {
                id: 3,
                name: 'Gamma Corp',
                prices: { boxes: 12, labels: 7 },
                leadTime: { boxes: 1, labels: 1 }
            },
            {
                id: 4,
                name: 'Delta Traders',
                prices: { boxes: 7, labels: 3.5 },
                leadTime: { boxes: 3, labels: 2 }
            }
        ],

        // Random crisis events that can hit the purchasing module
        crises: [
            {
                id: 1,
                name: 'Supplier Strike',
                effect: 'Material prices increased by 50%',
                priceMultiplier: 1.5
            },
            {
                id: 2,
                name: 'Logistics Delay',
                effect: 'Expedited shipping required (+500% Ordering Cost)',
                orderingCostMultiplier: 5
            },
            {
                id: 3,
                name: 'Quality Control Failure',
                effect: '20% of received materials rejected',
                quantityMultiplier: 0.8
            }
        ]
    },

    // -------------------------------------------------------------------------
    // PRODUCTION — Scrap events that can disrupt a production turn
    // -------------------------------------------------------------------------
    production: {
        crises: [
            {
                id: 1,
                name: 'Label Printing Failure',
                effect: 'Production cost increased by 50%',
                costMultiplier: 1.5
            },
            {
                id: 4,
                name: 'Software Crash',
                effect: 'Production occurs with 10% scrap rate',
                scrapIncrease: 0.10
            },
            {
                id: 8,
                name: 'Double Machine Failure',
                effect: 'Planned production is cancelled',
                productionCancel: true
            },
            {
                id: 9,
                name: 'Box Folding Failure',
                effect: '20% of production goes to scrap',
                scrapIncrease: 0.20
            }
        ]
    },

    // -------------------------------------------------------------------------
    // LOGISTICS — Vehicle fleet and customer delivery points
    // -------------------------------------------------------------------------
    logistics: {
        vehicleBaseCapacity: 1200,
        vehicleCapacityRange: [600, 2000], // [min, max] units per vehicle
        vehicleSpeedRange: [40, 100],       // [min, max] km/h

        // Customer delivery locations (fixed coordinates on the logistics map)
        customers: [
            { id: 'M001', name: 'M001', demand: 600, x: 10, y: 40 },
            { id: 'M002', name: 'M002', demand: 350, x: 25, y: 65 },
            { id: 'M003', name: 'M003', demand: 420, x: 55, y: 30 },
            { id: 'M004', name: 'M004', demand: 280, x: 70, y: 55 },
            { id: 'M005', name: 'M005', demand: 500, x: 85, y: 20 }
        ]
    },

    // -------------------------------------------------------------------------
    // INVESTMENT — Strategic investments available every 4 turns (team vote)
    // -------------------------------------------------------------------------
    investment: {
        votingInterval: 4,  // Investment vote window opens every N turns
        options: [
            {
                id: 'market_research',
                name: 'Market Research',
                description: 'Detailed market analysis reduces demand uncertainty',
                cost: 25000,
                duration: 4,
                icon: '📊',
                effects: {
                    demandVariabilityReduction: 0.05  // ±15% → ±10%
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
                    capacityBonus: 200,     // +200 units capacity
                    scrapReduction: 0.01    // -1% scrap rate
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
        ]
    }
};


// =============================================================================
// INITIAL GAME STATE
// =============================================================================
// Factory function — always derives starting values from GameConfig so that
// editing a config value automatically reflects in the starting state.
// =============================================================================

function createInitialGameState() {
    return {
        currentTurn: 1,
        capacity: GameConfig.core.baseCapacity,

        // Centralized inventory — single source of truth for all materials.
        inventory: {
            boxes: 2000,
            labels: 2000,
            finishedProducts: 1000
        },

        systemRequirement: 2000,    // Simulated demand target for the turn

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
            demandHistory: [...GameConfig.sales.initialDemandHistory],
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
            budget: GameConfig.purchasing.budgetLimit,
            history: [],
            totalCost: 0,
            pendingOrders: [],
            warehouseCapacity: 2000,
            upgradeCount: 0,
            activeConstruction: null,   // { type: 'normal'|'large', arrivalTurn: number }
            totalHoldingCost: 0
        },

        // Unified financial tracking for all revenue and costs
        financials: {
            netWorth: 100000,           // Starting capital ₺100,000
            revenueHistory: [],          // [{ turn, sales, total }]
            costHistory: [],             // [{ turn, production, purchasing, logistics, strategic, total }]
            netWorthHistory: [{ turn: 0, netWorth: 100000 }]
        },

        // Logistics history across turns
        logistics: {
            history: [],                 // [{ turn, routeDistance, transportCost, efficiency, customerCount }]
            totalCost: 0
        },

        crisisLog: [],                  // Chronological crisis log across all roles

        // MRP output from Production for Purchasing to read
        productionMRP: {
            boxesNeeded: 0,
            labelsNeeded: 0,
            mpsQuantity: 0
        },

        // Investment voting system
        investment: {
            activeInvestment: null,     // { id, name, startTurn, endTurn, effects }
            history: [],
            lastVoteTurn: 0
        }
    };
}

// Singleton instance used everywhere in the app
const initialGameState = createInitialGameState();


// =============================================================================
// BACKWARDS-COMPATIBLE SHIMS
// =============================================================================
// These aliases preserve all existing global names so that no other file
// (app.js, screen components, helpers) needs to be changed.
// =============================================================================

const GAME_CONFIG = GameConfig.core;
const SALES_CONFIG = GameConfig.sales;
const PURCHASING_CONFIG = GameConfig.purchasing;
const LOGISTICS_CONFIG = GameConfig.logistics;
const LOGISTICS_CUSTOMERS = GameConfig.logistics.customers;
const SUPPLIERS = GameConfig.purchasing.suppliers;
const PURCHASING_CRISES = GameConfig.purchasing.crises;
const CRISIS_SCENARIOS = GameConfig.production.crises;
const STRATEGIC_DECISIONS = GameConfig.sales.strategicDecisions;
const INVESTMENT_OPTIONS = GameConfig.investment.options;