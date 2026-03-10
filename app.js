// Main App Component - Orchestrator
// All configs, helpers, and screen components are loaded via separate <script> tags

function App() {
    const [screen, setScreen] = useState('home');
    const [gameState, setGameState] = useState(initialGameState);
    const [turnResults, setTurnResults] = useState(null);
    const [salesResults, setSalesResults] = useState(null);

    const handleStartTurn = () => {
        setScreen('production');
    };

    const handleSubmitDecision = (decision) => {
        const { mpsQuantity, capacityInvestment, mrp } = decision;

        // Random crisis (20% chance)
        const crisis = Math.random() < 0.2 ? CRISIS_SCENARIOS[Math.floor(Math.random() * CRISIS_SCENARIOS.length)] : null;

        // Generate random values for next turn (simulating other roles' decisions)
        const nextBoxSupply = Math.floor(Math.random() * 500) + 400;
        const nextLabelSupply = Math.floor(Math.random() * 400) + 400;
        const nextSystemRequirement = Math.floor(Math.random() * 1000) + 1500;

        // Calculate actual production with potential scrap
        let scrapRate = 0.02;
        let costMultiplier = 1;
        let productionCancelled = false;

        if (crisis) {
            if (crisis.scrapIncrease) scrapRate = crisis.scrapIncrease;
            if (crisis.costMultiplier) costMultiplier = crisis.costMultiplier;
            if (crisis.productionCancel) productionCancelled = true;
        }

        let actualProduction = mpsQuantity;
        let scrap = 0;

        if (productionCancelled) {
            actualProduction = 0;
            scrap = mpsQuantity;
        } else {
            scrap = Math.floor(mpsQuantity * scrapRate);
            actualProduction = mpsQuantity - scrap;
        }

        // Calculate efficiency
        const newCapacity = gameState.capacity + capacityInvestment.increase;
        const capacityUtilization = actualProduction / newCapacity;
        const fireRate = scrap / mpsQuantity;
        const efficiency = Math.max(0, capacityUtilization - fireRate);

        // Calculate costs
        const materialCost = (mrp.boxesNeeded * GAME_CONFIG.boxCost + mrp.labelsNeeded * GAME_CONFIG.labelCost);
        const conversionCost = (actualProduction * GAME_CONFIG.conversionCost * costMultiplier);
        const investmentCost = capacityInvestment.cost;
        const totalCost = materialCost + conversionCost + investmentCost;

        const results = {
            mpsQuantity,
            actualProduction,
            scrap,
            efficiency,
            costs: {
                material: materialCost,
                conversion: conversionCost,
                investment: investmentCost,
                total: totalCost
            },
            crisis
        };

        const newInventory = {
            boxes: nextBoxSupply,
            labels: nextLabelSupply,
            finishedProducts: gameState.inventory.finishedProducts + actualProduction
        };

        const newHistory = [...gameState.history, {
            turn: gameState.currentTurn,
            efficiency,
            actualProduction,
            scrap
        }];

        setGameState({
            ...gameState,
            capacity: newCapacity,
            inventory: newInventory,
            systemRequirement: nextSystemRequirement,
            history: newHistory,
            totalCost: gameState.totalCost + totalCost,
            completedModules: { ...gameState.completedModules, production: true }
        });

        setTurnResults(results);
        setScreen('results');
    };

    const handleAdvanceTurn = () => {
        if (gameState.currentTurn < GAME_CONFIG.totalTurns) {
            const nextTurn = gameState.currentTurn + 1;
            let nextPurchasingState = { ...gameState.purchasing, currentTurn: nextTurn };

            // Check if any warehouse construction finishes at the start of next turn
            if (nextPurchasingState.activeConstruction && nextPurchasingState.activeConstruction.arrivalTurn <= nextTurn) {
                const upgConfig = PURCHASING_CONFIG.warehouseUpgrades[nextPurchasingState.activeConstruction.type];
                nextPurchasingState.warehouseCapacity = Math.round(nextPurchasingState.warehouseCapacity * (1 + upgConfig.capacityBoost));
                nextPurchasingState.holdingCostRate = Math.round(nextPurchasingState.holdingCostRate * (1 - upgConfig.holdingCostReduction) * 100) / 100;
                nextPurchasingState.upgradeCount = (nextPurchasingState.upgradeCount || 0) + 1;
                nextPurchasingState.activeConstruction = null; // finished!
            }

            setGameState({
                ...gameState,
                currentTurn: nextTurn,
                purchasing: nextPurchasingState,
                completedModules: { sales: false, production: false, purchasing: false, logistics: false }
            });
            setScreen('home');
        } else {
            setScreen('final');
        }
    };

    const handleRestart = () => {
        setGameState(initialGameState);
        setTurnResults(null);
        setScreen('home');
    };

    const handleBackToHome = () => {
        setScreen('home');
    };

    const handleGoToLogistics = () => {
        setScreen('logistics');
    };

    const handleGoToSales = () => {
        setScreen('sales');
    };

    const handleSalesDecision = (decision) => {
        const { forecast, forecastMethod, strategicChoices } = decision;

        const actualDemand = generateActualDemand(forecast, SALES_CONFIG.demandVariability);
        const forecastError = Math.abs(actualDemand - forecast);
        const forecastAccuracy = calculateForecastAccuracy(forecast, actualDemand);

        const priceMultiplier = getPriceMultiplier(strategicChoices);
        const unitPrice = SALES_CONFIG.basePrice * priceMultiplier;
        const revenue = actualDemand * unitPrice;
        const strategicCosts = getTotalStrategicCost(strategicChoices);

        const results = {
            forecast,
            forecastMethod,
            actualDemand,
            forecastError,
            forecastAccuracy,
            revenue,
            strategicDecisions: strategicChoices,
            strategicCosts
        };

        const updatedSalesData = {
            ...gameState.salesData,
            forecastHistory: [
                ...gameState.salesData.forecastHistory,
                {
                    turn: gameState.currentTurn,
                    forecast,
                    actualDemand,
                    accuracy: forecastAccuracy,
                    revenue
                }
            ],
            demandHistory: [
                ...gameState.salesData.demandHistory,
                { turn: gameState.currentTurn, demand: actualDemand }
            ].slice(-3),
            currentForecast: forecast,
            actualDemand,
            forecastAccuracy,
            strategicDecisions: strategicChoices,
            revenue,
            totalRevenue: gameState.salesData.totalRevenue + revenue
        };

        setGameState({
            ...gameState,
            salesData: updatedSalesData,
            systemRequirement: actualDemand,
            completedModules: { ...gameState.completedModules, sales: true }
        });

        setSalesResults(results);
        setScreen('sales_results');
    };

    const handleGoToPurchasing = () => {
        setScreen('purchasing');
    };

    const handlePurchasingDecision = (decision) => {
        const { orders, financials, projections, warehouseUpgrade } = decision;
        const currentTurn = gameState.purchasing.currentTurn;

        // Crisis Logic (10% chance)
        const crisis = Math.random() < 0.10 ? PURCHASING_CRISES[Math.floor(Math.random() * PURCHASING_CRISES.length)] : null;

        // Apply Crisis Effects to cost
        let finalTotalCost = financials.finalTotal;
        let effectiveBoxQty = orders.boxes.quantity;
        let effectiveLabelQty = orders.labels.quantity;

        if (crisis) {
            if (crisis.priceMultiplier) {
                finalTotalCost *= crisis.priceMultiplier;
            }
            if (crisis.orderingCostMultiplier) {
                finalTotalCost += 100;
            }
            if (crisis.quantityMultiplier) {
                effectiveBoxQty = Math.floor(effectiveBoxQty * crisis.quantityMultiplier);
                effectiveLabelQty = Math.floor(effectiveLabelQty * crisis.quantityMultiplier);
            }
        }

        // ─── LEAD TIME: Add orders to pending queue (per-material) ──
        let newPendingOrders = [...gameState.purchasing.pendingOrders];

        // Add new box order to pending (if any)
        if (effectiveBoxQty > 0 && orders.boxes.supplier) {
            const boxLeadTime = orders.boxes.supplier.leadTime.boxes;
            newPendingOrders.push({
                arrivalTurn: currentTurn + boxLeadTime,
                boxes: effectiveBoxQty,
                labels: 0,
                supplierName: orders.boxes.supplier.name,
                orderedTurn: currentTurn
            });
        }

        // Add new label order to pending (if any)
        if (effectiveLabelQty > 0 && orders.labels.supplier) {
            const labelLeadTime = orders.labels.supplier.leadTime.labels;
            newPendingOrders.push({
                arrivalTurn: currentTurn + labelLeadTime,
                boxes: 0,
                labels: effectiveLabelQty,
                supplierName: orders.labels.supplier.name,
                orderedTurn: currentTurn
            });
        }

        // ─── RECEIVE arriving orders (arrivalTurn <= currentTurn) ──
        let arrivedBoxes = 0;
        let arrivedLabels = 0;
        const arrivedOrders = [];
        const stillPending = [];

        for (const order of newPendingOrders) {
            if (order.arrivalTurn <= currentTurn) {
                arrivedBoxes += order.boxes;
                arrivedLabels += order.labels;
                arrivedOrders.push(order);
            } else {
                stillPending.push(order);
            }
        }

        // ─── WAREHOUSE CONSTRUCTION (starts building this turn) ─────
        let newWarehouseCapacity = gameState.purchasing.warehouseCapacity;
        let newHoldingCostRate = gameState.purchasing.holdingCostRate;
        let warehouseUpgradeCost = 0;
        let newActiveConstruction = gameState.purchasing.activeConstruction ? { ...gameState.purchasing.activeConstruction } : null;

        if (warehouseUpgrade && !newActiveConstruction) {
            const upgConfig = PURCHASING_CONFIG.warehouseUpgrades[warehouseUpgrade];
            warehouseUpgradeCost = upgConfig.cost;
            newActiveConstruction = {
                type: warehouseUpgrade,
                arrivalTurn: currentTurn + upgConfig.constructionTurns
            };
        }

        const effectiveHoldingCost = newHoldingCostRate;

        // ─── INVENTORY CALCULATION ────────────────────────────────
        const requirement = gameState.systemRequirement;
        const startBoxes = gameState.purchasing.inventory.boxes + arrivedBoxes;
        const startLabels = gameState.purchasing.inventory.labels + arrivedLabels;
        const newBoxes = Math.max(0, startBoxes - requirement);
        const newLabels = Math.max(0, startLabels - requirement);

        const boxShortage = Math.max(0, requirement - startBoxes);
        const labelShortage = Math.max(0, requirement - startLabels);

        // ─── HOLDING COST ─────────────────────────────────────────
        const totalInventory = newBoxes + newLabels;
        const holdingCost = Math.round(totalInventory * effectiveHoldingCost);
        const overCapacity = Math.max(0, totalInventory - newWarehouseCapacity);
        const overflowPenalty = Math.round(overCapacity * PURCHASING_CONFIG.overflowPenaltyPerUnit);
        const totalStorageCost = holdingCost + overflowPenalty;

        // ─── TOTAL COST ───────────────────────────────────────────
        const grandTotal = finalTotalCost + warehouseUpgradeCost + totalStorageCost;

        const results = {
            orders: {
                boxes: { ...orders.boxes, quantity: effectiveBoxQty },
                labels: { ...orders.labels, quantity: effectiveLabelQty }
            },
            financials: {
                ...financials,
                finalTotal: finalTotalCost,
                warehouseUpgradeCost,
                holdingCost,
                overflowPenalty,
                totalStorageCost,
                grandTotal
            },
            projections: {
                endingBoxes: newBoxes,
                endingLabels: newLabels,
                boxShortage,
                labelShortage,
                totalInventory,
                warehouseCapacity: newWarehouseCapacity,
                overCapacity
            },
            arrivedOrders,
            pendingOrders: stillPending,
            crisis
        };

        const newHistory = [...gameState.purchasing.history, {
            turn: currentTurn,
            results: {
                ...results,
                costs: { total: grandTotal },
                effectiveQuantity: effectiveBoxQty + effectiveLabelQty,
                orderQuantity: orders.boxes.quantity + orders.labels.quantity
            }
        }];

        setGameState({
            ...gameState,
            purchasing: {
                ...gameState.purchasing,
                inventory: {
                    boxes: newBoxes,
                    labels: newLabels
                },
                budget: gameState.purchasing.budget - grandTotal,
                history: newHistory,
                totalCost: gameState.purchasing.totalCost + grandTotal,
                pendingOrders: stillPending,
                warehouseCapacity: newWarehouseCapacity,
                holdingCostRate: newHoldingCostRate,
                totalHoldingCost: gameState.purchasing.totalHoldingCost + totalStorageCost,
                activeConstruction: newActiveConstruction,
                currentTurn: currentTurn < GAME_CONFIG.totalTurns ? currentTurn : currentTurn
            },
            completedModules: { ...gameState.purchasing.completedModules, ...gameState.completedModules, purchasing: true }
        });

        setTurnResults(results);
        setScreen('purchasing_results');
    };

    const handlePurchasingContinue = () => {
        setScreen('home');
    };

    const handleLogisticsDecision = (decision) => {
        // Just mark as completed for now and return home
        setGameState({
            ...gameState,
            completedModules: { ...gameState.completedModules, logistics: true }
        });
        setScreen('home');
    };

    return (
        <div>
            {screen === 'home' && (
                <HomeScreen
                    onStartTurn={handleStartTurn}
                    currentTurn={gameState.currentTurn}
                    totalTurns={GAME_CONFIG.totalTurns}
                    onGoToLogistics={handleGoToLogistics}
                    onGoToSales={handleGoToSales}
                    onGoToPurchasing={handleGoToPurchasing}
                    completedModules={gameState.completedModules}
                    onAdvanceTurn={handleAdvanceTurn}
                />
            )}
            {screen === 'sales' && (
                <SalesScreen
                    gameState={gameState}
                    onSubmitDecision={handleSalesDecision}
                    onBackToHome={handleBackToHome}
                />
            )}
            {screen === 'sales_results' && (
                <SalesResultsScreen
                    gameState={gameState}
                    turnResults={salesResults}
                    onContinue={handleBackToHome}
                />
            )}
            {screen === 'production' && (
                <ProductionScreen
                    gameState={gameState}
                    onSubmitDecision={handleSubmitDecision}
                    onBackToHome={handleBackToHome}
                />
            )}
            {screen === 'purchasing' && (
                <PurchasingScreen
                    gameState={gameState}
                    onSubmitDecision={handlePurchasingDecision}
                    onBackToHome={handleBackToHome}
                />
            )}
            {screen === 'purchasing_results' && (
                <PurchasingResultsScreen
                    gameState={gameState}
                    turnResults={turnResults}
                    onContinue={handlePurchasingContinue}
                />
            )}
            {screen === 'logistics' && (
                <LogisticsScreen
                    gameState={gameState}
                    onSubmitDecision={handleLogisticsDecision}
                    onBackToHome={handleBackToHome}
                />
            )}
            {screen === 'results' && (
                <ResultsScreen
                    gameState={gameState}
                    turnResults={turnResults}
                    onContinue={handleBackToHome}
                />
            )}
            {screen === 'final' && (
                <FinalSummary
                    gameState={gameState}
                    onRestart={handleRestart}
                />
            )}
        </div>
    );
}

// Render the app
const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<App />);