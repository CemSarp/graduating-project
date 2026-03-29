// Logistics Screen (VRP Mode) - UI Only
function LogisticsScreen({ gameState, onSubmitDecision, onBackToHome }) {
    const [selectedCustomers, setSelectedCustomers] = useState([]);
    const [vehicleType, setVehicleType] = useState('small');
    const [vehicleSpeed, setVehicleSpeed] = useState(70);
    const [fleet, setFleet] = useState([]);
    const [editingTruckId, setEditingTruckId] = useState(null);

    const truckSpecs = LOGISTICS_CONFIG.truckTypes[vehicleType];
    const maxStops = truckSpecs.maxStops;
    const vehicleCapacity = truckSpecs.capacity;

    const activeCustomers = React.useMemo(() => {
        const activeMap = gameState.activeDemands || {};
        return LOGISTICS_CUSTOMERS.map(c => ({
            ...c,
            demand: activeMap[c.id] || 0
        }));
    }, [gameState.activeDemands]);

    const totalDemand = activeCustomers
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

    // Helper to calculate distance and cost for a specific configuration
    const getTruckStats = (type, route, speed) => {
        const specs = LOGISTICS_CONFIG.truckTypes[type];
        let distance = 0;
        if (route.length > 1) {
            for (let i = 0; i < route.length - 1; i++) {
                const c1 = activeCustomers.find(c => c.id === route[i]);
                const c2 = activeCustomers.find(c => c.id === route[i + 1]);
                if (c1 && c2) distance += calculateDistance(c1.x, c1.y, c2.x, c2.y);
            }
        }
        
        // Cost Formula: Base + (Dist * Rate * SpeedFactor)
        // SpeedFactor: 1% cost increase/decrease per km/h dev from 70km/h
        const speedFactor = 1 + (speed - 70) * 0.01;
        const cost = specs.baseCost + (distance * specs.costPerKm * speedFactor);
        
        return { distance, cost, speedFactor };
    };

    const currentStats = getTruckStats(vehicleType, selectedCustomers, vehicleSpeed);
    const calculatedTransportCost = currentStats.cost;
    const totalRouteDistance = currentStats.distance;

    // Total Fleet Summaries
    const totalFleetCost = fleet.reduce((sum, t) => sum + t.cost, 0);
    const totalUnitsDelivered = fleet.reduce((sum, t) => sum + t.delivered, 0);
    const totalDemandTarget = gameState.systemRequirement || 2000;

    // Estimated efficiency based on total fleet
    const theoreticalMinCost = (totalUnitsDelivered / 2000) * 15000; // Simplified min-base
    const efficiency = totalFleetCost > 0 ? Math.min(1, theoreticalMinCost / totalFleetCost) : null;

    // Cities already locked into a deployed truck (excluding the truck being edited)
    const assignedCustomers = React.useMemo(() => {
        const ids = new Set();
        fleet.forEach(t => {
            if (t.id !== editingTruckId) {
                t.route.forEach(id => ids.add(id));
            }
        });
        return ids;
    }, [fleet, editingTruckId]);

    const toggleCustomer = (id) => {
        setSelectedCustomers((prev) => {
            if (prev.includes(id)) {
                return prev.filter(cId => cId !== id);
            } else {
                const customerData = activeCustomers.find(c => c.id === id);
                if (!customerData || customerData.demand === 0) {
                    alert('You cannot route to a city that has no demand this turn.');
                    return prev;
                }

                if (assignedCustomers.has(id)) {
                    alert('This city is already assigned to another truck in your fleet.');
                    return prev;
                }

                if (totalDemand + customerData.demand > vehicleCapacity) {
                    alert(`The ${truckSpecs.name} is full! Capacity limit is ${vehicleCapacity} units.`);
                    return prev;
                }

                if (prev.length >= maxStops) {
                    alert(`A ${truckSpecs.name} can only have up to ${maxStops} stops.`);
                    return prev;
                }
                return [...prev, id];
            }
        });
    };

    const handleSaveToFleet = () => {
        if (selectedCustomers.length === 0) return;
        
        const stats = getTruckStats(vehicleType, selectedCustomers, vehicleSpeed);
        const newTruck = { 
            id: editingTruckId || Date.now(), 
            type: vehicleType, 
            speed: vehicleSpeed,
            route: [...selectedCustomers],
            cost: stats.cost,
            distance: stats.distance,
            delivered: totalDemand
        };

        if (editingTruckId) {
            setFleet(prev => prev.map(t => t.id === editingTruckId ? newTruck : t));
            setEditingTruckId(null);
        } else {
            setFleet(prev => [...prev, newTruck]);
        }
        setSelectedCustomers([]);
    };

    const handleEditFleet = (truck) => {
        setVehicleType(truck.type);
        setSelectedCustomers([...truck.route]);
        setEditingTruckId(truck.id);
    };

    const handleRemoveFromFleet = (id) => {
        setFleet(prev => prev.filter(t => t.id !== id));
        if (editingTruckId === id) {
            setEditingTruckId(null);
            setSelectedCustomers([]);
        }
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
                <div className="space-y-6 lg:col-span-1">
                    <div className="bg-white rounded-xl card-shadow p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">
                            🚛 Vehicle & Fleet Builder
                        </h3>

                        <div className="mb-4">
                            <label className="block text-sm font-medium text-gray-700 mb-2">Select Vehicle Type</label>
                            <div className="flex gap-4">
                                <button
                                    onClick={() => { setVehicleType('small'); setSelectedCustomers([]); }}
                                    className={`flex-1 py-3 px-4 rounded-lg border-2 flex flex-col items-center justify-center transition-all ${vehicleType === 'small' ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-gray-200 hover:border-blue-200'
                                        }`}
                                >
                                    <span className="text-2xl mb-1">🚚</span>
                                    <span className="font-bold text-sm">Small Truck</span>
                                    <span className="text-[10px] text-gray-500 mt-1">Max 4 stops</span>
                                </button>
                                <button
                                    onClick={() => { setVehicleType('big'); setSelectedCustomers([]); }}
                                    className={`flex-1 py-3 px-4 rounded-lg border-2 flex flex-col items-center justify-center transition-all ${vehicleType === 'big' ? 'border-purple-500 bg-purple-50 text-purple-700' : 'border-gray-200 hover:border-purple-200'
                                        }`}
                                >
                                    <span className="text-3xl mb-1">🚛</span>
                                    <span className="font-bold text-sm">Big Truck</span>
                                    <span className="text-[10px] text-gray-500 mt-1">Max 8 stops</span>
                                </button>
                            </div>
                        </div>

                        <div className="mb-6">
                            <div className="flex justify-between text-xs text-gray-600 mb-2">
                                <span>Current Route Stops:</span>
                                <span className={selectedCustomers.length === maxStops ? 'text-red-500 font-bold' : ''}>
                                    {selectedCustomers.length} / {maxStops}
                                </span>
                            </div>
                            <div className="w-full bg-gray-200 rounded-full h-2">
                                <div
                                    className={`h-2 rounded-full ${selectedCustomers.length === maxStops ? 'bg-red-500' : 'bg-blue-500'}`}
                                    style={{ width: `${(selectedCustomers.length / maxStops) * 100}%` }}
                                ></div>
                            </div>
                        </div>

                        <div className="flex flex-col gap-2">
                            <button
                                onClick={handleSaveToFleet}
                                disabled={selectedCustomers.length === 0}
                                className={`w-full py-3 rounded-lg font-bold transition-all ${selectedCustomers.length > 0
                                        ? (editingTruckId ? 'bg-blue-500 hover:bg-blue-600 text-white shadow-md' : 'bg-green-500 hover:bg-green-600 text-white shadow-md')
                                        : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                                    }`}
                            >
                                {editingTruckId ? '💾 Update Deployed Truck' : '+ Add to Fleet'}
                            </button>
                            {editingTruckId && (
                                <button
                                    onClick={() => { setEditingTruckId(null); setSelectedCustomers([]); }}
                                    className="w-full py-2 rounded-lg font-bold text-gray-600 bg-gray-100 hover:bg-gray-200 transition-all border border-gray-200"
                                >
                                    Cancel Edit
                                </button>
                            )}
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
                            min="40"
                            max="100"
                            value={vehicleSpeed}
                            onChange={(e) => setVehicleSpeed(Number(e.target.value))}
                        />
                        <div className="flex justify-between text-xs text-gray-500 mt-1">
                            <span>40 km/h</span>
                            <span className="font-bold text-blue-600">{vehicleSpeed} km/h</span>
                            <span>100 km/h</span>
                        </div>
                    </div>

                    <div className="bg-white rounded-xl card-shadow p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">📋 Deployed Fleet ({fleet.length})</h3>
                        {fleet.length === 0 ? (
                            <p className="text-sm text-gray-500 text-center py-4 border-2 border-dashed border-gray-200 rounded-lg">
                                No vehicles deployed yet. Select stops on the map to build routes and add them here.
                            </p>
                        ) : (
                            <div className="space-y-3 max-h-[300px] overflow-y-auto pr-2">
                                {fleet.map((truck, idx) => (
                                    <div key={truck.id} className={`p-3 rounded-lg border ${truck.type === 'big' ? 'bg-purple-50 border-purple-200' : 'bg-blue-50 border-blue-200'}`}>
                                        <div className="flex justify-between items-start mb-2">
                                            <div>
                                                <span className="font-bold text-sm text-gray-800">
                                                    {truck.type === 'big' ? '🚛 Big Truck' : '🚚 Small Truck'} #{idx + 1}
                                                </span>
                                                <p className="text-[10px] text-gray-500 mt-1">
                                                    {truck.route.length} stops • {Math.round(truck.delivered)} units • ₺{Math.round(truck.cost).toLocaleString()}
                                                </p>
                                            </div>
                                            <div className="flex gap-3">
                                                <button
                                                    onClick={() => handleEditFleet(truck)}
                                                    className="text-blue-500 hover:text-blue-700 text-xs font-bold"
                                                >
                                                    ✎ Edit
                                                </button>
                                                <button
                                                    onClick={() => handleRemoveFromFleet(truck.id)}
                                                    className="text-red-500 hover:text-red-700 text-xs font-bold"
                                                >
                                                    ✕ Remove
                                                </button>
                                            </div>
                                        </div>
                                        <div className="flex flex-wrap gap-1">
                                            {truck.route.map(rId => {
                                                const cust = activeCustomers.find(c => c.id === rId);
                                                return <span key={rId} className="px-2 py-1 bg-white rounded text-[10px] border border-gray-200 shadow-sm">{cust?.name}</span>
                                            })}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                        <p className="text-xs text-gray-500 mt-4 italic">
                            Formula: Cost = Base + (Dist × Rate × (1 + (Speed-70)/100))
                        </p>
                    </div>
                </div>

                {/* Right Column (2/3 width) – Route Preview Map & Stats */}
                <div className="space-y-6 lg:col-span-2">

                    {/* Main Map Content occupies full 2/3 width */}
                    <div className="bg-white rounded-xl card-shadow p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">🗺️ Route Preview - Turkey Map</h3>
                        <p className="text-xs text-gray-500 mb-3">
                            Click on customer markers on the map to select/deselect them. The route will be drawn automatically.
                        </p>

                        {/* Interactive Turkey Map */}
                        <div className="w-full">
                            <TurkeyMap
                                customers={activeCustomers}
                                selectedCustomers={selectedCustomers}
                                onCustomerClick={toggleCustomer}
                                routeOrder={selectedCustomers}
                                vehicleSpeed={vehicleSpeed}
                                assignedCustomers={assignedCustomers}
                            />
                        </div>

                        {/* Route Summary List */}
                        {selectedCustomers.length > 0 && (
                            <div className="mt-4 pt-4 border-t border-gray-200">
                                <p className="text-xs font-semibold text-gray-700 mb-2">Route Sequence:</p>
                                <div className="space-y-1 max-h-32 overflow-y-auto">
                                    {selectedCustomers.map((id, index) => {
                                        const customer = activeCustomers.find(c => c.id === id);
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

                    {/* Lower Section (Efficiency + Stats) grouped in 2 columns natively below the wide map */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Middle Section (Current Stats) */}
                        <div className="space-y-6">
                            <div className="bg-white rounded-xl card-shadow p-6">
                                <h3 className="text-lg font-bold text-gray-800 mb-4">📦 Current Truck Payload</h3>
                                <div className="mt-2">
                                    <div className="flex justify-between text-xs font-semibold text-gray-600 mb-2">
                                        <span>Payload Utilization</span>
                                        <span>{((totalDemand / vehicleCapacity) * 100).toFixed(1)}%</span>
                                    </div>
                                    <div className="w-full bg-gray-100 rounded-full h-4 overflow-hidden border border-gray-200">
                                        <div
                                            className={`h-4 rounded-full transition-all duration-500 ${
                                                (totalDemand / vehicleCapacity) > 0.9 ? 'bg-orange-500' : 'bg-blue-500'
                                            }`}
                                            style={{ width: `${Math.min(100, (totalDemand / vehicleCapacity) * 100)}%` }}
                                        ></div>
                                    </div>
                                    <p className="text-[10px] text-gray-500 mt-2 text-center italic">
                                        {totalDemand.toLocaleString()} / {vehicleCapacity.toLocaleString()} units target
                                    </p>
                                </div>
                            </div>

                            <div className="bg-white rounded-xl card-shadow p-6">
                                <h3 className="text-lg font-bold text-gray-800 mb-4">💰 Current Truck Cost</h3>
                                <div className="flex justify-between items-end mb-4">
                                    <div>
                                        <p className="text-xs text-gray-500 mb-1">Estimated Cost</p>
                                        <p className="text-2xl font-bold text-blue-600">₺{Math.round(calculatedTransportCost).toLocaleString()}</p>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-xs text-gray-500 mb-1">Distance</p>
                                        <p className="text-sm font-semibold text-gray-700">{totalRouteDistance.toFixed(1)} km</p>
                                    </div>
                                </div>
                                <div className="space-y-2 text-[11px] text-gray-600 bg-gray-50 p-3 rounded-lg border border-gray-100">
                                    <div className="flex justify-between">
                                        <span>Base Deployment:</span>
                                        <span>₺{truckSpecs.baseCost.toLocaleString()}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span>Distance:</span>
                                        <span>₺{(totalRouteDistance * truckSpecs.costPerKm).toFixed(0)}</span>
                                    </div>
                                    <div className="flex justify-between border-t border-gray-200 pt-1 mt-1 font-semibold">
                                        <span>Speed Adjustment:</span>
                                        <span className={vehicleSpeed > 70 ? 'text-red-500' : 'text-green-600'}>
                                            {(currentStats.speedFactor * 100 - 100).toFixed(1)}%
                                        </span>
                                    </div>
                                </div>
                            </div>
                            
                            <button
                                onClick={() => {
                                    if (fleet.length === 0) {
                                        const confirmed = window.confirm(
                                            'You have not deployed any trucks. All demand will be unmet and a penalty will apply. Submit anyway?'
                                        );
                                        if (!confirmed) return;
                                    }
                                    onSubmitDecision({
                                        fleet,
                                        transportCost: totalFleetCost,
                                        totalDelivered: totalUnitsDelivered,
                                        totalDemandTarget: totalDemandTarget,
                                        efficiency: efficiency
                                    });
                                }}
                                className="w-full gradient-bg text-white font-bold text-xl px-4 py-4 rounded-xl hover:shadow-2xl transform hover:scale-105 transition-all duration-300 shadow-lg mt-2"
                            >
                                Submit Logistics Plan
                            </button>
                        </div>

                        {/* Right Section (Total Summary + Formulas) */}
                        {/* Total Fleet Summary Module (Right Side) */}
                        <div className="space-y-6">
                            <div className="bg-white rounded-xl card-shadow p-6">
                                <h3 className="text-lg font-bold text-gray-800 mb-4">📈 Total Fleet Summary</h3>

                                <div className="grid grid-cols-2 gap-4 mb-4">
                                    <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                                        <p className="text-[10px] text-blue-600 mb-1 uppercase tracking-wider font-bold">Total Delivered</p>
                                        <p className="text-2xl font-bold text-blue-700">{totalUnitsDelivered.toLocaleString()} units</p>
                                        <p className="text-[9px] text-blue-500 mt-1 italic">{(totalUnitsDelivered / totalDemandTarget * 100).toFixed(1)}% of forecast demand met</p>
                                    </div>
                                    <div className="p-4 bg-green-50 rounded-lg border border-green-200">
                                        <p className="text-[10px] text-green-600 mb-1 uppercase tracking-wider font-bold">Total Logistics Cost</p>
                                        <p className="text-2xl font-bold text-green-700">₺{totalFleetCost.toLocaleString()}</p>
                                        <p className="text-[9px] text-green-500 mt-1 italic">Across {fleet.length} active trucks</p>
                                    </div>
                                </div>

                                {totalUnitsDelivered < totalDemandTarget && (
                                    <div className="p-3 bg-red-50 rounded-lg border border-red-200 flex items-center gap-3">
                                        <span className="text-lg">⚠️</span>
                                        <div>
                                            <p className="text-[11px] font-bold text-red-700">Warning: Unmet Demand</p>
                                            <p className="text-[10px] text-red-600">You are missing {(totalDemandTarget - totalUnitsDelivered).toLocaleString()} units. Punishment: ₺{((totalDemandTarget - totalUnitsDelivered) * 10).toLocaleString()} loss penalty.</p>
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div className="bg-white rounded-xl card-shadow p-6">
                                <h3 className="text-lg font-bold text-gray-800 mb-4">📜 Formulas & Logistics Rules</h3>
                                <div className="space-y-3">
                                    <div className="p-3 bg-gray-50 rounded-lg border border-gray-200">
                                        <p className="text-[11px] font-bold text-gray-700 mb-1">Vehicle Specifications:</p>
                                        <ul className="text-[10px] text-gray-600 space-y-1 ml-4 list-disc">
                                            <li><strong>Small:</strong> 500 cap, max 4 stops, ₺1,000 base + ₺2.5/km</li>
                                            <li><strong>Big:</strong> 1100 cap, max 8 stops, ₺2,500 base + ₺5.0/km</li>
                                        </ul>
                                    </div>
                                    <div className="p-3 bg-gray-50 rounded-lg border border-gray-200">
                                        <p className="text-[11px] font-bold text-gray-700 mb-1">Speed-Cost Formula:</p>
                                        <p className="text-[10px] text-gray-600 ml-4">
                                            <code>CostFactor = 1 + (Speed - 70) / 100</code><br/>
                                            <span className="italic text-gray-500">Every 1 km/h above 70 km/h baseline increases distance cost by 1%.</span>
                                        </p>
                                    </div>
                                    <div className="p-3 bg-red-50 rounded-lg border border-red-100">
                                        <p className="text-[11px] font-bold text-red-700 mb-1">Lost Sales Punishment:</p>
                                        <p className="text-[10px] text-red-600 ml-4">
                                            <code>Penalty = Unmet Demand × ₺10</code>
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}