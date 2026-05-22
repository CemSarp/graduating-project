// Information Sidebar — collapsible left sidebar with 8 data panels
function InfoSidebar({ gameState, isExpanded, onToggle }) {
    const [activePanel, setActivePanel] = useState(null);

    const panels = [
        { id: 'overview', icon: '🏢', label: 'Company' },
        { id: 'inventory', icon: '📦', label: 'Inventory' },
        { id: 'demand', icon: '📈', label: 'Demand' },
        { id: 'production', icon: '🏭', label: 'Production' },
        { id: 'supply', icon: '🚚', label: 'Supply' },
        { id: 'delivery', icon: '📍', label: 'Delivery' },
        { id: 'crisis', icon: '⚡', label: 'Crises' },
        { id: 'investment', icon: '💎', label: 'Invest' }
    ];

    const handlePanelClick = (panelId) => {
        if (!isExpanded) {
            onToggle();
            setActivePanel(panelId);
        } else if (activePanel === panelId) {
            setActivePanel(null);
        } else {
            setActivePanel(panelId);
        }
    };

    const renderPanelContent = () => {
        switch (activePanel) {
            case 'overview':
                return <OverviewPanel gameState={gameState} />;
            case 'inventory':
                return <InventoryPanel gameState={gameState} />;
            case 'demand':
                return <DemandPanel gameState={gameState} />;
            case 'production':
                return <ProductionPanel gameState={gameState} />;
            case 'supply':
                return <SupplyPanel gameState={gameState} />;
            case 'delivery':
                return <DeliveryPanel gameState={gameState} />;
            case 'crisis':
                return <CrisisPanel gameState={gameState} />;
            case 'investment':
                return <InvestmentPanel gameState={gameState} />;
            default:
                return (
                    <div className="p-4 text-center text-gray-400 text-sm">
                        Select a panel to view details
                    </div>
                );
        }
    };

    return (
        <div
            className={`fixed left-0 top-0 h-full bg-white shadow-xl z-40 transition-all duration-300 flex flex-col ${
                isExpanded ? 'w-80' : 'w-12'
            }`}
        >
            {/* Toggle Button */}
            <button
                onClick={onToggle}
                className="w-full py-3 text-center bg-gray-800 text-white hover:bg-gray-700 transition-colors text-sm font-bold"
            >
                {isExpanded ? '◀ Info' : '▶'}
            </button>

            {/* Panel Icons */}
            <div className={`flex flex-col ${isExpanded ? 'border-r border-gray-200' : ''}`}>
                {panels.map(panel => (
                    <button
                        key={panel.id}
                        onClick={() => handlePanelClick(panel.id)}
                        title={panel.label}
                        className={`py-2 px-1 text-center transition-all border-b border-gray-100 ${
                            activePanel === panel.id && isExpanded
                                ? 'bg-purple-50 border-l-4 border-l-purple-500'
                                : 'hover:bg-gray-50 border-l-4 border-l-transparent'
                        }`}
                    >
                        <span className="text-lg">{panel.icon}</span>
                        {isExpanded && (
                            <span className="ml-2 text-xs font-medium text-gray-700">{panel.label}</span>
                        )}
                    </button>
                ))}
            </div>

            {/* Panel Content */}
            {isExpanded && (
                <div className="flex-1 overflow-y-auto border-t border-gray-200">
                    {renderPanelContent()}
                </div>
            )}
        </div>
    );
}

