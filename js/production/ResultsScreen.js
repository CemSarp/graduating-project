// Results Screen
function ResultsScreen({ gameState, turnResults, onContinue }) {
    const { mpsQuantity, effectiveMPS, materialCap, actualProduction, scrap, efficiency, costs, crisis } = turnResults;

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

                {/* Material Constraint Warning */}
                {effectiveMPS !== undefined && effectiveMPS < mpsQuantity && (
                    <div className="bg-yellow-50 border-2 border-yellow-300 rounded-xl p-6 mb-6">
                        <div className="flex items-start">
                            <span className="text-3xl mr-4">📦</span>
                            <div>
                                <h3 className="text-xl font-bold text-yellow-700 mb-2">Material Constraint</h3>
                                <p className="text-yellow-600">
                                    Planned {mpsQuantity} units but only {materialCap} materials available.
                                    Production capped at {effectiveMPS} units.
                                </p>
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
                                {effectiveMPS !== undefined && effectiveMPS < mpsQuantity && (
                                    <p className="text-sm text-yellow-600 mt-1">Effective: {effectiveMPS} (limited by materials)</p>
                                )}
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
                                    className={`h-6 rounded-full flex items-center justify-center text-sm text-white font-bold transition-all duration-500 ${efficiency >= 0.8 ? 'bg-green-500' :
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

                    <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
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
                            <p className="text-xs text-gray-600 mb-1">Investment</p>
                            <p className="text-xl font-bold text-green-700">
                                ${costs.investment.toLocaleString('en-US')}
                            </p>
                        </div>
                        <div className="p-4 bg-orange-50 rounded-lg text-center">
                            <p className="text-xs text-gray-600 mb-1">Holding (FP)</p>
                            <p className="text-xl font-bold text-orange-700">
                                ${costs.holding.toLocaleString('en-US')}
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
                                        className={`h-8 rounded-full flex items-center justify-end pr-3 transition-all duration-500 ${record.efficiency >= 0.8 ? 'bg-green-500' :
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