// Main App Component - Orchestrator
// All configs, helpers, and screen components are loaded via separate <script> tags

function App() {
    const [screen, setScreen] = useState('home');
    const [gameState, setGameState] = useState(initialGameState);
    const [turnResults, setTurnResults] = useState(null);
    const [salesResults, setSalesResults] = useState(null);

    // Check if all modules are completed for the current turn
    const allModulesCompleted = gameState.completedModules.sales
        && gameState.completedModules.production
        && gameState.completedModules.purchasing
        && gameState.completedModules.logistics;

    // Navigate to modules
    const handleGoToProduction = () => setScreen('production');
    const handleGoToLogistics = () => setScreen('logistics');
    const handleGoToSales = () => setScreen('sales');
    const handleGoToPurchasing = () => setScreen('purchasing');

    const handleBackToHome = () => setScreen('home');

    // ─── NEXT TURN ─────────────────────────────────────────────
    // Only callable when all 4 modules are completed
    const handleNextTurn = () => {
        if (!allModulesCompleted) return;

        if (gameState.currentTurn < GAME_CONFIG.totalTurns) {
            setGameState({
                ...gameState,
                currentTurn: gameState.currentTurn + 1,
                completedModules: {
                    sales: false,
                    production: false,
                    purchasing: false,
                    logistics: false
                },
                purchasing: {
                    ...gameState.purchasing,
                    currentTurn: gameState.purchasing.currentTurn + 1,
                    budget: PURCHASING_CONFIG.budgetLimit
                }
            });
            setScreen('home');
        } else {
            setScreen('final');
        }
    };

    // ─── RESTART ───────────────────────────────────────────────
    const handleRestart = () => {
        setGameState(initialGameState);
        setTurnResults(null);
        setSalesResults(null);
        setScreen('home');
    };

    // ─── SALES DECISION ────────────────────────────────────────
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
            systemRequirement: actualDemand
        });

        setSalesResults(results);
        setScreen('sales_results');
    };

    // Sales results → mark sales complete and go home
    const handleSalesContinue = () => {
        setGameState(prev => ({
            ...prev,
            completedModules: { ...prev.completedModules, sales: true }
        }));
        setScreen('home');
    };

    // ─── PRODUCTION DECISION ───────────────────────────────────
    const handleSubmitDecision = (decision) => {
        const { mpsQuantity, capacityInvestment, mrp } = decision;

        // Random crisis (20% chance)
        const crisis = Math.random() < 0.2 ? CRISIS_SCENARIOS[Math.floor(Math.random() * CRISIS_SCENARIOS.length)] : null;

        // Generate random values for next turn
        const nextBoxSupply = Math.floor(Math.random() * 500) + 400;
        const nextLabelSupply = Math.floor(Math.random() * 400) + 400;
        const nextSystemRequirement = Math.floor(Math.random() * 1000) + 1500;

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

        const newCapacity = gameState.capacity + capacityInvestment.increase;
        const capacityUtilization = actualProduction / newCapacity;
        const fireRate = scrap / mpsQuantity;
        const efficiency = Math.max(0, capacityUtilization - fireRate);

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
            totalCost: gameState.totalCost + totalCost
        });

        setTurnResults(results);
        setScreen('results');
    };

    // Production results → mark production complete and go home
    const handleProductionContinue = () => {
        setGameState(prev => ({
            ...prev,
            completedModules: { ...prev.completedModules, production: true }
        }));
        setScreen('home');
    };

    // ─── PURCHASING DECISION ───────────────────────────────────
    const handlePurchasingDecision = (decision) => {
        const { orders, financials, projections } = decision;

        // Crisis Logic (10% chance)
        const crisis = Math.random() < 0.10 ? PURCHASING_CRISES[Math.floor(Math.random() * PURCHASING_CRISES.length)] : null;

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

        // Apply Reliability (Probabilistic Delivery)
        if (!crisis || !crisis.quantityMultiplier) {
            if (orders.boxes.supplier) {
                const isReliable = Math.random() < orders.boxes.supplier.reliability;
                if (!isReliable) {
                    const failureFactor = 0.7 + (Math.random() * 0.2);
                    effectiveBoxQty = Math.floor(effectiveBoxQty * failureFactor);
                }
            }
            if (orders.labels.supplier) {
                const isReliable = Math.random() < orders.labels.supplier.reliability;
                if (!isReliable) {
                    const failureFactor = 0.7 + (Math.random() * 0.2);
                    effectiveLabelQty = Math.floor(effectiveLabelQty * failureFactor);
                }
            }
        }

        const requirement = PURCHASING_CONFIG.getMaterialRequirement(gameState.purchasing.currentTurn);
        const newBoxes = Math.max(0, gameState.purchasing.inventory.boxes + effectiveBoxQty - requirement);
        const newLabels = Math.max(0, gameState.purchasing.inventory.labels + effectiveLabelQty - requirement);

        const boxShortage = Math.max(0, requirement - (gameState.purchasing.inventory.boxes + effectiveBoxQty));
        const labelShortage = Math.max(0, requirement - (gameState.purchasing.inventory.labels + effectiveLabelQty));

        const results = {
            orders: {
                boxes: { ...orders.boxes, quantity: effectiveBoxQty },
                labels: { ...orders.labels, quantity: effectiveLabelQty }
            },
            financials: { ...financials, finalTotal: finalTotalCost },
            projections: {
                endingBoxes: newBoxes,
                endingLabels: newLabels,
                boxShortage,
                labelShortage
            },
            crisis
        };

        const newHistory = [...gameState.purchasing.history, {
            turn: gameState.purchasing.currentTurn,
            results: { ...results, costs: { total: finalTotalCost }, effectiveQuantity: effectiveBoxQty + effectiveLabelQty, orderQuantity: orders.boxes.quantity + orders.labels.quantity }
        }];

        setGameState({
            ...gameState,
            purchasing: {
                ...gameState.purchasing,
                inventory: {
                    boxes: newBoxes,
                    labels: newLabels
                },
                budget: gameState.purchasing.budget - finalTotalCost,
                history: newHistory,
                totalCost: gameState.purchasing.totalCost + finalTotalCost
            }
        });

        setTurnResults(results);
        setScreen('purchasing_results');
    };

    // Purchasing results → mark purchasing complete and go home
    const handlePurchasingContinue = () => {
        setGameState(prev => ({
            ...prev,
            completedModules: { ...prev.completedModules, purchasing: true }
        }));
        setScreen('home');
    };

    // ─── LOGISTICS COMPLETE ────────────────────────────────────
    const handleCompleteLogistics = () => {
        setGameState(prev => ({
            ...prev,
            completedModules: { ...prev.completedModules, logistics: true }
        }));
        setScreen('home');
    };

    // ─── RENDER ────────────────────────────────────────────────
    return (
        <div>
            {screen === 'home' && (
                <HomeScreen
                    currentTurn={gameState.currentTurn}
                    totalTurns={GAME_CONFIG.totalTurns}
                    completedModules={gameState.completedModules}
                    allModulesCompleted={allModulesCompleted}
                    onGoToSales={handleGoToSales}
                    onGoToProduction={handleGoToProduction}
                    onGoToPurchasing={handleGoToPurchasing}
                    onGoToLogistics={handleGoToLogistics}
                    onNextTurn={handleNextTurn}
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
                    onContinue={handleSalesContinue}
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
                    onBackToHome={handleBackToHome}
                    onComplete={handleCompleteLogistics}
                    isCompleted={gameState.completedModules.logistics}
                />
            )}
            {screen === 'results' && (
                <ResultsScreen
                    gameState={gameState}
                    turnResults={turnResults}
                    onContinue={handleProductionContinue}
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