// Panel Components
function OverviewPanel({ gameState }) {
    const f = gameState.financials;
    const totalRevenue = f.revenueHistory.reduce((sum, r) => sum + r.total, 0);
    const totalCosts = f.costHistory.reduce((sum, c) => sum + c.total, 0);

    return (
        <div className="p-3 space-y-3">
            <h4 className="text-sm font-bold text-gray-800">Company Overview</h4>
            <div className={`p-3 rounded-lg text-center ${f.netWorth >= 100000 ? 'bg-green-50' : 'bg-red-50'}`}>
                <p className="text-xs text-gray-500">Net Worth</p>
                <p className={`text-2xl font-bold ${f.netWorth >= 100000 ? 'text-green-600' : 'text-red-600'}`}>
                    ₺{f.netWorth.toLocaleString()}
                </p>
            </div>
            <div className="grid grid-cols-2 gap-2">
                <div className="p-2 bg-green-50 rounded text-center">
                    <p className="text-[10px] text-gray-500">Revenue</p>
                    <p className="text-sm font-bold text-green-600">₺{totalRevenue.toLocaleString()}</p>
                </div>
                <div className="p-2 bg-red-50 rounded text-center">
                    <p className="text-[10px] text-gray-500">Costs</p>
                    <p className="text-sm font-bold text-red-600">₺{totalCosts.toLocaleString()}</p>
                </div>
            </div>
            {/* Mini net worth chart */}
            {f.netWorthHistory.length > 1 && (
                <div className="mt-2">
                    <p className="text-[10px] text-gray-500 mb-1">Net Worth Trend</p>
                    <div className="flex items-end gap-1 h-16">
                        {f.netWorthHistory.slice(-10).map((h, i) => {
                            const vals = f.netWorthHistory.slice(-10).map(x => x.netWorth);
                            const min = Math.min(...vals);
                            const max = Math.max(...vals);
                            const range = max - min || 1;
                            const height = 10 + ((h.netWorth - min) / range) * 50;
                            return (
                                <div key={i} className="flex-1 flex flex-col items-center justify-end">
                                    <div
                                        className={`w-full rounded-t ${h.netWorth >= 100000 ? 'bg-green-400' : 'bg-red-400'}`}
                                        style={{ height: `${height}px` }}
                                    ></div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
}

function InventoryPanel({ gameState }) {
    const boxes = gameState.inventory.boxes;
    const labels = gameState.inventory.labels;
    const finished = gameState.inventory.finishedProducts;
    const warehouseCap = gameState.purchasing.warehouseCapacity;
    const totalMaterials = boxes + labels;

    return (
        <div className="p-3 space-y-3">
            <h4 className="text-sm font-bold text-gray-800">Inventory Monitor</h4>
            <div className="space-y-2">
                <div className="p-2 bg-amber-50 rounded flex justify-between">
                    <span className="text-xs text-gray-600">📦 Boxes</span>
                    <span className="text-sm font-bold text-amber-700">{boxes}</span>
                </div>
                <div className="p-2 bg-blue-50 rounded flex justify-between">
                    <span className="text-xs text-gray-600">🏷️ Labels</span>
                    <span className="text-sm font-bold text-blue-700">{labels}</span>
                </div>
                <div className="p-2 bg-green-50 rounded flex justify-between">
                    <span className="text-xs text-gray-600">✅ Finished</span>
                    <span className="text-sm font-bold text-green-700">{finished}</span>
                </div>
            </div>
            <div className="p-2 bg-gray-50 rounded">
                <div className="flex justify-between text-xs mb-1">
                    <span>Warehouse</span>
                    <span className={totalMaterials > warehouseCap ? 'text-red-600 font-bold' : ''}>
                        {totalMaterials} / {warehouseCap}
                    </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                        className={`h-2 rounded-full ${totalMaterials > warehouseCap ? 'bg-red-500' : 'bg-blue-500'}`}
                        style={{ width: `${Math.min(100, (totalMaterials / warehouseCap) * 100)}%` }}
                    ></div>
                </div>
            </div>
            {(boxes < 200 || labels < 200) && (
                <div className="p-2 bg-red-50 rounded border border-red-200">
                    <p className="text-[10px] text-red-600 font-bold">Low Stock Alert!</p>
                    {boxes < 200 && <p className="text-[10px] text-red-500">Boxes critically low</p>}
                    {labels < 200 && <p className="text-[10px] text-red-500">Labels critically low</p>}
                </div>
            )}
        </div>
    );
}

function DemandPanel({ gameState }) {
    const sd = gameState.salesData;
    return (
        <div className="p-3 space-y-3">
            <h4 className="text-sm font-bold text-gray-800">Demand Intelligence</h4>
            {sd.forecastHistory.length > 0 ? (
                <div className="space-y-2">
                    {sd.forecastHistory.slice(-5).reverse().map((h, i) => (
                        <div key={i} className="p-2 bg-gray-50 rounded text-xs">
                            <div className="flex justify-between mb-1">
                                <span className="font-medium">Round {h.turn}</span>
                                <span className={`font-bold ${h.accuracy >= 0.9 ? 'text-green-600' : h.accuracy >= 0.8 ? 'text-yellow-600' : 'text-red-600'}`}>
                                    {(h.accuracy * 100).toFixed(0)}%
                                </span>
                            </div>
                            <div className="flex justify-between text-gray-500">
                                <span>Forecast: {h.forecast}</span>
                                <span>Actual: {h.actualDemand}</span>
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <p className="text-xs text-gray-400">No forecast data yet</p>
            )}
            <div className="p-2 bg-blue-50 rounded">
                <p className="text-[10px] text-gray-500">Current Demand Target</p>
                <p className="text-lg font-bold text-blue-600">{gameState.currentDemandForecast || gameState.systemRequirement}</p>
            </div>
            {gameState.nextDemandForecast && (
                <div className="p-2 bg-green-50 rounded">
                    <p className="text-[10px] text-gray-500">Next Forecast</p>
                    <p className="text-lg font-bold text-green-600">{gameState.nextDemandForecast}</p>
                </div>
            )}
        </div>
    );
}

function ProductionPanel({ gameState }) {
    const history = gameState.history.filter(h => h.turn > 0);
    const avgEff = history.length > 0
        ? history.reduce((sum, h) => sum + h.efficiency, 0) / history.length
        : 0;
    const totalProd = history.reduce((sum, h) => sum + h.actualProduction, 0);
    const totalScrap = history.reduce((sum, h) => sum + h.scrap, 0);

    return (
        <div className="p-3 space-y-3">
            <h4 className="text-sm font-bold text-gray-800">Production Status</h4>
            <div className="grid grid-cols-2 gap-2">
                <div className="p-2 bg-purple-50 rounded text-center">
                    <p className="text-[10px] text-gray-500">Capacity</p>
                    <p className="text-sm font-bold text-purple-600">{gameState.capacity}</p>
                </div>
                <div className="p-2 bg-blue-50 rounded text-center">
                    <p className="text-[10px] text-gray-500">Avg Efficiency</p>
                    <p className="text-sm font-bold text-blue-600">{(avgEff * 100).toFixed(1)}%</p>
                </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
                <div className="p-2 bg-green-50 rounded text-center">
                    <p className="text-[10px] text-gray-500">Total Output</p>
                    <p className="text-sm font-bold text-green-600">{totalProd}</p>
                </div>
                <div className="p-2 bg-red-50 rounded text-center">
                    <p className="text-[10px] text-gray-500">Total Scrap</p>
                    <p className="text-sm font-bold text-red-600">{totalScrap}</p>
                </div>
            </div>
            {gameState.productionMRP && (
                <div className="p-2 bg-purple-50 rounded">
                    <p className="text-[10px] text-gray-500">Next Production Goal</p>
                    <p className="text-sm font-bold text-purple-600">
                        {gameState.productionMRP.mpsQuantity} units for R{gameState.productionMRP.targetTurn}
                    </p>
                </div>
            )}
            {/* Mini efficiency bars */}
            {history.length > 0 && (
                <div className="space-y-1">
                    <p className="text-[10px] text-gray-500">Recent Rounds</p>
                    {history.slice(-5).map((h, i) => (
                        <div key={i} className="flex items-center gap-1">
                            <span className="text-[10px] w-6 text-gray-500">R{h.turn}</span>
                            <div className="flex-1 bg-gray-200 rounded-full h-2">
                                <div
                                    className={`h-2 rounded-full ${h.efficiency >= 0.8 ? 'bg-green-500' : h.efficiency >= 0.6 ? 'bg-yellow-500' : 'bg-red-500'}`}
                                    style={{ width: `${h.efficiency * 100}%` }}
                                ></div>
                            </div>
                            <span className="text-[10px] w-8 text-right font-bold">{(h.efficiency * 100).toFixed(0)}%</span>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

function SupplyPanel({ gameState }) {
    const pending = gameState.purchasing.pendingOrders || [];
    const arriving = pending.filter(o => o.arrivalTurn <= gameState.currentTurn);
    const inTransit = pending.filter(o => o.arrivalTurn > gameState.currentTurn);

    return (
        <div className="p-3 space-y-3">
            <h4 className="text-sm font-bold text-gray-800">Supply Pipeline</h4>
            {arriving.length > 0 && (
                <div>
                    <p className="text-[10px] text-green-600 font-bold mb-1">Arriving This Round</p>
                    {arriving.map((o, i) => (
                        <div key={i} className="p-2 bg-green-50 rounded text-xs mb-1">
                            <span className="font-medium">{o.supplierName}</span>
                            <span className="text-gray-500 ml-1">
                                {o.boxes > 0 && `📦${o.boxes}`}
                                {o.labels > 0 && ` 🏷️${o.labels}`}
                            </span>
                        </div>
                    ))}
                </div>
            )}
            {inTransit.length > 0 ? (
                <div>
                    <p className="text-[10px] text-orange-600 font-bold mb-1">In Transit ({inTransit.length})</p>
                    {inTransit.map((o, i) => (
                        <div key={i} className="p-2 bg-orange-50 rounded text-xs mb-1 flex justify-between">
                            <span>{o.supplierName}</span>
                            <span className="text-orange-600">R{o.arrivalTurn}</span>
                        </div>
                    ))}
                </div>
            ) : arriving.length === 0 && (
                <p className="text-xs text-gray-400">No pending orders</p>
            )}
            <div className="p-2 bg-gray-50 rounded">
                <p className="text-[10px] text-gray-500">Total Purchasing Cost</p>
                <p className="text-sm font-bold text-purple-600">₺{gameState.purchasing.totalCost.toLocaleString()}</p>
            </div>
        </div>
    );
}

function DeliveryPanel({ gameState }) {
    const history = gameState.logistics.history;
    return (
        <div className="p-3 space-y-3">
            <h4 className="text-sm font-bold text-gray-800">Delivery Performance</h4>
            {history.length > 0 ? (
                <>
                    <div className="grid grid-cols-2 gap-2">
                        <div className="p-2 bg-blue-50 rounded text-center">
                            <p className="text-[10px] text-gray-500">Total Cost</p>
                            <p className="text-sm font-bold text-blue-600">₺{gameState.logistics.totalCost.toLocaleString()}</p>
                        </div>
                        <div className="p-2 bg-green-50 rounded text-center">
                            <p className="text-[10px] text-gray-500">Avg Efficiency</p>
                            <p className="text-sm font-bold text-green-600">
                                {(history.reduce((s, h) => s + h.efficiency, 0) / history.length * 100).toFixed(0)}%
                            </p>
                        </div>
                    </div>
                    <div className="space-y-1">
                        {history.slice(-5).reverse().map((h, i) => (
                            <div key={i} className="p-2 bg-gray-50 rounded text-xs flex justify-between">
                                <span>Round {h.turn}</span>
                                <span>₺{h.transportCost.toLocaleString()}</span>
                                <span className={`font-bold ${h.efficiency >= 0.8 ? 'text-green-600' : 'text-yellow-600'}`}>
                                    {(h.efficiency * 100).toFixed(0)}%
                                </span>
                            </div>
                        ))}
                    </div>
                </>
            ) : (
                <p className="text-xs text-gray-400">No delivery data yet</p>
            )}
        </div>
    );
}

function CrisisPanel({ gameState }) {
    const crises = gameState.crisisLog;
    return (
        <div className="p-3 space-y-3">
            <h4 className="text-sm font-bold text-gray-800">Crisis Log</h4>
            {crises.length > 0 ? (
                <div className="space-y-2 max-h-64 overflow-y-auto">
                    {[...crises].reverse().map((c, i) => (
                        <div key={i} className="p-2 bg-red-50 rounded border-l-3 border-red-400">
                            <div className="flex justify-between text-xs mb-1">
                                <span className="font-bold text-red-700">R{c.turn} - {c.role}</span>
                            </div>
                            <p className="text-xs font-medium text-gray-800">{c.crisis.name}</p>
                            <p className="text-[10px] text-gray-600">{c.crisis.effect}</p>
                        </div>
                    ))}
                </div>
            ) : (
                <div className="p-3 bg-green-50 rounded text-center">
                    <p className="text-xs text-green-600">No crises so far</p>
                </div>
            )}
        </div>
    );
}

function InvestmentPanel({ gameState }) {
    const inv = gameState.investment;
    const nextVoteTurn = (() => {
        for (let t = gameState.currentTurn; t <= 16; t++) {
            if (t % 4 === 0 && t > (inv.lastVoteTurn || 0)) return t;
        }
        return null;
    })();

    return (
        <div className="p-3 space-y-3">
            <h4 className="text-sm font-bold text-gray-800">Investment Status</h4>
            {inv.activeInvestment ? (
                <div className="p-3 bg-purple-50 rounded border border-purple-200">
                    <div className="flex items-center gap-2 mb-1">
                        <span className="text-xl">{inv.activeInvestment.icon}</span>
                        <span className="text-sm font-bold text-purple-700">{inv.activeInvestment.name}</span>
                    </div>
                    <p className="text-[10px] text-gray-600">
                        Active until Round {inv.activeInvestment.endTurn}
                        ({formatRoundDuration(inv.activeInvestment.endTurn - gameState.currentTurn)} left)
                    </p>
                </div>
            ) : (
                <div className="p-2 bg-gray-50 rounded text-center">
                    <p className="text-xs text-gray-400">No active investment</p>
                </div>
            )}

            {nextVoteTurn && (
                <div className="p-2 bg-blue-50 rounded text-center">
                    <p className="text-[10px] text-gray-500">Next vote</p>
                    <p className="text-sm font-bold text-blue-600">Round {nextVoteTurn}</p>
                </div>
            )}

            {inv.history.length > 0 && (
                <div>
                    <p className="text-[10px] text-gray-500 mb-1">History</p>
                    <div className="space-y-1">
                        {inv.history.map((h, i) => (
                            <div key={i} className="p-1 bg-gray-50 rounded text-[10px] flex items-center gap-1">
                                <span>{h.icon}</span>
                                <span className="font-medium">{h.name}</span>
                                <span className="text-gray-400 ml-auto">R{h.startTurn}-R{h.endTurn}</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
