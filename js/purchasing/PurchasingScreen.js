// Purchasing Screen
function PurchasingScreen({ gameState, onSubmitDecision, onBackToHome }) {
    const [boxOrder, setBoxOrder] = useState({ supplierId: '', quantity: '' });
    const [labelOrder, setLabelOrder] = useState({ supplierId: '', quantity: '' });
    const [showMrp, setShowMrp] = useState(true);
    const [showEoqFormula, setShowEoqFormula] = useState(false);

    const currentTurn = gameState.purchasing.currentTurn;
    const { boxes: boxInventory, labels: labelInventory } = gameState.purchasing.inventory;
    const budget = gameState.purchasing.budget;

    // Dynamic Requirement
    const requirement = PURCHASING_CONFIG.getMaterialRequirement(currentTurn);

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

    // Inventory Projections
    const boxQty = parseInt(boxOrder.quantity) || 0;
    const labelQty = parseInt(labelOrder.quantity) || 0;

    const endingBoxes = boxInventory + boxQty - requirement;
    const endingLabels = labelInventory + labelQty - requirement;

    const boxShortage = Math.max(0, requirement - (boxInventory + boxQty));
    const labelShortage = Math.max(0, requirement - (labelInventory + labelQty));

    // Validation
    const isValid = (boxQty > 0 || labelQty > 0) && finalTotalCost <= budget;
    const boxValid = boxQty === 0 || (boxQty > 0 && boxOrder.supplierId);
    const labelValid = labelQty === 0 || (labelQty > 0 && labelOrder.supplierId);

    const handleSubmit = () => {
        if (isValid && boxValid && labelValid) {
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
                    endingBoxes: Math.max(0, endingBoxes),
                    endingLabels: Math.max(0, endingLabels),
                    boxShortage,
                    labelShortage
                }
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
                {/* Left Column - System Data & Inventory */}
                <div className="space-y-6">
                    {/* System Data */}
                    <div className="bg-white rounded-xl card-shadow p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">📋 System-Provided Data</h3>

                        <div className="bg-blue-50 border-2 border-blue-200 rounded-lg p-4 mb-4">
                            <p className="text-sm text-gray-600 mb-2">Fixed Material Need (per turn):</p>
                            <p className="text-4xl font-bold text-blue-600">{requirement}</p>
                            <p className="text-sm text-gray-500 mt-1">units/turn (Boxes & Labels)</p>
                        </div>

                        <div className="bg-purple-50 border-2 border-purple-200 rounded-lg p-4">
                            <div className="flex justify-between items-center mb-2">
                                <p className="text-sm text-gray-600">EOQ (Reference):</p>
                                <button
                                    onClick={() => setShowEoqFormula(!showEoqFormula)}
                                    className="text-xs text-purple-600 font-bold hover:underline"
                                >
                                    {showEoqFormula ? 'Hide formula' : 'Show formula'}
                                </button>
                            </div>
                            <p className="text-4xl font-bold text-purple-600">{PURCHASING_CONFIG.calculateEOQ(requirement)}</p>
                            <p className="text-sm text-gray-500 mt-1">optimal order quantity</p>

                            {showEoqFormula && (
                                <div className="mt-3 pt-3 border-t border-purple-200 text-xs text-purple-800 font-mono">
                                    <p>EOQ = √((2 × Demand × OrderCost) / HoldingCost)</p>
                                    <p className="mt-1">= √((2 × {requirement} × 100) / 2)</p>
                                </div>
                            )}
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
                            Inventory is updated after each turn using: (Starting + Order) - Fixed Need.
                        </p>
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
                                        <option key={s.id} value={s.id}>{s.name} (₺{s.prices.boxes}/unit)</option>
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
                                        <option key={s.id} value={s.id}>{s.name} (₺{s.prices.labels}/unit)</option>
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
                            </div>
                        </div>

                        {/* Preview */}
                        <div className="bg-gray-50 rounded-xl p-4 mb-6 border border-gray-200">
                            <div className="flex justify-between items-center mb-3">
                                <h4 className="font-bold text-gray-700 flex items-center">
                                    🔎 Cost Preview
                                </h4>
                                <button
                                    onClick={() => alert("Total Cost = (Box Qty * Box Price) + (Label Qty * Label Price) + Ordering Cost\n\nIf Same Supplier & Both > 0: Apply 10% Discount")}
                                    className="text-xs bg-gray-200 hover:bg-gray-300 px-2 py-1 rounded text-gray-700 transition-colors"
                                >
                                    Show Formula
                                </button>
                            </div>
                            <div className="space-y-1 text-sm">
                                <div className="flex justify-between">
                                    <span className="text-gray-600">Box Cost:</span>
                                    <span className="font-bold">₺{boxCost.toLocaleString()}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-gray-600">Label Cost:</span>
                                    <span className="font-bold">₺{labelCost.toLocaleString()}</span>
                                </div>
                                {discount > 0 && (
                                    <div className="flex justify-between text-green-600">
                                        <span className="font-bold">Same Supplier Discount (10%):</span>
                                        <span className="font-bold">-₺{discount.toLocaleString()}</span>
                                    </div>
                                )}
                                <div className="flex justify-between mt-2 pt-2 border-t border-gray-300">
                                    <span className="text-gray-800 font-bold">Total Cost:</span>
                                    <span className={`font-bold ${finalTotalCost > budget ? 'text-red-600' : 'text-purple-600'}`}>
                                        ₺{finalTotalCost.toLocaleString()}
                                    </span>
                                </div>
                                {finalTotalCost > budget && (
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
                                            <span>₺{h.results.financials.finalTotal.toLocaleString()}</span>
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

                {/* Right Column - Supplier List & MRP */}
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
                                        <th className="px-2 py-2">Lead</th>
                                        <th className="px-2 py-2">Rel</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {SUPPLIERS.map((s) => (
                                        <tr key={s.id} className="border-b hover:bg-gray-50">
                                            <td className="px-2 py-2 font-medium text-gray-900">{s.name}</td>
                                            <td className="px-2 py-2">₺{s.prices.boxes}</td>
                                            <td className="px-2 py-2">₺{s.prices.labels}</td>
                                            <td className="px-2 py-2">{s.leadTime}t</td>
                                            <td className="px-2 py-2">{(s.reliability * 100).toFixed(0)}%</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* MRP Calculation */}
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
                                    <p>= Fixed Need - Current Stock</p>
                                    <p>= {requirement} - {boxInventory}</p>
                                    <p className="font-bold text-amber-600 mt-1">= {Math.max(0, requirement - boxInventory)} units needed</p>

                                    <div className="my-3 border-t border-gray-200"></div>

                                    <p className="font-bold text-gray-700 mb-2">Label Requirement:</p>
                                    <p>= Fixed Need - Current Stock</p>
                                    <p>= {requirement} - {labelInventory}</p>
                                    <p className="font-bold text-blue-600 mt-1">= {Math.max(0, requirement - labelInventory)} units needed</p>
                                </div>

                                <div className="p-3 bg-yellow-50 border-l-4 border-yellow-400 rounded">
                                    <p className="text-xs text-yellow-800">
                                        <strong>📝 Note:</strong> You can order both materials in the same turn. Same supplier = 10% Discount!
                                    </p>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
