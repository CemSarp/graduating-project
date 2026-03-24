// Purchasing Results Screen
function PurchasingResultsScreen({ gameState, turnResults, onContinue }) {
    const { orders, financials, projections, arrivedOrders, pendingOrders, crisis } = turnResults;
    const { boxes: boxOrder, labels: labelOrder } = orders;

    return (
        <div className="min-h-screen bg-gray-50 p-6">
            <div className="max-w-6xl mx-auto">
                <div className="bg-white rounded-xl card-shadow p-6 mb-6 text-center">
                    <h1 className="text-3xl font-bold text-gray-800">Turn {gameState.purchasing.currentTurn} Results</h1>
                </div>

                {/* Shortage Alerts */}
                {(projections.boxShortage > 0 || projections.labelShortage > 0) && (
                    <div className="bg-red-50 border-2 border-red-200 rounded-xl p-6 mb-6">
                        <div className="flex items-start">
                            <span className="text-3xl mr-4">⚠️</span>
                            <div>
                                <h3 className="text-xl font-bold text-red-700 mb-2">Material Shortage</h3>
                                {projections.boxShortage > 0 && (
                                    <p className="text-red-700">
                                        <strong>Boxes:</strong> Shortage of <span className="font-bold">{projections.boxShortage}</span> units.
                                    </p>
                                )}
                                {projections.labelShortage > 0 && (
                                    <p className="text-red-700">
                                        <strong>Labels:</strong> Shortage of <span className="font-bold">{projections.labelShortage}</span> units.
                                    </p>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {/* Crisis Alert */}
                {crisis && (
                    <div className="bg-yellow-50 border-2 border-yellow-300 rounded-xl p-6 mb-6 animate-pulse">
                        <div className="flex items-start">
                            <span className="text-3xl mr-4">⚡</span>
                            <div>
                                <h3 className="text-xl font-bold text-yellow-800 mb-2">Crisis: {crisis.name}</h3>
                                <p className="text-yellow-700">{crisis.effect}</p>
                            </div>
                        </div>
                    </div>
                )}

                {/* Arrived Orders */}
                {arrivedOrders && arrivedOrders.length > 0 && (
                    <div className="bg-green-50 border-2 border-green-200 rounded-xl p-6 mb-6">
                        <h3 className="text-lg font-bold text-green-800 mb-3">✅ Shipments Received This Turn</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {arrivedOrders.map((order, i) => (
                                <div key={i} className="p-3 bg-white rounded-lg border border-green-200">
                                    <p className="font-bold text-green-800">{order.supplierName}</p>
                                    <p className="text-sm text-green-700">
                                        {order.boxes > 0 && `📦 ${order.boxes} boxes`}
                                        {order.boxes > 0 && order.labels > 0 && ' | '}
                                        {order.labels > 0 && `🏷️ ${order.labels} labels`}
                                    </p>
                                    <p className="text-xs text-gray-500 mt-1">Ordered Turn {order.orderedTurn}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                    {/* Order Summaries */}
                    <div className="bg-white rounded-xl card-shadow p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">📦 New Orders Placed</h3>

                        {/* Box Order */}
                        <div className="mb-4 p-4 bg-amber-50 rounded-lg border border-amber-100">
                            <h4 className="font-bold text-amber-800 mb-2">Boxes</h4>
                            {boxOrder.quantity > 0 ? (
                                <div className="text-sm space-y-1">
                                    <div className="flex justify-between"><span>Supplier:</span> <span className="font-bold">{boxOrder.supplier.name}</span></div>
                                    <div className="flex justify-between"><span>Ordered:</span> <span className="font-bold">{boxOrder.quantity} units</span></div>
                                    <div className="flex justify-between">
                                        <span>Lead Time:</span>
                                        <span className={`font-bold ${boxOrder.supplier.leadTime.boxes === 1 ? 'text-green-600' : 'text-orange-600'}`}>
                                            {boxOrder.supplier.leadTime.boxes} turn(s)
                                        </span>
                                    </div>
                                    <div className="flex justify-between border-t border-amber-200 pt-1 mt-1">
                                        <span>Cost:</span>
                                        <span className="font-bold">₺{boxOrder.cost.toLocaleString()}</span>
                                    </div>
                                    {boxOrder.supplier.leadTime.boxes > 1 && (
                                        <p className="text-xs text-orange-600 mt-1 italic">
                                            📦 Will arrive on Turn {gameState.purchasing.currentTurn + boxOrder.supplier.leadTime.boxes}
                                        </p>
                                    )}
                                </div>
                            ) : (
                                <p className="text-sm text-gray-500 italic">No boxes ordered.</p>
                            )}
                        </div>

                        {/* Label Order */}
                        <div className="p-4 bg-blue-50 rounded-lg border border-blue-100">
                            <h4 className="font-bold text-blue-800 mb-2">Labels</h4>
                            {labelOrder.quantity > 0 ? (
                                <div className="text-sm space-y-1">
                                    <div className="flex justify-between"><span>Supplier:</span> <span className="font-bold">{labelOrder.supplier.name}</span></div>
                                    <div className="flex justify-between"><span>Ordered:</span> <span className="font-bold">{labelOrder.quantity} units</span></div>
                                    <div className="flex justify-between">
                                        <span>Lead Time:</span>
                                        <span className={`font-bold ${labelOrder.supplier.leadTime.labels === 1 ? 'text-green-600' : 'text-orange-600'}`}>
                                            {labelOrder.supplier.leadTime.labels} turn(s)
                                        </span>
                                    </div>
                                    <div className="flex justify-between border-t border-blue-200 pt-1 mt-1">
                                        <span>Cost:</span>
                                        <span className="font-bold">₺{labelOrder.cost.toLocaleString()}</span>
                                    </div>
                                    {labelOrder.supplier.leadTime.labels > 1 && (
                                        <p className="text-xs text-orange-600 mt-1 italic">
                                            🏷️ Will arrive on Turn {gameState.purchasing.currentTurn + labelOrder.supplier.leadTime.labels}
                                        </p>
                                    )}
                                </div>
                            ) : (
                                <p className="text-sm text-gray-500 italic">No labels ordered.</p>
                            )}
                        </div>
                    </div>

                    {/* Financials */}
                    <div className="bg-white rounded-xl card-shadow p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">💰 Financials</h3>

                        <div className="space-y-3">
                            {financials.finalTotal > 0 && (
                                <div className="flex justify-between p-3 bg-gray-50 rounded">
                                    <span className="text-gray-700">Order Cost:</span>
                                    <span className="font-bold text-gray-800">₺{financials.finalTotal.toLocaleString()}</span>
                                </div>
                            )}

                            {financials.discount > 0 && (
                                <div className="flex justify-between p-3 bg-green-50 rounded border border-green-200">
                                    <span className="text-green-700 font-bold">Same Supplier Discount (10%):</span>
                                    <span className="font-bold text-green-700">-₺{financials.discount.toLocaleString()}</span>
                                </div>
                            )}

                            {financials.warehouseUpgradeCost > 0 && (
                                <div className="flex justify-between p-3 bg-purple-50 rounded border border-purple-200">
                                    <span className="text-purple-700">Warehouse Upgrade:</span>
                                    <span className="font-bold text-purple-700">₺{financials.warehouseUpgradeCost.toLocaleString()}</span>
                                </div>
                            )}

                            <div className="flex justify-between p-3 bg-gray-50 rounded">
                                <span className="text-gray-700">Holding Cost:</span>
                                <span className="font-bold text-gray-800">₺{financials.holdingCost.toLocaleString()}</span>
                            </div>

                            {financials.overflowPenalty > 0 && (
                                <div className="flex justify-between p-3 bg-red-50 rounded border border-red-200">
                                    <span className="text-red-700">Overflow Penalty:</span>
                                    <span className="font-bold text-red-700">₺{financials.overflowPenalty.toLocaleString()}</span>
                                </div>
                            )}

                            <div className="flex justify-between p-4 bg-purple-50 rounded-lg mt-2 border-2 border-purple-100">
                                <span className="text-xl font-bold text-purple-800">Grand Total:</span>
                                <span className="text-xl font-bold text-purple-800">₺{financials.grandTotal.toLocaleString()}</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Inventory & Warehouse Status */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                    {/* Ending Inventory */}
                    <div className="bg-white rounded-xl card-shadow p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">📦 Ending Inventory</h3>
                        <div className="space-y-3">
                            <div className="flex justify-between p-3 bg-amber-50 rounded-lg">
                                <span className="text-gray-700">📦 Boxes:</span>
                                <span className="text-xl font-bold text-amber-700">{projections.endingBoxes}</span>
                            </div>
                            <div className="flex justify-between p-3 bg-blue-50 rounded-lg">
                                <span className="text-gray-700">🏷️ Labels:</span>
                                <span className="text-xl font-bold text-blue-700">{projections.endingLabels}</span>
                            </div>
                            <div className="flex justify-between p-3 bg-gray-100 rounded-lg border-2 border-gray-200">
                                <span className="text-gray-700 font-bold">Total Stock:</span>
                                <span className={`text-xl font-bold ${projections.overCapacity > 0 ? 'text-red-600' : 'text-green-600'}`}>
                                    {projections.totalInventory} / {projections.warehouseCapacity}
                                </span>
                            </div>
                        </div>
                        {projections.overCapacity > 0 && (
                            <p className="text-xs text-red-600 font-bold mt-2">
                                ⚠️ Over capacity by {projections.overCapacity} units — overflow penalty applied!
                            </p>
                        )}
                    </div>

                    {/* Warehouse Status */}
                    <div className="bg-white rounded-xl card-shadow p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">🏭 Warehouse Status</h3>
                        <div className="space-y-3">
                            <div className="flex justify-between p-3 bg-purple-50 rounded-lg">
                                <span className="text-gray-700">Capacity:</span>
                                <span className="font-bold">{gameState.purchasing.warehouseCapacity} units</span>
                            </div>
                            <div className="flex justify-between p-3 bg-purple-50 rounded-lg">
                                <span className="text-gray-700">📦 Box Holding Rate:</span>
                                <span className="font-bold">₺{(PURCHASING_CONFIG.holdingCostBox || 1.5)}/unit/turn</span>
                            </div>
                            <div className="flex justify-between p-3 bg-purple-50 rounded-lg">
                                <span className="text-gray-700">🏷️ Label Holding Rate:</span>
                                <span className="font-bold">₺{(PURCHASING_CONFIG.holdingCostLabel || 1.0)}/unit/turn</span>
                            </div>
                            {(gameState.purchasing.upgradeCount || 0) > 0 && (
                                <div className="flex justify-between p-3 bg-purple-50 rounded-lg">
                                    <span className="text-gray-700">Upgrades Done:</span>
                                    <span className="font-bold text-purple-600">{gameState.purchasing.upgradeCount}</span>
                                </div>
                            )}
                            {gameState.purchasing.activeConstruction && (
                                <div className="flex justify-between p-3 bg-yellow-50 rounded-lg border-2 border-yellow-200">
                                    <span className="text-gray-700">Construction:</span>
                                    <span className="font-bold text-yellow-700">🚧 {PURCHASING_CONFIG.warehouseUpgrades[gameState.purchasing.activeConstruction.type].name} (Ready T{gameState.purchasing.activeConstruction.arrivalTurn})</span>
                                </div>
                            )}
                        </div>

                        {/* Pending Orders */}
                        {pendingOrders && pendingOrders.length > 0 && (
                            <div className="mt-4 pt-4 border-t border-gray-200">
                                <p className="text-sm font-bold text-orange-700 mb-2">📦 Still In Transit:</p>
                                <div className="space-y-2">
                                    {pendingOrders.map((order, i) => (
                                        <div key={i} className="p-2 bg-orange-50 rounded text-xs border border-orange-200">
                                            <div className="flex justify-between">
                                                <span className="font-bold">{order.supplierName}</span>
                                                <span className="text-orange-600">Arrives T{order.arrivalTurn}</span>
                                            </div>
                                            <p className="text-orange-700 mt-0.5">
                                                {order.boxes > 0 && `📦 ${order.boxes}`}
                                                {order.boxes > 0 && order.labels > 0 && ' | '}
                                                {order.labels > 0 && `🏷️ ${order.labels}`}
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                <div className="text-center">
                    <button
                        onClick={onContinue}
                        className="gradient-bg text-white font-bold text-xl px-12 py-4 rounded-full hover:shadow-2xl transform hover:scale-105 transition-all duration-300"
                    >
                        Continue
                    </button>
                </div>
            </div>
        </div>
    );
}