// Turkey Map Component for Route Visualization
function TurkeyMap({ customers, selectedCustomers, onCustomerClick, routeOrder, vehicleSpeed }) {
    // Map dimensions - reduced height to minimize vertical space
    const mapWidth = 500;
    const mapHeight = 400;

    // Coordinate bounds - find actual min/max from customer coordinates
    const customerX = customers.map(c => c.x);
    const customerY = customers.map(c => c.y);
    const minX = Math.min(...customerX) - 5; // Add small padding
    const maxX = Math.max(...customerX) + 5;
    const minY = Math.min(...customerY) - 5;
    const maxY = Math.max(...customerY) + 5;

    // Scale coordinates to map dimensions with tighter bounds
    const scaleX = (x) => ((x - minX) / (maxX - minX)) * (mapWidth - 40) + 20;
    const scaleY = (y) => ((y - minY) / (maxY - minY)) * (mapHeight - 40) + 20;

    // Calculate distance between two points (Euclidean distance)
    // Assuming coordinates are in a scale where 1 unit ≈ 10 km (adjust as needed)
    const KM_PER_UNIT = 10;
    const calculateDistance = (x1, y1, x2, y2) => {
        const dx = x2 - x1;
        const dy = y2 - y1;
        return Math.sqrt(dx * dx + dy * dy) * KM_PER_UNIT;
    };

    // Calculate total route distance and time
    const routeSequence = routeOrder || selectedCustomers;
    let totalDistance = 0;

    if (routeSequence.length > 1) {
        for (let i = 0; i < routeSequence.length - 1; i++) {
            const customer1 = LOGISTICS_CUSTOMERS.find(c => c.id === routeSequence[i]);
            const customer2 = LOGISTICS_CUSTOMERS.find(c => c.id === routeSequence[i + 1]);
            if (customer1 && customer2) {
                totalDistance += calculateDistance(
                    customer1.x, customer1.y,
                    customer2.x, customer2.y
                );
            }
        }
    }

    // Calculate total time in hours
    const totalTimeHours = vehicleSpeed > 0 ? totalDistance / vehicleSpeed : 0;
    const hours = Math.floor(totalTimeHours);
    const minutes = Math.round((totalTimeHours - hours) * 60);

    // Major roads (simplified road network connecting major cities)
    const roads = [
        // Horizontal highways
        { x1: 20, y1: 25, x2: 80, y2: 25 },  // North highway (Istanbul-Ankara)
        { x1: 15, y1: 45, x2: 85, y2: 45 },  // Central highway (West-East)
        { x1: 25, y1: 65, x2: 75, y2: 65 },  // South highway
        // Vertical highways
        { x1: 25, y1: 20, x2: 25, y2: 80 },  // West highway (Coast)
        { x1: 50, y1: 20, x2: 50, y2: 75 },  // Central vertical (Ankara-Antalya)
        { x1: 70, y1: 25, x2: 70, y2: 70 },  // East highway
        // Diagonal connections
        { x1: 25, y1: 30, x2: 70, y2: 55 },  // Northwest to Southeast
        { x1: 70, y1: 30, x2: 20, y2: 65 },  // Northeast to Southwest
    ];

    return (
        <div className="w-full">
            {/* Route Statistics */}
            {routeSequence.length > 1 && (
                <div className="mb-3 p-3 bg-white rounded-lg border border-gray-200 shadow-sm">
                    <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                            <p className="text-xs text-gray-500 mb-1">Total Route Distance</p>
                            <p className="text-lg font-bold text-blue-600">{totalDistance.toFixed(1)} km</p>
                        </div>
                        <div>
                            <p className="text-xs text-gray-500 mb-1">Estimated Travel Time</p>
                            <p className="text-lg font-bold text-green-600">
                                {hours > 0 ? `${hours}h ` : ''}{minutes}m
                            </p>
                            <p className="text-xs text-gray-400">@ {vehicleSpeed} km/h</p>
                        </div>
                    </div>
                </div>
            )}

            <div className="w-full" style={{ borderRadius: '0' }}>
                <svg
                    width="100%"
                    height={mapHeight}
                    viewBox={`0 0 ${mapWidth} ${mapHeight}`}
                    className="bg-gradient-to-br from-blue-50 to-green-50"
                    style={{ maxHeight: '400px', minHeight: '300px', display: 'block' }}
                    preserveAspectRatio="xMidYMid meet"
                >
                    {/* Map background - entire area */}
                    <rect
                        width={mapWidth}
                        height={mapHeight}
                        fill="#e8f4f8"
                    />

                    {/* Roads */}
                    {roads.map((road, idx) => (
                        <line
                            key={`road-${idx}`}
                            x1={scaleX(road.x1)}
                            y1={scaleY(road.y1)}
                            x2={scaleX(road.x2)}
                            y2={scaleY(road.y2)}
                            stroke="#cbd5e0"
                            strokeWidth="3"
                            strokeDasharray="5,5"
                            opacity="0.6"
                        />
                    ))}

                    {/* Route lines (connecting selected customers in order) */}
                    {routeSequence.length > 1 && routeSequence.map((customerId, index) => {
                        if (index === 0) return null;
                        const prevCustomer = LOGISTICS_CUSTOMERS.find(c => c.id === routeSequence[index - 1]);
                        const currentCustomer = LOGISTICS_CUSTOMERS.find(c => c.id === customerId);
                        if (!prevCustomer || !currentCustomer) return null;

                        return (
                            <line
                                key={`route-${index}`}
                                x1={scaleX(prevCustomer.x)}
                                y1={scaleY(prevCustomer.y)}
                                x2={scaleX(currentCustomer.x)}
                                y2={scaleY(currentCustomer.y)}
                                stroke="#667eea"
                                strokeWidth="3"
                                markerEnd="url(#arrowhead)"
                                opacity="0.8"
                            />
                        );
                    })}

                    {/* Arrow marker definition */}
                    <defs>
                        <marker
                            id="arrowhead"
                            markerWidth="10"
                            markerHeight="10"
                            refX="9"
                            refY="3"
                            orient="auto"
                        >
                            <polygon points="0 0, 10 3, 0 6" fill="#667eea" />
                        </marker>
                    </defs>

                    {/* Customer markers */}
                    {customers.map((customer) => {
                        const isSelected = selectedCustomers.includes(customer.id);
                        const routeIndex = routeSequence.indexOf(customer.id);
                        const isInRoute = routeIndex !== -1;

                        return (
                            <g key={customer.id}>
                                {/* Customer circle */}
                                <circle
                                    cx={scaleX(customer.x)}
                                    cy={scaleY(customer.y)}
                                    r={isSelected ? 12 : 8}
                                    fill={isSelected ? (isInRoute ? "#667eea" : "#48bb78") : "#e2e8f0"}
                                    stroke={isSelected ? "#2d3748" : "#718096"}
                                    strokeWidth={isSelected ? 2 : 1}
                                    className="cursor-pointer hover:opacity-80"
                                    onClick={() => onCustomerClick(customer.id)}
                                />

                                {/* Route number label */}
                                {isInRoute && (
                                    <text
                                        x={scaleX(customer.x)}
                                        y={scaleY(customer.y) - 18}
                                        textAnchor="middle"
                                        className="text-xs font-bold fill-purple-700 pointer-events-none"
                                        fontSize="12"
                                    >
                                        {routeIndex + 1}
                                    </text>
                                )}

                                {/* Customer label */}
                                <text
                                    x={scaleX(customer.x)}
                                    y={scaleY(customer.y) + 25}
                                    textAnchor="middle"
                                    className="text-xs font-semibold fill-gray-700 pointer-events-none"
                                    fontSize="10"
                                >
                                    {customer.name}
                                </text>
                            </g>
                        );
                    })}
                </svg>
            </div>

            {/* Legend */}
            <div className="mt-3 flex flex-wrap gap-4 text-xs text-gray-600">
                <div className="flex items-center gap-2">
                    <div className="w-4 h-4 rounded-full bg-green-400 border-2 border-gray-700"></div>
                    <span>Selected</span>
                </div>
                <div className="flex items-center gap-2">
                    <div className="w-4 h-4 rounded-full bg-purple-500 border-2 border-gray-700"></div>
                    <span>In Route</span>
                </div>
                <div className="flex items-center gap-2">
                    <div className="w-4 h-4 rounded-full bg-gray-300 border border-gray-500"></div>
                    <span>Not Selected</span>
                </div>
            </div>
        </div>
    );
}
