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
    const pricingDecision = STRATEGIC_DECISIONS.find(d => d.id === 'pricing');
    if (!pricingDecision) return 1.0;

    const selectedOption = pricingDecision.options.find(
        o => o.value === strategicChoices.pricing
    );
    if (!selectedOption) return 1.0;

    return selectedOption.priceMultiplier || 1.0;
}

// Calculate net worth from financials
function calculateNetWorth(financials) {
    const totalRevenue = financials.revenueHistory.reduce((sum, r) => sum + r.total, 0);
    const totalCosts = financials.costHistory.reduce((sum, c) => sum + c.total, 0);
    return 100000 + totalRevenue - totalCosts; // Starting capital + revenue - costs
}

// Get demand impact from marketing strategic choice
function getDemandMultiplier(strategicChoices) {
    if (!strategicChoices) return 1.0;
    let multiplier = 1.0;

    // Marketing impact
    const marketingDecision = STRATEGIC_DECISIONS.find(d => d.id === 'marketing');
    if (marketingDecision) {
        const option = marketingDecision.options.find(o => o.value === strategicChoices.marketing);
        if (option && option.demandImpact) multiplier += option.demandImpact;
    }

    // Pricing demand impact
    const pricingDecision = STRATEGIC_DECISIONS.find(d => d.id === 'pricing');
    if (pricingDecision) {
        const option = pricingDecision.options.find(o => o.value === strategicChoices.pricing);
        if (option && option.demandImpact) multiplier += option.demandImpact;
    }

    return multiplier;
}

// Get scrap reduction from quality investment
function getScrapReduction(strategicChoices) {
    if (!strategicChoices) return 0;
    const qualityDecision = STRATEGIC_DECISIONS.find(d => d.id === 'quality_investment');
    if (!qualityDecision) return 0;
    const option = qualityDecision.options.find(o => o.value === strategicChoices.quality_investment);
    return (option && option.scrapReduction) || 0;
}

// Get logistics efficiency bonus from strategic choices
function getLogisticsBonus(strategicChoices) {
    if (!strategicChoices) return 0;
    const logisticsDecision = STRATEGIC_DECISIONS.find(d => d.id === 'logistics_support');
    if (!logisticsDecision) return 0;
    const option = logisticsDecision.options.find(o => o.value === strategicChoices.logistics_support);
    return (option && option.logisticsImpact) || 0;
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