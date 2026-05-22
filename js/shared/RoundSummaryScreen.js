// Round Summary Screen — unified end-of-round results dashboard
function RoundSummaryScreen({ roundResults, gameState, onContinue }) {
    const r = roundResults;
    const isLastTurn = gameState.currentTurn >= GAME_CONFIG.totalTurns;

    // --- Section: KPI stat helper ---
    const Stat = ({ label, value, color = 'text-gray-800', sub }) => (
        <div className="p-3 bg-gray-50 rounded-lg text-center">
            <p className="text-xs text-gray-500 mb-1">{label}</p>
            <p className={`text-lg font-bold ${color}`}>{value}</p>
            {sub && <p className="text-[10px] text-gray-400 mt-0.5">{sub}</p>}
        </div>
    );

    return (
        <div className="min-h-screen bg-gray-50 p-6">
            <div className="max-w-6xl mx-auto">

                {/* ─── Header ─── */}
                <div className="bg-white rounded-2xl card-shadow p-6 mb-6 text-center">
                    <h1 className="text-3xl font-bold text-gray-800">
                        Round {r.turn} — Round Summary
                    </h1>
                    <p className="text-gray-500 mt-1">All decisions resolved • Financial closing complete</p>
                </div>

                {/* ─── Overview KPIs ─── */}
                <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6">
                    <Stat label="Active Forecast" value={r.sales.forecast.toLocaleString()} color="text-blue-600" />
                    <Stat label="Actual Demand" value={r.sales.actualDemand.toLocaleString()} color="text-indigo-600" />
                    <Stat label="Realized Sales" value={r.sales.unitsSold.toLocaleString()} color="text-green-600" />
                    <Stat
                        label="Round P/L"
                        value={`₺${r.financials.roundProfitLoss >= 0 ? '+' : ''}${r.financials.roundProfitLoss.toLocaleString()}`}
                        color={r.financials.roundProfitLoss >= 0 ? 'text-green-600' : 'text-red-600'}
                    />
                    <Stat
                        label="Net Worth"
                        value={`₺${r.financials.netWorth.toLocaleString()}`}
                        color={r.financials.netWorth >= 100000 ? 'text-green-600' : 'text-red-600'}
                        sub={`${r.financials.netWorthDelta >= 0 ? '+' : ''}₺${r.financials.netWorthDelta.toLocaleString()}`}
                    />
                </div>

                {/* ─── Alerts ─── */}
                {r.alerts && r.alerts.length > 0 && (
                    <div className="space-y-2 mb-6">
                        {r.alerts.map((alert, i) => (
                            <div key={i} className={`p-3 rounded-lg border-l-4 flex items-start gap-2 text-sm ${alert.type === 'crisis' ? 'bg-red-50 border-red-500 text-red-800' :
                                alert.type === 'warning' ? 'bg-yellow-50 border-yellow-400 text-yellow-800' :
                                    'bg-blue-50 border-blue-400 text-blue-800'
                                }`}>
                                <span className="text-lg">{alert.icon}</span>
                                <div>
                                    <p className="font-bold text-sm">{alert.title}</p>
                                    <p className="text-xs">{alert.message}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {/* ─── Two-Column Layout ─── */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">

                    {/* ── SALES ── */}
                    <div className="bg-white rounded-xl card-shadow p-5">
                        <h3 className="text-sm font-bold text-gray-800 mb-3 flex items-center gap-2">
                            <span className="text-lg">📊</span> Sales
                        </h3>
                        <div className="grid grid-cols-2 gap-2 mb-3">
                            <Stat label="Active Forecast" value={r.sales.forecast} color="text-blue-600" />
                            <Stat label="Actual Demand" value={r.sales.actualDemand} color="text-indigo-600" />
                            <Stat label="Units Sold" value={r.sales.unitsSold} color="text-green-600" />
                            <Stat label="Lost Sales" value={r.sales.lostSales} color={r.sales.lostSales > 0 ? 'text-red-600' : 'text-gray-400'} />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                            <Stat
                                label="Forecast Accuracy"
                                value={`${(r.sales.forecastAccuracy * 100).toFixed(1)}%`}
                                color={r.sales.forecastAccuracy >= 0.9 ? 'text-green-600' : r.sales.forecastAccuracy >= 0.75 ? 'text-yellow-600' : 'text-red-600'}
                            />
                            <Stat label="Revenue" value={`₺${r.sales.revenue.toLocaleString()}`} color="text-green-600" />
                        </div>
                        {r.sales.forecastMethod && (
                            <p className="text-xs text-gray-400 mt-2">Method: {r.sales.forecastMethod}</p>
                        )}
                        {r.sales.nextForecast && (
                            <p className="text-xs text-green-600 mt-1 font-semibold">Next round forecast submitted: {r.sales.nextForecast}</p>
                        )}
                    </div>

                    {/* ── PRODUCTION ── */}
                    <div className="bg-white rounded-xl card-shadow p-5">
                        <h3 className="text-sm font-bold text-gray-800 mb-3 flex items-center gap-2">
                            <span className="text-lg">🏭</span> Production
                        </h3>
                        <div className="grid grid-cols-2 gap-2 mb-3">
                            <Stat label="Planned MPS" value={r.production.mpsQuantity} color="text-blue-600" />
                            <Stat
                                label="Effective MPS"
                                value={r.production.effectiveMPS}
                                color={r.production.effectiveMPS < r.production.mpsQuantity ? 'text-yellow-600' : 'text-blue-600'}
                                sub={r.production.effectiveMPS < r.production.mpsQuantity ? 'limited by materials' : null}
                            />
                            <Stat label="Actual Output" value={r.production.actualProduction} color="text-green-600" />
                            <Stat
                                label="Scrap"
                                value={r.production.scrap}
                                color={r.production.scrap > 0 ? 'text-red-600' : 'text-gray-400'}
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                            <Stat
                                label="Efficiency"
                                value={`${(r.production.efficiency * 100).toFixed(1)}%`}
                                color={r.production.efficiency >= 0.8 ? 'text-green-600' : r.production.efficiency >= 0.6 ? 'text-yellow-600' : 'text-red-600'}
                            />
                            <Stat label="Production Cost" value={`₺${r.production.totalCost.toLocaleString()}`} color="text-red-600" />
                        </div>
                        {r.production.nextGoal && (
                            <p className="text-xs text-purple-600 mt-2 font-semibold">
                                Next production goal: {r.production.nextGoal.mpsQuantity} units for Round {r.production.nextGoal.targetTurn}
                            </p>
                        )}
                        {r.production.crisis && (
                            <p className="text-xs text-red-500 mt-2">⚡ Crisis: {r.production.crisis.name}</p>
                        )}
                    </div>

                    {/* ── PURCHASING ── */}
                    <div className="bg-white rounded-xl card-shadow p-5">
                        <h3 className="text-sm font-bold text-gray-800 mb-3 flex items-center gap-2">
                            <span className="text-lg">🛒</span> Purchasing
                        </h3>
                        <div className="grid grid-cols-2 gap-2 mb-3">
                            <Stat
                                label="Boxes Ordered"
                                value={r.purchasing.orders.boxes.quantity}
                                color="text-amber-600"
                                sub={r.purchasing.orders.boxes.quantity > 0 ? r.purchasing.orders.boxes.supplierName : null}
                            />
                            <Stat
                                label="Labels Ordered"
                                value={r.purchasing.orders.labels.quantity}
                                color="text-blue-600"
                                sub={r.purchasing.orders.labels.quantity > 0 ? r.purchasing.orders.labels.supplierName : null}
                            />
                            <Stat
                                label="Target Boxes Left"
                                value={r.purchasing.endingBoxes}
                                color="text-amber-700"
                                sub={r.purchasing.targetTurn ? `after Round ${r.purchasing.targetTurn} goal` : null}
                            />
                            <Stat
                                label="Target Labels Left"
                                value={r.purchasing.endingLabels}
                                color="text-blue-700"
                                sub={r.purchasing.targetTurn ? `after Round ${r.purchasing.targetTurn} goal` : null}
                            />
                        </div>

                        {typeof r.purchasing.desiredProduction === 'number' && (
                            <p className="text-xs text-gray-500 mb-2">
                                Production target: {r.purchasing.desiredProduction} units
                                {r.purchasing.boxShortage || r.purchasing.labelShortage ? (
                                    <span className="text-red-600 font-semibold">
                                        {' '}• Shortage: {r.purchasing.boxShortage} boxes, {r.purchasing.labelShortage} labels
                                    </span>
                                ) : (
                                    <span className="text-green-600 font-semibold"> • Covered by target round</span>
                                )}
                            </p>
                        )}

                        {/* Arrived */}
                        {r.purchasing.arrivedOrders && r.purchasing.arrivedOrders.length > 0 && (
                            <div className="mb-2">
                                <p className="text-xs font-bold text-green-700 mb-1">✅ Arrived This Round</p>
                                {r.purchasing.arrivedOrders.map((o, i) => (
                                    <p key={i} className="text-xs text-green-600">
                                        {o.supplierName}: {o.boxes > 0 && `📦${o.boxes}`} {o.labels > 0 && `🏷️${o.labels}`}
                                    </p>
                                ))}
                            </div>
                        )}

                        {/* Pending */}
                        {r.purchasing.pendingOrders && r.purchasing.pendingOrders.length > 0 && (
                            <div className="mb-2">
                                <p className="text-xs font-bold text-orange-700 mb-1">📦 In Transit</p>
                                {r.purchasing.pendingOrders.map((o, i) => (
                                    <p key={i} className="text-xs text-orange-600">
                                        {o.supplierName}: arrives R{o.arrivalTurn}
                                        {o.boxes > 0 && ` 📦${o.boxes}`}
                                        {o.labels > 0 && ` 🏷️${o.labels}`}
                                    </p>
                                ))}
                            </div>
                        )}

                        <Stat label="Purchasing Cost" value={`₺${r.purchasing.totalCost.toLocaleString()}`} color="text-red-600" />
                        {r.purchasing.crisis && (
                            <p className="text-xs text-red-500 mt-2">⚡ Crisis: {r.purchasing.crisis.name}</p>
                        )}
                    </div>

                    {/* ── LOGISTICS ── */}
                    <div className="bg-white rounded-xl card-shadow p-5">
                        <h3 className="text-sm font-bold text-gray-800 mb-3 flex items-center gap-2">
                            <span className="text-lg">🚚</span> Logistics
                        </h3>
                        <div className="grid grid-cols-2 gap-2 mb-3">
                            <Stat label="Route Distance" value={`${Math.round(r.logistics.routeDistance)} km`} color="text-blue-600" />
                            <Stat label="Transport Cost" value={`₺${r.logistics.transportCost.toLocaleString()}`} color="text-red-600" />
                            <Stat
                                label="Efficiency"
                                value={r.logistics.efficiency !== null ? `${(r.logistics.efficiency * 100).toFixed(0)}%` : 'N/A'}
                                color={r.logistics.efficiency >= 0.8 ? 'text-green-600' : r.logistics.efficiency >= 0.5 ? 'text-yellow-600' : 'text-red-600'}
                            />
                            <Stat label="Customers" value={r.logistics.customerCount} color="text-purple-600" />
                        </div>
                    </div>
                </div>

                {/* ─── Financial Summary ─── */}
                <div className="bg-white rounded-xl card-shadow p-5 mb-6">
                    <h3 className="text-sm font-bold text-gray-800 mb-3">💰 Financial Closing</h3>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mb-3">
                        <Stat label="Revenue" value={`₺${r.financials.revenue.toLocaleString()}`} color="text-green-600" />
                        <Stat label="Production" value={`₺${r.financials.productionCost.toLocaleString()}`} color="text-red-600" />
                        <Stat label="Purchasing" value={`₺${r.financials.purchasingCost.toLocaleString()}`} color="text-red-600" />
                        <Stat label="Logistics" value={`₺${r.financials.logisticsCost.toLocaleString()}`} color="text-red-600" />
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mb-3">
                        <Stat label="Strategic Decision Cost" value={`₺${r.financials.strategicCost.toLocaleString()}`} color="text-purple-600" />
                        <Stat
                            label="Raw Material Holding Cost"
                            value={`₺${(r.financials.rawMaterialHolding || 0).toLocaleString()}`}
                            color="text-orange-500"
                        />
                        <Stat
                            label="Finished Goods Holding Cost"
                            value={`₺${(r.financials.finishedGoodsHolding || 0).toLocaleString()}`}
                            color="text-orange-700"
                        />
                        {r.financials.overflowPenalty > 0 && (
                            <Stat label="Overflow Penalty" value={`₺${r.financials.overflowPenalty.toLocaleString()}`} color="text-red-600" />
                        )}
                        <Stat
                            label="Round P/L"
                            value={`₺${r.financials.roundProfitLoss >= 0 ? '+' : ''}${r.financials.roundProfitLoss.toLocaleString()}`}
                            color={r.financials.roundProfitLoss >= 0 ? 'text-green-700' : 'text-red-700'}
                        />
                    </div>

                    <div className="flex justify-between items-center p-4 bg-purple-50 rounded-lg border-2 border-purple-200 mt-2">
                        <span className="text-lg font-bold text-purple-800">Updated Net Worth</span>
                        <span className={`text-2xl font-bold ${r.financials.netWorth >= 100000 ? 'text-green-600' : 'text-red-600'}`}>
                            ₺{r.financials.netWorth.toLocaleString()}
                        </span>
                    </div>
                </div>

                {/* ─── Continue ─── */}
                <div className="text-center">
                    <button
                        onClick={onContinue}
                        className="gradient-bg text-white font-bold text-xl px-12 py-4 rounded-full hover:shadow-2xl transform hover:scale-105 transition-all duration-300"
                    >
                        {isLastTurn ? '📋 View Final Report' : `⏳ Continue to Round ${r.turn + 1}`}
                    </button>
                </div>
            </div>
        </div>
    );
}
