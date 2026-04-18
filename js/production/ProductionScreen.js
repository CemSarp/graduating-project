// Production MRP Screen
function ProductionScreen({ gameState, onSubmitDecision, onBackToHome }) {
    const [mpsQuantity, setMpsQuantity] = useState('');
    const [capacityInvestment, setCapacityInvestment] = useState(0);

    // System-provided production requirement (changes each turn - simulating Sales/Demand role)
    const systemRequirement = gameState.systemRequirement;

    // Current inventory — read material stock from centralized inventory
    const boxes = gameState.inventory.boxes;
    const labels = gameState.inventory.labels;
    const finishedProducts = gameState.inventory.finishedProducts;
    const currentCapacity = gameState.capacity;

    // Net requirement (Suggested MPS)
    const netRequirement = Math.max(0, systemRequirement - finishedProducts);

    // Calculate material requirements (MRP)
    const calculateMRP = (mpsQty) => {
        const qty = parseInt(mpsQty) || 0;
        return {
            boxesNeeded: Math.max(0, qty - boxes),
            labelsNeeded: Math.max(0, qty - labels)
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

    // Material availability cap
    const materialCap = Math.min(boxes, labels);

    // Validation
    const mpsValue = parseInt(mpsQuantity) || 0;
    const isValid = mpsValue > 0 && mpsValue <= newCapacity;
    const showWarning = mpsValue > currentCapacity && mpsValue <= newCapacity;
    const showMaterialWarning = mpsValue > materialCap && materialCap > 0;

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
            <div className="max-w-7xl mx-auto mb-6">
                <div className="bg-white rounded-xl card-shadow p-6 flex justify-between items-center">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-800">🏭 Production Planning (MRP)</h1>
                        <p className="text-gray-600 mt-1">Turn {gameState.currentTurn} / {GAME_CONFIG.totalTurns}</p>
                    </div>
                    <button
                        onClick={onBackToHome}
                        className="bg-gray-200 text-gray-700 px-6 py-2 rounded-lg hover:bg-gray-300 transition-colors"
                    >
                        ← Home
                    </button>
                </div>
            </div>

            <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left Column - System Info & Inventory */}
                <div className="space-y-6">

                    {/* Current Capacity */}
                    <div className="bg-white rounded-xl card-shadow p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">⚡ Current Production Capacity</h3>
                        <div className="mb-4">
                            <div className="flex justify-between mb-2">
                                <span className="text-gray-600">Available Capacity:</span>
                                <span className="font-bold text-gray-800">{currentCapacity} units</span>
                            </div>
                            <div className="w-full bg-gray-200 rounded-full h-4">
                                <div
                                    className="bg-gradient-to-r from-green-400 to-green-600 h-4 rounded-full flex items-center justify-center text-xs text-white font-bold"
                                    style={{ width: '100%' }}
                                >
                                    {currentCapacity}
                                </div>
                            </div>
                        </div>

                        {mpsValue > 0 && (
                            <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                                <p className="text-sm text-gray-600 mb-2">Planned Usage:</p>
                                <div className="flex justify-between items-center">
                                    <span className="font-bold text-lg">{mpsValue} / {currentCapacity}</span>
                                    <span className={`font-bold ${mpsValue <= currentCapacity ? 'text-green-600' : 'text-red-600'}`}>
                                        {((mpsValue / currentCapacity) * 100).toFixed(1)}%
                                    </span>
                                </div>
                                <div className="w-full bg-gray-300 rounded-full h-3 mt-2">
                                    <div
                                        className={`h-3 rounded-full ${mpsValue <= currentCapacity ? 'bg-green-500' : 'bg-red-500'}`}
                                        style={{ width: `${Math.min((mpsValue / currentCapacity) * 100, 100)}%` }}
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

                        <div className="mb-6">
                            <label className="block text-gray-700 font-medium mb-2">
                                Production Quantity (MPS)
                            </label>
                            <input
                                type="number"
                                value={mpsQuantity}
                                onChange={(e) => setMpsQuantity(e.target.value)}
                                className="w-full border-2 border-gray-300 rounded-lg px-4 py-3 text-lg focus:border-purple-500 focus:outline-none"
                                placeholder="Enter production quantity"
                                min="0"
                                max={newCapacity}
                            />
                            <p className="text-xs text-gray-500 mt-1">
                                Maximum: {newCapacity} units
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

                        {showMaterialWarning && (
                            <div className="p-4 rounded-lg bg-orange-50 border-2 border-orange-200 mt-2">
                                <p className="text-orange-700 font-medium">
                                    📦 Material limit: only {materialCap} boxes/labels available.
                                    Production will be capped at {materialCap} units.
                                </p>
                            </div>
                        )}
                    </div>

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
                    {/* Sales Forecast */}

                    {/* Sales Forecast */}
                    <div className="bg-white rounded-lg card-shadow p-4">
                        <h3 className="text-sm font-semibold text-gray-800 mb-2">📋 Required Products</h3>

                        <div className="bg-blue-50 border border-blue-200 rounded-md p-3">
                            <p className="text-xs text-gray-600 mb-1">
                                Sales Forecast (Turn {gameState.currentTurn}):
                            </p>
                            <p className="text-2xl font-bold text-blue-600">{systemRequirement}</p>
                            <p className="text-xs text-gray-500">units</p>
                        </div>
                        <p className="text-xs text-gray-500 mt-2 italic leading-tight">
                            Demand forecast from Sales team. This changes each turn based on market conditions.
                        </p>
                    </div>

                    {/* MRP Calculation */}
                    {/* 
                    <div className="bg-white rounded-xl card-shadow p-6">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-lg font-bold text-gray-800">🧮 MRP Calculation</h3>
                        </div>

                        {mpsValue > 0 ? (
                            <div className="space-y-4">
                                <div className="space-y-3">
                                    <div className="p-4 bg-amber-50 rounded-lg border-2 border-amber-200">
                                        <p className="text-sm text-gray-600 mb-1">Box Needed:</p>
                                        <p className="text-2xl font-bold text-amber-700">
                                            {mrp.boxesNeeded} units
                                        </p>
                                        <p className="text-xs text-gray-500 mt-1">
                                            ({mpsValue} required - {boxes} available)
                                        </p>
                                    </div>

                                    <div className="p-4 bg-blue-50 rounded-lg border-2 border-blue-200">
                                        <p className="text-sm text-gray-600 mb-1">Labels Needed:</p>
                                        <p className="text-2xl font-bold text-blue-700">
                                            {mrp.labelsNeeded} units
                                        </p>
                                        <p className="text-xs text-gray-500 mt-1">
                                            ({mpsValue} required - {labels} available)
                                        </p>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div className="text-center py-8">
                                <p className="text-gray-400 text-sm">
                                    Enter MPS quantity to see MRP calculation
                                </p>
                            </div>
                        )}
                    </div>
                    */}

                    {/* Historical Performance */}
                    <div className="bg-white rounded-xl card-shadow p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">📈 Historical Performance</h3>

                        {gameState.history.length > 1 ? (
                            <div className="space-y-3">
                                {gameState.history.slice(-3).reverse().map((record, index) => (
                                    <div key={index} className="p-3 bg-gray-50 rounded-lg">
                                        <div className="flex justify-between items-center mb-2">
                                            <span className="text-sm font-medium text-gray-600">
                                                Turn {record.turn}
                                            </span>
                                            <span className={`text-sm font-bold ${record.efficiency >= 0.8 ? 'text-green-600' :
                                                record.efficiency >= 0.6 ? 'text-yellow-600' : 'text-red-600'
                                                }`}>
                                                {(record.efficiency * 100).toFixed(1)}%
                                            </span>
                                        </div>
                                        <div className="grid grid-cols-2 gap-2 text-xs">
                                            <div>
                                                <p className="text-gray-500">Production:</p>
                                                <p className="font-medium">{record.actualProduction}</p>
                                            </div>
                                            <div>
                                                <p className="text-gray-500">Scrap:</p>
                                                <p className="font-medium">{record.scrap}</p>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="text-center py-8">
                                <p className="text-gray-400 text-sm">
                                    No performance history yet
                                </p>
                            </div>
                        )}
                    </div>

                    {/* Production Cost Preview */}

                    <div className="bg-white rounded-xl card-shadow p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">💰 Production Cost Preview</h3>
                        <div className="space-y-2 text-sm">
                            <div className="flex justify-between p-2 bg-gray-50 rounded">
                                <span className="text-gray-600">Production Cost ({Math.min(mpsValue, materialCap)} × ₺{GAME_CONFIG.conversionCost}):</span>
                                <span className="font-bold">₺{(Math.min(mpsValue, materialCap) * GAME_CONFIG.conversionCost).toLocaleString()}</span>
                            </div>
                            <div className="flex justify-between p-2 bg-gray-50 rounded">
                                <span className="text-gray-600">Scrap Loading ({(GAME_CONFIG.scrapAmount * 100).toFixed(0)}% normal rate):</span>
                                <span className="font-bold text-orange-600">~₺{Math.round(Math.min(mpsValue, materialCap) * GAME_CONFIG.conversionCost * GAME_CONFIG.scrapAmount).toLocaleString()}</span>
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
                                        Math.min(mpsValue, materialCap) * GAME_CONFIG.conversionCost +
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