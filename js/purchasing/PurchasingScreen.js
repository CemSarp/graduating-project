// Purchasing Screen
function PurchasingScreen({ gameState, onSubmitDecision, onBackToHome }) {
    const [boxOrder, setBoxOrder] = useState({ supplierId: '', quantity: '' });
    const [labelOrder, setLabelOrder] = useState({ supplierId: '', quantity: '' });
    const [showMrp, setShowMrp] = useState(true);
    const [showEoqFormula, setShowEoqFormula] = useState(false);
    const [warehouseUpgrade, setWarehouseUpgrade] = useState(null); // null = no upgrade this turn

    const currentTurn = gameState.purchasing.currentTurn;
    const { boxes: boxInventory, labels: labelInventory } = gameState.inventory;
    const budget = gameState.purchasing.budget;
    const pendingOrders = gameState.purchasing.pendingOrders || [];

    // Dynamic Requirement — aligned with production/sales
    const requirement = gameState.systemRequirement;

    // Current warehouse info
    const warehouseCapacity = gameState.purchasing.warehouseCapacity;

    // Pending orders arriving this turn
    const arrivingThisTurn = gameState.purchasing.arrivedThisTurn || [];
    const arrivingBoxes = arrivingThisTurn.reduce((sum, o) => sum + o.boxes, 0);
    const arrivingLabels = arrivingThisTurn.reduce((sum, o) => sum + o.labels, 0);
    const futureOrders = pendingOrders; // handleAdvanceTurn already filtered arrived orders

    // Helper to get supplier details
    const getSupplier = (id) => SUPPLIERS.find(s => s.id === parseInt(id));

    // Calculate Costs
    const calculateOrderCost = (order, material) => {
        const qty = parseInt(order.quantity) || 0;
        if (qty <= 0) return 0;
        const supplier = getSupplier(order.supplierId);
        if (!supplier) return 0;
        return (qty * supplier.prices[material]) + PURCHASING_CONFIG.orderingCost;
    };

    const boxCost = calculateOrderCost(boxOrder, 'boxes');
    const labelCost = calculateOrderCost(labelOrder, 'labels');
    const rawTotalCost = boxCost + labelCost;

    // Discount Logic
    const sameSupplier = boxOrder.supplierId && labelOrder.supplierId && boxOrder.supplierId === labelOrder.supplierId;
    const bothOrdered = (parseInt(boxOrder.quantity) || 0) > 0 && (parseInt(labelOrder.quantity) || 0) > 0;
    const discount = (sameSupplier && bothOrdered) ? rawTotalCost * 0.10 : 0;
    const finalTotalCost = rawTotalCost - discount;

    // Warehouse upgrade cost
    const wantsUpgrade = warehouseUpgrade !== null;
    const warehouseUpgradeCost = wantsUpgrade ? PURCHASING_CONFIG.warehouseUpgrades[warehouseUpgrade].cost : 0;

    // Inventory Projections
    const boxQty = parseInt(boxOrder.quantity) || 0;
    const labelQty = parseInt(labelOrder.quantity) || 0;

    // Effective inventory (already includes arriving orders processed at turn start)
    const effectiveBoxInv = boxInventory;
    const effectiveLabelsInv = labelInventory;

    const endingBoxes = Math.max(0, effectiveBoxInv - requirement);
    const endingLabels = Math.max(0, effectiveLabelsInv - requirement);

    const boxShortage = Math.max(0, requirement - effectiveBoxInv);
    const labelShortage = Math.max(0, requirement - effectiveLabelsInv);

    // Holding cost preview — based on CURRENT inventory only (not projected post-production)
    // The upgrade rate reduction only applies after construction finishes, not when it starts.
    const activeConstruction = gameState.purchasing.activeConstruction;
    const upgradeJustStarted = wantsUpgrade && !activeConstruction; // starting new construction this turn
    // Rate does NOT change this turn even if upgrade selected; it changes when construction finishes
    const boxHoldingRate = PURCHASING_CONFIG.holdingCostBox || 1.5;
    const labelHoldingRate = PURCHASING_CONFIG.holdingCostLabel || 1.0;
    const projectedBoxHoldingCost = Math.round(boxInventory * boxHoldingRate);
    const projectedLabelHoldingCost = Math.round(labelInventory * labelHoldingRate);
    const projectedHoldingCost = projectedBoxHoldingCost + projectedLabelHoldingCost;
    const projectedCapacity = wantsUpgrade
        ? Math.round(warehouseCapacity * (1 + PURCHASING_CONFIG.warehouseUpgrades[warehouseUpgrade].capacityBoost))
        : warehouseCapacity;
    const projectedTotalInv = boxInventory + labelInventory;
    const projectedOverflow = Math.max(0, projectedTotalInv - warehouseCapacity);
    const projectedOverflowPenalty = Math.round(projectedOverflow * PURCHASING_CONFIG.overflowPenaltyPerUnit);
    const projectedStorageCost = projectedHoldingCost + projectedOverflowPenalty;

    // Grand total preview
    const grandTotalPreview = finalTotalCost + warehouseUpgradeCost + projectedStorageCost;

    // Validation
    const isValid = (boxQty > 0 || labelQty > 0 || arrivingThisTurn.length > 0 || warehouseUpgrade !== null) && grandTotalPreview <= budget;
    const boxValid = boxQty === 0 || (boxQty > 0 && boxOrder.supplierId);
    const labelValid = labelQty === 0 || (labelQty > 0 && labelOrder.supplierId);

    const handleSubmit = () => {
        if (boxValid && labelValid) {
            onSubmitDecision({
                orders: {
                    boxes: { ...boxOrder, quantity: boxQty, cost: boxCost, supplier: getSupplier(boxOrder.supplierId) },
                    labels: { ...labelOrder, quantity: labelQty, cost: labelCost, supplier: getSupplier(labelOrder.supplierId) }
                },
                financials: {
                    rawTotal: rawTotalCost,
                    discount: discount,
                    finalTotal: finalTotalCost
                },
                projections: {
                    endingBoxes,
                    endingLabels,
                    boxShortage,
                    labelShortage
                },
                warehouseUpgrade: wantsUpgrade ? warehouseUpgrade : undefined
            });
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 p-6">
            {/* Header */}
            <div className="max-w-7xl mx-auto mb-6">
                <div className="bg-white rounded-xl card-shadow p-6 flex justify-between items-center">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-800">🛒 Purchasing Management</h1>
                        <p className="text-gray-600 mt-1">Turn {currentTurn} / {GAME_CONFIG.totalTurns} | Budget: <span className="font-bold text-green-600">₺{budget.toLocaleString()}</span></p>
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
                {/* Left Column - System Data, Inventory, Pending Orders, MRP Calculation */}
                <div className="space-y-6">
                    {/* System Data */}
                    <div className="bg-white rounded-xl card-shadow p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">📋 Material Requirement</h3>

                        <div className="bg-blue-50 border-2 border-blue-200 rounded-lg p-4 mb-4">
                            <p className="text-sm text-gray-600 mb-2">Production Demand (this turn):</p>
                            <p className="text-4xl font-bold text-blue-600">{requirement}</p>
                            <p className="text-sm text-gray-500 mt-1">units (Boxes & Labels each)</p>
                        </div>
                    </div>

                    {/* Current Inventory */}
                    <div className="bg-white rounded-xl card-shadow p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">📦 Current Inventory</h3>
                        <div className="space-y-3">
                            <div className="p-4 bg-amber-50 rounded-lg border-2 border-amber-100 flex justify-between items-center">
                                <span className="text-gray-700 font-medium">📦 Boxes:</span>
                                <span className="text-xl font-bold text-amber-700">{boxInventory} units</span>
                            </div>
                            <div className="p-4 bg-blue-50 rounded-lg border-2 border-blue-100 flex justify-between items-center">
                                <span className="text-gray-700 font-medium">🏷️ Labels:</span>
                                <span className="text-xl font-bold text-blue-700">{labelInventory} units</span>
                            </div>
                        </div>
                        <p className="text-xs text-gray-500 mt-3 italic">
                            After fulfilling demand: ending = (stock + arrived) − requirement
                        </p>
                    </div>

                    {/* Pending & Arriving Orders */}
                    <div className="bg-white rounded-xl card-shadow p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">🚚 Shipments</h3>

                        {/* Arriving this turn */}
                        {arrivingThisTurn.length > 0 && (
                            <div className="mb-4">
                                <p className="text-sm font-bold text-green-700 mb-2">✅ Arrived This Turn:</p>
                                <div className="space-y-2">
                                    {arrivingThisTurn.map((order, i) => (
                                        <div key={`arr-${i}`} className="p-3 bg-green-50 rounded-lg border border-green-200 text-sm">
                                            <p className="font-bold text-green-800">{order.supplierName}</p>
                                            <p className="text-green-700 text-xs">
                                                {order.boxes > 0 && `📦 ${order.boxes} boxes`}
                                                {order.boxes > 0 && order.labels > 0 && ' | '}
                                                {order.labels > 0 && `🏷️ ${order.labels} labels`}
                                                <span className="ml-2 text-gray-500">(ordered T{order.orderedTurn})</span>
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* In transit */}
                        {futureOrders.length > 0 ? (
                            <div>
                                <p className="text-sm font-bold text-orange-700 mb-2">📦 In Transit:</p>
                                <div className="space-y-2">
                                    {futureOrders.map((order, i) => (
                                        <div key={`pend-${i}`} className="p-3 bg-orange-50 rounded-lg border border-orange-200 text-sm">
                                            <div className="flex justify-between items-center">
                                                <p className="font-bold text-orange-800">{order.supplierName}</p>
                                                <span className="text-xs bg-orange-200 text-orange-800 px-2 py-0.5 rounded-full">
                                                    Arrives T{order.arrivalTurn}
                                                </span>
                                            </div>
                                            <p className="text-orange-700 text-xs mt-1">
                                                {order.boxes > 0 && `📦 ${order.boxes} boxes`}
                                                {order.boxes > 0 && order.labels > 0 && ' | '}
                                                {order.labels > 0 && `🏷️ ${order.labels} labels`}
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ) : arrivingThisTurn.length === 0 ? (
                            <p className="text-sm text-gray-400 italic">No shipments pending.</p>
                        ) : null}
                    </div>

                    {/* MRP Calculation
                    <div className="bg-white rounded-xl card-shadow p-6">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-lg font-bold text-gray-800">🧮 MRP Calculation</h3>
                            <button onClick={() => setShowMrp(!showMrp)} className="text-purple-600 text-sm font-bold">
                                {showMrp ? 'Hide' : 'Show'}
                            </button>
                        </div>

                        {showMrp && (
                            <div className="space-y-4">
                                <div className="p-4 bg-gray-50 rounded-lg border border-gray-200 font-mono text-sm">
                                    <p className="font-bold text-gray-700 mb-2">Box Requirement:</p>
                                    <p>= Demand - (Stock + Arriving)</p>
                                    <p>= {requirement} - ({boxInventory} + {arrivingBoxes})</p>
                                    <p className="font-bold text-amber-600 mt-1">= {Math.max(0, requirement - effectiveBoxInv)} units needed</p>

                                    <div className="my-3 border-t border-gray-200"></div>

                                    <p className="font-bold text-gray-700 mb-2">Label Requirement:</p>
                                    <p>= Demand - (Stock + Arriving)</p>
                                    <p>= {requirement} - ({labelInventory} + {arrivingLabels})</p>
                                    <p className="font-bold text-blue-600 mt-1">= {Math.max(0, requirement - effectiveLabelsInv)} units needed</p>
                                </div>
                            </div>
                        )}
                    </div>
                    */}
                </div>

                {/* Middle Column - Player Input */}
                <div className="space-y-6">
                    <div className="bg-white rounded-xl card-shadow p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">📝 Place Orders</h3>

                        {/* Boxes Input */}
                        <div className="mb-6 p-4 bg-amber-50 rounded-xl border border-amber-100">
                            <h4 className="font-bold text-amber-800 mb-3">📦 Order Boxes</h4>
                            <div className="space-y-3">
                                <select
                                    value={boxOrder.supplierId}
                                    onChange={(e) => setBoxOrder({ ...boxOrder, supplierId: e.target.value })}
                                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:border-amber-500 focus:outline-none bg-white"
                                >
                                    <option value="">-- Select Supplier --</option>
                                    {SUPPLIERS.map(s => (
                                        <option key={s.id} value={s.id}>{s.name} (₺{s.prices.boxes}/unit, {s.leadTime.boxes}t)</option>
                                    ))}
                                </select>
                                <input
                                    type="number"
                                    value={boxOrder.quantity}
                                    onChange={(e) => setBoxOrder({ ...boxOrder, quantity: e.target.value })}
                                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
                                    placeholder="Quantity"
                                    min="0"
                                />
                                {boxOrder.supplierId && getSupplier(boxOrder.supplierId) && getSupplier(boxOrder.supplierId).leadTime.boxes > 1 && (
                                    <p className="text-xs text-orange-600 font-medium">
                                        ⏰ Lead time: {getSupplier(boxOrder.supplierId).leadTime.boxes} turns (arrives Turn {currentTurn + getSupplier(boxOrder.supplierId).leadTime.boxes})
                                    </p>
                                )}
                            </div>
                        </div>

                        {/* Labels Input */}
                        <div className="mb-6 p-4 bg-blue-50 rounded-xl border border-blue-100">
                            <h4 className="font-bold text-blue-800 mb-3">🏷️ Order Labels</h4>
                            <div className="space-y-3">
                                <select
                                    value={labelOrder.supplierId}
                                    onChange={(e) => setLabelOrder({ ...labelOrder, supplierId: e.target.value })}
                                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:border-blue-500 focus:outline-none bg-white"
                                >
                                    <option value="">-- Select Supplier --</option>
                                    {SUPPLIERS.map(s => (
                                        <option key={s.id} value={s.id}>{s.name} (₺{s.prices.labels}/unit, {s.leadTime.labels}t)</option>
                                    ))}
                                </select>
                                <input
                                    type="number"
                                    value={labelOrder.quantity}
                                    onChange={(e) => setLabelOrder({ ...labelOrder, quantity: e.target.value })}
                                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                                    placeholder="Quantity"
                                    min="0"
                                />
                                {labelOrder.supplierId && getSupplier(labelOrder.supplierId) && getSupplier(labelOrder.supplierId).leadTime.labels > 1 && (
                                    <p className="text-xs text-orange-600 font-medium">
                                        ⏰ Lead time: {getSupplier(labelOrder.supplierId).leadTime.labels} turns (arrives Turn {currentTurn + getSupplier(labelOrder.supplierId).leadTime.labels})
                                    </p>
                                )}
                            </div>
                        </div>

                        {/* Cost Preview */}
                        <div className="bg-gray-50 rounded-xl p-4 mb-6 border border-gray-200">
                            <h4 className="font-bold text-gray-700 mb-3">🔎 Cost Preview</h4>
                            <div className="space-y-1 text-sm">
                                {boxCost > 0 && (
                                    <div className="flex justify-between">
                                        <span className="text-gray-600">Box Order Cost:</span>
                                        <span className="font-bold">₺{boxCost.toLocaleString()}</span>
                                    </div>
                                )}
                                {labelCost > 0 && (
                                    <div className="flex justify-between">
                                        <span className="text-gray-600">Label Order Cost:</span>
                                        <span className="font-bold">₺{labelCost.toLocaleString()}</span>
                                    </div>
                                )}
                                {discount > 0 && (
                                    <div className="flex justify-between text-green-600">
                                        <span className="font-bold">Same Supplier Discount (10%):</span>
                                        <span className="font-bold">-₺{discount.toLocaleString()}</span>
                                    </div>
                                )}
                                {warehouseUpgradeCost > 0 && (
                                    <div className="flex justify-between text-purple-600">
                                        <span>Warehouse Upgrade:</span>
                                        <span className="font-bold">₺{warehouseUpgradeCost.toLocaleString()}</span>
                                    </div>
                                )}
                                <div className="flex justify-between text-gray-500">
                                    <span>Box Holding Cost ({boxInventory.toLocaleString()} × ₺{boxHoldingRate}):</span>
                                    <span className="font-bold">₺{projectedBoxHoldingCost.toLocaleString()}</span>
                                </div>
                                <div className="flex justify-between text-gray-500">
                                    <span>Label Holding Cost ({labelInventory.toLocaleString()} × ₺{labelHoldingRate}):</span>
                                    <span className="font-bold">₺{projectedLabelHoldingCost.toLocaleString()}</span>
                                </div>
                                {projectedOverflow > 0 && (
                                    <div className="flex justify-between text-red-600">
                                        <span>Overflow Penalty ({projectedOverflow} × ₺{PURCHASING_CONFIG.overflowPenaltyPerUnit}):</span>
                                        <span className="font-bold">₺{projectedOverflowPenalty.toLocaleString()}</span>
                                    </div>
                                )}
                                <div className="flex justify-between mt-2 pt-2 border-t border-gray-300">
                                    <span className="text-gray-800 font-bold">Grand Total:</span>
                                    <span className={`font-bold ${grandTotalPreview > budget ? 'text-red-600' : 'text-purple-600'}`}>
                                        ₺{grandTotalPreview.toLocaleString()}
                                    </span>
                                </div>
                                {grandTotalPreview > budget && (
                                    <p className="text-xs text-red-600 font-bold text-right">Exceeds Budget!</p>
                                )}
                            </div>
                        </div>

                        <button
                            onClick={handleSubmit}
                            disabled={!isValid || !boxValid || !labelValid}
                            className={`w-full py-4 rounded-xl font-bold text-lg transition-all ${isValid && boxValid && labelValid
                                ? 'gradient-bg text-white hover:shadow-2xl transform hover:scale-105'
                                : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                                }`}
                        >
                            {isValid && boxValid && labelValid ? 'Confirm Orders' : 'Complete Form'}
                        </button>
                    </div>

                    {/* Order History */}
                    {gameState.purchasing.history.length > 0 && (
                        <div className="bg-white rounded-xl card-shadow p-6">
                            <h3 className="text-lg font-bold text-gray-800 mb-4">📜 Order History</h3>
                            <div className="space-y-3 max-h-60 overflow-y-auto">
                                {gameState.purchasing.history.map((h, i) => (
                                    <div key={i} className="p-3 bg-gray-50 rounded border border-gray-200 text-sm">
                                        <div className="flex justify-between font-bold text-gray-700 mb-1">
                                            <span>Turn {h.turn}</span>
                                            <span>₺{(h.results.costs && h.results.costs.total ? h.results.costs.total : h.results.financials.finalTotal).toLocaleString()}</span>
                                        </div>
                                        <div className="text-gray-600 text-xs">
                                            Boxes: {h.results.orders.boxes.quantity} | Labels: {h.results.orders.labels.quantity}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                {/* Right Column - Supplier List, Warehouse & MRP */}
                <div className="space-y-6">
                    {/* Supplier List */}
                    <div className="bg-white rounded-xl card-shadow p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">🏷️ Supplier List</h3>
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm text-left text-gray-600">
                                <thead className="text-xs text-gray-700 uppercase bg-gray-50">
                                    <tr>
                                        <th className="px-2 py-2">Supplier</th>
                                        <th className="px-2 py-2">Box ₺</th>
                                        <th className="px-2 py-2">Lbl ₺</th>
                                        <th className="px-2 py-2">Box Lead</th>
                                        <th className="px-2 py-2">Lbl Lead</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {SUPPLIERS.map((s) => (
                                        <tr key={s.id} className="border-b hover:bg-gray-50">
                                            <td className="px-2 py-2 font-medium text-gray-900">{s.name}</td>
                                            <td className="px-2 py-2">₺{s.prices.boxes}</td>
                                            <td className="px-2 py-2">₺{s.prices.labels}</td>
                                            <td className="px-2 py-2">
                                                <span className={`font-bold ${s.leadTime.boxes === 1 ? 'text-green-600' : s.leadTime.boxes === 2 ? 'text-yellow-600' : 'text-red-600'}`}>
                                                    {s.leadTime.boxes}t
                                                </span>
                                            </td>
                                            <td className="px-2 py-2">
                                                <span className={`font-bold ${s.leadTime.labels === 1 ? 'text-green-600' : s.leadTime.labels === 2 ? 'text-yellow-600' : 'text-red-600'}`}>
                                                    {s.leadTime.labels}t
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <p className="text-xs text-gray-500 mt-3 italic">
                            ⏰ Lead time = turns until delivery. Lead 1 = arrives same turn.
                        </p>
                        <p className="text-xs text-gray-500 mt-3 italic">
                            <strong>📝 Note:</strong> Same supplier = 10% Discount! Cheaper suppliers have longer lead times.
                        </p>
                    </div>

                    {/* Warehouse */}
                    <div className="bg-white rounded-xl card-shadow p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">🏭 Warehouse</h3>

                        <div className="mb-4 p-3 bg-gray-50 rounded-lg border border-gray-200">
                            <div className="flex justify-between text-sm mb-1">
                                <span className="text-gray-600">Capacity:</span>
                                <span className="font-bold">{warehouseCapacity} units</span>
                            </div>
                            <div className="flex justify-between text-sm mb-1">
                                <span className="text-gray-600">📦 Box Holding Rate:</span>
                                <span className="font-bold">₺{boxHoldingRate}/unit/turn</span>
                            </div>
                            <div className="flex justify-between text-sm mb-1">
                                <span className="text-gray-600">🏷️ Label Holding Rate:</span>
                                <span className="font-bold">₺{labelHoldingRate}/unit/turn</span>
                            </div>
                            <div className="flex justify-between text-sm mb-1">
                                <span className="text-gray-600">Current Stock:</span>
                                <span className={`font-bold ${(boxInventory + labelInventory) > warehouseCapacity ? 'text-red-600' : 'text-green-600'}`}>
                                    {boxInventory + labelInventory} / {warehouseCapacity}
                                </span>
                            </div>
                            {(gameState.purchasing.upgradeCount || 0) > 0 && (
                                <div className="flex justify-between text-sm">
                                    <span className="text-gray-600">Upgrades Done:</span>
                                    <span className="font-bold text-purple-600">{gameState.purchasing.upgradeCount}</span>
                                </div>
                            )}
                        </div>

                        {(() => {
                            const activeConstruction = gameState.purchasing.activeConstruction;

                            return !activeConstruction ? (
                                <div className="space-y-3">
                                    <p className="text-sm font-bold text-gray-700">Available Upgrades:</p>
                                    {Object.entries(PURCHASING_CONFIG.warehouseUpgrades).map(([key, upgConfig]) => {
                                        const isSelected = warehouseUpgrade === key;
                                        return (
                                            <button
                                                key={key}
                                                onClick={() => setWarehouseUpgrade(isSelected ? null : key)}
                                                className={`w-full p-3 rounded-lg border-2 transition-all text-left ${isSelected
                                                    ? 'border-purple-500 bg-purple-50'
                                                    : 'border-gray-200 hover:border-purple-300'
                                                    }`}
                                            >
                                                <div className="flex justify-between items-center">
                                                    <div>
                                                        <p className="font-bold text-sm text-gray-800">{upgConfig.name}</p>
                                                        <p className="text-xs text-gray-600">
                                                            +{(upgConfig.capacityBoost * 100)}% capacity | -{(upgConfig.holdingCostReduction * 100)}% holding cost
                                                        </p>
                                                        <p className="text-xs text-purple-700 mt-1 font-semibold">
                                                            🚧 Takes {upgConfig.constructionTurns} turns to build
                                                        </p>
                                                        {isSelected && (
                                                            <div className="mt-1 space-y-0.5">
                                                                <p className="text-xs text-gray-500">After completion:</p>
                                                                <p className="text-xs text-purple-600">
                                                                    📦 Box rate: ₺{(Math.round(boxHoldingRate * (1 - upgConfig.holdingCostReduction) * 100) / 100)}/unit
                                                                </p>
                                                                <p className="text-xs text-purple-600">
                                                                    🏷️ Label rate: ₺{(Math.round(labelHoldingRate * (1 - upgConfig.holdingCostReduction) * 100) / 100)}/unit
                                                                </p>
                                                                <p className="text-xs text-purple-600">
                                                                    🏭 New capacity: {Math.round(warehouseCapacity * (1 + upgConfig.capacityBoost))} units
                                                                </p>
                                                            </div>
                                                        )}
                                                    </div>
                                                    <span className="text-sm font-bold text-purple-600">₺{upgConfig.cost.toLocaleString()}</span>
                                                </div>
                                            </button>
                                        );
                                    })}
                                    <p className="text-xs text-gray-500 italic mt-2">
                                        Upgrades are permanent. No other upgrades can be started during construction.
                                    </p>
                                </div>
                            ) : (
                                <div className="p-4 bg-purple-50 rounded-lg border border-purple-200">
                                    <div className="flex items-center mb-2">
                                        <span className="text-2xl mr-2">🚧</span>
                                        <p className="text-sm font-bold text-purple-800">
                                            {PURCHASING_CONFIG.warehouseUpgrades[activeConstruction.type].name} in Progress
                                        </p>
                                    </div>
                                    <p className="text-sm text-purple-700 mb-1">
                                        Construction completes on <span className="font-bold">Turn {activeConstruction.arrivalTurn}</span>
                                    </p>
                                    <p className="text-xs text-purple-600 italic">
                                        ({activeConstruction.arrivalTurn - currentTurn} turn(s) remaining based on current turn)
                                    </p>
                                </div>
                            );
                        })()}
                    </div>
                </div>
            </div>
        </div>
    );
}