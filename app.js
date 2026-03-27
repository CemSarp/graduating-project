// Main App Component - Orchestrator
// All configs, helpers, and screen components are loaded via separate <script> tags

const SAVE_KEY = 'labelco_save';

function App() {
    // Check for saved game on load
    const loadSavedState = () => {
        try {
            const saved = localStorage.getItem(SAVE_KEY);
            if (saved) {
                return JSON.parse(saved);
            }
        } catch (e) {
            console.warn('Failed to load saved game:', e);
        }
        return null;
    };

    const savedState = loadSavedState();
    const [showResumePrompt, setShowResumePrompt] = useState(savedState !== null && savedState.currentTurn > 1);
    const [screen, setScreen] = useState('mode_select');
    const [gameState, setGameState] = useState(() => createInitialGameState());
    const [turnResults, setTurnResults] = useState(null);
    const [salesResults, setSalesResults] = useState(null);
    const [sidebarExpanded, setSidebarExpanded] = useState(false);

    // Multiplayer state
    const [gameMode, setGameMode] = useState(null); // 'single' or 'multi'
    const [multiplayerInfo, setMultiplayerInfo] = useState(null); // { roomCode, playerId, role }
    const [roomData, setRoomData] = useState(null);

    // Auto-save to localStorage whenever gameState changes (single-player only)
    useEffect(() => {
        if (gameMode === 'single') {
            try {
                localStorage.setItem(SAVE_KEY, JSON.stringify(gameState));
            } catch (e) {
                console.warn('Failed to save game:', e);
            }
        }
    }, [gameState, gameMode]);

    // Multiplayer: listen for room updates
    useEffect(() => {
        if (gameMode === 'multi' && multiplayerInfo) {
            MultiplayerSync.onRoomUpdate((data) => {
                setRoomData(data);
                if (data.gameState) {
                    setGameState(data.gameState);
                }
            });

            return () => MultiplayerSync.cleanup();
        }
    }, [gameMode, multiplayerInfo]);

    const handleSelectSinglePlayer = () => {
        setGameMode('single');
        const saved = loadSavedState();
        if (saved && saved.currentTurn > 1) {
            setShowResumePrompt(true);
        } else {
            setScreen('home');
        }
    };

    const handleSelectMultiplayer = () => {
        setGameMode('multi');
        setScreen('lobby');
    };

    const handleMultiplayerGameStart = (info) => {
        setMultiplayerInfo(info);
        MultiplayerSync.init(info.roomCode, info.playerId, info.role);
        if (info.roomData && info.roomData.gameState) {
            setGameState(info.roomData.gameState);
        }
        setScreen('home');
    };

    const handleResumeGame = () => {
        const saved = loadSavedState();
        if (saved) {
            setGameState(saved);
        }
        setShowResumePrompt(false);
        setScreen('home');
    };

    const handleNewGame = () => {
        localStorage.removeItem(SAVE_KEY);
        setGameState(createInitialGameState());
        setShowResumePrompt(false);
        setScreen('home');
    };

    // Helper: check if current player can access a role (multiplayer)
    const canAccessRole = (role) => {
        if (gameMode !== 'multi' || !multiplayerInfo) return true;
        return multiplayerInfo.role === role;
    };

    // Helper: check if role is submitted in multiplayer
    const isRoleSubmittedMP = (role) => {
        if (gameMode !== 'multi' || !roomData) return false;
        const submissions = roomData.submissions && roomData.submissions[`turn${gameState.currentTurn}`];
        return submissions && submissions[role];
    };

    const handleStartTurn = () => {
        setScreen('production');
    };

    const handleSubmitDecision = (decision) => {
        const { mpsQuantity, capacityInvestment, mrp } = decision;

        // Random crisis (20% chance)
        const crisis = Math.random() < 0.2 ? CRISIS_SCENARIOS[Math.floor(Math.random() * CRISIS_SCENARIOS.length)] : null;

        // Get scrap reduction from Sales quality investment
        const scrapReduction = getScrapReduction(gameState.salesData.strategicDecisions);

        // Get investment effects
        const investmentEffects = getActiveInvestmentEffects(gameState);
        const investmentScrapReduction = (investmentEffects && investmentEffects.scrapReduction) || 0;

        // Calculate actual production with potential scrap
        let scrapRate = Math.max(0, GAME_CONFIG.scrapAmount - scrapReduction - investmentScrapReduction);
        let costMultiplier = 1;
        let productionCancelled = false;

        if (crisis) {
            if (crisis.scrapIncrease) scrapRate = Math.max(0, crisis.scrapIncrease - scrapReduction);
            if (crisis.costMultiplier) costMultiplier = crisis.costMultiplier;
            if (crisis.productionCancel) productionCancelled = true;
        }

        // Cap production by available materials from centralized inventory
        const availableBoxes = gameState.inventory.boxes;
        const availableLabels = gameState.inventory.labels;
        const materialCap = Math.min(availableBoxes, availableLabels);
        const effectiveMPS = Math.min(mpsQuantity, materialCap);

        let actualProduction = effectiveMPS;
        let scrap = 0;

        if (productionCancelled) {
            actualProduction = 0;
            scrap = effectiveMPS;
        } else {
            scrap = Math.floor(effectiveMPS * scrapRate);
            actualProduction = effectiveMPS - scrap;
        }

        // Calculate efficiency (with investment capacity bonus)
        const investmentCapacityBonus = (investmentEffects && investmentEffects.capacityBonus) || 0;
        const newCapacity = gameState.capacity + capacityInvestment.increase + investmentCapacityBonus;
        const capacityUtilization = newCapacity > 0 ? actualProduction / newCapacity : 0;
        const fireRate = effectiveMPS > 0 ? scrap / effectiveMPS : 0;
        const efficiency = Math.max(0, capacityUtilization - fireRate);

        // Calculate costs
        const materialCost = (mrp.boxesNeeded * GAME_CONFIG.boxCost + mrp.labelsNeeded * GAME_CONFIG.labelCost);
        const conversionCost = (actualProduction * GAME_CONFIG.conversionCost * costMultiplier);
        const investmentCost = capacityInvestment.cost;
        const holdingRate = GameConfig.production.holdingCostFinishedProduct || 2;
        const holdingCost = gameState.inventory.finishedProducts * holdingRate;
        const totalCost = materialCost + conversionCost + investmentCost + holdingCost;

        const results = {
            mpsQuantity,
            effectiveMPS,
            materialCap,
            actualProduction,
            scrap,
            efficiency,
            costs: {
                material: materialCost,
                conversion: conversionCost,
                investment: investmentCost,
                holding: holdingCost,
                total: totalCost
            },
            crisis
        };

        // Consume materials from centralized inventory
        const consumedBoxes = effectiveMPS;
        const consumedLabels = effectiveMPS;

        const newInventory = {
            ...gameState.inventory,
            boxes: Math.max(0, availableBoxes - consumedBoxes),
            labels: Math.max(0, availableLabels - consumedLabels),
            finishedProducts: gameState.inventory.finishedProducts + actualProduction
        };

        const newHistory = [...gameState.history, {
            turn: gameState.currentTurn,
            efficiency,
            actualProduction,
            scrap
        }];

        // Store MRP output for purchasing to read
        const newProductionMRP = {
            boxesNeeded: mrp.boxesNeeded,
            labelsNeeded: mrp.labelsNeeded,
            mpsQuantity: mpsQuantity
        };

        // Log crisis if it happened
        const newCrisisLog = [...gameState.crisisLog];
        if (crisis) {
            newCrisisLog.push({
                turn: gameState.currentTurn,
                role: 'Production',
                crisis: crisis
            });
        }

        // Update financials - production costs
        const newCostHistory = [...gameState.financials.costHistory];
        const existingTurnCost = newCostHistory.find(c => c.turn === gameState.currentTurn);
        if (existingTurnCost) {
            existingTurnCost.production = totalCost;
            existingTurnCost.total = (existingTurnCost.sales || 0) + totalCost + (existingTurnCost.purchasing || 0) + (existingTurnCost.logistics || 0);
        } else {
            newCostHistory.push({
                turn: gameState.currentTurn,
                production: totalCost,
                purchasing: 0,
                logistics: 0,
                sales: 0,
                strategic: 0,
                total: totalCost
            });
        }

        const newNetWorth = calculateNetWorth({ ...gameState.financials, costHistory: newCostHistory });
        const newNetWorthHistory = [...gameState.financials.netWorthHistory.filter(n => n.turn !== gameState.currentTurn), { turn: gameState.currentTurn, netWorth: newNetWorth }];

        setGameState({
            ...gameState,
            capacity: newCapacity,
            inventory: newInventory,
            purchasing: {
                ...gameState.purchasing
            },
            history: newHistory,
            totalCost: gameState.totalCost + totalCost,
            completedModules: { ...gameState.completedModules, production: true },
            productionMRP: newProductionMRP,
            crisisLog: newCrisisLog,
            financials: {
                ...gameState.financials,
                netWorth: newNetWorth,
                costHistory: newCostHistory,
                netWorthHistory: newNetWorthHistory
            }
        });

        setTurnResults(results);
        setScreen('results');
    };

    const handleAdvanceTurn = () => {
        if (gameState.currentTurn < GAME_CONFIG.totalTurns) {
            // Check if investment vote is needed before advancing
            if (isInvestmentVoteTurn(gameState.currentTurn) && gameState.investment.lastVoteTurn !== gameState.currentTurn) {
                setScreen('investment_vote');
                return;
            }

            const nextTurn = gameState.currentTurn + 1;
            let nextPurchasingState = { ...gameState.purchasing, currentTurn: nextTurn };

            // Dynamic budget: 25% of company net worth or 10k minimum
            nextPurchasingState.budget = Math.max(
                PURCHASING_CONFIG.budgetLimit || 10000,
                Math.floor(gameState.financials.netWorth * PURCHASING_CONFIG.budgetNetWorthRatio)
            );

            // Process arriving materials
            let newlyArrived = [];
            let stillPending = [];
            let boxesArrived = 0;
            let labelsArrived = 0;

            for (const order of nextPurchasingState.pendingOrders || []) {
                if (order.arrivalTurn <= nextTurn) {
                    boxesArrived += order.boxes;
                    labelsArrived += order.labels;
                    newlyArrived.push(order);
                } else {
                    stillPending.push(order);
                }
            }

            const nextInventoryState = {
                ...gameState.inventory,
                boxes: gameState.inventory.boxes + boxesArrived,
                labels: gameState.inventory.labels + labelsArrived
            };

            nextPurchasingState.pendingOrders = stillPending;
            nextPurchasingState.arrivedThisTurn = newlyArrived; // To display in UI

            // Check if any warehouse construction finishes at the start of next turn
            if (nextPurchasingState.activeConstruction && nextPurchasingState.activeConstruction.arrivalTurn <= nextTurn) {
                const upgConfig = PURCHASING_CONFIG.warehouseUpgrades[nextPurchasingState.activeConstruction.type];
                nextPurchasingState.warehouseCapacity = Math.round(nextPurchasingState.warehouseCapacity * (1 + upgConfig.capacityBoost));
                // Reduce the per-material holding cost rates in config when construction finishes
                GameConfig.purchasing.holdingCostBox = Math.round(GameConfig.purchasing.holdingCostBox * (1 - upgConfig.holdingCostReduction) * 100) / 100;
                GameConfig.purchasing.holdingCostLabel = Math.round(GameConfig.purchasing.holdingCostLabel * (1 - upgConfig.holdingCostReduction) * 100) / 100;
                nextPurchasingState.upgradeCount = (nextPurchasingState.upgradeCount || 0) + 1;
                nextPurchasingState.activeConstruction = null; // finished!
            }

            // Expire active investment if it ends this turn
            let nextInvestment = { ...gameState.investment };
            if (nextInvestment.activeInvestment && nextInvestment.activeInvestment.endTurn <= nextTurn) {
                nextInvestment.history = [...nextInvestment.history, nextInvestment.activeInvestment];
                nextInvestment.activeInvestment = null;
            }

            setGameState({
                ...gameState,
                currentTurn: nextTurn,
                inventory: nextInventoryState,
                purchasing: nextPurchasingState,
                investment: nextInvestment,
                completedModules: { sales: false, production: false, purchasing: false, logistics: false }
            });
            setScreen('home');
        } else {
            setScreen('final');
        }
    };

    const handleInvestmentVote = (chosenInvestment) => {
        // Deduct cost from net worth
        const investmentCost = chosenInvestment.cost;
        const updatedCostHistory = [...gameState.financials.costHistory];
        const existingTurnCost = updatedCostHistory.find(c => c.turn === gameState.currentTurn);
        if (existingTurnCost) {
            existingTurnCost.strategic = (existingTurnCost.strategic || 0) + investmentCost;
            existingTurnCost.total += investmentCost;
        } else {
            updatedCostHistory.push({
                turn: gameState.currentTurn,
                production: 0,
                purchasing: 0,
                logistics: 0,
                sales: 0,
                strategic: investmentCost,
                total: investmentCost
            });
        }

        const newNetWorth = calculateNetWorth({ ...gameState.financials, costHistory: updatedCostHistory });
        const newNetWorthHistory = [...gameState.financials.netWorthHistory.filter(n => n.turn !== gameState.currentTurn), { turn: gameState.currentTurn, netWorth: newNetWorth }];

        // Move current active investment to history if one exists
        let investmentHistory = [...gameState.investment.history];
        if (gameState.investment.activeInvestment) {
            investmentHistory.push(gameState.investment.activeInvestment);
        }

        setGameState({
            ...gameState,
            investment: {
                activeInvestment: chosenInvestment,
                history: investmentHistory,
                lastVoteTurn: gameState.currentTurn
            },
            financials: {
                ...gameState.financials,
                netWorth: newNetWorth,
                costHistory: updatedCostHistory,
                netWorthHistory: newNetWorthHistory
            }
        });

        // After voting, continue with turn advancement
        // We re-trigger advance by going back to home first, then the advance logic will proceed
        setScreen('home');
    };

    const handleRestart = () => {
        localStorage.removeItem(SAVE_KEY);
        setGameState(createInitialGameState());
        setTurnResults(null);
        setSalesResults(null);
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

        // Calculate actual market baseline using linear regression trend of all historical data
        const demandHistory = gameState.salesData.demandHistory;
        const trendForecast = calculateTrendForecast(demandHistory);
        const expectedDemand = trendForecast * (1 + SALES_CONFIG.marketGrowthRate);

        // Apply demand multiplier from marketing/pricing decisions
        const demandMultiplier = getDemandMultiplier(strategicChoices);
        // Market Research investment reduces demand variability
        const investmentEffects = getActiveInvestmentEffects(gameState);
        const variabilityReduction = (investmentEffects && investmentEffects.demandVariabilityReduction) || 0;
        const effectiveVariability = Math.max(0.05, SALES_CONFIG.demandVariability - variabilityReduction);
        
        // True actual demand is unbiased by human forecast
        const baseDemand = generateActualDemand(expectedDemand, effectiveVariability);
        const actualDemand = Math.round(baseDemand * demandMultiplier);

        const forecastError = Math.abs(actualDemand - forecast);
        const forecastAccuracy = calculateForecastAccuracy(forecast, actualDemand);

        const priceMultiplier = getPriceMultiplier(strategicChoices);
        const unitPrice = SALES_CONFIG.basePrice * priceMultiplier;

        // Inventory Constraint: cannot sell more than what is available
        const availableFinishedProducts = gameState.inventory.finishedProducts;
        const unitsSold = Math.min(actualDemand, availableFinishedProducts);
        const lostSales = actualDemand - unitsSold;

        // Revenue derived only from units physically sold
        const revenue = unitsSold * unitPrice;
        const strategicCosts = getTotalStrategicCost(strategicChoices);

        const results = {
            forecast,
            forecastMethod,
            actualDemand,
            unitsSold,
            lostSales,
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
            ].slice(-10),
            currentForecast: forecast,
            actualDemand,
            unitsSold,
            forecastAccuracy,
            strategicDecisions: strategicChoices,
            revenue,
            totalRevenue: gameState.salesData.totalRevenue + revenue
        };

        // Update unified financials - revenue
        const newRevenueHistory = [...gameState.financials.revenueHistory, {
            turn: gameState.currentTurn,
            sales: revenue,
            total: revenue
        }];

        // Update costs with strategic costs
        const newCostHistory = [...gameState.financials.costHistory];
        const existingTurnCost = newCostHistory.find(c => c.turn === gameState.currentTurn);
        if (existingTurnCost) {
            existingTurnCost.sales = strategicCosts;
            existingTurnCost.strategic = strategicCosts;
            existingTurnCost.total = (existingTurnCost.production || 0) + (existingTurnCost.purchasing || 0) + (existingTurnCost.logistics || 0) + strategicCosts;
        } else {
            newCostHistory.push({
                turn: gameState.currentTurn,
                production: 0,
                purchasing: 0,
                logistics: 0,
                sales: strategicCosts,
                strategic: strategicCosts,
                total: strategicCosts
            });
        }

        const newNetWorth = calculateNetWorth({ ...gameState.financials, revenueHistory: newRevenueHistory, costHistory: newCostHistory });
        const newNetWorthHistory = [...gameState.financials.netWorthHistory.filter(n => n.turn !== gameState.currentTurn), { turn: gameState.currentTurn, netWorth: newNetWorth }];

        const newInventory = {
            ...gameState.inventory,
            finishedProducts: gameState.inventory.finishedProducts - unitsSold
        };

        setGameState({
            ...gameState,
            inventory: newInventory,
            salesData: updatedSalesData,
            systemRequirement: forecast,
            completedModules: { ...gameState.completedModules, sales: true },
            financials: {
                ...gameState.financials,
                netWorth: newNetWorth,
                revenueHistory: newRevenueHistory,
                costHistory: newCostHistory,
                netWorthHistory: newNetWorthHistory
            }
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
            if (crisis.flatPenalty) {
                finalTotalCost += crisis.flatPenalty;
            }
            if (crisis.quantityMultiplier) {
                effectiveBoxQty = Math.floor(effectiveBoxQty * crisis.quantityMultiplier);
                effectiveLabelQty = Math.floor(effectiveLabelQty * crisis.quantityMultiplier);
            }
        }

        // Lead Time: Add orders to pending queue (per-material)
        let newPendingOrders = [...gameState.purchasing.pendingOrders];

        // Add new box order to pending (if any)
        if (effectiveBoxQty > 0 && orders.boxes.supplier) {
            const boxLeadTime = orders.boxes.supplier.leadTime;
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
            const labelLeadTime = orders.labels.supplier.leadTime;
            newPendingOrders.push({
                arrivalTurn: currentTurn + labelLeadTime,
                boxes: 0,
                labels: effectiveLabelQty,
                supplierName: orders.labels.supplier.name,
                orderedTurn: currentTurn
            });
        }

        // Receiving orders is now handled in handleAdvanceTurn
        const arrivedOrders = gameState.purchasing.arrivedThisTurn || [];
        const stillPending = newPendingOrders; // already filtered + new orders

        // Warehouse Construction (starts building this turn)
        let newWarehouseCapacity = gameState.purchasing.warehouseCapacity;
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


        // Inventory Calculation
        const requirement = gameState.systemRequirement;
        const startBoxes = gameState.inventory.boxes;
        const startLabels = gameState.inventory.labels;
        
        // Projection for holding cost (Production consumes stock, we just project here)
        const newBoxes = Math.max(0, startBoxes - requirement);
        const newLabels = Math.max(0, startLabels - requirement);

        const boxShortage = Math.max(0, requirement - startBoxes);
        const labelShortage = Math.max(0, requirement - startLabels);

        // Holding Cost — calculated on current (pre-production) inventory only.
        // Ordered quantities are NOT included (they haven't arrived yet).
        // Box and label rates are tracked separately.
        const boxHoldingRate = PURCHASING_CONFIG.holdingCostBox || 1.5;
        const labelHoldingRate = PURCHASING_CONFIG.holdingCostLabel || 1.0;
        const boxHoldingCost = Math.round(startBoxes * boxHoldingRate);
        const labelHoldingCost = Math.round(startLabels * labelHoldingRate);
        const holdingCost = boxHoldingCost + labelHoldingCost;
        const totalInventory = startBoxes + startLabels;
        const overCapacity = Math.max(0, totalInventory - newWarehouseCapacity);
        const overflowPenalty = Math.round(overCapacity * PURCHASING_CONFIG.overflowPenaltyPerUnit);
        const totalStorageCost = holdingCost + overflowPenalty;

        // Total Cost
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

        // Log purchasing crisis
        const newCrisisLog = [...gameState.crisisLog];
        if (crisis) {
            newCrisisLog.push({
                turn: currentTurn,
                role: 'Purchasing',
                crisis: crisis
            });
        }

        // Update financials - purchasing costs
        const updatedCostHistory = [...gameState.financials.costHistory];
        const existingTurnCost = updatedCostHistory.find(c => c.turn === currentTurn);
        if (existingTurnCost) {
            existingTurnCost.purchasing = grandTotal;
            existingTurnCost.total = (existingTurnCost.production || 0) + grandTotal + (existingTurnCost.logistics || 0) + (existingTurnCost.sales || 0);
        } else {
            updatedCostHistory.push({
                turn: currentTurn,
                production: 0,
                purchasing: grandTotal,
                logistics: 0,
                sales: 0,
                strategic: 0,
                total: grandTotal
            });
        }

        const newNetWorth = calculateNetWorth({ ...gameState.financials, costHistory: updatedCostHistory });
        const newNetWorthHistory = [...gameState.financials.netWorthHistory.filter(n => n.turn !== currentTurn), { turn: currentTurn, netWorth: newNetWorth }];

        setGameState({
            ...gameState,
            purchasing: {
                ...gameState.purchasing,
                budget: gameState.purchasing.budget - grandTotal,
                history: newHistory,
                totalCost: gameState.purchasing.totalCost + grandTotal,
                pendingOrders: stillPending,
                warehouseCapacity: newWarehouseCapacity,
                totalHoldingCost: gameState.purchasing.totalHoldingCost + totalStorageCost,
                activeConstruction: newActiveConstruction,
                currentTurn: currentTurn < GAME_CONFIG.totalTurns ? currentTurn : currentTurn
            },
            completedModules: { ...gameState.completedModules, purchasing: true },
            crisisLog: newCrisisLog,
            financials: {
                ...gameState.financials,
                netWorth: newNetWorth,
                costHistory: updatedCostHistory,
                netWorthHistory: newNetWorthHistory
            }
        });

        setTurnResults(results);
        setScreen('purchasing_results');
    };

    const handlePurchasingContinue = () => {
        setScreen('home');
    };

    const handleLogisticsDecision = (decision) => {
        const { totalRouteDistance, calculatedTransportCost, selectedCustomers, vehicleCapacity, vehicleSpeed } = decision;

        // Calculate efficiency for this logistics decision
        const BASE_COST = 5000;
        const COST_PER_KM = 25;
        const estimatedMinimumCost = selectedCustomers.length > 1
            ? (BASE_COST + (totalRouteDistance * 0.7 * COST_PER_KM))
            : BASE_COST;

        // Apply logistics bonus from sales strategic decisions + fleet upgrade investment
        const logisticsBonus = getLogisticsBonus(gameState.salesData.strategicDecisions);
        const investmentEffects = getActiveInvestmentEffects(gameState);
        const fleetReduction = (investmentEffects && investmentEffects.transportCostReduction) || 0;
        const totalLogisticsDiscount = Math.min(0.5, logisticsBonus + fleetReduction); // cap at 50%
        const adjustedCost = Math.round(calculatedTransportCost * (1 - totalLogisticsDiscount));

        const efficiency = adjustedCost > 0 && selectedCustomers.length > 1
            ? Math.min(1, estimatedMinimumCost / adjustedCost)
            : 0;

        // Store logistics history
        const newLogisticsHistory = [...gameState.logistics.history, {
            turn: gameState.currentTurn,
            routeDistance: totalRouteDistance,
            transportCost: adjustedCost,
            efficiency,
            customerCount: selectedCustomers.length
        }];

        // Update financials - logistics costs
        const updatedCostHistory = [...gameState.financials.costHistory];
        const existingTurnCost = updatedCostHistory.find(c => c.turn === gameState.currentTurn);
        if (existingTurnCost) {
            existingTurnCost.logistics = adjustedCost;
            existingTurnCost.total = (existingTurnCost.production || 0) + (existingTurnCost.purchasing || 0) + adjustedCost + (existingTurnCost.sales || 0);
        } else {
            updatedCostHistory.push({
                turn: gameState.currentTurn,
                production: 0,
                purchasing: 0,
                logistics: adjustedCost,
                sales: 0,
                strategic: 0,
                total: adjustedCost
            });
        }

        const newNetWorth = calculateNetWorth({ ...gameState.financials, costHistory: updatedCostHistory });
        const newNetWorthHistory = [...gameState.financials.netWorthHistory.filter(n => n.turn !== gameState.currentTurn), { turn: gameState.currentTurn, netWorth: newNetWorth }];

        setGameState({
            ...gameState,
            completedModules: { ...gameState.completedModules, logistics: true },
            logistics: {
                history: newLogisticsHistory,
                totalCost: gameState.logistics.totalCost + adjustedCost
            },
            financials: {
                ...gameState.financials,
                netWorth: newNetWorth,
                costHistory: updatedCostHistory,
                netWorthHistory: newNetWorthHistory
            }
        });
        setScreen('home');
    };

    // Mode selection screen
    if (screen === 'mode_select') {
        return (
            <ModeSelectScreen
                onSelectSinglePlayer={handleSelectSinglePlayer}
                onSelectMultiplayer={handleSelectMultiplayer}
            />
        );
    }

    // Lobby screen
    if (screen === 'lobby') {
        return (
            <LobbyScreen
                onGameStart={handleMultiplayerGameStart}
                onBack={() => setScreen('mode_select')}
            />
        );
    }

    // Resume/New Game prompt
    if (showResumePrompt) {
        return (
            <div className="min-h-screen gradient-bg flex items-center justify-center p-6">
                <div className="bg-white rounded-3xl card-shadow p-12 max-w-lg w-full text-center">
                    <h1 className="text-4xl font-bold text-gray-800 mb-4">Label & Co.</h1>
                    <p className="text-lg text-gray-600 mb-2">Saved game found!</p>
                    <p className="text-gray-500 mb-8">
                        Turn {savedState.currentTurn} / {GAME_CONFIG.totalTurns} | Net Worth: ₺{savedState.financials.netWorth.toLocaleString()}
                    </p>
                    <div className="space-y-4">
                        <button
                            onClick={handleResumeGame}
                            className="w-full gradient-bg text-white font-bold text-xl px-8 py-4 rounded-full hover:shadow-2xl transform hover:scale-105 transition-all"
                        >
                            Resume Game
                        </button>
                        <button
                            onClick={handleNewGame}
                            className="w-full bg-gray-200 text-gray-700 font-bold text-xl px-8 py-4 rounded-full hover:bg-gray-300 transition-all"
                        >
                            New Game
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    const showSidebar = screen !== 'final' && screen !== 'investment_vote';
    const contentMargin = showSidebar ? (sidebarExpanded ? 'ml-80' : 'ml-12') : '';

    // Multiplayer connection indicator
    const MultiplayerBanner = () => {
        if (gameMode !== 'multi' || !multiplayerInfo) return null;
        const connectedPlayers = roomData ? Object.values(roomData.players || {}).filter(p => p.connected) : [];
        return (
            <div className="fixed top-0 right-0 z-50 m-3 bg-blue-600 text-white px-4 py-2 rounded-lg shadow-lg text-sm flex items-center gap-3">
                <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></span>
                <span>Room: {multiplayerInfo.roomCode}</span>
                <span>|</span>
                <span>{ROLE_LABELS[multiplayerInfo.role].icon} {ROLE_LABELS[multiplayerInfo.role].name}</span>
                <span>|</span>
                <span>{connectedPlayers.length}/4 online</span>
            </div>
        );
    };

    return (
        <div className="flex">
            <MultiplayerBanner />
            {showSidebar && (
                <InfoSidebar
                    gameState={gameState}
                    isExpanded={sidebarExpanded}
                    onToggle={() => setSidebarExpanded(!sidebarExpanded)}
                />
            )}
            <div className={`flex-1 transition-all duration-300 ${contentMargin}`}>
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
                        gameState={gameState}
                        gameMode={gameMode}
                        multiplayerInfo={multiplayerInfo}
                        roomData={roomData}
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
                {screen === 'investment_vote' && (
                    <InvestmentVoteScreen
                        gameState={gameState}
                        onVoteSubmit={handleInvestmentVote}
                    />
                )}
                {screen === 'final' && (
                    <FinalSummary
                        gameState={gameState}
                        onRestart={handleRestart}
                    />
                )}
            </div>
        </div>
    );
}

// Render the app
const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<App />);
