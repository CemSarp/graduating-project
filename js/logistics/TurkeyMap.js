// Turkey Map Component for Route Visualization
function TurkeyMap({ customers, selectedCustomers, onCustomerClick, routeOrder, vehicleSpeed, assignedCustomers = new Set(), depot }) {
    // Map dimensions
    const mapWidth = 1000;
    const mapHeight = 400;

    // Include depot in coordinate bounds calculation
    const allPoints = [...customers, ...(depot ? [depot] : [])];
    const allX = allPoints.map(p => p.x);
    const allY = allPoints.map(p => p.y);
    const minX = Math.min(...allX) - 5;
    const maxX = Math.max(...allX) + 5;
    const minY = Math.min(...allY) - 5;
    const maxY = Math.max(...allY) + 5;

    // Scale coordinates to map dimensions
    const scaleX = (x) => ((x - minX) / (maxX - minX)) * (mapWidth - 40) + 20;
    const scaleY = (y) => ((y - minY) / (maxY - minY)) * (mapHeight - 40) + 20;

    const KM_PER_UNIT = 10;
    const calculateDistance = (x1, y1, x2, y2) => {
        const dx = x2 - x1;
        const dy = y2 - y1;
        return Math.sqrt(dx * dx + dy * dy) * KM_PER_UNIT;
    };

    // Calculate total route distance INCLUDING depot legs (depot → first stop → ... → last stop → depot)
    const routeSequence = routeOrder || selectedCustomers;
    let totalDistance = 0;

    if (routeSequence.length > 0 && depot) {
        // Depot → first stop
        const firstStop = LOGISTICS_CUSTOMERS.find(c => c.id === routeSequence[0]);
        if (firstStop) totalDistance += calculateDistance(depot.x, depot.y, firstStop.x, firstStop.y);

        // Stop-to-stop legs
        for (let i = 0; i < routeSequence.length - 1; i++) {
            const c1 = LOGISTICS_CUSTOMERS.find(c => c.id === routeSequence[i]);
            const c2 = LOGISTICS_CUSTOMERS.find(c => c.id === routeSequence[i + 1]);
            if (c1 && c2) totalDistance += calculateDistance(c1.x, c1.y, c2.x, c2.y);
        }

        // Last stop → depot
        const lastStop = LOGISTICS_CUSTOMERS.find(c => c.id === routeSequence[routeSequence.length - 1]);
        if (lastStop) totalDistance += calculateDistance(lastStop.x, lastStop.y, depot.x, depot.y);
    } else if (routeSequence.length > 1) {
        // Fallback if no depot
        for (let i = 0; i < routeSequence.length - 1; i++) {
            const c1 = LOGISTICS_CUSTOMERS.find(c => c.id === routeSequence[i]);
            const c2 = LOGISTICS_CUSTOMERS.find(c => c.id === routeSequence[i + 1]);
            if (c1 && c2) totalDistance += calculateDistance(c1.x, c1.y, c2.x, c2.y);
        }
    }

    const maxRouteHours = (LOGISTICS_CONFIG && LOGISTICS_CONFIG.maxRouteHours) || 40;
    const totalTimeHours = vehicleSpeed > 0 ? totalDistance / vehicleSpeed : 0;
    const timeRatio = Math.min(1, totalTimeHours / maxRouteHours);
    const isOverTime = totalTimeHours > maxRouteHours;
    const hours = Math.floor(totalTimeHours);
    const minutes = Math.round((totalTimeHours - hours) * 60);

    // Major roads (simplified road network)
    const roads = [
        { x1: 20, y1: 25, x2: 80, y2: 25 },
        { x1: 15, y1: 45, x2: 85, y2: 45 },
        { x1: 25, y1: 65, x2: 75, y2: 65 },
        { x1: 25, y1: 20, x2: 25, y2: 80 },
        { x1: 50, y1: 20, x2: 50, y2: 75 },
        { x1: 70, y1: 25, x2: 70, y2: 70 },
        { x1: 25, y1: 30, x2: 70, y2: 55 },
        { x1: 70, y1: 30, x2: 20, y2: 65 },
    ];

    const depotX = depot ? scaleX(depot.x) : null;
    const depotY = depot ? scaleY(depot.y) : null;

    return (
        <div className="w-full">
            {/* Route Statistics */}
            {routeSequence.length > 0 && (
                <div className="mb-3 p-3 bg-white rounded-lg border border-gray-200 shadow-sm">
                    <div className="grid grid-cols-3 gap-4 text-sm mb-3">
                        <div>
                            <p className="text-xs text-gray-500 mb-1">Total Route Distance</p>
                            <p className="text-lg font-bold text-blue-600">{totalDistance.toFixed(1)} km</p>
                        </div>
                        <div>
                            <p className="text-xs text-gray-500 mb-1">Estimated Travel Time</p>
                            <p className={`text-lg font-bold ${isOverTime ? 'text-red-600' : 'text-green-600'}`}>
                                {hours > 0 ? `${hours}h ` : ''}{minutes}m
                            </p>
                            <p className="text-xs text-gray-400">@ {vehicleSpeed} km/h</p>
                        </div>
                        <div>
                            <p className="text-xs text-gray-500 mb-1">Time Limit</p>
                            <p className={`text-lg font-bold ${isOverTime ? 'text-red-600' : 'text-gray-700'}`}>
                                {maxRouteHours}h max
                            </p>
                        </div>
                    </div>
                    {/* Time gauge */}
                    <div>
                        <div className="flex justify-between text-[10px] text-gray-500 mb-1">
                            <span>Route Time Used</span>
                            <span className={isOverTime ? 'text-red-600 font-bold' : ''}>
                                {totalTimeHours.toFixed(1)}h / {maxRouteHours}h
                                {isOverTime ? ' ⚠ OVER LIMIT' : ''}
                            </span>
                        </div>
                        <div className="w-full bg-gray-100 rounded-full h-3 overflow-hidden border border-gray-200">
                            <div
                                className={`h-3 rounded-full transition-all duration-500 ${
                                    isOverTime ? 'bg-red-500' :
                                    timeRatio > 0.8 ? 'bg-orange-400' : 'bg-emerald-500'
                                }`}
                                style={{ width: `${Math.min(100, timeRatio * 100)}%` }}
                            ></div>
                        </div>
                    </div>
                </div>
            )}

            <div className="w-full" style={{ borderRadius: '0' }}>
                <svg
                    width="100%"
                    height={mapHeight}
                    viewBox={`0 0 ${mapWidth} ${mapHeight}`}
                    className="bg-gradient-to-br from-blue-50 to-blue-100"
                    style={{ maxHeight: '500px', minHeight: '350px', display: 'block' }}
                    preserveAspectRatio="xMidYMid meet"
                >
                    <defs>
                        <pattern id="dotPattern" x="0" y="0" width="20" height="20" patternUnits="userSpaceOnUse">
                            <circle cx="2" cy="2" r="1.5" fill="#94a3b8" opacity="0.3" />
                        </pattern>
                        <marker id="arrowhead" markerWidth="10" markerHeight="10" refX="9" refY="3" orient="auto">
                            <polygon points="0 0, 10 3, 0 6" fill="#667eea" />
                        </marker>
                        <marker id="arrowhead-depot" markerWidth="10" markerHeight="10" refX="9" refY="3" orient="auto">
                            <polygon points="0 0, 10 3, 0 6" fill="#f59e0b" />
                        </marker>
                        {/* Depot glow filter */}
                        <filter id="depotGlow">
                            <feGaussianBlur stdDeviation="3" result="coloredBlur" />
                            <feMerge>
                                <feMergeNode in="coloredBlur" />
                                <feMergeNode in="SourceGraphic" />
                            </feMerge>
                        </filter>
                    </defs>

                    {/* Map background */}
                    <rect width={mapWidth} height={mapHeight} fill="#e0f2fe" />
                    <rect width={mapWidth} height={mapHeight} fill="url(#dotPattern)" />

                    {/* Roads */}
                    {roads.map((road, idx) => (
                        <line
                            key={`road-${idx}`}
                            x1={scaleX(road.x1)} y1={scaleY(road.y1)}
                            x2={scaleX(road.x2)} y2={scaleY(road.y2)}
                            stroke="#cbd5e0" strokeWidth="3" strokeDasharray="5,5" opacity="0.6"
                        />
                    ))}

                    {/* ── Depot legs: depot→first stop (amber) and last stop→depot (amber dashed) ── */}
                    {depot && routeSequence.length > 0 && (() => {
                        const firstStop = LOGISTICS_CUSTOMERS.find(c => c.id === routeSequence[0]);
                        const lastStop  = LOGISTICS_CUSTOMERS.find(c => c.id === routeSequence[routeSequence.length - 1]);
                        return (
                            <>
                                {firstStop && (
                                    <line
                                        x1={depotX} y1={depotY}
                                        x2={scaleX(firstStop.x)} y2={scaleY(firstStop.y)}
                                        stroke="#f59e0b" strokeWidth="2.5"
                                        strokeDasharray="6,4"
                                        markerEnd="url(#arrowhead-depot)"
                                        opacity="0.85"
                                    />
                                )}
                                {lastStop && lastStop.id !== routeSequence[0] && (
                                    <line
                                        x1={scaleX(lastStop.x)} y1={scaleY(lastStop.y)}
                                        x2={depotX} y2={depotY}
                                        stroke="#f59e0b" strokeWidth="2.5"
                                        strokeDasharray="6,4"
                                        markerEnd="url(#arrowhead-depot)"
                                        opacity="0.85"
                                    />
                                )}
                                {/* Round trip: single stop back to depot */}
                                {lastStop && lastStop.id === routeSequence[0] && routeSequence.length === 1 && (
                                    <line
                                        x1={scaleX(lastStop.x)} y1={scaleY(lastStop.y)}
                                        x2={depotX} y2={depotY}
                                        stroke="#f59e0b" strokeWidth="2.5"
                                        strokeDasharray="6,4"
                                        markerEnd="url(#arrowhead-depot)"
                                        opacity="0.85"
                                    />
                                )}
                            </>
                        );
                    })()}

                    {/* Route lines stop-to-stop (purple) */}
                    {routeSequence.length > 1 && routeSequence.map((customerId, index) => {
                        if (index === 0) return null;
                        const prevCustomer = LOGISTICS_CUSTOMERS.find(c => c.id === routeSequence[index - 1]);
                        const currentCustomer = LOGISTICS_CUSTOMERS.find(c => c.id === customerId);
                        if (!prevCustomer || !currentCustomer) return null;
                        return (
                            <line
                                key={`route-${index}`}
                                x1={scaleX(prevCustomer.x)} y1={scaleY(prevCustomer.y)}
                                x2={scaleX(currentCustomer.x)} y2={scaleY(currentCustomer.y)}
                                stroke="#667eea" strokeWidth="3"
                                markerEnd="url(#arrowhead)"
                                opacity="0.8"
                            />
                        );
                    })}

                    {/* ── Depot marker ── */}
                    {depot && (
                        <g filter="url(#depotGlow)">
                            {/* Outer ring pulse */}
                            <circle cx={depotX} cy={depotY} r="20" fill="#fef3c7" stroke="#f59e0b" strokeWidth="2" opacity="0.5" />
                            {/* Main depot icon background */}
                            <rect
                                x={depotX - 14} y={depotY - 14}
                                width="28" height="28"
                                rx="6"
                                fill="#1d4ed8"
                                stroke="#93c5fd"
                                strokeWidth="2"
                            />
                            {/* "H" shape representing a building/headquarters */}
                            <text
                                x={depotX} y={depotY + 5}
                                textAnchor="middle"
                                fontSize="16"
                                className="pointer-events-none"
                            >🏭</text>
                            {/* Depot label */}
                            <rect
                                x={depotX - 32} y={depotY + 18}
                                width="64" height="16"
                                rx="4"
                                fill="#1d4ed8"
                                opacity="0.85"
                            />
                            <text
                                x={depotX} y={depotY + 29}
                                textAnchor="middle"
                                fontSize="9"
                                fontWeight="bold"
                                fill="white"
                                className="pointer-events-none"
                            >
                                {depot.name}
                            </text>
                        </g>
                    )}

                    {/* Customer markers */}
                    {customers.map((customer) => {
                        const isSelected = selectedCustomers.includes(customer.id);
                        const routeIndex = routeSequence.indexOf(customer.id);
                        const isInRoute = routeIndex !== -1;
                        const isAssigned = assignedCustomers.has(customer.id);

                        let fillColor = '#e2e8f0';
                        if (isAssigned) fillColor = '#f97316';
                        else if (isInRoute) fillColor = '#667eea';
                        else if (isSelected) fillColor = '#48bb78';

                        const radius = isSelected || isAssigned ? 12 : 8;
                        const strokeColor = isAssigned ? '#c2410c' : (isSelected ? '#2d3748' : '#718096');
                        const opacity = isAssigned ? 0.75 : 1;

                        return (
                            <g key={customer.id} opacity={opacity}>
                                <circle
                                    cx={scaleX(customer.x)} cy={scaleY(customer.y)}
                                    r={radius}
                                    fill={fillColor}
                                    stroke={strokeColor}
                                    strokeWidth={isSelected || isAssigned ? 2 : 1}
                                    className={isAssigned ? 'cursor-not-allowed' : 'cursor-pointer hover:opacity-80'}
                                    onClick={() => !isAssigned && onCustomerClick(customer.id)}
                                />

                                {isInRoute && (
                                    <text
                                        x={scaleX(customer.x)} y={scaleY(customer.y) - 18}
                                        textAnchor="middle"
                                        className="text-xs font-bold fill-purple-700 pointer-events-none"
                                        fontSize="12"
                                    >
                                        {routeIndex + 1}
                                    </text>
                                )}

                                <text
                                    x={scaleX(customer.x)} y={scaleY(customer.y) + 25}
                                    textAnchor="middle"
                                    className="text-xs font-semibold fill-gray-700 pointer-events-none"
                                    fontSize="10"
                                >
                                    {customer.name}
                                </text>

                                {isAssigned && (
                                    <text
                                        x={scaleX(customer.x)} y={scaleY(customer.y) - 18}
                                        textAnchor="middle" fontSize="11"
                                        className="pointer-events-none"
                                    >
                                        🔒
                                    </text>
                                )}

                                {customer.demand > 0 && (
                                    <text
                                        x={scaleX(customer.x)} y={scaleY(customer.y) + 38}
                                        textAnchor="middle"
                                        className="text-[10px] font-bold fill-gray-500 pointer-events-none"
                                        fontSize="9"
                                    >
                                        📦 {customer.demand} units
                                    </text>
                                )}
                            </g>
                        );
                    })}
                </svg>
            </div>

            {/* Legend */}
            <div className="mt-3 flex flex-wrap gap-4 text-xs text-gray-600">
                <div className="flex items-center gap-2">
                    <div className="w-4 h-4 rounded bg-blue-700 border-2 border-blue-300"></div>
                    <span>Company Base (Depot)</span>
                </div>
                <div className="flex items-center gap-2">
                    <div className="w-4 h-4 rounded-full bg-green-400 border-2 border-gray-700"></div>
                    <span>Selected</span>
                </div>
                <div className="flex items-center gap-2">
                    <div className="w-4 h-4 rounded-full bg-purple-500 border-2 border-gray-700"></div>
                    <span>In Route</span>
                </div>
                <div className="flex items-center gap-2">
                    <div className="w-4 h-4 rounded-full bg-orange-500 border-2 border-orange-700"></div>
                    <span>Assigned (another truck)</span>
                </div>
                <div className="flex items-center gap-2">
                    <div className="w-4 h-4 rounded-full bg-gray-300 border border-gray-500"></div>
                    <span>Available</span>
                </div>
                <div className="flex items-center gap-2">
                    <div className="w-8 h-0 border-t-2 border-dashed border-amber-400"></div>
                    <span>Depot leg</span>
                </div>
            </div>
        </div>
    );
}