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
            { turn: -9, demand: 1100 },
            { turn: -8, demand: 1150 },
            { turn: -7, demand: 1220 },
            { turn: -6, demand: 1280 },
            { turn: -5, demand: 1350 },
            { turn: -4, demand: 1410 },
            { turn: -3, demand: 1490 },
            { turn: -2, demand: 1580 },
            { turn: -1, demand: 1680 },
            { turn: 0, demand: 1800 }
        ],
        demandVariability: 0.15,    // ±15% stochastic noise per turn
        smoothingAlpha: 0.3,        // Exponential-smoothing α factor
        basePrice: 25,              // ₺ selling price per unit (before multipliers)
        marketGrowthRate: 0.005,    // +0.5% market growth applied to demand each turn

        // Strategic decisions players make before submitting a sales forecast.
        // Simplified to a single strategic choice.
        strategicDecisions: [
            {
                id: 'overall_strategy',
                question: 'Market Strategy',
                description: 'Select your overall market strategy',
                options: [
                    {
                        value: 'none',
                        label: 'No Strategy',
                        effect: 'Standard operation, no extra costs or boosts',
                        demandImpact: 0,
                        priceMultiplier: 1.0,
                        logisticsImpact: 0,
                        scrapReduction: 0,
                        cost: 0
                    },
                    {
                        value: 'basic',
                        label: 'Basic Strategy (₺5,000)',
                        effect: '+5% demand, normal pricing, slight quality/logistics boost',
                        demandImpact: 0.05,
                        priceMultiplier: 1.0,
                        logisticsImpact: 0.05,
                        scrapReduction: 0.01,
                        cost: 5000
                    },
                    {
                        value: 'premium',
                        label: 'Premium Strategy (₺15,000)',
                        effect: '+15% demand, premium pricing, high quality/logistics boost',
                        demandImpact: 0.15,
                        priceMultiplier: 1.15,
                        logisticsImpact: 0.10,
                        scrapReduction: 0.02,
                        cost: 15000
                    }
                ]
            }
        ]
    },

    // -------------------------------------------------------------------------
    // PURCHASING — Budget rules, warehouse, suppliers, and crises
    // -------------------------------------------------------------------------
    purchasing: {
        orderingCost: 0,          // ₺ fixed cost per purchase order placed (removed in favor of discounts)
        budgetLimit: 10000,         // Minimum budget per turn (floor for dynamic budget)
        budgetNetWorthRatio: 0.25,  // Actual budget = max(budgetLimit, netWorth × this)
        holdingCostPerUnit: 1.25,   // ₺ blended default (for backwards compat); use per-material below
        holdingCostBox: 1.5,        // ₺ per box held in warehouse per turn
        holdingCostLabel: 1.0,      // ₺ per label held in warehouse per turn
        overflowPenaltyPerUnit: 5,  // ₺ extra per unit stored beyond warehouse capacity

        // Bulk Order Discount Tiers
        discountTiers: [
            { minQuantity: 0, discount: 0 },
            { minQuantity: 1000, discount: 0.05 }, // 5% off
            { minQuantity: 2000, discount: 0.10 }  // 10% off
        ],

        // Purchasing Advice Model (Inventory-Aware, Discount + Holding Cost)
        // -------------------------------------------------------------------
        // Evaluates suppliers × discount tiers against NET demand after
        // subtracting current stock and pending arrivals.
        // Adds estimation noise so the number is directional, not exact.
        //
        // context = { currentStock, pendingArrivals, finishedProducts, demandFactor }

        calculatePurchaseAdvice: (demand, holdingCost, materialType, context) => {
            const ctx = context || {};
            const demandFactor = ctx.demandFactor || 1.1; // slight buffer for uncertainty
            const currentStock = ctx.currentStock || 0;
            const pendingArrivals = ctx.pendingArrivals || 0;
            const finishedProducts = ctx.finishedProducts || 0;

            // Effective demand accounts for safety buffer
            const effectiveDemand = Math.round(demand * demandFactor);

            // Net demand subtracts what we already have or is on the way
            const netDemand = Math.max(0, effectiveDemand - currentStock - pendingArrivals);

            // If we already have enough stock, suggest no purchase
            if (netDemand <= 0) {
                return { supplier: null, Q: 0, netDemand: 0, reason: 'Stock and pending arrivals cover projected demand.' };
            }

            let bestOption = null;
            let lowestCost = Infinity;

            for (const supplier of GameConfig.purchasing.suppliers) {
                for (const tier of GameConfig.purchasing.discountTiers) {
                    const Q = Math.max(netDemand, tier.minQuantity);
                    let unitPrice = supplier.prices[materialType];
                    unitPrice *= (1 - tier.discount);

                    if (supplier.isBundle) {
                        unitPrice *= 0.95;
                    }

                    const purchaseCost = Q * unitPrice;
                    const excess = Math.max(Q - netDemand, 0);
                    const holdingPenalty = excess * holdingCost;
                    const totalCost = purchaseCost + holdingPenalty;

                    if (totalCost < lowestCost) {
                        lowestCost = totalCost;
                        bestOption = { supplier, Q };
                    }
                }
            }

            if (!bestOption) return { supplier: null, Q: 0, netDemand, reason: 'No viable option found.' };

            // Add ±12% fuzzy noise so the user can't blindly copy the number
            const noise = 1 + (Math.random() * 0.24 - 0.12); // 0.88 – 1.12
            const fuzzyQ = Math.round(bestOption.Q * noise);

            return { supplier: bestOption.supplier, Q: fuzzyQ, netDemand, reason: null };
        },

        // Warehouse upgrade tiers — players choose and pay construction time
        warehouseUpgrades: {
            normal: {
                name: 'Normal Upgrade',
                capacityBoost: 0.20,        // +20% warehouse capacity
                holdingCostReduction: 0.05, // -5% holding cost rate
                cost: 2500,
                constructionTurns: 2
            },
            large: {
                name: 'Large Upgrade',
                capacityBoost: 0.40,        // +40% warehouse capacity
                holdingCostReduction: 0.10, // -10% holding cost rate
                cost: 6000,
                constructionTurns: 4
            }
        },

        // Available raw material suppliers.
        // Lead times differ per material — each supplier specializes differently.
        suppliers: [
            {
                id: 1,
                name: 'Alpha Supplies',
                prices: { boxes: 9, labels: 5.5 },
                leadTime: 1
            },
            {
                id: 2,
                name: 'Beta Materials',
                prices: { boxes: 8, labels: 4.5 },
                leadTime: 2
            },
            {
                id: 3,
                name: 'Gamma Corp',
                prices: { boxes: 7.5, labels: 5 },
                leadTime: 2
            },
            {
                id: 4,
                name: 'Delta Traders',
                prices: { boxes: 5, labels: 3 },
                leadTime: 3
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
                effect: 'Expedited shipping required (+₺500 Flat Charge)',
                flatPenalty: 500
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
        holdingCostFinishedProduct: 2.0, // ₺ per finished product held in warehouse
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
        // Company depot — top-left area of the map, ~50 km NW of Istanbul
        // Istanbul is at (x:15, y:20). 50 km ≈ 5 coordinate units (1 unit = 10 km).
        depot: {
            id: 'DEPOT',
            name: 'Company Base',
            x: 11,
            y: 12
        },

        maxRouteHours: 40,   // Each truck route must complete within 40 hours

        truckTypes: {
            small: {
                id: 'small',
                name: 'Small Truck',
                capacity: 500,
                maxStops: 4,
                baseCost: 1000,
                costPerKm: 2.5,
                icon: '🚚',
                purchaseCost: 8000   // One-time cost to buy an additional small truck
            },
            big: {
                id: 'big',
                name: 'Big Truck',
                capacity: 1100,
                maxStops: 8,
                baseCost: 2500,
                costPerKm: 5.0,
                icon: '🚛',
                purchaseCost: 18000  // One-time cost to buy an additional big truck
            }
        },
        lostSalesPenalty: 10, // ₺ per unit

        // Customer delivery locations (fixed coordinates on the logistics map)
        customers: [
            { id: 'M001', name: 'Istanbul', demand: 600, x: 15, y: 20 },
            { id: 'M002', name: 'Ankara', demand: 450, x: 45, y: 35 },
            { id: 'M003', name: 'Izmir', demand: 400, x: 10, y: 55 },
            { id: 'M004', name: 'Antalya', demand: 350, x: 30, y: 75 },
            { id: 'M005', name: 'Bursa', demand: 380, x: 20, y: 30 },
            { id: 'M006', name: 'Adana', demand: 310, x: 60, y: 75 },
            { id: 'M007', name: 'Konya', demand: 280, x: 40, y: 60 },
            { id: 'M008', name: 'Gaziantep', demand: 290, x: 70, y: 80 },
            { id: 'M009', name: 'Kayseri', demand: 250, x: 55, y: 50 },
            { id: 'M010', name: 'Samsun', demand: 220, x: 60, y: 15 },
            { id: 'M011', name: 'Trabzon', demand: 210, x: 80, y: 20 },
            { id: 'M012', name: 'Erzurum', demand: 180, x: 85, y: 35 },
            { id: 'M013', name: 'Van', demand: 160, x: 95, y: 55 },
            { id: 'M014', name: 'Diyarbakir', demand: 240, x: 80, y: 70 },
            { id: 'M015', name: 'Urfa', demand: 230, x: 75, y: 80 },
            { id: 'M016', name: 'Mersin', demand: 260, x: 55, y: 80 },
            { id: 'M017', name: 'Malatya', demand: 190, x: 70, y: 55 },
            { id: 'M018', name: 'Eskisehir', demand: 200, x: 30, y: 40 },
            { id: 'M019', name: 'Denizli', demand: 170, x: 20, y: 65 },
            { id: 'M020', name: 'Maras', demand: 150, x: 65, y: 70 }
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

// Helper to dynamically generate random demands summing to target
function generateActiveDemands(targetDemand, minLocations = 12, maxLocations = 17) {
    const customers = GameConfig.logistics.customers;
    const numLocations = Math.floor(Math.random() * (maxLocations - minLocations + 1)) + minLocations;

    // Select unique locations
    const shuffled = [...customers].sort(() => 0.5 - Math.random());
    const selected = shuffled.slice(0, numLocations);

    // Distribute totalUnits based on random weighting
    let weights = selected.map(() => Math.random() * 0.5 + 0.5);
    let totalWeight = weights.reduce((sum, w) => sum + w, 0);

    let demands = {};
    let currentSum = 0;

    selected.forEach((c, index) => {
        if (index === selected.length - 1) {
            demands[c.id] = targetDemand - currentSum;
        } else {
            let demand = Math.round((weights[index] / totalWeight) * targetDemand);
            if (demand < 10) demand = 10;
            demands[c.id] = demand;
            currentSum += demand;
        }
    });

    return demands;
}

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
        activeDemands: generateActiveDemands(2000, 12, 17),  // Dynamic demands for this round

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
            demandHistory: GameConfig.sales.initialDemandHistory.map(record => ({
                turn: record.turn,
                // Apply ±10% variation to each historical turn
                demand: Math.round(record.demand * (1 + (Math.random() * 0.2 - 0.1)))
            })),
            forecastHistory: [],
            currentForecast: null,
            actualDemand: null,
            forecastAccuracy: null,
            strategicDecisions: {
                overall_strategy: 'none'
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
            totalCost: 0,
            // Each player starts with one big truck and one small truck
            ownedFleet: [
                { id: 'default-big-1',   type: 'big',   label: 'Big Truck #1' },
                { id: 'default-small-1', type: 'small', label: 'Small Truck #1' }
            ]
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
const PRODUCTION_CONFIG = GameConfig.production;
const LOGISTICS_CONFIG = GameConfig.logistics;
const LOGISTICS_CUSTOMERS = GameConfig.logistics.customers;
const SUPPLIERS = GameConfig.purchasing.suppliers;
const PURCHASING_CRISES = GameConfig.purchasing.crises;
const CRISIS_SCENARIOS = GameConfig.production.crises;
const STRATEGIC_DECISIONS = GameConfig.sales.strategicDecisions;
const INVESTMENT_OPTIONS = GameConfig.investment.options;