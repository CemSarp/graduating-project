// Logistics Screen (VRP Mode) - Owned Fleet + Strategic Purchase
function LogisticsScreen({ gameState, onSubmitDecision, onBackToHome }) {
    // ── Depot (company base) ──
    const depot = LOGISTICS_CONFIG.depot;
    const maxRouteHours = LOGISTICS_CONFIG.maxRouteHours || 40;

    // ── Owned fleet (persisted across turns via gameState.logistics.ownedFleet) ──
    const defaultOwnedFleet = [
        { id: 'default-big-1',   type: 'big',   label: 'Big Truck #1' },
        { id: 'default-small-1', type: 'small', label: 'Small Truck #1' }
    ];
    const [ownedFleet, setOwnedFleet] = React.useState(
        (gameState.logistics && gameState.logistics.ownedFleet) || defaultOwnedFleet
    );

    // ── Deployment state ──
    const [selectedTruckId, setSelectedTruckId] = React.useState(null);
    const [selectedCustomers, setSelectedCustomers] = React.useState([]);
    const [vehicleSpeed, setVehicleSpeed] = React.useState(70);
    const [deployedFleet, setDeployedFleet] = React.useState([]);
    const [editingDeployId, setEditingDeployId] = React.useState(null);
    const [isAutoSuggested, setIsAutoSuggested] = React.useState(false); // true when route is C-W generated

    // ── Strategic purchase state ──
    const [purchasedThisTurn, setPurchasedThisTurn] = React.useState([]);
    const [truckPurchaseCost, setTruckPurchaseCost] = React.useState(0);

    const truckTypes = LOGISTICS_CONFIG.truckTypes;

    // Currently selected owned truck's specs
    const selectedOwned = ownedFleet.find(t => t.id === selectedTruckId);
    const selectedSpecs = selectedOwned ? truckTypes[selectedOwned.type] : null;
    const maxStops = selectedSpecs ? selectedSpecs.maxStops : 0;
    const vehicleCapacity = selectedSpecs ? selectedSpecs.capacity : 0;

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
    const currentDemandToDistribute = activeCustomers.reduce((sum, c) => sum + c.demand, 0);
    const futureSalesForecast = gameState.nextDemandForecast || gameState.currentDemandForecast || gameState.systemRequirement || 0;

    // ── Clarke-Wright Savings Algorithm ──
    // Builds the best single route for a given truck type respecting capacity,
    // max stops, and the 40-hour time limit, using the C-W savings heuristic.
    const computeClarkWright = (truckType, eligibleCustomers, alreadyAssigned, speed) => {
        const specs = truckTypes[truckType];
        const capacity = specs.capacity;
        const stops   = specs.maxStops;

        const dist = (p1, p2) =>
            Math.sqrt((p2.x - p1.x) ** 2 + (p2.y - p1.y) ** 2) * KM_PER_UNIT;

        // Customers available for this truck
        const pool = eligibleCustomers.filter(c => c.demand > 0 && !alreadyAssigned.has(c.id));
        if (pool.length === 0) return [];

        // Route distance helper (includes depot legs)
        const routeDist = (ids) => {
            if (!ids.length) return 0;
            const map = new Map(pool.map(c => [c.id, c]));
            let d = 0;
            const first = map.get(ids[0]);
            const last  = map.get(ids[ids.length - 1]);
            if (first) d += dist(depot, first);
            for (let k = 0; k < ids.length - 1; k++) {
                const c1 = map.get(ids[k]);
                const c2 = map.get(ids[k + 1]);
                if (c1 && c2) d += dist(c1, c2);
            }
            if (last) d += dist(last, depot);
            return d;
        };

        // Step 1: each customer starts as its own single-stop route
        // Route: { stops: [id, ...], demand: number }
        let routes = pool.map(c => ({ stops: [c.id], demand: c.demand }));

        // Step 2: compute all pairwise savings  S(i,j) = d(depot,i)+d(depot,j)-d(i,j)
        const savings = [];
        for (let i = 0; i < pool.length; i++) {
            for (let j = i + 1; j < pool.length; j++) {
                const ci = pool[i], cj = pool[j];
                savings.push({
                    a: ci.id,
                    b: cj.id,
                    saving: dist(depot, ci) + dist(depot, cj) - dist(ci, cj)
                });
            }
        }
        savings.sort((x, y) => y.saving - x.saving);

        // Step 3: greedily merge routes
        // We merge route-ending-in-A with route-starting-with-B (or vice-versa)
        const tryMerge = (tail, head) => {
            const ri = routes.find(r => r.stops[r.stops.length - 1] === tail);
            const rj = routes.find(r => r.stops[0] === head);
            if (!ri || !rj || ri === rj) return false;

            const merged = {
                stops: [...ri.stops, ...rj.stops],
                demand: ri.demand + rj.demand
            };
            if (merged.demand > capacity) return false;
            if (merged.stops.length > stops) return false;
            if (speed > 0 && routeDist(merged.stops) / speed > maxRouteHours) return false;

            routes = routes.filter(r => r !== ri && r !== rj);
            routes.push(merged);
            return true;
        };

        for (const { a, b } of savings) {
            if (!tryMerge(a, b)) tryMerge(b, a);
        }

        // Step 4: pick the merged route covering the most demand within constraints
        const valid = routes.filter(r =>
            r.demand <= capacity &&
            r.stops.length <= stops &&
            (speed === 0 || routeDist(r.stops) / speed <= maxRouteHours)
        );
        if (!valid.length) {
            // Fall back: return single highest-demand customer that fits
            const top = pool
                .filter(c => !alreadyAssigned.has(c.id) && c.demand <= capacity)
                .sort((a, b) => b.demand - a.demand);
            return top.length ? [top[0].id] : [];
        }
        valid.sort((a, b) => b.demand - a.demand);
        return valid[0].stops;
    };

    // ── Calculate total route distance ──
    const KM_PER_UNIT = 10;
    const calculateDistance = (x1, y1, x2, y2) => {
        const dx = x2 - x1;
        const dy = y2 - y1;
        return Math.sqrt(dx * dx + dy * dy) * KM_PER_UNIT;
    };

    const getTruckStats = (type, route, speed) => {
        const specs = truckTypes[type];
        let distance = 0;

        if (route.length > 0 && depot) {
            // Depot → first stop
            const firstStop = activeCustomers.find(c => c.id === route[0]);
            if (firstStop) distance += calculateDistance(depot.x, depot.y, firstStop.x, firstStop.y);

            // Stop-to-stop legs
            for (let i = 0; i < route.length - 1; i++) {
                const c1 = activeCustomers.find(c => c.id === route[i]);
                const c2 = activeCustomers.find(c => c.id === route[i + 1]);
                if (c1 && c2) distance += calculateDistance(c1.x, c1.y, c2.x, c2.y);
            }

            // Last stop → depot
            const lastStop = activeCustomers.find(c => c.id === route[route.length - 1]);
            if (lastStop) distance += calculateDistance(lastStop.x, lastStop.y, depot.x, depot.y);
        } else if (route.length > 1) {
            for (let i = 0; i < route.length - 1; i++) {
                const c1 = activeCustomers.find(c => c.id === route[i]);
                const c2 = activeCustomers.find(c => c.id === route[i + 1]);
                if (c1 && c2) distance += calculateDistance(c1.x, c1.y, c2.x, c2.y);
            }
        }

        const speedFactor = 1 + (speed - 70) * 0.01;
        const cost = specs.baseCost + (distance * specs.costPerKm * speedFactor);
        const routeHours = speed > 0 ? distance / speed : 0;
        return { distance, cost, speedFactor, routeHours };
    };

    const currentStats = selectedOwned
        ? getTruckStats(selectedOwned.type, selectedCustomers, vehicleSpeed)
        : { distance: 0, cost: 0, speedFactor: 1 };

    // Fleet summary
    const totalFleetCost = deployedFleet.reduce((sum, t) => sum + t.cost, 0);
    const totalUnitsDelivered = deployedFleet.reduce((sum, t) => sum + t.delivered, 0);
    const totalDemandTarget = currentDemandToDistribute || gameState.currentDemandForecast || gameState.systemRequirement || 1800;

    const theoreticalMinCost = (totalUnitsDelivered / 2000) * 15000;
    const efficiency = totalFleetCost > 0 ? Math.min(1, theoreticalMinCost / totalFleetCost) : null;

    // Cities locked in other deployed trucks (not the one being edited)
    const assignedCustomers = React.useMemo(() => {
        const ids = new Set();
        deployedFleet.forEach(t => {
            if (t.deployId !== editingDeployId) {
                t.route.forEach(id => ids.add(id));
            }
        });
        return ids;
    }, [deployedFleet, editingDeployId]);

    // Which owned truck IDs are already in a deployed (non-editing) slot
    const deployedOwnedIds = React.useMemo(() => {
        return new Set(
            deployedFleet
                .filter(t => t.deployId !== editingDeployId)
                .map(t => t.ownedId)
        );
    }, [deployedFleet, editingDeployId]);

    const toggleCustomer = (id) => {
        if (!selectedOwned) {
            alert('Please select a truck from your garage first.');
            return;
        }
        setIsAutoSuggested(false); // user is manually modifying the route
        setSelectedCustomers(prev => {
            if (prev.includes(id)) {
                return prev.filter(cId => cId !== id);
            }
            const customerData = activeCustomers.find(c => c.id === id);
            if (!customerData || customerData.demand === 0) {
                alert('You cannot route to a city with no demand this round.');
                return prev;
            }
            if (assignedCustomers.has(id)) {
                alert('This city is already assigned to another truck in your fleet.');
                return prev;
            }
            if (totalDemand + customerData.demand > vehicleCapacity) {
                alert(`The ${selectedSpecs.name} is full! Capacity limit is ${vehicleCapacity} units.`);
                return prev;
            }
            if (prev.length >= maxStops) {
                alert(`A ${selectedSpecs.name} can only have up to ${maxStops} stops.`);
                return prev;
            }
            // ── 40-hour route time check (with the new stop added) ──
            const testRoute = [...prev, id];
            const testStats = getTruckStats(selectedOwned.type, testRoute, vehicleSpeed);
            if (testStats.routeHours > maxRouteHours) {
                alert(`Adding ${customerData.name} would exceed the ${maxRouteHours}-hour route limit (estimated ${testStats.routeHours.toFixed(1)}h including return to depot). Try a lower speed or fewer stops.`);
                return prev;
            }
            return [...prev, id];
        });
    };

    const handleSelectOwnedTruck = (truck) => {
        // Toggle off if already selected
        if (selectedTruckId === truck.id) {
            setSelectedTruckId(null);
            setSelectedCustomers([]);
            setEditingDeployId(null);
            setIsAutoSuggested(false);
            return;
        }
        // If there's an existing deployed route for this truck, load it for editing
        const existing = deployedFleet.find(d => d.ownedId === truck.id);
        if (existing) {
            setSelectedTruckId(truck.id);
            setSelectedCustomers([...existing.route]);
            setEditingDeployId(existing.deployId);
            setVehicleSpeed(existing.speed);
            setIsAutoSuggested(false);
        } else {
            // ── Run Clarke-Wright to auto-suggest a route for this truck ──
            const suggested = computeClarkWright(truck.type, activeCustomers, assignedCustomers, vehicleSpeed);
            setSelectedTruckId(truck.id);
            setSelectedCustomers(suggested);
            setEditingDeployId(null);
            setIsAutoSuggested(suggested.length > 0);
        }
    };

    const handleSaveToFleet = () => {
        if (!selectedOwned || selectedCustomers.length === 0) return;
        const stats = getTruckStats(selectedOwned.type, selectedCustomers, vehicleSpeed);
        const newEntry = {
            deployId: editingDeployId || Date.now(),
            ownedId: selectedOwned.id,
            type: selectedOwned.type,
            label: selectedOwned.label,
            speed: vehicleSpeed,
            route: [...selectedCustomers],
            cost: stats.cost,
            distance: stats.distance,
            delivered: totalDemand
        };
        if (editingDeployId) {
            setDeployedFleet(prev => prev.map(t => t.deployId === editingDeployId ? newEntry : t));
        } else {
            setDeployedFleet(prev => [...prev, newEntry]);
        }
        setSelectedTruckId(null);
        setSelectedCustomers([]);
        setEditingDeployId(null);
    };

    const handleEditDeployed = (deployed) => {
        setSelectedTruckId(deployed.ownedId);
        setSelectedCustomers([...deployed.route]);
        setEditingDeployId(deployed.deployId);
        setVehicleSpeed(deployed.speed);
    };

    const handleRemoveDeployed = (deployId) => {
        setDeployedFleet(prev => prev.filter(t => t.deployId !== deployId));
        if (editingDeployId === deployId) {
            setEditingDeployId(null);
            setSelectedTruckId(null);
            setSelectedCustomers([]);
        }
    };

    // ── Strategic Purchase ──
    const handleBuyTruck = (type) => {
        const specs = truckTypes[type];
        const cost = specs.purchaseCost || 0;
        const newTruck = {
            id: `bought-${type}-${Date.now()}`,
            type,
            label: `${specs.name} #${ownedFleet.filter(t => t.type === type).length + purchasedThisTurn.filter(t => t.type === type).length + 1}`
        };
        setPurchasedThisTurn(prev => [...prev, newTruck]);
        setTruckPurchaseCost(prev => prev + cost);
    };

    const handleCancelPurchase = (truckId) => {
        const truck = purchasedThisTurn.find(t => t.id === truckId);
        if (!truck) return;
        const cost = truckTypes[truck.type].purchaseCost || 0;
        setPurchasedThisTurn(prev => prev.filter(t => t.id !== truckId));
        setTruckPurchaseCost(prev => Math.max(0, prev - cost));
    };

    const handleSubmit = () => {
        if (deployedFleet.length === 0) {
            const confirmed = window.confirm(
                'You have not deployed any trucks. All demand will be unmet and a penalty will apply. Submit anyway?'
            );
            if (!confirmed) return;
        }
        // Merge newly purchased trucks into ownedFleet for next rounds
        const newOwnedFleet = [...ownedFleet, ...purchasedThisTurn];
        onSubmitDecision({
            fleet: deployedFleet,
            transportCost: totalFleetCost,
            totalDelivered: totalUnitsDelivered,
            totalDemandTarget,
            efficiency,
            truckPurchaseCost,
            newOwnedFleet
        });
    };

    // Combined fleet for garage display: owned + just purchased
    const garageFleet = [...ownedFleet, ...purchasedThisTurn];

    return (
        <div className="min-h-screen bg-gray-50 p-6">
            {/* Header */}
            <ModuleHeader
                title="🚚 Logistics"
                subtitle={`Deploy your fleet to cover customer demand. You own ${garageFleet.length} truck${garageFleet.length !== 1 ? 's' : ''}.`}
                onBack={onBackToHome}
            />

            <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left Column */}
                <div className="space-y-6 lg:col-span-1">
                    <div className="bg-white rounded-xl card-shadow p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">📦 Demand Timing</h3>
                        <div className="grid grid-cols-2 gap-3">
                            <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                                <p className="text-xs text-blue-700 font-bold mb-1">Distribute Now</p>
                                <p className="text-2xl font-bold text-blue-700">{currentDemandToDistribute.toLocaleString()}</p>
                                <p className="text-[10px] text-blue-600">current round units</p>
                            </div>
                            <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg">
                                <p className="text-xs text-amber-700 font-bold mb-1">Future Forecast</p>
                                <p className="text-2xl font-bold text-amber-700">{futureSalesForecast.toLocaleString()}</p>
                                <p className="text-[10px] text-amber-600">for fleet planning</p>
                            </div>
                        </div>
                        <p className="text-xs text-gray-500 mt-3">
                            Purchased trucks are permanent and can help future rounds, but they do not change this round's demand.
                        </p>
                    </div>

                    <RoleInfoPanel role="Logistics" title="How Logistics Works">
                        <p>
                            Logistics distributes only the current round's active demand from finished-goods stock. Future Sales forecasts are shown only to help you decide whether to expand the truck fleet.
                        </p>
                        <p className="mt-2">
                            New Production goals are future plans, so Logistics cannot count that planned output as sellable stock this round.
                        </p>
                    </RoleInfoPanel>

                    {/* ── Vehicle & Fleet Builder ── */}
                    <div className="bg-white rounded-xl card-shadow p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-1">🚛 Vehicle &amp; Fleet Builder</h3>
                        <p className="text-xs text-gray-500 mb-4">Select a truck from your garage, then click cities on the map to build its route.</p>

                        {/* Garage truck list */}
                        <div className="space-y-2 mb-4">
                            {garageFleet.map(truck => {
                                const specs = truckTypes[truck.type];
                                const isSelected = selectedTruckId === truck.id;
                                const isDeployed = deployedOwnedIds.has(truck.id);
                                const isBought = purchasedThisTurn.some(t => t.id === truck.id);
                                return (
                                    <button
                                        key={truck.id}
                                        onClick={() => handleSelectOwnedTruck(truck)}
                                        className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg border-2 text-left transition-all
                                            ${isSelected
                                                ? (truck.type === 'big' ? 'border-purple-500 bg-purple-50' : 'border-blue-500 bg-blue-50')
                                                : isDeployed
                                                    ? 'border-green-300 bg-green-50'
                                                    : 'border-gray-200 hover:border-gray-300 bg-white'
                                            }`}
                                    >
                                        <span className="text-2xl">{specs.icon}</span>
                                        <div className="flex-1">
                                            <p className="font-bold text-sm text-gray-800">{truck.label}</p>
                                            <p className="text-[10px] text-gray-500">{specs.capacity} cap · max {specs.maxStops} stops</p>
                                        </div>
                                        <div className="flex flex-col items-end gap-1">
                                            {isDeployed && !isSelected && (
                                                <span className="text-[9px] font-bold text-green-600 bg-green-100 px-2 py-0.5 rounded-full">DEPLOYED</span>
                                            )}
                                            {isSelected && (
                                                <span className="text-[9px] font-bold text-blue-600 bg-blue-100 px-2 py-0.5 rounded-full">CONFIGURING</span>
                                            )}
                                            {isBought && !isSelected && !isDeployed && (
                                                <span className="text-[9px] font-bold text-orange-500 bg-orange-100 px-2 py-0.5 rounded-full">NEW</span>
                                            )}
                                        </div>
                                    </button>
                                );
                            })}
                        </div>

                        {/* Route stop progress (only when a truck is selected) */}
                        {selectedOwned && (
                            <div className="mb-4 p-3 bg-gray-50 rounded-lg border border-gray-200">
                                <div className="flex justify-between text-xs text-gray-600 mb-1">
                                    <span>Stops for <strong>{selectedOwned.label}</strong></span>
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
                        )}

                        <div className="flex flex-col gap-2">
                            <button
                                onClick={handleSaveToFleet}
                                disabled={!selectedOwned || selectedCustomers.length === 0}
                                className={`w-full py-3 rounded-lg font-bold transition-all ${
                                    selectedOwned && selectedCustomers.length > 0
                                        ? (editingDeployId ? 'bg-blue-500 hover:bg-blue-600 text-white shadow-md' : 'bg-green-500 hover:bg-green-600 text-white shadow-md')
                                        : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                                }`}
                            >
                                {editingDeployId ? '💾 Update Route' : '+ Deploy This Truck'}
                            </button>
                            {(selectedTruckId || editingDeployId) && (
                                <button
                                    onClick={() => { setSelectedTruckId(null); setSelectedCustomers([]); setEditingDeployId(null); }}
                                    className="w-full py-2 rounded-lg font-bold text-gray-600 bg-gray-100 hover:bg-gray-200 transition-all border border-gray-200"
                                >
                                    Cancel
                                </button>
                            )}
                        </div>
                    </div>

                    {/* ── Transportation Speed ── */}
                    <div className="bg-white rounded-xl card-shadow p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-3">🚦 Transportation Speed</h3>
                        <label className="block text-gray-700 text-sm font-medium mb-2">Vehicle Speed (km/h)</label>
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

                    {/* ── Deployed Fleet ── */}
                    <div className="bg-white rounded-xl card-shadow p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">📋 Deployed Fleet ({deployedFleet.length})</h3>
                        {deployedFleet.length === 0 ? (
                            <p className="text-sm text-gray-500 text-center py-4 border-2 border-dashed border-gray-200 rounded-lg">
                                No trucks deployed yet. Select a truck from your garage and assign stops on the map.
                            </p>
                        ) : (
                            <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                                {deployedFleet.map((truck, idx) => (
                                    <div key={truck.deployId} className={`p-3 rounded-lg border ${truck.type === 'big' ? 'bg-purple-50 border-purple-200' : 'bg-blue-50 border-blue-200'}`}>
                                        <div className="flex justify-between items-start mb-2">
                                            <div>
                                                <span className="font-bold text-sm text-gray-800">
                                                    {truck.type === 'big' ? '🚛' : '🚚'} {truck.label}
                                                </span>
                                                <p className="text-[10px] text-gray-500 mt-1">
                                                    {truck.route.length} stops · {Math.round(truck.delivered)} units · ₺{Math.round(truck.cost).toLocaleString()}
                                                </p>
                                            </div>
                                            <div className="flex gap-3">
                                                <button onClick={() => handleEditDeployed(truck)} className="text-blue-500 hover:text-blue-700 text-xs font-bold">✎ Edit</button>
                                                <button onClick={() => handleRemoveDeployed(truck.deployId)} className="text-red-500 hover:text-red-700 text-xs font-bold">✕ Remove</button>
                                            </div>
                                        </div>
                                        <div className="flex flex-wrap gap-1">
                                            {truck.route.map(rId => {
                                                const cust = activeCustomers.find(c => c.id === rId);
                                                return <span key={rId} className="px-2 py-1 bg-white rounded text-[10px] border border-gray-200 shadow-sm">{cust?.name}</span>;
                                            })}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                        <p className="text-xs text-gray-500 mt-4 italic">
                            Formula: Cost = Base + (Dist × Rate × (1 + (Speed−70)/100))
                        </p>
                    </div>

                    {/* ── Strategic Fleet Purchase ── */}
                    <div className="bg-white rounded-xl card-shadow p-6 border-2 border-dashed border-amber-300">
                        <h3 className="text-lg font-bold text-gray-800 mb-1">🛒 Strategic Fleet Purchase</h3>
                        <p className="text-xs text-gray-500 mb-4">Buy additional trucks permanently for future rounds. Purchase cost is charged this round.</p>

                        <div className="flex gap-3 mb-4">
                            {/* Buy Small */}
                            <button
                                onClick={() => handleBuyTruck('small')}
                                className="flex-1 p-3 rounded-lg border-2 border-blue-200 hover:border-blue-400 hover:bg-blue-50 transition-all text-center"
                            >
                                <span className="text-2xl block mb-1">🚚</span>
                                <span className="text-xs font-bold text-gray-700 block">Small Truck</span>
                                <span className="text-xs text-blue-600 font-semibold block">₺{(truckTypes.small.purchaseCost || 0).toLocaleString()}</span>
                                <span className="text-[10px] text-gray-400">500 cap · 4 stops</span>
                            </button>
                            {/* Buy Big */}
                            <button
                                onClick={() => handleBuyTruck('big')}
                                className="flex-1 p-3 rounded-lg border-2 border-purple-200 hover:border-purple-400 hover:bg-purple-50 transition-all text-center"
                            >
                                <span className="text-2xl block mb-1">🚛</span>
                                <span className="text-xs font-bold text-gray-700 block">Big Truck</span>
                                <span className="text-xs text-purple-600 font-semibold block">₺{(truckTypes.big.purchaseCost || 0).toLocaleString()}</span>
                                <span className="text-[10px] text-gray-400">1100 cap · 8 stops</span>
                            </button>
                        </div>

                        {purchasedThisTurn.length > 0 && (
                            <div className="space-y-2">
                                <p className="text-xs font-semibold text-gray-600">Purchased this round:</p>
                                {purchasedThisTurn.map(t => (
                                    <div key={t.id} className="flex items-center justify-between bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                                        <span className="text-sm font-medium text-gray-800">
                                            {truckTypes[t.type].icon} {t.label}
                                        </span>
                                        <div className="flex items-center gap-2">
                                            <span className="text-xs text-amber-600 font-bold">₺{(truckTypes[t.type].purchaseCost || 0).toLocaleString()}</span>
                                            <button
                                                onClick={() => handleCancelPurchase(t.id)}
                                                className="text-red-400 hover:text-red-600 text-xs font-bold"
                                            >✕</button>
                                        </div>
                                    </div>
                                ))}
                                <div className="flex justify-between text-xs font-bold text-gray-700 border-t border-gray-200 pt-2 mt-1">
                                    <span>Total Purchase Cost:</span>
                                    <span className="text-amber-700">₺{truckPurchaseCost.toLocaleString()}</span>
                                </div>
                            </div>
                        )}

                        {purchasedThisTurn.length === 0 && (
                            <p className="text-[11px] text-gray-400 text-center italic">No purchases made this round.</p>
                        )}
                    </div>
                </div>

                {/* Right Column (2/3 width) */}
                <div className="space-y-6 lg:col-span-2">
                    {/* Map */}
                    <div className="bg-white rounded-xl card-shadow p-6">
                        <div className="flex items-start justify-between mb-1">
                            <h3 className="text-lg font-bold text-gray-800">🗺️ Route Preview – Turkey Map</h3>
                            {isAutoSuggested && (
                                <span className="flex items-center gap-1.5 text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-300 px-2.5 py-1 rounded-full">
                                    🤖 Clarke-Wright suggestion — click cities to modify
                                </span>
                            )}
                        </div>
                        <div className="flex items-center justify-between mb-3">
                            <p className="text-xs text-gray-500">
                                {selectedOwned
                                    ? `Building route for ${selectedOwned.label} — click cities to add/remove stops.`
                                    : 'Select a truck from your garage (left panel) to start building its route.'}
                            </p>
                            {selectedOwned && selectedCustomers.length > 0 && (
                                <div className="flex gap-2">
                                    {!isAutoSuggested && (
                                        <button
                                            onClick={() => {
                                                const suggested = computeClarkWright(selectedOwned.type, activeCustomers, assignedCustomers, vehicleSpeed);
                                                setSelectedCustomers(suggested);
                                                setIsAutoSuggested(true);
                                            }}
                                            className="text-[10px] font-bold text-emerald-600 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-2 py-1 rounded-lg transition-all"
                                        >
                                            🤖 Re-suggest
                                        </button>
                                    )}
                                    <button
                                        onClick={() => { setSelectedCustomers([]); setIsAutoSuggested(false); }}
                                        className="text-[10px] font-bold text-gray-500 hover:text-red-600 bg-gray-50 hover:bg-red-50 border border-gray-200 hover:border-red-200 px-2 py-1 rounded-lg transition-all"
                                    >
                                        ✕ Clear
                                    </button>
                                </div>
                            )}
                        </div>

                        <div className="w-full">
                            <TurkeyMap
                                customers={activeCustomers}
                                selectedCustomers={selectedCustomers}
                                onCustomerClick={toggleCustomer}
                                routeOrder={selectedCustomers}
                                vehicleSpeed={vehicleSpeed}
                                assignedCustomers={assignedCustomers}
                                depot={depot}
                            />
                        </div>

                        {selectedCustomers.length > 0 && (
                            <div className="mt-4 pt-4 border-t border-gray-200">
                                <p className="text-xs font-semibold text-gray-700 mb-2">Route Sequence:</p>

                                <div className="space-y-1 max-h-32 overflow-y-auto">
                                    {selectedCustomers.map((id, index) => {
                                        const customer = activeCustomers.find(c => c.id === id);
                                        if (!customer) return null;
                                        return (
                                            <div key={id} className="flex items-center justify-between px-2 py-1 bg-gray-50 rounded text-xs">
                                                <div className="flex items-center gap-2">
                                                    <span className="w-4 h-4 rounded-full bg-purple-500 text-white flex items-center justify-center text-[9px] font-bold">
                                                        {index + 1}
                                                    </span>
                                                    <span className="font-semibold text-gray-800">{customer.name}</span>
                                                </div>
                                                <span className="text-[10px] text-gray-500">{customer.demand} units</span>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Lower Section */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Current Truck Stats */}
                        <div className="space-y-6">
                            <div className="bg-white rounded-xl card-shadow p-6">
                                <h3 className="text-lg font-bold text-gray-800 mb-4">📦 Current Truck Payload</h3>
                                {selectedOwned ? (
                                    <div className="mt-2">
                                        <div className="flex justify-between text-xs font-semibold text-gray-600 mb-2">
                                            <span>Payload Utilization</span>
                                            <span>{((totalDemand / vehicleCapacity) * 100).toFixed(1)}%</span>
                                        </div>
                                        <div className="w-full bg-gray-100 rounded-full h-4 overflow-hidden border border-gray-200">
                                            <div
                                                className={`h-4 rounded-full transition-all duration-500 ${(totalDemand / vehicleCapacity) > 0.9 ? 'bg-orange-500' : 'bg-blue-500'}`}
                                                style={{ width: `${Math.min(100, (totalDemand / vehicleCapacity) * 100)}%` }}
                                            ></div>
                                        </div>
                                        <p className="text-[10px] text-gray-500 mt-2 text-center italic">
                                            {totalDemand.toLocaleString()} / {vehicleCapacity.toLocaleString()} units
                                        </p>
                                    </div>
                                ) : (
                                    <p className="text-sm text-gray-400 text-center italic py-4">Select a truck to see payload info.</p>
                                )}
                            </div>

                            <div className="bg-white rounded-xl card-shadow p-6">
                                <h3 className="text-lg font-bold text-gray-800 mb-4">💰 Current Truck Cost</h3>
                                {selectedOwned ? (
                                    <>
                                        <div className="flex justify-between items-end mb-4">
                                            <div>
                                                <p className="text-xs text-gray-500 mb-1">Estimated Cost</p>
                                                <p className="text-2xl font-bold text-blue-600">₺{Math.round(currentStats.cost).toLocaleString()}</p>
                                            </div>
                                            <div className="text-right">
                                                <p className="text-xs text-gray-500 mb-1">Distance (incl. depot)</p>
                                                <p className="text-sm font-semibold text-gray-700">{currentStats.distance.toFixed(1)} km</p>
                                            </div>
                                        </div>
                                        {/* Route time display */}
                                        <div className={`mb-3 p-2 rounded-lg border text-[11px] font-semibold flex justify-between items-center ${currentStats.routeHours > maxRouteHours ? 'bg-red-50 border-red-300 text-red-700' : currentStats.routeHours > maxRouteHours * 0.8 ? 'bg-orange-50 border-orange-300 text-orange-700' : 'bg-emerald-50 border-emerald-200 text-emerald-700'}`}>
                                            <span>⏱ Route Time</span>
                                            <span>{currentStats.routeHours.toFixed(1)}h / {maxRouteHours}h{currentStats.routeHours > maxRouteHours ? ' ⚠ OVER!' : ''}</span>
                                        </div>
                                        <div className="space-y-2 text-[11px] text-gray-600 bg-gray-50 p-3 rounded-lg border border-gray-100">
                                            <div className="flex justify-between">
                                                <span>Base Deployment:</span>
                                                <span>₺{selectedSpecs.baseCost.toLocaleString()}</span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span>Distance:</span>
                                                <span>₺{(currentStats.distance * selectedSpecs.costPerKm).toFixed(0)}</span>
                                            </div>
                                            <div className="flex justify-between border-t border-gray-200 pt-1 mt-1 font-semibold">
                                                <span>Speed Adjustment:</span>
                                                <span className={vehicleSpeed > 70 ? 'text-red-500' : 'text-green-600'}>
                                                    {(currentStats.speedFactor * 100 - 100).toFixed(1)}%
                                                </span>
                                            </div>
                                        </div>
                                    </>
                                ) : (
                                    <p className="text-sm text-gray-400 text-center italic py-4">Select a truck to see cost breakdown.</p>
                                )}
                            </div>

                            <button
                                onClick={handleSubmit}
                                className="w-full gradient-bg text-white font-bold text-xl px-4 py-4 rounded-xl hover:shadow-2xl transform hover:scale-105 transition-all duration-300 shadow-lg mt-2"
                            >
                                Submit Logistics Plan
                            </button>
                        </div>

                        {/* Total Fleet Summary */}
                        <div className="space-y-6">
                            <div className="bg-white rounded-xl card-shadow p-6">
                                <h3 className="text-lg font-bold text-gray-800 mb-4">📈 Total Fleet Summary</h3>
                                <div className="grid grid-cols-2 gap-4 mb-4">
                                    <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                                        <p className="text-[10px] text-blue-600 mb-1 uppercase tracking-wider font-bold">Total Delivered</p>
                                        <p className="text-2xl font-bold text-blue-700">{totalUnitsDelivered.toLocaleString()} units</p>
                                        <p className="text-[9px] text-blue-500 mt-1 italic">{(totalUnitsDelivered / totalDemandTarget * 100).toFixed(1)}% of forecast met</p>
                                    </div>
                                    <div className="p-4 bg-green-50 rounded-lg border border-green-200">
                                        <p className="text-[10px] text-green-600 mb-1 uppercase tracking-wider font-bold">Total Logistics Cost</p>
                                        <p className="text-2xl font-bold text-green-700">₺{(totalFleetCost + truckPurchaseCost).toLocaleString()}</p>
                                        <p className="text-[9px] text-green-500 mt-1 italic">{deployedFleet.length} trucks · {purchasedThisTurn.length} purchased</p>
                                    </div>
                                </div>

                                {truckPurchaseCost > 0 && (
                                    <div className="p-3 bg-amber-50 rounded-lg border border-amber-200 flex items-center gap-3 mb-3">
                                        <span className="text-lg">🛒</span>
                                        <div>
                                            <p className="text-[11px] font-bold text-amber-700">Fleet Expansion Cost</p>
                                            <p className="text-[10px] text-amber-600">₺{truckPurchaseCost.toLocaleString()} for {purchasedThisTurn.length} new truck{purchasedThisTurn.length !== 1 ? 's' : ''} — permanently added to your fleet.</p>
                                        </div>
                                    </div>
                                )}

                                {totalUnitsDelivered < totalDemandTarget && (
                                    <div className="p-3 bg-red-50 rounded-lg border border-red-200 flex items-center gap-3">
                                        <span className="text-lg">⚠️</span>
                                        <div>
                                            <p className="text-[11px] font-bold text-red-700">Warning: Unmet Demand</p>
                                            <p className="text-[10px] text-red-600">Missing {(totalDemandTarget - totalUnitsDelivered).toLocaleString()} units. Penalty: ₺{((totalDemandTarget - totalUnitsDelivered) * 10).toLocaleString()}.</p>
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div className="bg-white rounded-xl card-shadow p-6">
                                <h3 className="text-lg font-bold text-gray-800 mb-4">📜 Formulas &amp; Rules</h3>
                                <div className="space-y-3">
                                    <div className="p-3 bg-gray-50 rounded-lg border border-gray-200">
                                        <p className="text-[11px] font-bold text-gray-700 mb-1">Vehicle Specifications:</p>
                                        <ul className="text-[10px] text-gray-600 space-y-1 ml-4 list-disc">
                                            <li><strong>Small:</strong> 500 cap, 4 stops, ₺1,000 base + ₺2.5/km · Buy: ₺8,000</li>
                                            <li><strong>Big:</strong> 1100 cap, 8 stops, ₺2,500 base + ₺5.0/km · Buy: ₺18,000</li>
                                        </ul>
                                    </div>
                                    <div className="p-3 bg-gray-50 rounded-lg border border-gray-200">
                                        <p className="text-[11px] font-bold text-gray-700 mb-1">Speed-Cost Formula:</p>
                                        <p className="text-[10px] text-gray-600 ml-4">
                                            <code>CostFactor = 1 + (Speed − 70) / 100</code><br/>
                                            <span className="italic text-gray-500">Every 1 km/h above 70 km/h increases distance cost by 1%.</span>
                                        </p>
                                    </div>
                                    <div className="p-3 bg-red-50 rounded-lg border border-red-100">
                                        <p className="text-[11px] font-bold text-red-700 mb-1">Lost Sales Penalty:</p>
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
