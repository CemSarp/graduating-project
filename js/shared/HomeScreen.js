// Home Screen Component
function HomeScreen({ currentTurn, totalTurns, completedModules, allModulesCompleted, onGoToSales, onGoToProduction, onGoToPurchasing, onGoToLogistics, onNextTurn }) {
    const completedCount = Object.values(completedModules).filter(Boolean).length;

    return (
        <div className="min-h-screen gradient-bg flex items-center justify-center p-6">
            <div className="bg-white rounded-3xl card-shadow p-12 max-w-2xl w-full">
                <div className="text-center">
                    <h1 className="text-5xl font-bold text-gray-800 mb-4">Label & Co.</h1>
                    <h2 className="text-2xl text-gray-600 mb-8">Supply Chain Simulation</h2>

                    <div className="bg-purple-50 rounded-2xl p-8 mb-8">
                        <p className="text-lg text-gray-700 mb-4">
                            Complete all <span className="font-bold text-purple-600">4 Supply Chain Modules</span> to advance:
                        </p>
                        <ul className="text-left text-gray-700 space-y-2 mb-6">
                            <li>📊 <strong>Sales:</strong> Forecast demand and make strategic decisions</li>
                            <li>🏭 <strong>Production:</strong> Optimize production planning (MRP)</li>
                            <li>🛒 <strong>Purchasing:</strong> Manage suppliers and material orders</li>
                            <li>🚚 <strong>Logistics:</strong> Design efficient delivery routes (VRP)</li>
                        </ul>
                        <p className="text-sm text-gray-600 italic border-l-4 border-purple-400 pl-4">
                            NOTE: Complete all 4 modules each turn. The turn advances only after every module is done.
                        </p>
                    </div>

                    <div className="bg-gray-100 rounded-xl p-6 mb-8">
                        <p className="text-3xl font-bold text-gray-800">
                            Turn {currentTurn} / {totalTurns}
                        </p>
                        <div className="w-full bg-gray-300 rounded-full h-3 mt-4">
                            <div
                                className="gradient-bg h-3 rounded-full transition-all duration-500"
                                style={{ width: `${(currentTurn / totalTurns) * 100}%` }}
                            ></div>
                        </div>
                        <p className="text-sm text-gray-500 mt-3">
                            Modules completed: <span className="font-bold text-purple-600">{completedCount} / 4</span>
                        </p>
                    </div>

                    <div className="space-y-4">
                        {/* Sales Button */}
                        <button
                            onClick={onGoToSales}
                            disabled={completedModules.sales}
                            className={`w-full font-bold text-xl px-12 py-4 rounded-full transition-all duration-300 flex items-center justify-center gap-3 ${completedModules.sales
                                    ? 'bg-green-100 text-green-700 border-2 border-green-300 cursor-default'
                                    : 'bg-green-600 text-white hover:bg-green-700 hover:shadow-2xl transform hover:scale-105'
                                }`}
                        >
                            {completedModules.sales ? '✅' : '📊'}
                            {completedModules.sales ? 'Sales — Completed' : 'Go to Sales Forecasting Module'}
                        </button>

                        {/* Production Button */}
                        <button
                            onClick={onGoToProduction}
                            disabled={completedModules.production}
                            className={`w-full font-bold text-xl px-12 py-4 rounded-full transition-all duration-300 flex items-center justify-center gap-3 ${completedModules.production
                                    ? 'bg-green-100 text-green-700 border-2 border-green-300 cursor-default'
                                    : 'gradient-bg text-white hover:shadow-2xl transform hover:scale-105'
                                }`}
                        >
                            {completedModules.production ? '✅' : '🏭'}
                            {completedModules.production ? 'Production — Completed' : 'Go to Production Module'}
                        </button>

                        {/* Purchasing Button */}
                        <button
                            onClick={onGoToPurchasing}
                            disabled={completedModules.purchasing}
                            className={`w-full font-bold text-xl px-12 py-4 rounded-full transition-all duration-300 flex items-center justify-center gap-3 ${completedModules.purchasing
                                    ? 'bg-green-100 text-green-700 border-2 border-green-300 cursor-default'
                                    : 'bg-orange-600 text-white hover:bg-orange-700 hover:shadow-2xl transform hover:scale-105'
                                }`}
                        >
                            {completedModules.purchasing ? '✅' : '🛒'}
                            {completedModules.purchasing ? 'Purchasing — Completed' : 'Go to Purchasing Module'}
                        </button>

                        {/* Logistics Button */}
                        <button
                            onClick={onGoToLogistics}
                            disabled={completedModules.logistics}
                            className={`w-full font-bold text-xl px-12 py-4 rounded-full transition-all duration-300 flex items-center justify-center gap-3 ${completedModules.logistics
                                    ? 'bg-green-100 text-green-700 border-2 border-green-300 cursor-default'
                                    : 'bg-blue-600 text-white hover:bg-blue-700 hover:shadow-2xl transform hover:scale-105'
                                }`}
                        >
                            {completedModules.logistics ? '✅' : '🚚'}
                            {completedModules.logistics ? 'Logistics — Completed' : 'Go to Logistics Module'}
                        </button>
                    </div>

                    {/* Next Turn Button — only visible when all modules are completed */}
                    <div className="mt-8">
                        {allModulesCompleted ? (
                            <button
                                onClick={onNextTurn}
                                className="w-full bg-gradient-to-r from-green-500 to-emerald-600 text-white font-bold text-2xl px-12 py-5 rounded-full hover:shadow-2xl transform hover:scale-105 transition-all duration-300 animate-pulse"
                            >
                                {currentTurn < totalTurns
                                    ? `✨ Advance to Turn ${currentTurn + 1} →`
                                    : '🏆 View Final Summary'}
                            </button>
                        ) : (
                            <div className="bg-gray-50 border-2 border-dashed border-gray-300 rounded-2xl p-4">
                                <p className="text-gray-500 text-sm">
                                    Complete all 4 modules to unlock <strong>Next Turn</strong>
                                </p>
                                <div className="flex justify-center gap-2 mt-2">
                                    <span className={`text-lg ${completedModules.sales ? '' : 'opacity-30'}`}>📊</span>
                                    <span className={`text-lg ${completedModules.production ? '' : 'opacity-30'}`}>🏭</span>
                                    <span className={`text-lg ${completedModules.purchasing ? '' : 'opacity-30'}`}>🛒</span>
                                    <span className={`text-lg ${completedModules.logistics ? '' : 'opacity-30'}`}>🚚</span>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
