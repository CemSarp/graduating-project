// Purchasing Results Screen
function PurchasingResultsScreen({ gameState, turnResults, onContinue }) {
    const { orders, financials, projections, crisis } = turnResults;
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

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                    {/* Order Summaries */}
                    <div className="bg-white rounded-xl card-shadow p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">📦 Order Summary</h3>

                        {/* Box Order */}
                        <div className="mb-4 p-4 bg-amber-50 rounded-lg border border-amber-100">
                            <h4 className="font-bold text-amber-800 mb-2">Boxes</h4>
                            {boxOrder.quantity > 0 ? (
                                <div className="text-sm space-y-1">
                                    <div className="flex justify-between"><span>Supplier:</span> <span className="font-bold">{boxOrder.supplier.name}</span></div>
                                    <div className="flex justify-between"><span>Ordered:</span> <span className="font-bold">{boxOrder.quantity} units</span></div>
                                    <div className="flex justify-between"><span>Received:</span> <span className="font-bold">{boxOrder.quantity} units</span></div>
                                    <div className="flex justify-between border-t border-amber-200 pt-1 mt-1"><span>Starting Inv:</span> <span>{gameState.purchasing.inventory.boxes}</span></div>
                                    <div className="flex justify-between"><span>Needed:</span> <span>{PURCHASING_CONFIG.getMaterialRequirement(gameState.purchasing.currentTurn)}</span></div>
                                    <div className="flex justify-between text-red-600"><span>Shortage:</span> <span className="font-bold">{projections.boxShortage}</span></div>
                                    <div className="flex justify-between text-green-700 font-bold"><span>Ending Inv:</span> <span>{projections.endingBoxes}</span></div>
                                    <div className="flex justify-between border-t border-amber-200 pt-1 mt-1"><span>Cost:</span> <span className="font-bold">₺{boxOrder.cost.toLocaleString()}</span></div>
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
                                    <div className="flex justify-between"><span>Received:</span> <span className="font-bold">{labelOrder.quantity} units</span></div>
                                    <div className="flex justify-between border-t border-blue-200 pt-1 mt-1"><span>Starting Inv:</span> <span>{gameState.purchasing.inventory.labels}</span></div>
                                    <div className="flex justify-between"><span>Needed:</span> <span>{PURCHASING_CONFIG.getMaterialRequirement(gameState.purchasing.currentTurn)}</span></div>
                                    <div className="flex justify-between text-red-600"><span>Shortage:</span> <span className="font-bold">{projections.labelShortage}</span></div>
                                    <div className="flex justify-between text-green-700 font-bold"><span>Ending Inv:</span> <span>{projections.endingLabels}</span></div>
                                    <div className="flex justify-between border-t border-blue-200 pt-1 mt-1"><span>Cost:</span> <span className="font-bold">₺{labelOrder.cost.toLocaleString()}</span></div>
                                </div>
                            ) : (
                                <p className="text-sm text-gray-500 italic">No labels ordered.</p>
                            )}
                        </div>
                    </div>

                    {/* Financials */}
                    <div className="bg-white rounded-xl card-shadow p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">💰 Financials</h3>

                        <div className="space-y-4">
                            <div className="flex justify-between p-3 bg-gray-50 rounded">
                                <span className="text-gray-700">Subtotal:</span>
                                <span className="font-bold text-gray-800">₺{financials.rawTotal.toLocaleString()}</span>
                            </div>

                            {financials.discount > 0 && (
                                <div className="flex justify-between p-3 bg-green-50 rounded border border-green-200">
                                    <span className="text-green-700 font-bold">Same Supplier Discount (10%):</span>
                                    <span className="font-bold text-green-700">-₺{financials.discount.toLocaleString()}</span>
                                </div>
                            )}

                            <div className="flex justify-between p-4 bg-purple-50 rounded-lg mt-4 border-2 border-purple-100">
                                <span className="text-xl font-bold text-purple-800">Total Cost:</span>
                                <span className="text-xl font-bold text-purple-800">₺{financials.finalTotal.toLocaleString()}</span>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="text-center">
                    <button
                        onClick={onContinue}
                        className="gradient-bg text-white font-bold text-xl px-12 py-4 rounded-full hover:shadow-2xl transform hover:scale-105 transition-all duration-300"
                    >
                        Next Turn
                    </button>
                </div>
            </div>
        </div>
    );
}
