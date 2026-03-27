// Logistics Screen (VRP Mode) - UI Only
function LogisticsScreen({ gameState, onSubmitDecision, onBackToHome }) {
    const [vehicleCapacity, setVehicleCapacity] = useState(LOGISTICS_CONFIG.vehicleBaseCapacity);
    const [vehicleSpeed, setVehicleSpeed] = useState(70);
    const [selectedCustomers, setSelectedCustomers] = useState(LOGISTICS_CUSTOMERS.map(c => c.id));

    const totalDemand = LOGISTICS_CUSTOMERS
        .filter(c => selectedCustomers.includes(c.id))
        .reduce((sum, c) => sum + c.demand, 0);

    const capacityRatio = totalDemand / vehicleCapacity; // Actual ratio (can exceed 1)
    const capacityUtilization = Math.min(1, capacityRatio); // For bar width (max 100%)
    const exceedsCapacity = capacityRatio > 1;

    // Calculate total route distance
    const KM_PER_UNIT = 10; // 1 coordinate unit = 10 km
    const calculateDistance = (x1, y1, x2, y2) => {
        const dx = x2 - x1;
        const dy = y2 - y1;
        return Math.sqrt(dx * dx + dy * dy) * KM_PER_UNIT;
    };

    let totalRouteDistance = 0;
    if (selectedCustomers.length > 1) {
        for (let i = 0; i < selectedCustomers.length - 1; i++) {
            const customer1 = LOGISTICS_CUSTOMERS.find(c => c.id === selectedCustomers[i]);
            const customer2 = LOGISTICS_CUSTOMERS.find(c => c.id === selectedCustomers[i + 1]);
            if (customer1 && customer2) {
                totalRouteDistance += calculateDistance(
                    customer1.x, customer1.y,
                    customer2.x, customer2.y
                );
            }
        }
    }

    // Calculate transportation cost based on distance
    // Cost formula: Base cost + (Distance × Cost per km)
    const BASE_COST = 5000; // Base cost for starting the route
    const COST_PER_KM = 25; // Cost per kilometer
    const calculatedTransportCost = BASE_COST + (totalRouteDistance * COST_PER_KM);

    // Calculate theoretical minimum cost (optimal route - shortest possible distance)
    const estimatedMinimumCost = selectedCustomers.length > 1
        ? (BASE_COST + (totalRouteDistance * 0.7 * COST_PER_KM))
        : BASE_COST;

    // Use calculated cost for efficiency
    const playerCost = calculatedTransportCost;
    const efficiency = playerCost > 0 && selectedCustomers.length > 1
        ? Math.min(1, estimatedMinimumCost / playerCost)
        : null;

    const toggleCustomer = (id) => {
        setSelectedCustomers((prev) =>
            prev.includes(id) ? prev.filter(cId => cId !== id) : [...prev, id]
        );
    };

    return (
        <div className="min-h-screen bg-gray-50 p-6">
            {/* Header */}
            <div className="max-w-7xl mx-auto mb-6">
                <div className="bg-white rounded-xl card-shadow p-6 flex justify-between items-center">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-800">🚚 Logistics</h1>
                        <p className="text-gray-600 mt-1">
                            Create transportation plan with customer coordinates, fixed demands, and vehicle capacity.
                        </p>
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
                {/* Left Column – Customer List & Demands */}
                <div className="space-y-6">
                    <div className="bg-white rounded-xl card-shadow p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">
                            📍 Customer Coordinates and Fixed Demands
                        </h3>
                        <p className="text-xs text-gray-500 mb-3">
                            This customer list and demands are only used by the <strong>Logistics Module</strong>.
                        </p>
                        <div className="space-y-2">
                            {LOGISTICS_CUSTOMERS.map((customer) => (
                                <button
                                    key={customer.id}
                                    onClick={() => toggleCustomer(customer.id)}
                                    className={`w-full flex items-center justify-between px-3 py-2 rounded-lg border text-sm transition-all ${selectedCustomers.includes(customer.id)
                                        ? 'bg-blue-50 border-blue-300'
                                        : 'bg-white border-gray-200 hover:border-blue-200'
                                        }`}
                                >
                                    <div className="text-left">
                                        <p className="font-semibold text-gray-800">{customer.name}</p>
                                        <p className="text-[11px] text-gray-500">
                                            Demand: {customer.demand} units
                                        </p>
                                    </div>
                                    <div className="text-right text-[11px] text-gray-500">
                                        (x: {customer.x}, y: {customer.y})
                                    </div>
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="bg-white rounded-xl card-shadow p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">🚦 Transportation Speed</h3>
                        <label className="block text-gray-700 text-sm font-medium mb-2">
                            Vehicle Speed (km/h)
                        </label>
                        <input
                            type="range"
                            className="w-full"
                            min={LOGISTICS_CONFIG.vehicleSpeedRange[0]}
                            max={LOGISTICS_CONFIG.vehicleSpeedRange[1]}
                            value={vehicleSpeed}
                            onChange={(e) => setVehicleSpeed(Number(e.target.value))}
                        />
                        <div className="flex justify-between text-xs text-gray-500 mt-1">
                            <span>{LOGISTICS_CONFIG.vehicleSpeedRange[0]} km/s</span>
                            <span>{vehicleSpeed} km/s</span>
                            <span>{LOGISTICS_CONFIG.vehicleSpeedRange[1]} km/s</span>
                        </div>

                        <p className="text-xs text-gray-500 mt-4 italic">
                            Note: In this demo, speed is only shown as a decision parameter; full VRP calculation will be added in later stages.
                        </p>
                    </div>

                    <div className="bg-white rounded-xl card-shadow p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">🚛 Vehicle Capacity</h3>
                        <label className="block text-gray-700 text-sm font-medium mb-2">
                            Vehicle Capacity (units)
                        </label>
                        <input
                            type="number"
                            className="w-full border-2 border-gray-300 rounded-lg px-4 py-3 text-lg focus:border-purple-500 focus:outline-none"
                            value={vehicleCapacity}
                            min={LOGISTICS_CONFIG.vehicleCapacityRange[0]}
                            max={LOGISTICS_CONFIG.vehicleCapacityRange[1]}
                            onChange={(e) => setVehicleCapacity(Number(e.target.value) || LOGISTICS_CONFIG.vehicleCapacityRange[0])}
                        />
                        <p className="text-xs text-gray-500 mt-1">
                            Range: {LOGISTICS_CONFIG.vehicleCapacityRange[0]} – {LOGISTICS_CONFIG.vehicleCapacityRange[1]} units
                        </p>

                        <div className="mt-6">
                            <p className="text-sm text-gray-600 mb-2">Capacity Utilization</p>
                            <div className="w-full bg-gray-200 rounded-full h-4">
                                <div
                                    className={`h-4 rounded-full ${exceedsCapacity
                                        ? 'bg-red-500'
                                        : capacityUtilization < 0.8
                                            ? 'bg-yellow-400'
                                            : 'bg-green-500'
                                        }`}
                                    style={{ width: `${Math.min(100, capacityUtilization * 100)}%` }}
                                ></div>
                            </div>
                            <p className={`text-xs mt-1 font-medium ${exceedsCapacity ? 'text-red-600' : 'text-gray-500'
                                }`}>
                                Total demand / vehicle capacity = {totalDemand} / {vehicleCapacity}
                                {exceedsCapacity && (
                                    <span className="block text-red-600 font-bold mt-1">
                                        ⚠️ Capacity exceeded! ({((capacityRatio - 1) * 100).toFixed(1)}% over)
                                    </span>
                                )}
                            </p>
                        </div>
                    </div>
                </div>

                {/* Middle Column – Route Preview */}
                <div className="space-y-6">

                    <div className="bg-white rounded-xl card-shadow p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">🗺️ Route Preview - Turkey Map</h3>
                        <p className="text-xs text-gray-500 mb-3">
                            Click on customer markers on the map to select/deselect them. The route will be drawn automatically.
                        </p>

                        {/* Interactive Turkey Map */}
                        <div className="w-full">
                            <TurkeyMap
                                customers={LOGISTICS_CUSTOMERS}
                                selectedCustomers={selectedCustomers}
                                onCustomerClick={toggleCustomer}
                                routeOrder={selectedCustomers}
                                vehicleSpeed={vehicleSpeed}
                            />
                        </div>

                        {/* Route Summary List */}
                        {selectedCustomers.length > 0 && (
                            <div className="mt-4 pt-4 border-t border-gray-200">
                                <p className="text-xs font-semibold text-gray-700 mb-2">Route Sequence:</p>
                                <div className="space-y-1 max-h-32 overflow-y-auto">
                                    {selectedCustomers.map((id, index) => {
                                        const customer = LOGISTICS_CUSTOMERS.find(c => c.id === id);
                                        if (!customer) return null;
                                        return (
                                            <div
                                                key={id}
                                                className="flex items-center justify-between px-2 py-1 bg-gray-50 rounded text-xs"
                                            >
                                                <div className="flex items-center gap-2">
                                                    <span className="w-4 h-4 rounded-full bg-purple-500 text-white flex items-center justify-center text-[9px] font-bold">
                                                        {index + 1}
                                                    </span>
                                                    <span className="font-semibold text-gray-800">{customer.name}</span>
                                                </div>
                                                <span className="text-[10px] text-gray-500">
                                                    {customer.demand} units
                                                </span>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        )}
                    </div>
                    <div className="flex flex-col space-y-4">
                        <button
                            onClick={() => {
                                onSubmitDecision({
                                    totalRouteDistance,
                                    calculatedTransportCost,
                                    selectedCustomers,
                                    vehicleCapacity,
                                    vehicleSpeed
                                });
                            }}
                            className="w-full gradient-bg text-white font-bold text-xl px-8 py-4 rounded-xl hover:shadow-2xl transform hover:scale-105 transition-all duration-300"
                        >
                            Submit Logistics Plan
                        </button>
                    </div>
                </div>

                {/* Right Column – KPI & Route Preview */}
                <div className="space-y-6">
                    <div className="bg-white rounded-xl card-shadow p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">📊 Logistics Efficiency Indicator</h3>

                        <div className="mb-4">
                            <p className="text-sm text-gray-700 mb-1">KPI Definition:</p>
                            <p className="text-sm text-gray-600">
                                <strong>Efficiency</strong> ={' '}
                                <span className="font-mono">
                                    (Minimum Transportation Cost) / (Player Transportation Cost)
                                </span>
                            </p>
                        </div>

                        <div className="bg-gray-50 rounded-lg p-4 mb-4 border border-gray-200">
                            <p className="text-xs font-mono text-gray-700 mb-1">
                                Estimated Minimum Cost ≈ ${estimatedMinimumCost.toLocaleString('en-US')}
                            </p>
                            <p className="text-xs font-mono text-gray-700">
                                Player Transportation Cost = ${playerCost.toLocaleString('en-US')}
                            </p>
                            <p className="text-xs text-gray-500 mt-2 italic">
                                (Automatically calculated from route distance)
                            </p>
                        </div>

                        {efficiency !== null && selectedCustomers.length > 1 ? (
                            <div className="space-y-3">
                                <div className="flex justify-between items-center">
                                    <span className="text-sm text-gray-600">Logistics Efficiency Score:</span>
                                    <span className="text-2xl font-bold text-purple-600">
                                        {(efficiency * 100).toFixed(2)}%
                                    </span>
                                </div>
                                <div className="w-full bg-gray-200 rounded-full h-5">
                                    <div
                                        className={`h-5 rounded-full flex items-center justify-center text-xs text-white font-bold ${efficiency >= 0.9
                                            ? 'bg-green-500'
                                            : efficiency >= 0.7
                                                ? 'bg-yellow-500'
                                                : 'bg-red-500'
                                            }`}
                                        style={{ width: `${Math.min(100, efficiency * 100)}%` }}
                                    >
                                        {(efficiency * 100).toFixed(2)}%
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <p className="text-xs text-gray-400 mt-2">
                                Select at least 2 customers to calculate route and efficiency score.
                            </p>
                        )}

                        <div className="mt-4 p-4 bg-blue-50 rounded-lg border-l-4 border-blue-400">
                            <p className="text-xs text-blue-800">
                                Goal: Get player transportation cost as close as possible to theoretical minimum
                                (<strong>the closer the ratio is to 1, the better</strong>).
                            </p>
                        </div>
                    </div>

                    <div className="bg-white rounded-xl card-shadow p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">📦 Total Demand Summary</h3>
                        
                        <div className="p-4 bg-purple-50 rounded-lg border border-purple-200 mb-4">
                            <p className="text-xs text-purple-600 mb-1">Company Actual Sales (Units Sold):</p>
                            <p className="text-3xl font-bold text-purple-700">{gameState.salesData?.unitsSold || 0} units</p>
                            <p className="text-xs text-purple-500 mt-1 italic">Actual sales secured by the Sales team this turn</p>
                        </div>

                        <div className="p-4 bg-green-50 rounded-lg border border-green-200">
                            <p className="text-xs text-gray-600 mb-1">Total route demand for selected customers:</p>
                            <p className="text-2xl font-bold text-green-700">{totalDemand} units</p>
                            <p className="text-xs text-gray-500 mt-1 italic">Fixed demo demand used for VRP route calculation</p>
                        </div>
                    </div>

                    <div className="bg-white rounded-xl card-shadow p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">💰 Distance-Based Cost Calculation</h3>

                        <div className="mb-4">
                            <div className="flex justify-between items-center mb-2">
                                <span className="text-sm text-gray-600">Total Route Distance:</span>
                                <span className="text-lg font-bold text-blue-600">
                                    {totalRouteDistance.toFixed(1)} km
                                </span>
                            </div>

                            <div className="bg-gray-50 rounded-lg p-3 mb-3 border border-gray-200">
                                <p className="text-xs text-gray-600 mb-2">Cost Formula:</p>
                                <p className="text-xs font-mono text-gray-700 mb-1">
                                    Cost = Base Cost + (Distance × Cost/km)
                                </p>
                                <p className="text-xs font-mono text-gray-700">
                                    = ${BASE_COST.toLocaleString('en-US')} + ({totalRouteDistance.toFixed(1)} × ${COST_PER_KM})
                                </p>
                            </div>

                            <div className="p-4 bg-purple-50 rounded-lg border-2 border-purple-200">
                                <p className="text-xs text-gray-600 mb-1">Estimated Transportation Cost:</p>
                                <p className="text-2xl font-bold text-purple-700">
                                    ${calculatedTransportCost.toLocaleString('en-US')}
                                </p>
                            </div>
                        </div>

                        <div className="mt-4 pt-4 border-t border-gray-200">
                            <p className="text-xs text-gray-500 mb-2">Cost Breakdown:</p>
                            <div className="space-y-2 text-xs">
                                <div className="flex justify-between">
                                    <span className="text-gray-600">Base Cost:</span>
                                    <span className="font-semibold">${BASE_COST.toLocaleString('en-US')}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-gray-600">Distance Cost ({totalRouteDistance.toFixed(1)} km × ${COST_PER_KM}):</span>
                                    <span className="font-semibold">${(totalRouteDistance * COST_PER_KM).toLocaleString('en-US')}</span>
                                </div>
                                <div className="flex justify-between pt-2 border-t border-gray-200">
                                    <span className="text-gray-700 font-semibold">Total:</span>
                                    <span className="text-purple-700 font-bold">${calculatedTransportCost.toLocaleString('en-US')}</span>
                                </div>
                            </div>
                        </div>

                        <div className="mt-4 p-3 bg-yellow-50 rounded-lg border-l-4 border-yellow-400">
                            <p className="text-xs text-yellow-800">
                                <strong>Note:</strong> As route distance increases, transportation cost increases proportionally.
                                Optimize your route to minimize total distance and cost.
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}