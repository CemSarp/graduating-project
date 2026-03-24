// Sales Results Screen
function SalesResultsScreen({ gameState, turnResults, onContinue }) {
    const {
        forecast,
        forecastMethod,
        actualDemand,
        unitsSold,
        lostSales,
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

                            <div className={`p-4 rounded-lg ${forecastError <= forecast * 0.05 ? 'bg-green-50' :
                                forecastError <= forecast * 0.10 ? 'bg-yellow-50' : 'bg-red-50'
                                }`}>
                                <p className="text-sm text-gray-600 mb-1">Forecast Error:</p>
                                <p className={`text-3xl font-bold ${forecastError <= forecast * 0.05 ? 'text-green-600' :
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
                                    className={`h-6 rounded-full flex items-center justify-center text-sm text-white font-bold transition-all duration-500 ${forecastAccuracy >= 0.95 ? 'bg-green-500' :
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
                        <div className="p-4 bg-purple-50 rounded-lg text-center border-2 border-purple-300 relative group">
                            <p className="text-xs text-gray-600 mb-1">Units Sold</p>
                            <p className="text-xl font-bold text-purple-700">
                                {unitsSold.toLocaleString()}
                            </p>
                            <div className="absolute top-0 right-0 p-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                <span className="text-[10px] text-gray-500 bg-white px-2 py-1 rounded shadow">
                                    of {actualDemand.toLocaleString()} demand
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Lost Sales Warning */}
                    {lostSales > 0 && (
                        <div className="mt-4 p-4 bg-red-100 border-l-4 border-red-500 rounded-r-lg flex items-start gap-3">
                            <span className="text-2xl">⚠️</span>
                            <div>
                                <h4 className="text-red-800 font-bold text-sm">Lost Sales Alert</h4>
                                <p className="text-red-700 text-xs">
                                    You failed to meet market demand! You lost out on selling {lostSales.toLocaleString()} units because you ran out of finished products in your inventory.
                                </p>
                            </div>
                        </div>
                    )}
                </div>

                {/* Strategic Decisions Impact */}
                <div className="bg-white rounded-xl card-shadow p-6 mb-6">
                    <h3 className="text-lg font-bold text-gray-800 mb-4">
                        💡 Strategic Decisions Impact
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

                    <div className="mt-4 p-4 bg-green-50 rounded-lg border-l-4 border-green-400">
                        <p className="text-xs text-green-800">
                            <strong>Active:</strong> Strategic decisions affect other departments.
                            Quality investment reduces production scrap. Marketing boosts demand.
                            Logistics incentive reduces transport costs.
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
                                            className={`h-8 rounded-full flex items-center justify-end pr-3 transition-all duration-500 ${record.accuracy >= 0.95 ? 'bg-green-500' :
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