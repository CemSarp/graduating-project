// Home Screen Component
function HomeScreen({ onStartTurn, currentTurn, totalTurns, onGoToLogistics, onGoToSales, onGoToPurchasing, completedModules, onAdvanceTurn, onExit, gameState, gameMode, sessionInfo, sessionData }) {
    const isMultiplayer = gameMode === 'multi' && sessionInfo;
    const myRole = isMultiplayer ? sessionInfo.role : null;

    // Use multiplayer submissions if available, otherwise local completedModules
    const isSalesDone = isMultiplayer ? (sessionData?.submissions?.sales) : completedModules?.sales;
    const isProductionDone = isMultiplayer ? (sessionData?.submissions?.production) : completedModules?.production;
    const isPurchasingDone = isMultiplayer ? (sessionData?.submissions?.purchasing) : completedModules?.purchasing;
    const isLogisticsDone = isMultiplayer ? (sessionData?.submissions?.logistics) : completedModules?.logistics;
    const allDone = isSalesDone && isProductionDone && isPurchasingDone && isLogisticsDone;

    // In multiplayer, only allow access to your assigned role AND enforce sequential order
    const canAccessSales = !isMultiplayer || myRole === 'sales';
    const canAccessProduction = !isMultiplayer || (myRole === 'production' && isSalesDone);
    const canAccessPurchasing = !isMultiplayer || (myRole === 'purchasing' && isProductionDone);
    const canAccessLogistics = !isMultiplayer || (myRole === 'logistics' && isPurchasingDone);

    // Get player names for submission status in multiplayer
    const getPlayerForRole = (role) => {
        if (!isMultiplayer || !sessionData || !sessionData.players) return null;
        // sessionData.players is like { sales: { name: 'Alice' }, production: { name: 'Bob' } }
        return sessionData.players[role];
    };
    return (
        <div className="min-h-screen gradient-bg flex items-center justify-center p-6">
            <div className="bg-white rounded-3xl card-shadow p-12 max-w-2xl w-full">
                <div className="flex justify-end mb-6">
                    <button
                        onClick={onExit}
                        className="bg-gray-100 text-gray-700 font-medium px-5 py-2 rounded-full hover:bg-red-50 hover:text-red-600 transition-colors"
                    >
                        Exit
                    </button>
                </div>
                <div className="text-center">
                    <h1 className="text-5xl font-bold text-gray-800 mb-4">Label & Co.</h1>
                    <h2 className="text-2xl text-gray-600 mb-8">Supply Chain Simulation</h2>

                    <div className="bg-purple-50 rounded-2xl p-8 mb-8">
                        <p className="text-lg text-gray-700 mb-4">
                            Explore the <span className="font-bold text-purple-600">Supply Chain Modules</span>:
                        </p>
                        <ul className="text-left text-gray-700 space-y-2 mb-6">
                            <li>📊 <strong>Sales:</strong> Forecast next-round demand and make strategic decisions</li>
                            <li>🏭 <strong>Production:</strong> Execute saved goals and plan next-round MPS</li>
                            <li>🛒 <strong>Purchasing:</strong> Buy materials for Production's saved goal</li>
                            <li>🚚 <strong>Logistics:</strong> Deliver current-round demand</li>
                        </ul>
                        <p className="text-sm text-gray-600 italic border-l-4 border-purple-400 pl-4">
                            Modules are interconnected with a one-round planning lag: current demand is delivered now, while Sales, Production, and Purchasing prepare the next round.
                        </p>
                    </div>

                    <div className="bg-gray-100 rounded-xl p-6 mb-8">
                        <p className="text-3xl font-bold text-gray-800">
                            Round {currentTurn} / {totalTurns}
                        </p>
                        <div className="w-full bg-gray-300 rounded-full h-3 mt-4">
                            <div
                                className="gradient-bg h-3 rounded-full transition-all duration-500"
                                style={{ width: `${(currentTurn / totalTurns) * 100}%` }}
                            ></div>
                        </div>
                        {gameState && gameState.financials && (
                            <div className="mt-4 pt-4 border-t border-gray-300">
                                <div className="flex justify-between items-center">
                                    <span className="text-gray-600 font-medium">Company Net Worth:</span>
                                    <span className={`text-2xl font-bold ${gameState.financials.netWorth >= 100000 ? 'text-green-600' : 'text-red-600'}`}>
                                        ₺{gameState.financials.netWorth.toLocaleString()}
                                    </span>
                                </div>
                                {gameState.investment && gameState.investment.activeInvestment && (
                                    <div className="mt-2 flex items-center justify-center gap-2 bg-purple-50 rounded-lg px-3 py-2">
                                        <span>{gameState.investment.activeInvestment.icon}</span>
                                        <span className="text-sm font-medium text-purple-700">
                                            {gameState.investment.activeInvestment.name}
                                        </span>
                                        <span className="text-xs text-purple-500">
                                            (until Round {gameState.investment.activeInvestment.endTurn})
                                        </span>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    <div className="space-y-4">
                        <button
                            onClick={onGoToSales}
                            disabled={isSalesDone || !canAccessSales}
                            className={`w-full font-bold text-xl px-12 py-4 rounded-full transition-all duration-300 ${isSalesDone ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                                : !canAccessSales ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                                    : 'bg-green-600 text-white hover:bg-green-700 hover:shadow-2xl transform hover:scale-105'
                                }`}
                        >
                            {isSalesDone ? '✅ Sales Forecast Submitted' : !canAccessSales
                                ? `📊 Sales ${getPlayerForRole('sales') ? '(' + getPlayerForRole('sales').name + ')' : '(Unassigned)'}`
                                : '📊 Sales Manager'}
                        </button>

                        <button
                            onClick={onStartTurn}
                            disabled={isProductionDone || !canAccessProduction}
                            className={`w-full font-bold text-xl px-12 py-4 rounded-full transition-all duration-300 ${isProductionDone ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                                : !canAccessProduction ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                                    : 'gradient-bg text-white hover:shadow-2xl transform hover:scale-105'
                                }`}
                        >
                            {isProductionDone ? '✅ Production Plan Submitted' : !canAccessProduction
                                ? (myRole === 'production' ? '⏳ Waiting for Sales...' : `🏭 Production ${getPlayerForRole('production') ? '(' + getPlayerForRole('production').name + ')' : '(Unassigned)'}`)
                                : '🏭 Production Manager'}
                        </button>

                        <button
                            onClick={onGoToPurchasing}
                            disabled={isPurchasingDone || !canAccessPurchasing}
                            className={`w-full font-bold text-xl px-12 py-4 rounded-full transition-all duration-300 ${isPurchasingDone ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                                : !canAccessPurchasing ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                                    : 'bg-orange-600 text-white hover:bg-orange-700 hover:shadow-2xl transform hover:scale-105'
                                }`}
                        >
                            {isPurchasingDone ? '✅ Purchasing Orders Submitted' : !canAccessPurchasing
                                ? (myRole === 'purchasing' ? '⏳ Waiting for Production...' : `🛒 Purchasing ${getPlayerForRole('purchasing') ? '(' + getPlayerForRole('purchasing').name + ')' : '(Unassigned)'}`)
                                : '🛒 Purchasing Manager'}
                        </button>

                        <button
                            onClick={onGoToLogistics}
                            disabled={isLogisticsDone || !canAccessLogistics}
                            className={`w-full font-bold text-xl px-12 py-4 rounded-full transition-all duration-300 ${isLogisticsDone ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                                : !canAccessLogistics ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                                    : 'bg-blue-600 text-white hover:bg-blue-700 hover:shadow-2xl transform hover:scale-105'
                                }`}
                        >
                            {isLogisticsDone ? '✅ Logistics Plan Submitted' : !canAccessLogistics
                                ? (myRole === 'logistics' ? '⏳ Waiting for Purchasing...' : `🚚 Logistics ${getPlayerForRole('logistics') ? '(' + getPlayerForRole('logistics').name + ')' : '(Unassigned)'}`)
                                : '🚚 Logistics Manager'}
                        </button>
                    </div>

                    {allDone && (
                        <div className="mt-8 pt-8 border-t-2 border-dashed border-gray-300 animate-fade-in-up">
                            <p className="text-xl font-bold text-green-700 mb-4">🎉 All roles have submitted their decisions!</p>
                            <button
                                onClick={onAdvanceTurn}
                                className="w-full bg-indigo-600 text-white font-bold text-2xl px-12 py-6 rounded-3xl shadow-lg hover:bg-indigo-700 hover:shadow-2xl transform hover:scale-105 transition-all duration-300 animate-pulse"
                            >
                                📊 Resolve Round
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
