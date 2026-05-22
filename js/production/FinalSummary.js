// Final Summary Screen — comprehensive multi-section dashboard
function FinalSummary({ gameState, onRestart }) {
    const prodHistory = gameState.history.filter(h => h.turn > 0);
    const avgEfficiency = prodHistory.length > 0
        ? prodHistory.reduce((sum, h) => sum + h.efficiency, 0) / prodHistory.length
        : 0;
    const totalProduction = prodHistory.reduce((sum, h) => sum + h.actualProduction, 0);
    const totalScrap = prodHistory.reduce((sum, h) => sum + h.scrap, 0);

    // Financial summary
    const f = gameState.financials;
    const totalRevenue = f.revenueHistory.reduce((sum, r) => sum + r.total, 0);
    const totalCosts = f.costHistory.reduce((sum, c) => sum + c.total, 0);
    const totalProdCosts = f.costHistory.reduce((sum, c) => sum + (c.production || 0), 0);
    const totalPurchCosts = f.costHistory.reduce((sum, c) => sum + (c.purchasing || 0), 0);
    const totalLogCosts = f.costHistory.reduce((sum, c) => sum + (c.logistics || 0), 0);
    const totalStrategicCosts = f.costHistory.reduce((sum, c) => sum + (c.strategic || 0), 0);

    // Sales summary
    const sd = gameState.salesData;
    const avgAccuracy = sd.forecastHistory.length > 0
        ? sd.forecastHistory.reduce((sum, h) => sum + h.accuracy, 0) / sd.forecastHistory.length
        : 0;

    // Logistics summary
    const logHistory = gameState.logistics.history;
    const avgLogEff = logHistory.length > 0
        ? logHistory.reduce((sum, h) => sum + h.efficiency, 0) / logHistory.length
        : 0;

    // Purchasing summary
    const purchHistory = gameState.purchasing.history;
    const totalShortages = purchHistory.reduce((sum, h) => {
        const p = h.results.projections || {};
        return sum + (p.boxShortage || 0) + (p.labelShortage || 0);
    }, 0);

    // Grade calculation
    const getGrade = () => {
        const nw = f.netWorth;
        if (nw >= 150000) return { letter: 'A', color: 'text-green-600', bg: 'bg-green-50', desc: 'Outstanding performance!' };
        if (nw >= 120000) return { letter: 'B', color: 'text-blue-600', bg: 'bg-blue-50', desc: 'Good supply chain management.' };
        if (nw >= 100000) return { letter: 'C', color: 'text-yellow-600', bg: 'bg-yellow-50', desc: 'Average performance. Room for improvement.' };
        if (nw >= 70000) return { letter: 'D', color: 'text-orange-600', bg: 'bg-orange-50', desc: 'Below average. Review decision patterns.' };
        return { letter: 'F', color: 'text-red-600', bg: 'bg-red-50', desc: 'Significant losses. Analyze what went wrong.' };
    };

    const grade = getGrade();

    // Generate takeaways
    const takeaways = generateTakeaways(gameState);

    // SVG mini bar chart helper
    const MiniBarChart = ({ data, color, height = 80, label }) => {
        if (data.length === 0) return null;
        const max = Math.max(...data.map(d => d.value), 1);
        const barWidth = Math.max(8, Math.min(20, 400 / data.length));
        const chartWidth = data.length * (barWidth + 2);

        return (
            <div>
                {label && <p className="text-xs text-gray-500 mb-1">{label}</p>}
                <svg width="100%" height={height} viewBox={`0 0 ${chartWidth} ${height}`} preserveAspectRatio="xMinYEnd meet">
                    {data.map((d, i) => {
                        const barH = Math.max(2, (d.value / max) * (height - 15));
                        return (
                            <g key={i}>
                                <rect
                                    x={i * (barWidth + 2)}
                                    y={height - barH - 12}
                                    width={barWidth}
                                    height={barH}
                                    fill={color}
                                    rx="2"
                                    opacity="0.8"
                                />
                                <text
                                    x={i * (barWidth + 2) + barWidth / 2}
                                    y={height - 2}
                                    textAnchor="middle"
                                    fontSize="8"
                                    fill="#888"
                                >
                                    {d.label}
                                </text>
                            </g>
                        );
                    })}
                </svg>
            </div>
        );
    };

    // SVG line chart helper
    const MiniLineChart = ({ data, color, height = 60 }) => {
        if (data.length < 2) return null;
        const max = Math.max(...data.map(d => d.value));
        const min = Math.min(...data.map(d => d.value));
        const range = max - min || 1;
        const width = 260;
        const padding = 10;

        const points = data.map((d, i) => {
            const x = padding + (i / (data.length - 1)) * (width - 2 * padding);
            const y = padding + ((max - d.value) / range) * (height - 2 * padding);
            return `${x},${y}`;
        }).join(' ');

        return (
            <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="xMinYMid meet">
                <polyline
                    points={points}
                    fill="none"
                    stroke={color}
                    strokeWidth="2"
                    strokeLinejoin="round"
                />
                {data.map((d, i) => {
                    const x = padding + (i / (data.length - 1)) * (width - 2 * padding);
                    const y = padding + ((max - d.value) / range) * (height - 2 * padding);
                    return <circle key={i} cx={x} cy={y} r="3" fill={color} />;
                })}
            </svg>
        );
    };

    return (
        <div className="min-h-screen bg-gray-50 p-6">
            <div className="max-w-6xl mx-auto">
                {/* Header */}
                <div className="bg-white rounded-3xl card-shadow p-8 mb-6 text-center">
                    <h1 className="text-4xl font-bold text-gray-800 mb-2">Simulation Complete!</h1>
                    <p className="text-lg text-gray-600">{GAME_CONFIG.totalTurns}-Round Performance Summary</p>
                </div>

                {/* Overall Grade + Net Worth */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                    <div className={`${grade.bg} rounded-2xl card-shadow p-8 text-center`}>
                        <p className="text-gray-600 mb-2 text-sm">Overall Grade</p>
                        <p className={`text-7xl font-bold ${grade.color}`}>{grade.letter}</p>
                        <p className="text-sm text-gray-600 mt-2">{grade.desc}</p>
                    </div>

                    <div className="bg-white rounded-2xl card-shadow p-8 text-center">
                        <p className="text-gray-600 mb-2 text-sm">Final Net Worth</p>
                        <p className={`text-4xl font-bold ${f.netWorth >= 100000 ? 'text-green-600' : 'text-red-600'}`}>
                            ₺{f.netWorth.toLocaleString()}
                        </p>
                        <p className="text-xs text-gray-500 mt-2">
                            Started: ₺100,000 | {f.netWorth >= 100000 ? '+' : ''}₺{(f.netWorth - 100000).toLocaleString()}
                        </p>
                        {f.netWorthHistory.length > 1 && (
                            <MiniLineChart
                                data={f.netWorthHistory.map(h => ({ label: `R${h.turn}`, value: h.netWorth }))}
                                color={f.netWorth >= 100000 ? '#22c55e' : '#ef4444'}
                            />
                        )}
                    </div>

                    <div className="bg-white rounded-2xl card-shadow p-8 text-center">
                        <p className="text-gray-600 mb-2 text-sm">Revenue vs Costs</p>
                        <div className="flex justify-around">
                            <div>
                                <p className="text-2xl font-bold text-green-600">₺{totalRevenue.toLocaleString()}</p>
                                <p className="text-xs text-gray-500">Revenue</p>
                            </div>
                            <div>
                                <p className="text-2xl font-bold text-red-600">₺{totalCosts.toLocaleString()}</p>
                                <p className="text-xs text-gray-500">Costs</p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* 4-Role Breakdown */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                    {/* Sales */}
                    <div className="bg-white rounded-2xl card-shadow p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">📊 Sales Performance</h3>
                        <div className="grid grid-cols-3 gap-3 mb-4">
                            <div className="p-3 bg-green-50 rounded-lg text-center">
                                <p className="text-xs text-gray-500">Revenue</p>
                                <p className="text-lg font-bold text-green-600">₺{totalRevenue.toLocaleString()}</p>
                            </div>
                            <div className="p-3 bg-blue-50 rounded-lg text-center">
                                <p className="text-xs text-gray-500">Avg Accuracy</p>
                                <p className="text-lg font-bold text-blue-600">{(avgAccuracy * 100).toFixed(1)}%</p>
                            </div>
                            <div className="p-3 bg-purple-50 rounded-lg text-center">
                                <p className="text-xs text-gray-500">Forecasts</p>
                                <p className="text-lg font-bold text-purple-600">{sd.forecastHistory.length}</p>
                            </div>
                        </div>
                        {sd.forecastHistory.length > 0 && (
                            <MiniBarChart
                                data={sd.forecastHistory.map(h => ({ label: `R${h.turn}`, value: h.accuracy * 100 }))}
                                color="#3b82f6"
                                label="Forecast Accuracy by Round (%)"
                            />
                        )}
                    </div>

                    {/* Production */}
                    <div className="bg-white rounded-2xl card-shadow p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">🏭 Production Performance</h3>
                        <div className="grid grid-cols-3 gap-3 mb-4">
                            <div className="p-3 bg-green-50 rounded-lg text-center">
                                <p className="text-xs text-gray-500">Output</p>
                                <p className="text-lg font-bold text-green-600">{totalProduction}</p>
                            </div>
                            <div className="p-3 bg-red-50 rounded-lg text-center">
                                <p className="text-xs text-gray-500">Scrap</p>
                                <p className="text-lg font-bold text-red-600">{totalScrap}</p>
                            </div>
                            <div className="p-3 bg-purple-50 rounded-lg text-center">
                                <p className="text-xs text-gray-500">Avg Eff.</p>
                                <p className="text-lg font-bold text-purple-600">{(avgEfficiency * 100).toFixed(1)}%</p>
                            </div>
                        </div>
                        <div className="mb-2">
                            <p className="text-xs text-gray-500">Cost: ₺{totalProdCosts.toLocaleString()}</p>
                        </div>
                        {prodHistory.length > 0 && (
                            <MiniBarChart
                                data={prodHistory.map(h => ({ label: `R${h.turn}`, value: h.actualProduction }))}
                                color="#22c55e"
                                label="Production Output by Round"
                            />
                        )}
                    </div>

                    {/* Purchasing */}
                    <div className="bg-white rounded-2xl card-shadow p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">🛒 Purchasing Performance</h3>
                        <div className="grid grid-cols-3 gap-3 mb-4">
                            <div className="p-3 bg-amber-50 rounded-lg text-center">
                                <p className="text-xs text-gray-500">Total Cost</p>
                                <p className="text-lg font-bold text-amber-600">₺{totalPurchCosts.toLocaleString()}</p>
                            </div>
                            <div className="p-3 bg-red-50 rounded-lg text-center">
                                <p className="text-xs text-gray-500">Shortages</p>
                                <p className="text-lg font-bold text-red-600">{totalShortages}</p>
                            </div>
                            <div className="p-3 bg-blue-50 rounded-lg text-center">
                                <p className="text-xs text-gray-500">Orders</p>
                                <p className="text-lg font-bold text-blue-600">{purchHistory.length}</p>
                            </div>
                        </div>
                        <div className="text-xs text-gray-500">
                            <p>Holding costs: ₺{gameState.purchasing.totalHoldingCost.toLocaleString()}</p>
                            <p>Warehouse capacity: {gameState.purchasing.warehouseCapacity.toLocaleString()} units</p>
                        </div>
                    </div>

                    {/* Logistics */}
                    <div className="bg-white rounded-2xl card-shadow p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">🚚 Logistics Performance</h3>
                        <div className="grid grid-cols-3 gap-3 mb-4">
                            <div className="p-3 bg-blue-50 rounded-lg text-center">
                                <p className="text-xs text-gray-500">Total Cost</p>
                                <p className="text-lg font-bold text-blue-600">₺{totalLogCosts.toLocaleString()}</p>
                            </div>
                            <div className="p-3 bg-green-50 rounded-lg text-center">
                                <p className="text-xs text-gray-500">Avg Eff.</p>
                                <p className="text-lg font-bold text-green-600">{(avgLogEff * 100).toFixed(0)}%</p>
                            </div>
                            <div className="p-3 bg-purple-50 rounded-lg text-center">
                                <p className="text-xs text-gray-500">Deliveries</p>
                                <p className="text-lg font-bold text-purple-600">{logHistory.length}</p>
                            </div>
                        </div>
                        {logHistory.length > 0 && (
                            <MiniBarChart
                                data={logHistory.map(h => ({ label: `R${h.turn}`, value: h.efficiency * 100 }))}
                                color="#8b5cf6"
                                label="Route Efficiency by Round (%)"
                            />
                        )}
                    </div>
                </div>

                {/* Investment History */}
                {(gameState.investment.history.length > 0 || gameState.investment.activeInvestment) && (
                    <div className="bg-white rounded-2xl card-shadow p-6 mb-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">💎 Investment History</h3>
                        <div className="flex flex-wrap gap-3">
                            {[...gameState.investment.history, gameState.investment.activeInvestment].filter(Boolean).map((inv, i) => (
                                <div key={i} className="p-3 bg-purple-50 rounded-lg border border-purple-200 flex items-center gap-2">
                                    <span className="text-2xl">{inv.icon}</span>
                                    <div>
                                        <p className="text-sm font-bold text-purple-700">{inv.name}</p>
                                        <p className="text-xs text-gray-500">Round {inv.startTurn} - {inv.endTurn}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                        <p className="text-xs text-gray-500 mt-2">Total investment: ₺{totalStrategicCosts.toLocaleString()}</p>
                    </div>
                )}

                {/* Crisis Log */}
                {gameState.crisisLog.length > 0 && (
                    <div className="bg-white rounded-2xl card-shadow p-6 mb-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">⚡ Crisis Events ({gameState.crisisLog.length})</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                            {gameState.crisisLog.map((c, i) => (
                                <div key={i} className="p-3 bg-red-50 rounded-lg border-l-4 border-red-400">
                                    <div className="flex justify-between text-xs mb-1">
                                        <span className="font-bold text-red-700">Round {c.turn}</span>
                                        <span className="text-gray-500">{c.role}</span>
                                    </div>
                                    <p className="text-sm font-medium text-gray-800">{c.crisis.name}</p>
                                    <p className="text-xs text-gray-600">{c.crisis.effect}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Key Takeaways */}
                <div className="bg-white rounded-2xl card-shadow p-6 mb-6">
                    <h3 className="text-lg font-bold text-gray-800 mb-4">📝 Key Takeaways</h3>
                    <div className="space-y-3">
                        {takeaways.map((t, i) => (
                            <div key={i} className={`p-4 rounded-lg border-l-4 ${t.type === 'positive' ? 'bg-green-50 border-green-400' : t.type === 'warning' ? 'bg-yellow-50 border-yellow-400' : 'bg-blue-50 border-blue-400'}`}>
                                <p className="text-sm font-medium text-gray-800">{t.title}</p>
                                <p className="text-xs text-gray-600 mt-1">{t.description}</p>
                                {t.concept && (
                                    <p className="text-xs text-purple-600 mt-1 italic">IE Concept: {t.concept}</p>
                                )}
                            </div>
                        ))}
                    </div>
                </div>

                {/* Action Buttons */}
                <div className="text-center space-y-4">
                    <button
                        onClick={() => window.print()}
                        className="bg-gray-600 text-white font-bold text-lg px-10 py-3 rounded-full hover:bg-gray-700 transition-all mr-4"
                    >
                        Print Report
                    </button>
                    <button
                        onClick={onRestart}
                        className="gradient-bg text-white font-bold text-lg px-10 py-3 rounded-full hover:shadow-2xl transform hover:scale-105 transition-all"
                    >
                        Start New Simulation
                    </button>
                </div>
            </div>
        </div>
    );
}

// Generate algorithmic takeaways from game state
function generateTakeaways(gameState) {
    const takeaways = [];
    const f = gameState.financials;
    const prodHistory = gameState.history.filter(h => h.turn > 0);
    const sd = gameState.salesData;

    // Net worth analysis
    if (f.netWorth >= 150000) {
        takeaways.push({
            type: 'positive',
            title: 'Excellent Financial Management',
            description: `Net worth grew by ₺${(f.netWorth - 100000).toLocaleString()}. Strong balance between revenue generation and cost control.`,
            concept: 'Total Cost of Ownership (TCO)'
        });
    } else if (f.netWorth < 100000) {
        takeaways.push({
            type: 'warning',
            title: 'Financial Losses Detected',
            description: `Net worth decreased by ₺${(100000 - f.netWorth).toLocaleString()}. Costs exceeded revenue — review spending patterns.`,
            concept: 'Break-Even Analysis'
        });
    }

    // Forecast accuracy
    if (sd.forecastHistory.length > 0) {
        const avgAcc = sd.forecastHistory.reduce((s, h) => s + h.accuracy, 0) / sd.forecastHistory.length;
        if (avgAcc >= 0.9) {
            takeaways.push({
                type: 'positive',
                title: 'High Forecast Accuracy',
                description: `Average forecast accuracy of ${(avgAcc * 100).toFixed(1)}% — excellent demand prediction reduces waste and stockouts.`,
                concept: 'Demand Forecasting (Moving Average & Exponential Smoothing)'
            });
        } else if (avgAcc < 0.75) {
            takeaways.push({
                type: 'warning',
                title: 'Forecast Accuracy Needs Improvement',
                description: `Average accuracy was ${(avgAcc * 100).toFixed(1)}%. Poor forecasting leads to either overproduction or lost sales.`,
                concept: 'Bullwhip Effect — forecast errors amplify upstream'
            });
        }
    }

    // Production efficiency
    if (prodHistory.length > 0) {
        const avgEff = prodHistory.reduce((s, h) => s + h.efficiency, 0) / prodHistory.length;
        const totalScrap = prodHistory.reduce((s, h) => s + h.scrap, 0);
        const totalProd = prodHistory.reduce((s, h) => s + h.actualProduction, 0);

        if (totalScrap > totalProd * 0.1) {
            takeaways.push({
                type: 'warning',
                title: 'High Scrap Rate',
                description: `${totalScrap} units scrapped (${((totalScrap / (totalProd + totalScrap)) * 100).toFixed(1)}% of planned). Quality investments can reduce waste.`,
                concept: 'Six Sigma / Quality Control'
            });
        }

        if (avgEff < 0.6) {
            takeaways.push({
                type: 'warning',
                title: 'Low Production Efficiency',
                description: `Average efficiency of ${(avgEff * 100).toFixed(1)}%. Capacity was underutilized — align MPS with actual demand.`,
                concept: 'MPS / MRP Planning'
            });
        }
    }

    // Material shortages
    const totalShortages = gameState.purchasing.history.reduce((sum, h) => {
        const p = h.results.projections || {};
        return sum + (p.boxShortage || 0) + (p.labelShortage || 0);
    }, 0);

    if (totalShortages > 0) {
        takeaways.push({
            type: 'warning',
            title: 'Material Shortages Occurred',
            description: `${totalShortages} units of material shortage over the game. Lead time management and safety stock can prevent this.`,
            concept: 'EOQ / Reorder Point / Safety Stock'
        });
    }

    // Crisis resilience
    if (gameState.crisisLog.length > 3) {
        takeaways.push({
            type: 'info',
            title: 'Multiple Crises Weathered',
            description: `${gameState.crisisLog.length} crises occurred. Building resilience through diversified suppliers and buffer inventory is key.`,
            concept: 'Supply Chain Resilience & Risk Management'
        });
    }

    // Supply chain integration
    takeaways.push({
        type: 'info',
        title: 'Supply Chain Integration',
        description: 'Each role\'s decisions ripple through the chain: Sales drives demand, Production converts to goods, Purchasing ensures materials, Logistics delivers value.',
        concept: 'Integrated Supply Chain Management (SCM)'
    });

    return takeaways;
}
