// Helper Functions for Sales Forecasting

// Calculate Moving Average forecast
function calculateMovingAverage(demandHistory, periods = 3) {
    const p = Math.min(periods, demandHistory.length);
    if (p === 0) return 0;
    const recentDemands = demandHistory.slice(-p).map(d => d.demand);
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

// Calculate the expected baseline demand based on linear regression of history
function calculateTrendForecast(demandHistory) {
    if (!demandHistory || demandHistory.length === 0) return 1800;
    if (demandHistory.length === 1) return demandHistory[0].demand;
    
    const n = demandHistory.length;
    let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0;
    
    // We normalize X to 1...N
    demandHistory.forEach((record, idx) => {
        const x = idx + 1;
        const y = record.demand;
        sumX += x;
        sumY += y;
        sumXY += x * y;
        sumX2 += x * x;
    });
    
    // Linear regression formula
    const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
    const intercept = (sumY - slope * sumX) / n;
    
    // Predict next period (x = n + 1)
    const nextDemand = slope * (n + 1) + intercept;
    return Math.max(0, Math.round(nextDemand));
}

// Generate actual demand with randomness (based on baseline market size)
function generateActualDemand(baseDemand, variability = 0.15) {
    const randomFactor = 1 + (Math.random() * 2 - 1) * variability; // ±15%
    return Math.round(baseDemand * randomFactor);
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
    if (!strategicChoices || !strategicChoices.overall_strategy) return 1.0;
    const decision = STRATEGIC_DECISIONS.find(d => d.id === 'overall_strategy');
    if (!decision) return 1.0;
    const option = decision.options.find(o => o.value === strategicChoices.overall_strategy);
    return (option && option.priceMultiplier) || 1.0;
}

// Calculate net worth from financials
function calculateNetWorth(financials) {
    const totalRevenue = financials.revenueHistory.reduce((sum, r) => sum + r.total, 0);
    const totalCosts = financials.costHistory.reduce((sum, c) => sum + c.total, 0);
    return 100000 + totalRevenue - totalCosts; // Starting capital + revenue - costs
}

// Get demand impact from marketing strategic choice
function getDemandMultiplier(strategicChoices) {
    if (!strategicChoices || !strategicChoices.overall_strategy) return 1.0;
    const decision = STRATEGIC_DECISIONS.find(d => d.id === 'overall_strategy');
    if (!decision) return 1.0;
    const option = decision.options.find(o => o.value === strategicChoices.overall_strategy);
    return 1.0 + ((option && option.demandImpact) || 0);
}

// Get scrap reduction from quality investment
function getScrapReduction(strategicChoices) {
    if (!strategicChoices || !strategicChoices.overall_strategy) return 0;
    const decision = STRATEGIC_DECISIONS.find(d => d.id === 'overall_strategy');
    if (!decision) return 0;
    const option = decision.options.find(o => o.value === strategicChoices.overall_strategy);
    return (option && option.scrapReduction) || 0;
}

// Get logistics efficiency bonus from strategic choices
function getLogisticsBonus(strategicChoices) {
    if (!strategicChoices || !strategicChoices.overall_strategy) return 0;
    const decision = STRATEGIC_DECISIONS.find(d => d.id === 'overall_strategy');
    if (!decision) return 0;
    const option = decision.options.find(o => o.value === strategicChoices.overall_strategy);
    return (option && option.logisticsImpact) || 0;
}

function getCurrentStrategicChoices(gameState) {
    return (
        gameState.currentStrategicChoices ||
        (gameState.salesData && gameState.salesData.strategicDecisions) ||
        createNeutralStrategicChoices()
    );
}

function getNextStrategicChoices(gameState) {
    return (
        gameState.nextStrategicChoices ||
        getCurrentStrategicChoices(gameState)
    );
}

// Get active investment effects for the current turn
function getActiveInvestmentEffects(gameState) {
    const inv = gameState.investment && gameState.investment.activeInvestment;
    if (!inv) return null;
    if (gameState.currentTurn >= inv.endTurn) return null; // expired
    return inv.effects;
}

// Check if it's time for an investment vote (every 4 turns: after 4, 8, 12, 16)
function isInvestmentVoteTurn(currentTurn) {
    return currentTurn > 0 && currentTurn % 4 === 0 && currentTurn < 20;
}

function rollPlanningTargetsForward(state) {
    const nextTurn = state.currentTurn + 1;
    const currentStrategy = state.nextStrategicChoices || getCurrentStrategicChoices(state);
    const currentForecast = state.nextDemandForecast || state.currentDemandForecast || state.systemRequirement || 2000;
    const currentForecastMethod = state.nextForecastMethod || state.currentForecastMethod || 'manual';
    const currentProductionGoal = state.production && state.production.nextGoal
        ? state.production.nextGoal
        : createEmptyProductionGoal(nextTurn);

    return {
        ...state,
        currentTurn: nextTurn,
        currentDemandForecast: currentForecast,
        nextDemandForecast: null,
        currentForecastMethod,
        nextForecastMethod: null,
        currentStrategicChoices: currentStrategy,
        nextStrategicChoices: currentStrategy,
        systemRequirement: currentForecast,
        activeDemands: typeof generateActiveDemands === 'function'
            ? generateActiveDemands(currentForecast, 12, 17)
            : state.activeDemands,
        salesData: {
            ...state.salesData,
            currentForecast,
            pendingForecast: null,
            strategicDecisions: currentStrategy,
            pendingStrategicDecisions: currentStrategy
        },
        production: {
            ...(state.production || {}),
            currentGoal: currentProductionGoal,
            nextGoal: null
        },
        productionMRP: createEmptyProductionGoal(nextTurn + 1)
    };
}
