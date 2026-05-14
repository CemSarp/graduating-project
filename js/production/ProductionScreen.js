// Production MRP Screen
function ProductionScreen({ gameState, onSubmitDecision, onBackToHome }) {
    const [mpsQuantity, setMpsQuantity] = useState('');
    const [capacityInvestment, setCapacityInvestment] = useState(0);

    // Current demand is resolved this turn; the player's MPS input plans next turn.
    const systemRequirement = gameState.currentDemandForecast || gameState.systemRequirement;
    const nextDemandForecast = gameState.nextDemandForecast;
    const currentWeek = gameState.currentTurn + 5;
    const nextWeek = currentWeek + 1;
    const currentGoal = (gameState.production && gameState.production.currentGoal)
        ? gameState.production.currentGoal
        : createEmptyProductionGoal(gameState.currentTurn);
    const currentGoalQuantity = currentGoal.mpsQuantity || 0;

    // Current inventory — read material stock from centralized inventory
    const boxes = gameState.inventory.boxes;
    const labels = gameState.inventory.labels;
    const finishedProducts = gameState.inventory.finishedProducts;
    const currentCapacity = gameState.capacity;
    const investmentEffects = getActiveInvestmentEffects(gameState);
    const investmentCapacityBonus = (investmentEffects && investmentEffects.capacityBonus) || 0;
    const currentExecutionCapacity = currentCapacity + investmentCapacityBonus;
    const currentExecutionMPS = Math.min(currentGoalQuantity, boxes, labels, currentExecutionCapacity);
    const projectedBoxesAfterExecution = Math.max(0, boxes - currentExecutionMPS);
    const projectedLabelsAfterExecution = Math.max(0, labels - currentExecutionMPS);

    // Net requirement (Suggested MPS)
    const netRequirement = Math.max(0, systemRequirement - finishedProducts);

    // Calculate material requirements (MRP)
    const calculateMRP = (mpsQty) => {
        const qty = parseInt(mpsQty) || 0;
        return {
            boxesNeeded: Math.max(0, qty - projectedBoxesAfterExecution),
            labelsNeeded: Math.max(0, qty - projectedLabelsAfterExecution)
        };
    };

    const mrp = calculateMRP(mpsQuantity);

    // Capacity investment options
    const capacityOptions = [
        { value: 0, label: 'No Investment', increase: 0, cost: 0 },
        { value: 1, label: 'Small (+100)', increase: 100, cost: 5000 },
        { value: 2, label: 'Medium (+250)', increase: 250, cost: 10000 },
        { value: 3, label: 'Large (+500)', increase: 500, cost: 18000 }
    ];

    const selectedOption = capacityOptions[capacityInvestment];
    const newCapacity = currentCapacity + selectedOption.increase;
    const futureCapacity = newCapacity + investmentCapacityBonus;

    // Material availability cap
    const materialCap = Math.min(boxes, labels, currentExecutionCapacity);

    // Validation
    const mpsValue = parseInt(mpsQuantity) || 0;
    const isValid = mpsValue > 0 && mpsValue <= futureCapacity;
    const showWarning = mpsValue > currentCapacity && mpsValue <= futureCapacity;
    const showProcurementNeed = mrp.boxesNeeded > 0 || mrp.labelsNeeded > 0;

    const handleSubmit = () => {
        if (isValid) {
            onSubmitDecision({
                mpsQuantity: mpsValue,
                capacityInvestment: selectedOption,
                mrp: mrp
            });
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 p-6">
            {/* Header */}
            <ModuleHeader
                title="🏭 Production Planning (MRP)"
                currentTurn={gameState.currentTurn}
                onBack={onBackToHome}
            />

            <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left Column - System Info & Inventory */}
                <div className="space-y-6">

                    {/* Current Capacity */}
                    <div className="bg-white rounded-xl card-shadow p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">⚡ Production Executing This Week</h3>
                        <div className="mb-4 p-3 bg-purple-50 border border-purple-200 rounded-lg">
                            <p className="text-xs text-purple-700 font-semibold mb-1">Automatic execution</p>
                            <p className="text-sm text-purple-800">
                                The saved goal from last week is executed when you submit this screen. This input area is only for the next week's goal.
                            </p>
                        </div>
                        <div className="mb-4">
                            <div className="flex justify-between mb-2">
                                <span className="text-gray-600">Current Execution Capacity:</span>
                                <span className="font-bold text-gray-800">{currentExecutionCapacity} units</span>
                            </div>
                            <div className="w-full bg-gray-200 rounded-full h-4">
                                <div
                                    className="bg-gradient-to-r from-green-400 to-green-600 h-4 rounded-full flex items-center justify-center text-xs text-white font-bold"
                                    style={{ width: '100%' }}
                                >
                                    {currentExecutionCapacity}
                                </div>
                            </div>
                        </div>

                        {mpsValue > 0 && (
                            <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                                <p className="text-sm text-gray-600 mb-2">Planned Usage:</p>
                                <div className="flex justify-between items-center">
                                    <span className="font-bold text-lg">{mpsValue} / {futureCapacity}</span>
                                    <span className={`font-bold ${mpsValue <= futureCapacity ? 'text-green-600' : 'text-red-600'}`}>
                                        {((mpsValue / futureCapacity) * 100).toFixed(1)}%
                                    </span>
                                </div>
                                <div className="w-full bg-gray-300 rounded-full h-3 mt-2">
                                    <div
                                        className={`h-3 rounded-full ${mpsValue <= futureCapacity ? 'bg-green-500' : 'bg-red-500'}`}
                                        style={{ width: `${Math.min((mpsValue / futureCapacity) * 100, 100)}%` }}
                                    ></div>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Current Inventory */}
                    <div className="bg-white rounded-xl card-shadow p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">📦 Raw Material Inventory</h3>
                        <div className="space-y-3">
                            <div className="flex justify-between items-center p-3 bg-amber-50 rounded-lg">
                                <span className="text-gray-700">📦 Boxes:</span>
                                <span className="font-bold text-amber-700">{boxes} units</span>
                            </div>
                            <div className="flex justify-between items-center p-3 bg-blue-50 rounded-lg">
                                <span className="text-gray-700">🏷️ Labels:</span>
                                <span className="font-bold text-blue-700">{labels} units</span>
                            </div>
                            {currentExecutionMPS > 0 && (
                                <div className="p-3 bg-gray-50 rounded-lg border border-gray-200 text-xs text-gray-600">
                                    After executing the saved Turn {currentGoal.targetTurn} goal, projected stock is {projectedBoxesAfterExecution} boxes and {projectedLabelsAfterExecution} labels.
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="bg-white rounded-xl card-shadow p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">📦 Finished Product Inventory</h3>
                        <div className="space-y-3">
                            <div className="flex justify-between items-center p-3 bg-green-50 rounded-lg">
                                <span className="text-gray-700">✅ Finished Products:</span>
                                <span className="font-bold text-green-700">{finishedProducts} units</span>
                            </div>
                            <div className="flex justify-between items-center px-3 py-2 bg-gray-50 rounded-lg border border-gray-200 mt-2 text-sm">
                                <span className="text-gray-600">Holding Cost Rate:</span>
                                <span className="font-bold text-gray-800">₺{PRODUCTION_CONFIG.holdingCostFinishedProduct}/unit/turn</span>
                            </div>
                            <div className="flex justify-between items-center mt-2 px-3 text-sm">
                                <span className="text-gray-500">Current Holding Cost:</span>
                                <span className="font-bold text-red-600">₺{(finishedProducts * PRODUCTION_CONFIG.holdingCostFinishedProduct).toLocaleString()}</span>
                            </div>
                        </div>
                    </div>

                </div>

                {/* Middle Column - Decision Inputs */}
                <div className="space-y-6">
                    {/* MPS Input */}
                    <div className="bg-white rounded-xl card-shadow p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">📊 MPS (Master Production Schedule)</h3>
                        <div className="mb-4 p-3 bg-indigo-50 border border-indigo-200 rounded-lg text-sm text-indigo-800">
                            Set the production goal for Week {nextWeek}. It will not create sellable inventory this week. When Week {nextWeek} is resolved, the game will automatically produce up to this goal using the raw materials and capacity available then.
                        </div>

                        <div className="mb-6">
                            <label className="block text-gray-700 font-medium mb-2">
                                Production Goal for Week {nextWeek}
                            </label>
                            <input
                                type="number"
                                value={mpsQuantity}
                                onChange={(e) => setMpsQuantity(e.target.value)}
                                className="w-full border-2 border-gray-300 rounded-lg px-4 py-3 text-lg focus:border-purple-500 focus:outline-none"
                                placeholder="Enter production quantity"
                                min="0"
                                max={futureCapacity}
                            />
                            <p className="text-xs text-gray-500 mt-1">
                                Maximum next-week capacity: {futureCapacity} units
                            </p>
                        </div>

                        {mpsValue > 0 && (
                            <div className={`p-4 rounded-lg ${mpsValue <= currentCapacity ? 'bg-green-50 border-2 border-green-200' : showWarning ? 'bg-yellow-50 border-2 border-yellow-300' : 'bg-red-50 border-2 border-red-200'}`}>
                                {mpsValue <= currentCapacity ? (
                                    <p className="text-green-700 font-medium">✅ Capacity is sufficient!</p>
                                ) : showWarning ? (
                                    <p className="text-yellow-700 font-medium">⚠️ Capacity investment required!</p>
                                ) : (
                                    <p className="text-red-700 font-medium">❌ Insufficient capacity!</p>
                                )}
                            </div>
                        )}

                        {showProcurementNeed && (
                            <div className="p-4 rounded-lg bg-orange-50 border-2 border-orange-200 mt-2">
                                <p className="text-orange-700 font-medium">
                                    📦 Purchasing target for Turn {gameState.currentTurn + 1}: {mrp.boxesNeeded} boxes and {mrp.labelsNeeded} labels.
                                </p>
                            </div>
                        )}
                    </div>

                    <RoleInfoPanel role="Production" title="How Production Works">
                        <p>
                            Production is a one-week lag. The current saved goal is executed automatically now using available boxes, labels, and capacity.
                        </p>
                        <p className="mt-2">
                            The number you enter is saved as the Week {nextWeek} goal. Purchasing sees that exact goal and buys materials for it. New output from this input cannot be used by Logistics this week.
                        </p>
                    </RoleInfoPanel>

                    {/* Capacity Investment */}
                    <div className="bg-white rounded-xl card-shadow p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">💰 Capacity Investment</h3>

                        <div className="space-y-3">
                            {capacityOptions.map((option) => (
                                <button
                                    key={option.value}
                                    onClick={() => setCapacityInvestment(option.value)}
                                    className={`w-full p-4 rounded-lg border-2 transition-all ${capacityInvestment === option.value
                                        ? 'border-purple-500 bg-purple-50'
                                        : 'border-gray-200 hover:border-purple-300'
                                        }`}
                                >
                                    <div className="flex justify-between items-center">
                                        <div className="text-left">
                                            <p className="font-bold text-gray-800">{option.label}</p>
                                            {option.increase > 0 && (
                                                <p className="text-sm text-gray-600">+{option.increase} units</p>
                                            )}
                                        </div>
                                        <div className="text-right">
                                            <p className="font-bold text-purple-600">
                                                ${option.cost.toLocaleString('en-US')}
                                            </p>
                                        </div>
                                    </div>
                                </button>
                            ))}
                        </div>

                        {capacityInvestment > 0 && (
                            <div className="mt-4 p-4 bg-purple-50 rounded-lg">
                                <p className="text-sm text-gray-600 mb-2">New Total Capacity:</p>
                                <p className="text-2xl font-bold text-purple-600">
                                    {currentCapacity} → {newCapacity} units
                                </p>
                            </div>
                        )}
                    </div>
                </div>


                {/* Right Column - MRP Calculations, Forecast */}
                <div className="space-y-6">
                    {/* Demand and saved production timing */}
                    <div className="bg-white rounded-lg card-shadow p-4">
                        <h3 className="text-sm font-semibold text-gray-800 mb-2">📋 Planning Targets</h3>

                        <div className="bg-blue-50 border border-blue-200 rounded-md p-3">
                            <p className="text-xs text-gray-600 mb-1">
                                Current Demand Forecast (Turn {gameState.currentTurn}):
                            </p>
                            <p className="text-2xl font-bold text-blue-600">{systemRequirement}</p>
                            <p className="text-xs text-gray-500">units</p>
                        </div>
                        <div className="bg-purple-50 border border-purple-200 rounded-md p-3 mt-3">
                            <p className="text-xs text-gray-600 mb-1">
                                Saved Goal Executing Now (Turn {currentGoal.targetTurn}):
                            </p>
                            <p className="text-2xl font-bold text-purple-600">{currentGoalQuantity}</p>
                            <p className="text-xs text-gray-500">units</p>
                        </div>
                        {nextDemandForecast && (
                            <div className="bg-green-50 border border-green-200 rounded-md p-3 mt-3">
                                <p className="text-xs text-gray-600 mb-1">
                                    Sales Pending Forecast (Turn {gameState.currentTurn + 1}):
                                </p>
                                <p className="text-2xl font-bold text-green-600">{nextDemandForecast}</p>
                                <p className="text-xs text-gray-500">units</p>
                            </div>
                        )}
                        <p className="text-xs text-gray-500 mt-2 italic leading-tight">
                            Your input saves the next production goal; Purchasing will buy against that saved goal.
                        </p>
                    </div>

                    {/* Production Cost Preview */}

                    <div className="bg-white rounded-xl card-shadow p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">💰 Production Cost Preview</h3>
                        <div className="space-y-2 text-sm">
                            <div className="flex justify-between p-2 bg-gray-50 rounded">
                                <span className="text-gray-600">Current Execution Cost ({currentExecutionMPS} × ₺{GAME_CONFIG.conversionCost}):</span>
                                <span className="font-bold">₺{(currentExecutionMPS * GAME_CONFIG.conversionCost).toLocaleString()}</span>
                            </div>
                            <div className="flex justify-between p-2 bg-gray-50 rounded">
                                <span className="text-gray-600">Scrap Loading ({(GAME_CONFIG.scrapAmount * 100).toFixed(0)}% normal rate):</span>
                                <span className="font-bold text-orange-600">~₺{Math.round(currentExecutionMPS * GAME_CONFIG.conversionCost * GAME_CONFIG.scrapAmount).toLocaleString()}</span>
                            </div>
                            {finishedProducts > 0 && (
                                <div className="flex justify-between p-2 bg-red-50 rounded">
                                    <span className="text-gray-600">Finished Goods Holding Cost ({finishedProducts} × ₺{PRODUCTION_CONFIG.holdingCostFinishedProduct}):</span>
                                    <span className="font-bold text-red-600">₺{(finishedProducts * PRODUCTION_CONFIG.holdingCostFinishedProduct).toLocaleString()}</span>
                                </div>
                            )}
                            {selectedOption.cost > 0 && (
                                <div className="flex justify-between p-2 bg-purple-50 rounded">
                                    <span className="text-gray-600">Capacity Investment:</span>
                                    <span className="font-bold text-purple-600">₺{selectedOption.cost.toLocaleString()}</span>
                                </div>
                            )}
                            <div className="flex justify-between p-2 mt-2 pt-2 border-t border-gray-300">
                                <span className="font-bold text-gray-800">Estimated Total:</span>
                                <span className="font-bold text-purple-600">
                                    ₺{(
                                        currentExecutionMPS * GAME_CONFIG.conversionCost +
                                        finishedProducts * PRODUCTION_CONFIG.holdingCostFinishedProduct +
                                        selectedOption.cost
                                    ).toLocaleString()}
                                </span>
                            </div>
                        </div>
                    </div>


                    {/* Submit Button */}
                    <button
                        onClick={handleSubmit}
                        disabled={!isValid}
                        className={`w-full py-4 rounded-xl font-bold text-lg transition-all ${isValid
                            ? 'gradient-bg text-white hover:shadow-2xl transform hover:scale-105'
                            : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                            }`}
                    >
                        {isValid ? 'Confirm Decision and Continue' : 'Please enter a valid MPS'}
                    </button>


                </div>
            </div>
        </div>
    );
}
