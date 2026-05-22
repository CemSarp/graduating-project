// Purchasing Screen
function PurchasingScreen({ gameState, onSubmitDecision, onBackToHome }) {
    const [boxOrder, setBoxOrder] = useState({ supplierId: '', quantity: '' });
    const [labelOrder, setLabelOrder] = useState({ supplierId: '', quantity: '' });
    const [showEoqFormula, setShowEoqFormula] = useState(false);
    const [showShipments, setShowShipments] = useState(false);
    const [showOrderHistory, setShowOrderHistory] = useState(false);
    const [warehouseUpgrade, setWarehouseUpgrade] = useState(null); // null = no upgrade this round

    const currentTurn = gameState.purchasing.currentTurn;
    const { boxes: boxInventory, labels: labelInventory } = gameState.inventory;
    const pendingOrders = gameState.purchasing.pendingOrders || [];

    // Dynamic Requirement — explicit next-round production goal saved by Production
    const productionPlan = gameState.productionMRP || createEmptyProductionGoal(currentTurn + 1);
    const requirement = productionPlan.mpsQuantity || 0;
    const targetTurn = productionPlan.targetTurn || (currentTurn + 1);
    const salesForecast = gameState.nextDemandForecast || gameState.currentDemandForecast || gameState.systemRequirement || 0;

    // Current warehouse info
    const warehouseCapacity = gameState.purchasing.warehouseCapacity;

    // Pending orders arriving this round
    const arrivingThisTurn = gameState.purchasing.arrivedThisTurn || [];
    //const arrivingBoxes = arrivingThisTurn.reduce((sum, o) => sum + o.boxes, 0);
    //const arrivingLabels = arrivingThisTurn.reduce((sum, o) => sum + o.labels, 0);
    const futureOrders = pendingOrders; // handleAdvanceTurn already filtered arrived orders

    // Helper to get supplier details
    const getSupplier = (id) => SUPPLIERS.find(s => s.id === parseInt(id));
    const finishedProducts = gameState.inventory.finishedProducts;

    // Calculate Costs
    const getOrderCosts = (order, material) => {
        const qty = parseInt(order.quantity) || 0;
        if (qty <= 0) return { base: 0, discountRate: 0, discountAmount: 0, final: 0 };
        const supplier = getSupplier(order.supplierId);
        if (!supplier) return { base: 0, discountRate: 0, discountAmount: 0, final: 0 };

        const baseTotal = qty * supplier.prices[material];

        let bulkDiscountRate = 0;
        if (supplier.discountTiers) {
            for (const tier of supplier.discountTiers) {
                if (qty >= tier.minQuantity) {
                    bulkDiscountRate = tier.discount;
                }
            }
        }

        const discountAmount = baseTotal * bulkDiscountRate;
        const finalCost = baseTotal - discountAmount + PURCHASING_CONFIG.orderingCost;
        return { base: baseTotal, discountRate: bulkDiscountRate, discountAmount, final: finalCost };
    };

    const boxCosts = getOrderCosts(boxOrder, 'boxes');
    const labelCosts = getOrderCosts(labelOrder, 'labels');

    const boxCost = boxCosts.final;
    const labelCost = labelCosts.final;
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

    // Holding cost preview — based on CURRENT inventory only (not projected post-production)
    // The upgrade rate reduction only applies after construction finishes, not when it starts.
    const activeConstruction = gameState.purchasing.activeConstruction;
    const upgradeJustStarted = wantsUpgrade && !activeConstruction; // starting new construction this round
    // Rate does NOT change this round even if upgrade selected; it changes when construction finishes
    const boxHoldingRate = gameState.purchasing.holdingCostBox || PURCHASING_CONFIG.holdingCostBox || 1.5;
    const labelHoldingRate = gameState.purchasing.holdingCostLabel || PURCHASING_CONFIG.holdingCostLabel || 1.0;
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

    // Validation — always allow submit (player can skip ordering)
    const hasAnyOrder = boxQty > 0 || labelQty > 0;
    const boxValid = boxQty === 0 || (boxQty > 0 && boxOrder.supplierId);
    const labelValid = labelQty === 0 || (labelQty > 0 && labelOrder.supplierId);
    const isValid = boxValid && labelValid;

    // Pending arrivals per material that can support the saved production target.
    const pendingBoxes = pendingOrders
        .filter(o => o.arrivalTurn <= targetTurn)
        .reduce((sum, o) => sum + (o.boxes || 0), 0);
    const pendingLabels = pendingOrders
        .filter(o => o.arrivalTurn <= targetTurn)
        .reduce((sum, o) => sum + (o.labels || 0), 0);

    const boxSupplier = getSupplier(boxOrder.supplierId);
    const labelSupplier = getSupplier(labelOrder.supplierId);
    const boxArrivalTurn = boxSupplier ? currentTurn + boxSupplier.leadTime : null;
    const labelArrivalTurn = labelSupplier ? currentTurn + labelSupplier.leadTime : null;
    const boxQtyByTarget = boxArrivalTurn && boxArrivalTurn <= targetTurn ? boxQty : 0;
    const labelQtyByTarget = labelArrivalTurn && labelArrivalTurn <= targetTurn ? labelQty : 0;
    const boxesAvailableByTarget = effectiveBoxInv + pendingBoxes + boxQtyByTarget;
    const labelsAvailableByTarget = effectiveLabelsInv + pendingLabels + labelQtyByTarget;
    const endingBoxesByTarget = Math.max(0, boxesAvailableByTarget - requirement);
    const endingLabelsByTarget = Math.max(0, labelsAvailableByTarget - requirement);
    const boxShortageByTarget = Math.max(0, requirement - boxesAvailableByTarget);
    const labelShortageByTarget = Math.max(0, requirement - labelsAvailableByTarget);

    // Purchase Advice Calculation (inventory-aware)
    const boxPurchaseAdvice = PURCHASING_CONFIG.calculatePurchaseAdvice(requirement, boxHoldingRate, 'boxes', {
        currentStock: boxInventory,
        pendingArrivals: pendingBoxes
    });
    const labelPurchaseAdvice = PURCHASING_CONFIG.calculatePurchaseAdvice(requirement, labelHoldingRate, 'labels', {
        currentStock: labelInventory,
        pendingArrivals: pendingLabels
    });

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
                    targetTurn,
                    desiredProduction: requirement,
                    boxesAvailableByTarget,
                    labelsAvailableByTarget,
                    endingBoxes: endingBoxesByTarget,
                    endingLabels: endingLabelsByTarget,
                    boxShortage: boxShortageByTarget,
                    labelShortage: labelShortageByTarget
                },
                targetTurn,
                desiredProduction: requirement,
                warehouseUpgrade: wantsUpgrade ? warehouseUpgrade : undefined
            });
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 p-6">
            {/* Header */}
            <ModuleHeader
                title="🛒 Purchasing Management"
                currentTurn={currentTurn}
                onBack={onBackToHome}
            />

            <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left Column - System Data, Inventory, Pending Orders */}
                <div className="space-y-6">
                    {/* Production Goal */}
                    <div className="bg-white rounded-lg card-shadow p-4">
                        <h3 className="text-sm font-semibold text-gray-800 mb-2">📋 Production Material Target</h3>
                        <div className="grid grid-cols-2 gap-3">
                            <div className="bg-blue-50 border border-blue-200 rounded-md p-3">
                                <p className="text-xs text-gray-600 mb-1">
                                    Desired Production (Round {targetTurn}):
                                </p>
                                <p className="text-2xl font-bold text-blue-600">{requirement}</p>
                                <p className="text-xs text-gray-500">units</p>
                            </div>
                            <div className="bg-green-50 border border-green-200 rounded-md p-3">
                                <p className="text-xs text-gray-600 mb-1">
                                    Sales Forecast Used:
                                </p>
                                <p className="text-2xl font-bold text-green-600">{salesForecast}</p>
                                <p className="text-xs text-gray-500">units</p>
                            </div>
                        </div>
                        <p className="text-xs text-gray-500 mt-2 italic leading-tight">
                            This is the saved Production goal. Orders that arrive after Round {targetTurn} help later rounds, not this target.
                        </p>
                    </div>

                    {/* Current Inventory */}

                    <div className="bg-white rounded-xl card-shadow p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">📦 Inventory Snapshot</h3>
                        <div className="space-y-3">
                            <div className="flex justify-between items-center p-3 bg-amber-50 rounded-lg">
                                <span className="text-gray-700">📦 Boxes:</span>
                                <span className="font-bold text-amber-700">{boxInventory} units</span>
                            </div>
                            <div className="flex justify-between items-center p-3 bg-blue-50 rounded-lg">
                                <span className="text-gray-700">🏷️ Labels:</span>
                                <span className="font-bold text-blue-700">{labelInventory} units</span>
                            </div>
                            <div className="flex justify-between items-center p-3 bg-green-50 rounded-lg">
                                <span className="text-gray-700">✅ Finished Products:</span>
                                <span className="font-bold text-green-700">{finishedProducts} units</span>
                            </div>

                            <p className="text-xs text-gray-500 mt-3 italic">
                                Keep in mind that there is a holding cost for raw materials.
                            </p>
                        </div>
                    </div>

                    <RoleInfoPanel role="Purchasing" title="How Purchasing Works">
                        <p>
                            Purchasing buys boxes and labels for Production's saved target. Lead time matters: materials must arrive by Round {targetTurn} to support that target.
                        </p>
                        <p className="mt-2">
                            Orders with longer lead times are still useful, but they support later rounds instead of the currently displayed Production goal.
                        </p>
                    </RoleInfoPanel>

                    {/* Pending & Arriving Orders */}
                    <div className="bg-white rounded-xl card-shadow p-6">
                        <button
                            onClick={() => setShowShipments(!showShipments)}
                            className="w-full flex justify-between items-center text-left"
                        >
                            <h3 className="text-lg font-bold text-gray-800">🚚 Shipments</h3>
                            <span className="text-indigo-600 font-bold">{showShipments ? 'Hide' : 'Show'}</span>
                        </button>
                        <p className="text-xs text-gray-500 mt-2">
                            {arrivingThisTurn.length + futureOrders.length} shipment record{arrivingThisTurn.length + futureOrders.length === 1 ? '' : 's'} available.
                        </p>

                        {showShipments && (
                            <div className="mt-4">
                                {arrivingThisTurn.length > 0 && (
                                    <div className="mb-4">
                                        <p className="text-sm font-bold text-green-700 mb-2">✅ Arrived This Round:</p>
                                        <div className="space-y-2">
                                            {arrivingThisTurn.map((order, i) => (
                                                <div key={`arr-${i}`} className="p-3 bg-green-50 rounded-lg border border-green-200 text-sm">
                                                    <p className="font-bold text-green-800">{order.supplierName}</p>
                                                    <p className="text-green-700 text-xs">
                                                        {order.boxes > 0 && `📦 ${order.boxes} boxes`}
                                                        {order.boxes > 0 && order.labels > 0 && ' | '}
                                                        {order.labels > 0 && `🏷️ ${order.labels} labels`}
                                                        <span className="ml-2 text-gray-500">(ordered R{order.orderedTurn})</span>
                                                    </p>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {futureOrders.length > 0 ? (
                                    <div>
                                        <p className="text-sm font-bold text-orange-700 mb-2">📦 In Transit:</p>
                                        <div className="space-y-2">
                                            {futureOrders.map((order, i) => (
                                                <div key={`pend-${i}`} className="p-3 bg-orange-50 rounded-lg border border-orange-200 text-sm">
                                                    <div className="flex justify-between items-center">
                                                        <p className="font-bold text-orange-800">{order.supplierName}</p>
                                                        <span className="text-xs bg-orange-200 text-orange-800 px-2 py-0.5 rounded-full">
                                                            Arrives R{order.arrivalTurn}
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
                        )}
                    </div>

                    {/* Purchase Advice Recommendation */}
                    <div className="bg-white rounded-xl card-shadow p-6">
                        <div className="flex justify-between items-center mb-2">
                            <h3 className="text-sm font-semibold text-gray-800">📋 Purchasing Advisor</h3>
                            <button
                                onClick={() => setShowEoqFormula(!showEoqFormula)}
                                className="text-indigo-600 text-xs font-medium"
                            >
                                {showEoqFormula ? 'Hide' : 'Info'}
                            </button>
                        </div>

                        <p className="text-xs text-gray-600 leading-relaxed">
                            The advisor calculates the mathematically optimal purchase from Production's saved goal, available inventory, pending arrivals, supplier lead times, bulk discounts, and holding costs.
                        </p>

                        {/* Warning */}
                        <div className="p-2 bg-amber-50 border-l-2 border-amber-400 text-xs text-amber-800 rounded mt-2">
                            ⚠️ Warehouse capacity is still a separate constraint; use the warehouse panel before placing large orders.
                        </div>

                        {/* Cards */}
                        <div className="grid grid-cols-2 gap-2 mt-3">
                            <div className="p-2 bg-amber-50 rounded border border-amber-200 text-center flex flex-col justify-center h-full">
                                <p className="text-xs text-gray-500">Box Recommendation</p>
                                {boxPurchaseAdvice.Q > 0 ? (
                                    <>
                                        <p className="text-lg font-bold text-amber-700">{boxPurchaseAdvice.Q}</p>
                                        {boxPurchaseAdvice.supplier && (
                                            <p className="text-xs font-semibold text-amber-800 mt-1">{boxPurchaseAdvice.supplier.name}</p>
                                        )}
                                        {boxPurchaseAdvice.supplier && (
                                            <p className="text-[10px] text-amber-700 mt-1">Arrives R{currentTurn + boxPurchaseAdvice.supplier.leadTime}</p>
                                        )}
                                        {(boxPurchaseAdvice.Q + boxInventory) > warehouseCapacity && (
                                            <p className="text-[10px] text-red-600 font-bold mt-1">⚠️ Exceeds Capacity</p>
                                        )}
                                    </>
                                ) : (
                                    <p className="text-sm font-semibold text-green-600">Stock OK</p>
                                )}
                            </div>

                            <div className="p-2 bg-blue-50 rounded border border-blue-200 text-center flex flex-col justify-center h-full">
                                <p className="text-xs text-gray-500">Label Recommendation</p>
                                {labelPurchaseAdvice.Q > 0 ? (
                                    <>
                                        <p className="text-lg font-bold text-blue-700">{labelPurchaseAdvice.Q}</p>
                                        {labelPurchaseAdvice.supplier && (
                                            <p className="text-xs font-semibold text-blue-800 mt-1">{labelPurchaseAdvice.supplier.name}</p>
                                        )}
                                        {labelPurchaseAdvice.supplier && (
                                            <p className="text-[10px] text-blue-700 mt-1">Arrives R{currentTurn + labelPurchaseAdvice.supplier.leadTime}</p>
                                        )}
                                        {(labelPurchaseAdvice.Q + labelInventory) > warehouseCapacity && (
                                            <p className="text-[10px] text-red-600 font-bold mt-1">⚠️ Exceeds Capacity</p>
                                        )}
                                    </>
                                ) : (
                                    <p className="text-sm font-semibold text-green-600">Stock OK</p>
                                )}
                            </div>
                        </div>

                        {/* Info */}
                        {showEoqFormula && (
                            <div className="mt-3 p-3 bg-gray-50 rounded border text-xs text-gray-700 space-y-2 leading-relaxed">
                                <p className="font-semibold text-gray-800">How this works</p>

                                <p>
                                    <strong>EOQ Model:</strong> The advisor calculates the Economic Order Quantity (EOQ) which balances the flat Ordering Cost against Inventory Holding Costs to find the optimal batch size.
                                </p>

                                <p>
                                    <strong>Stockout Penalty:</strong> It evaluates supplier lead times. If a supplier is too slow and causes a stockout, a heavy financial penalty is added to their algorithmic cost calculation.
                                </p>

                                <p>
                                    Finally, it mathematically compares all eligible batches across different supplier discount tiers to find the most cost-efficient choice per unit.
                                </p>

                            </div>
                        )}
                    </div>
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
                                        <option key={s.id} value={s.id}>{s.name} (₺{s.prices.boxes}/unit, {formatRoundShort(s.leadTime)} lead)</option>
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
                                {boxOrder.supplierId && getSupplier(boxOrder.supplierId) && getSupplier(boxOrder.supplierId).leadTime > 1 && (
                                    <p className="text-xs text-orange-600 font-medium">
                                        ⏰ Lead time: {formatRoundDuration(getSupplier(boxOrder.supplierId).leadTime)} (arrives Round {currentTurn + getSupplier(boxOrder.supplierId).leadTime})
                                    </p>
                                )}
                                {boxArrivalTurn && boxArrivalTurn > targetTurn && (
                                    <p className="text-xs text-red-600 font-bold">
                                        Arrives after the Round {targetTurn} production target.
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
                                        <option key={s.id} value={s.id}>{s.name} (₺{s.prices.labels}/unit, {formatRoundShort(s.leadTime)} lead)</option>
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
                                {labelOrder.supplierId && getSupplier(labelOrder.supplierId) && getSupplier(labelOrder.supplierId).leadTime > 1 && (
                                    <p className="text-xs text-orange-600 font-medium">
                                        ⏰ Lead time: {formatRoundDuration(getSupplier(labelOrder.supplierId).leadTime)} (arrives Round {currentTurn + getSupplier(labelOrder.supplierId).leadTime})
                                    </p>
                                )}
                                {labelArrivalTurn && labelArrivalTurn > targetTurn && (
                                    <p className="text-xs text-red-600 font-bold">
                                        Arrives after the Round {targetTurn} production target.
                                    </p>
                                )}
                            </div>
                        </div>

                        {/* Cost Preview */}
                        <div className="bg-gray-50 rounded-xl p-4 mb-6 border border-gray-200">
                            <h4 className="font-bold text-gray-700 mb-3">🔎 Cost Preview</h4>
                            <div className="space-y-1 text-sm">
                                {boxCosts.base > 0 && (
                                    <>
                                        <div className="flex justify-between">
                                            <span className="text-gray-600">Box Order Cost:</span>
                                            <span className="font-bold">₺{boxCosts.base.toLocaleString()}</span>
                                        </div>
                                        <div className="flex justify-between text-gray-500 pl-4">
                                            <span className="text-xs">↳ Setup Fee:</span>
                                            <span className="text-xs">₺{PURCHASING_CONFIG.orderingCost.toLocaleString()}</span>
                                        </div>
                                    </>
                                )}
                                {boxCosts.discountAmount > 0 && (
                                    <div className="flex justify-between text-blue-600 pl-4">
                                        <span className="text-xs">↳ Bulk Discount ({boxCosts.discountRate * 100}%):</span>
                                        <span className="text-xs font-bold">-₺{boxCosts.discountAmount.toLocaleString()}</span>
                                    </div>
                                )}
                                {labelCosts.base > 0 && (
                                    <>
                                        <div className="flex justify-between mt-1">
                                            <span className="text-gray-600">Label Order Cost:</span>
                                            <span className="font-bold">₺{labelCosts.base.toLocaleString()}</span>
                                        </div>
                                        <div className="flex justify-between text-gray-500 pl-4">
                                            <span className="text-xs">↳ Setup Fee:</span>
                                            <span className="text-xs">₺{PURCHASING_CONFIG.orderingCost.toLocaleString()}</span>
                                        </div>
                                    </>
                                )}
                                {labelCosts.discountAmount > 0 && (
                                    <div className="flex justify-between text-blue-600 pl-4">
                                        <span className="text-xs">↳ Bulk Discount ({labelCosts.discountRate * 100}%):</span>
                                        <span className="text-xs font-bold">-₺{labelCosts.discountAmount.toLocaleString()}</span>
                                    </div>
                                )}
                                {discount > 0 && (
                                    <div className="flex justify-between text-green-600 mt-1">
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
                                    <span className="font-bold text-purple-600">
                                        ₺{grandTotalPreview.toLocaleString()}
                                    </span>
                                </div>
                            </div>
                        </div>

                        <div className="bg-indigo-50 rounded-xl p-4 mb-6 border border-indigo-100">
                            <h4 className="font-bold text-indigo-800 mb-3">🎯 Round {targetTurn} Coverage Preview</h4>
                            <p className="text-xs text-indigo-700 mb-3 leading-relaxed">
                                This shows material coverage available by the start of Round {targetTurn}: current stock plus pending shipments plus any new order that arrives on time. If the supplier arrives later, that quantity is not counted here.
                            </p>
                            <div className="grid grid-cols-2 gap-3 text-sm">
                                <div className="bg-white rounded-lg p-3 border border-indigo-100">
                                    <p className="text-xs text-gray-500">Boxes Ready by Round {targetTurn}</p>
                                    <p className={`text-lg font-bold ${boxShortageByTarget > 0 ? 'text-red-600' : 'text-green-600'}`}>
                                        {boxesAvailableByTarget} / {requirement}
                                    </p>
                                    {boxShortageByTarget > 0 && <p className="text-[10px] text-red-500">Short {boxShortageByTarget}</p>}
                                </div>
                                <div className="bg-white rounded-lg p-3 border border-indigo-100">
                                    <p className="text-xs text-gray-500">Labels Ready by Round {targetTurn}</p>
                                    <p className={`text-lg font-bold ${labelShortageByTarget > 0 ? 'text-red-600' : 'text-green-600'}`}>
                                        {labelsAvailableByTarget} / {requirement}
                                    </p>
                                    {labelShortageByTarget > 0 && <p className="text-[10px] text-red-500">Short {labelShortageByTarget}</p>}
                                </div>
                            </div>
                        </div>

                        <div className="space-y-3">
                            <button
                                onClick={handleSubmit}
                                disabled={!isValid || !hasAnyOrder}
                                className={`w-full py-4 rounded-xl font-bold text-lg transition-all ${isValid && hasAnyOrder
                                    ? 'gradient-bg text-white hover:shadow-2xl transform hover:scale-105'
                                    : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                                    }`}
                            >
                                {!isValid ? 'Select a supplier for your order' : hasAnyOrder ? 'Confirm Orders' : 'Enter a quantity above to order'}
                            </button>
                            <button
                                onClick={handleSubmit}
                                className="w-full py-3 rounded-xl font-bold text-md bg-gray-200 text-gray-700 hover:bg-gray-300 transition-all"
                            >
                                Skip — No Order This Round
                            </button>
                        </div>
                    </div>

                    {/* Order History */}
                    {gameState.purchasing.history.length > 0 && (
                        <div className="bg-white rounded-xl card-shadow p-6">
                            <button
                                onClick={() => setShowOrderHistory(!showOrderHistory)}
                                className="w-full flex justify-between items-center text-left"
                            >
                                <h3 className="text-lg font-bold text-gray-800">📜 Order History</h3>
                                <span className="text-indigo-600 font-bold">{showOrderHistory ? 'Hide' : 'Show'}</span>
                            </button>
                            <p className="text-xs text-gray-500 mt-2">{gameState.purchasing.history.length} previous purchasing decision{gameState.purchasing.history.length === 1 ? '' : 's'}.</p>
                            {showOrderHistory && (
                                <div className="space-y-3 max-h-60 overflow-y-auto mt-4">
                                    {gameState.purchasing.history.map((h, i) => (
                                        <div key={i} className="p-3 bg-gray-50 rounded border border-gray-200 text-sm">
                                            <div className="flex justify-between font-bold text-gray-700 mb-1">
                                                <span>Round {h.turn}</span>
                                                <span>₺{(h.results.costs && h.results.costs.total ? h.results.costs.total : h.results.financials.finalTotal).toLocaleString()}</span>
                                            </div>
                                            <div className="text-gray-600 text-xs">
                                                Boxes: {h.results.orders.boxes.quantity} | Labels: {h.results.orders.labels.quantity}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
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
                                        <th className="px-2 py-2">Label ₺</th>
                                        <th className="px-2 py-2">Lead Time</th>
                                        <th className="px-2 py-2">Discounts</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {SUPPLIERS.map((s) => (
                                        <tr key={s.id} className="border-b hover:bg-gray-50">
                                            <td className="px-2 py-2 font-medium text-gray-900">{s.name}</td>
                                            <td className="px-2 py-2">₺{s.prices.boxes}</td>
                                            <td className="px-2 py-2">₺{s.prices.labels}</td>
                                            <td className="px-2 py-2">
                                                <span className={`font-bold ${s.leadTime === 1 ? 'text-green-600' : s.leadTime === 2 ? 'text-yellow-600' : 'text-red-600'}`}>
                                                    {formatRoundDuration(s.leadTime)}
                                                </span>
                                            </td>
                                            <td className="px-2 py-2 text-xs">
                                                {s.discountTiers.filter(t => t.discount > 0).map(t => (
                                                    <div key={t.minQuantity}>{t.minQuantity}+ units: {t.discount * 100}%</div>
                                                ))}
                                                {s.discountTiers.filter(t => t.discount > 0).length === 0 && 'None'}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <p className="text-xs text-gray-500 mt-3 italic">
                            ⏰ Lead time = rounds until delivery. 1 round = arrives next round.
                        </p>
                        <p className="text-xs text-gray-500 mt-3 italic">
                            <strong>🤝 Same Supplier:</strong> Order both items from the same supplier = 10% Extra Off Final Total!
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
                                <span className="font-bold">₺{boxHoldingRate}/unit/round</span>
                            </div>
                            <div className="flex justify-between text-sm mb-1">
                                <span className="text-gray-600">🏷️ Label Holding Rate:</span>
                                <span className="font-bold">₺{labelHoldingRate}/unit/round</span>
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
                                                            🚧 Takes {formatRoundDuration(upgConfig.constructionTurns)} to build
                                                        </p>
                                                        {isSelected && (
                                                            <div className="mt-1 space-y-0.5">
                                                                <p className="text-xs text-gray-500">After completion:</p>
                                                                <p className="text-xs text-purple-600">
                                                                    📦 Box holding cost: ₺{(Math.round(boxHoldingRate * (1 - upgConfig.holdingCostReduction) * 100) / 100)}/unit
                                                                </p>
                                                                <p className="text-xs text-purple-600">
                                                                    🏷️ Label holding cost: ₺{(Math.round(labelHoldingRate * (1 - upgConfig.holdingCostReduction) * 100) / 100)}/unit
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
                                        Construction completes on <span className="font-bold">Round {activeConstruction.arrivalTurn}</span>
                                    </p>
                                    <p className="text-xs text-purple-600 italic">
                                        ({formatRoundDuration(activeConstruction.arrivalTurn - currentTurn)} remaining based on current round)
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
