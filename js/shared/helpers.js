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
