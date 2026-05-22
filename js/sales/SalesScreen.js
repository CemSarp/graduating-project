// Sales Forecasting Screen
function SalesScreen({ gameState, onSubmitDecision, onBackToHome }) {
    const [forecastValue, setForecastValue] = useState('');
    const [forecastMethod, setForecastMethod] = useState('moving_average');
    const [strategicChoices, setStrategicChoices] = useState(gameState.nextStrategicChoices || getNextStrategicChoices(gameState));
    const [movingAveragePeriods, setMovingAveragePeriods] = useState(3);
    const [smoothingAlpha, setSmoothingAlpha] = useState(SALES_CONFIG.smoothingAlpha);
    const [showMethodDetails, setShowMethodDetails] = useState(false);
    const targetTurn = gameState.currentTurn + 1;

    // Safety check: ensure salesData exists with all required properties
    const salesData = (gameState && gameState.salesData) || {
        demandHistory: SALES_CONFIG.initialDemandHistory,
        forecastHistory: [],
        strategicDecisions: {
            overall_strategy: 'none'
        }
    };

    // Calculate suggested forecast based on method
    const salesAdvisorHistory = buildSalesAdvisorHistory(gameState, salesData);
    const suggestedForecast = forecastMethod === 'moving_average'
        ? calculateMovingAverage(salesAdvisorHistory, movingAveragePeriods)
        : calculateExponentialSmoothing(salesAdvisorHistory, smoothingAlpha);

    // Calculate total strategic cost
    const totalStrategicCost = getTotalStrategicCost(strategicChoices);

    // Get price multiplier
    const priceMultiplier = getPriceMultiplier(strategicChoices);

    // Calculate potential revenue
    const potentialRevenue = forecastValue
        ? parseInt(forecastValue) * SALES_CONFIG.basePrice * priceMultiplier
        : 0;
    const visibleDemandHistory = salesData.demandHistory.slice(-5);
    const historicalDemandBars = visibleDemandHistory.map((record, index) => ({
        ...record,
        labelTop: 'Previous',
        labelBottom: `Round ${visibleDemandHistory.length - index}`
    }));
    const chartValues = [
        ...historicalDemandBars.map(r => r.demand),
        gameState.currentDemandForecast || gameState.systemRequirement,
        suggestedForecast,
        parseInt(forecastValue) || 0
    ].filter(v => v > 0);
    const minChartDemand = Math.min(...chartValues);
    const maxChartDemand = Math.max(...chartValues);
    const chartRange = maxChartDemand - minChartDemand;
    const getBarHeight = (value) => chartRange > 0
        ? 110 + ((value - minChartDemand) / chartRange) * 130
        : 180;

    const handleSubmit = () => {
        if (forecastValue && parseInt(forecastValue) > 0) {
            onSubmitDecision({
                forecast: parseInt(forecastValue),
                forecastMethod,
                strategicChoices,
                targetTurn
            });
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 p-6">
            {/* Header */}
            <ModuleHeader
                title="📊 Sales Forecasting"
                currentTurn={gameState.currentTurn}
                onBack={onBackToHome}
            />

            <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-4 gap-6">
                {/* Left Column - Historical Data & Market Info */}
                <div className="space-y-6">
                    {/* Market Information */}
                    <div className="bg-white rounded-xl card-shadow p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">
                            📈 Market Information
                        </h3>
                        <div className="space-y-2 text-sm">
                            <div className="flex justify-between p-2 bg-gray-50 rounded">
                                <span className="text-gray-600">Market Growth Rate:</span>
                                <span className="font-bold text-green-600">+{SALES_CONFIG.marketGrowthRate * 100}% per round</span>
                            </div>
                            <div className="flex justify-between p-2 bg-gray-50 rounded">
                                <span className="text-gray-600">Base Price:</span>
                                <span className="font-bold">₺{SALES_CONFIG.basePrice}</span>
                            </div>
                            <div className="flex justify-between p-2 bg-gray-50 rounded">
                                <span className="text-gray-600">Demand Volatility:</span>
                                <span className="font-bold text-yellow-600">±15%</span>
                            </div>
                            <div className="flex justify-between p-2 bg-blue-50 rounded">
                                <span className="text-gray-600">Current Round Forecast:</span>
                                <span className="font-bold text-blue-600">{gameState.currentDemandForecast || gameState.systemRequirement}</span>
                            </div>
                            <div className="flex justify-between p-2 bg-green-50 rounded">
                                <span className="text-gray-600">You Forecast:</span>
                                <span className="font-bold text-green-600">Next Round</span>
                            </div>
                        </div>
                    </div>

                    {/* Warehouse Status */}
                    <div className="bg-white rounded-xl card-shadow p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">
                            🏢 Warehouse Status
                        </h3>
                        <div className="p-4 bg-green-50 rounded-lg">
                            <p className="text-sm text-gray-600 mb-1">Available Finished Products:</p>
                            <p className="text-3xl font-bold text-green-600">
                                {gameState.inventory.finishedProducts.toLocaleString()} units
                            </p>
                        </div>
                        <p className="text-xs text-gray-500 mt-3 italic">
                            Current round demand uses the forecast locked before this round. Your entry prepares the next round.
                        </p>
                    </div>
                    <RoleInfoPanel role="Sales" title="How Sales Works">
                        <p>
                            Sales does not change this round's demand. This round already has a locked forecast and Logistics will distribute against that current demand.
                        </p>
                        <p className="mt-2">
                            Your forecast and strategy are saved for the next round. When the round advances, that saved forecast becomes the active demand forecast used by Production, Purchasing, Logistics, and the forecast accuracy score.
                        </p>
                    </RoleInfoPanel>
                </div>

                {/* Middle Column - Demand Trend & Strategic Decisions */}
                <div className="space-y-6 lg:col-span-2">
                    {/* Demand Trend Visualization */}
                    <div className="bg-white rounded-xl card-shadow p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">
                            📈 Demand Trend and Forecast Timing
                        </h3>

                        <div className="flex items-end gap-5 h-96 bg-gray-50 rounded-lg p-5 overflow-x-auto">
                            {historicalDemandBars.map((record, index) => (
                                    <div className="flex flex-col items-center min-w-[72px]" key={index}>
                                        <div className="text-xs font-bold text-gray-700 mb-1">
                                            {record.demand}
                                        </div>
                                        <div
                                            className="w-12 bg-gradient-to-t from-blue-500 to-blue-300 rounded-t transition-all duration-300"
                                            style={{ height: `${getBarHeight(record.demand)}px` }}
                                        ></div>
                                        <div className="text-xs text-gray-500 mt-2 text-center leading-tight w-20">
                                            <div>{record.labelTop}</div>
                                            <div>{record.labelBottom}</div>
                                        </div>
                                    </div>
                            ))}

                            <div className="flex flex-col items-center min-w-[88px]">
                                <div className="text-xs font-bold text-blue-700 mb-1">
                                    {gameState.currentDemandForecast || gameState.systemRequirement}
                                </div>
                                <div
                                    className="w-12 bg-gradient-to-t from-indigo-500 to-indigo-300 rounded-t border-2 border-indigo-700 transition-all duration-300"
                                    style={{ height: `${getBarHeight(gameState.currentDemandForecast || gameState.systemRequirement)}px` }}
                                ></div>
                                <div className="text-xs text-indigo-700 mt-2 font-bold text-center leading-tight w-20">
                                    <div>Current</div>
                                    <div>Round</div>
                                </div>
                            </div>

                            {/* Suggested Forecast bar */}
                            <div className="flex flex-col items-center opacity-80 min-w-[88px]">
                                <div className="text-xs font-bold text-green-700 mb-1">
                                    {suggestedForecast}
                                </div>
                                <div
                                    className="w-12 bg-gradient-to-t from-green-400 to-green-200 rounded-t border-2 border-dotted border-green-500 transition-all duration-300"
                                    style={{ height: `${getBarHeight(suggestedForecast)}px` }}
                                ></div>
                                <div className="text-xs text-green-600 mt-2 font-bold text-center leading-tight w-20">
                                    <div>Next Round</div>
                                    <div>Suggested</div>
                                </div>
                            </div>

                            {/* Forecast prediction bar */}
                            {forecastValue && parseInt(forecastValue) > 0 && (
                                <div className="flex flex-col items-center min-w-[88px]">
                                    <div className="text-xs font-bold text-purple-700 mb-1">
                                        {forecastValue}
                                    </div>
                                    <div
                                        className="w-12 bg-gradient-to-t from-purple-500 to-purple-300 rounded-t border-2 border-dashed border-purple-600 transition-all duration-300"
                                        style={{ height: `${getBarHeight(parseInt(forecastValue))}px` }}
                                    ></div>
                                    <div className="text-xs text-purple-600 mt-2 font-bold text-center leading-tight w-20">
                                        <div>Next Round</div>
                                        <div>Your Forecast</div>
                                    </div>
                                </div>
                            )}
                        </div>
                        <p className="text-xs text-gray-500 mt-3">
                            The blue bars are the last 5 previous rounds, numbered relative to the current round. The indigo bar is the current locked forecast. Green and purple are next-round planning values.
                        </p>
                    </div>

                    {/* Strategic Decisions */}
                    <div className="bg-white rounded-xl card-shadow p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">
                            💡 Strategic Decisions
                        </h3>
                        <p className="text-xs text-gray-500 mb-2">
                            Make strategic choices that could impact other departments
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
                                                className={`w-full p-2 rounded-lg border-2 transition-all text-left ${strategicChoices[decision.id] === option.value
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
                                Change Parameters
                            </button>
                        </div>

                        <div className="space-y-3">
                            <button
                                onClick={() => setForecastMethod('moving_average')}
                                className={`w-full p-4 rounded-lg border-2 transition-all ${forecastMethod === 'moving_average'
                                    ? 'border-purple-500 bg-purple-50'
                                    : 'border-gray-200 hover:border-purple-300'
                                    }`}
                            >
                                <p className="font-bold text-gray-800">Moving Average</p>
                                <p className="text-xs text-gray-600 mt-1">
                                    Average of last {movingAveragePeriods} rounds
                                </p>
                            </button>

                            <button
                                onClick={() => setForecastMethod('exponential_smoothing')}
                                className={`w-full p-4 rounded-lg border-2 transition-all ${forecastMethod === 'exponential_smoothing'
                                    ? 'border-purple-500 bg-purple-50'
                                    : 'border-gray-200 hover:border-purple-300'
                                    }`}
                            >
                                <p className="font-bold text-gray-800">Exponential Smoothing</p>
                                <p className="text-xs text-gray-600 mt-1">
                                    Weighted recent data (α={smoothingAlpha.toFixed(1)})
                                </p>
                            </button>
                        </div>

                        {showMethodDetails && (
                            <div className="mt-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
                                {forecastMethod === 'moving_average' ? (
                                    <div>
                                        <div className="mb-4">
                                            <label className="block text-xs font-bold text-gray-700 mb-1">Moving Average Periods (N): {movingAveragePeriods}</label>
                                            <input type="range" min="1" max="10" value={movingAveragePeriods} onChange={e => setMovingAveragePeriods(parseInt(e.target.value))} className="w-full" />
                                        </div>
                                        <p className="text-sm font-mono text-gray-700 mb-2">
                                            F<sub>t</sub> = (Sum of last {movingAveragePeriods} periods) / {movingAveragePeriods}
                                        </p>
                                        <p className="text-xs font-mono text-purple-600 mt-2 font-bold">
                                            Suggested: {suggestedForecast}
                                        </p>
                                    </div>
                                ) : (
                                    <div>
                                        <div className="mb-4">
                                            <label className="block text-xs font-bold text-gray-700 mb-1">Smoothing Factor (α): {smoothingAlpha.toFixed(2)}</label>
                                            <input type="range" min="0.1" max="1.0" step="0.1" value={smoothingAlpha} onChange={e => setSmoothingAlpha(parseFloat(e.target.value))} className="w-full" />
                                        </div>
                                        <p className="text-sm font-mono text-gray-700 mb-2">
                                            F<sub>t</sub> = &alpha; &times; D<sub>t-1</sub> + (1 - &alpha;) &times; F<sub>t-1</sub>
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
                            Demand Forecast for Next Round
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
                            Suggested: {suggestedForecast} units (uses previous demand plus the current locked forecast; range: {Math.floor(suggestedForecast * 0.85)} - {Math.ceil(suggestedForecast * 1.15)})
                        </p>

                        {forecastValue && parseInt(forecastValue) > 0 && (
                            <div className="mt-4 p-4 bg-blue-50 rounded-lg">
                                <p className="text-sm text-gray-600 mb-1">Potential Revenue:</p>
                                <p className="text-2xl font-bold text-blue-600">
                                    ₺{potentialRevenue.toLocaleString()}
                                </p>
                                <p className="text-xs text-gray-500 mt-1">
                                    ({forecastValue} planned units × ₺{(SALES_CONFIG.basePrice * priceMultiplier).toFixed(2)})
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
                        className={`w-full py-4 rounded-xl font-bold text-lg transition-all ${forecastValue && parseInt(forecastValue) > 0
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
