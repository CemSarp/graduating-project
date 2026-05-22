// Main App Component - Orchestrator
// All configs, helpers, and screen components are loaded via separate <script> tags

function App() {
    const [screen, setScreen] = useState('mode_select');
    const [gameState, setGameState] = useState(() => createInitialGameState());
    const [roundResults, setRoundResults] = useState(null);
    const [roundDecisions, setRoundDecisions] = useState({});
    const [sidebarExpanded, setSidebarExpanded] = useState(false);
    const [firebaseReady, setFirebaseReady] = useState(false);
    const [firebaseError, setFirebaseError] = useState('');

    // Multiplayer state (legacy — kept for single-player backward compat)
    const [gameMode, setGameMode] = useState(null); // 'single' or 'multi'
    const [multiplayerInfo, setMultiplayerInfo] = useState(null); // legacy
    const [roomData, setRoomData] = useState(null); // legacy

    // Firestore multiplayer state
    const [sessionInfo, setSessionInfo] = useState(null); // { roomCode, role, playerName, isInstructor }
    const [sessionData, setSessionData] = useState(null); // Real-time session document data

    useEffect(() => {
        FirebaseService.init().then(function (ready) {
            setFirebaseReady(ready);
            if (!ready) {
                setFirebaseError('Firebase multiplayer is not configured. Set the Vercel environment variables from .env.example.');
            }
        });
    }, []);

    // Subscribe to multiplayer session to keep UI and gameState in sync during sequential turns
    useEffect(() => {
        if (gameMode === 'multi' && sessionInfo && sessionInfo.roomCode) {
            const unsubscribe = FirebaseService.subscribeToSession(sessionInfo.roomCode, (data) => {
                setSessionData(data);
                
                if (data && data.gameState) {
                    if (data.status === 'completed') {
                        setGameState(data.gameState);
                        setScreen('final');
                    } else if (data.currentTurn > gameState.currentTurn) {
                        // Round advanced by someone — show round summary!
                        setGameState(data.gameState);
                        setRoundResults(data.lastRoundResults || {});
                        setRoundDecisions({});
                        setScreen('round_summary');
                    } else if (data.currentTurn === gameState.currentTurn) {
                        // Sync the game state mid-turn so the next player sees the previous player's changes
                        setGameState(data.gameState);
                    }
                }
            });
            return () => unsubscribe();
        }
    }, [gameMode, sessionInfo, gameState.currentTurn]);

    // Handle screen transitions based on sessionData updates (e.g. game starting)
    useEffect(() => {
        if (sessionData && sessionData.status === 'playing' && screen === 'waitingRoom') {
            setScreen('home');
        }
    }, [sessionData, screen]);



    const handleSelectSinglePlayer = () => {
        setGameMode('single');
        setScreen('home');
    };

    const handleSelectMultiplayer = () => {
        if (!firebaseReady) {
            alert(firebaseError || 'Firebase multiplayer is still loading. Please try again in a moment.');
            return;
        }
        setGameMode('multi');
        setScreen('lobby');
    };

    // ── Firestore multiplayer handlers ──

    const handleSessionReady = (info) => {
        // info = { roomCode, role, playerName, isInstructor }
        setSessionInfo(info);
        setScreen('waitingRoom');
    };

    const handleGameStart = (initialGameState) => {
        setGameState(initialGameState);
        // All players go to the home screen to wait for their sequential turn
        setScreen('home');
    };

    const handleLeaveWaitingRoom = () => {
        const classCode = sessionInfo && sessionInfo.classCode;
        setSessionData(null);
        if (classCode) {
            setSessionInfo({ classCode });
            setScreen('class_lobby');
        } else {
            setSessionInfo(null);
            setScreen('lobby');
        }
    };

    const handleTurnAdvance = (newGameState, newTurn, isCompleted, shouldResolve) => {
        if (isCompleted) {
            setGameState(newGameState);
            setScreen('final');
            return;
        }

        if (shouldResolve) {
            // This is the sales player triggering round resolution
            // We need to resolve the round with all decisions from Firestore
            handleResolveRoundMultiplayer();
            return;
        }

        // Round advanced by another player's resolution — update local state
        setGameState(newGameState);
        setRoundDecisions({});
        // All players return to the home screen for the new turn
        setScreen('home');
    };

    // Submit turn decision and navigate to home screen (multiplayer)
    const submitAndWait = (role, decisionData, newState) => {
        if (gameMode === 'multi' && sessionInfo) {
            FirebaseService.submitTurn(
                sessionInfo.roomCode,
                role,
                decisionData,
                gameState.currentTurn,
                newState
            ).then(function () {
                setScreen('home');
            }).catch(function (err) {
                console.error('Failed to submit turn:', err);
            });
        }
    };

    // ── End Firestore multiplayer handlers ──





    const handleStartTurn = () => {
        setScreen('production');
    };

    const handleSubmitDecision = (decision) => {
        const { mpsQuantity, capacityInvestment, mrp } = decision;
        const selectedInvestment = capacityInvestment || { increase: 0, cost: 0 };
        const currentGoal = (gameState.production && gameState.production.currentGoal)
            ? gameState.production.currentGoal
            : createEmptyProductionGoal(gameState.currentTurn);
        const currentGoalQuantity = Math.max(0, currentGoal.mpsQuantity || 0);
        const nextTargetTurn = gameState.currentTurn + 1;
        const nextProductionGoal = createProductionGoal(
            nextTargetTurn,
            mpsQuantity,
            mrp.boxesNeeded,
            mrp.labelsNeeded
        );

        // Random crisis only affects an actual current production run.
        const crisis = currentGoalQuantity > 0 && Math.random() < 0.2
            ? CRISIS_SCENARIOS[Math.floor(Math.random() * CRISIS_SCENARIOS.length)]
            : null;

        // Current-turn strategy affects current production; newly submitted Sales strategy starts next round.
        const activeStrategicChoices = getCurrentStrategicChoices(gameState);
        const scrapReduction = getScrapReduction(activeStrategicChoices);

        // Get investment effects
        const investmentEffects = getActiveInvestmentEffects(gameState);
        const investmentScrapReduction = (investmentEffects && investmentEffects.scrapReduction) || 0;
        const investmentCapacityBonus = (investmentEffects && investmentEffects.capacityBonus) || 0;

        // Calculate actual production with potential scrap
        let scrapRate = Math.max(0, GAME_CONFIG.scrapAmount - scrapReduction - investmentScrapReduction);
        let costMultiplier = 1;
        let productionCancelled = false;

        if (crisis) {
            if (crisis.scrapIncrease) scrapRate = Math.max(0, crisis.scrapIncrease - scrapReduction - investmentScrapReduction);
            if (crisis.costMultiplier) costMultiplier = crisis.costMultiplier;
            if (crisis.productionCancel) productionCancelled = true;
        }

        // Cap current execution by available materials and current effective capacity.
        const availableBoxes = gameState.inventory.boxes;
        const availableLabels = gameState.inventory.labels;
        const materialCap = Math.min(availableBoxes, availableLabels);
        const executionCapacity = gameState.capacity + investmentCapacityBonus;
        const effectiveMPS = Math.min(currentGoalQuantity, materialCap, executionCapacity);

        let actualProduction = effectiveMPS;
        let scrap = 0;

        if (productionCancelled) {
            actualProduction = 0;
            scrap = effectiveMPS;
        } else {
            scrap = Math.floor(effectiveMPS * scrapRate);
            actualProduction = effectiveMPS - scrap;
        }

        // Capacity investment increases future base capacity. Active strategic investments stay temporary.
        const newCapacity = gameState.capacity + selectedInvestment.increase;
        const capacityUtilization = executionCapacity > 0 ? actualProduction / executionCapacity : 0;
        const fireRate = effectiveMPS > 0 ? scrap / effectiveMPS : 0;
        const efficiency = Math.max(0, capacityUtilization - fireRate);

        // Calculate costs
        const conversionCost = (actualProduction * GAME_CONFIG.conversionCost * costMultiplier);
        const investmentCostVal = selectedInvestment.cost;
        const holdingRate = GameConfig.production.holdingCostFinishedProduct || 2.20;
        const holdingCost = gameState.inventory.finishedProducts * holdingRate;
        const totalCost = conversionCost + investmentCostVal + holdingCost;

        const results = {
            targetTurn: currentGoal.targetTurn || gameState.currentTurn,
            mpsQuantity: currentGoalQuantity,
            effectiveMPS,
            materialCap,
            actualProduction,
            scrap,
            efficiency,
            nextGoal: nextProductionGoal,
            costs: {
                conversion: conversionCost,
                investment: investmentCostVal,
                holding: holdingCost,
                total: totalCost
            },
            crisis
        };

        // Consume materials from centralized inventory for the current execution.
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
            targetTurn: currentGoal.targetTurn || gameState.currentTurn,
            plannedProduction: currentGoalQuantity,
            nextPlannedProduction: nextProductionGoal.mpsQuantity,
            efficiency,
            actualProduction,
            scrap
        }];

        // Store next-goal MRP output for Purchasing to read.
        const newProductionMRP = nextProductionGoal;

        // Log crisis if it happened
        const newCrisisLog = [...gameState.crisisLog];
        if (crisis) {
            newCrisisLog.push({
                turn: gameState.currentTurn,
                role: 'Production',
                crisis: crisis
            });
        }

        // Store production results for round resolution
        setRoundDecisions(prev => ({
            ...prev,
            production: results
        }));

        const newState = {
            ...gameState,
            capacity: newCapacity,
            inventory: newInventory,
            production: {
                ...(gameState.production || {}),
                currentGoal,
                nextGoal: nextProductionGoal,
                lastExecutedGoal: {
                    ...currentGoal,
                    effectiveMPS,
                    actualProduction,
                    scrap
                }
            },
            purchasing: {
                ...gameState.purchasing
            },
            history: newHistory,
            totalCost: gameState.totalCost + totalCost,
            completedModules: { ...gameState.completedModules, production: true },
            productionMRP: newProductionMRP,
            crisisLog: newCrisisLog
        };

        setGameState(newState);

        // Multiplayer: submit turn and go to waiting screen
        if (gameMode === 'multi' && sessionInfo) {
            submitAndWait('production', results, newState);
        } else {
            setScreen('home');
        }
    };

    // ═══════════════════════════════════════════════════════════════
    // handleResolveRound — Single-pass round resolution (PHASE 2–5)
    // ═══════════════════════════════════════════════════════════════
    const handleResolveRound = () => {
        const resolvedState = resolveRound(gameState, roundDecisions);
        setGameState(resolvedState.newGameState);
        setRoundResults(resolvedState.results);
        setScreen('round_summary');
    };

    // Multiplayer round resolution — called by Logistics (the last step) when all submitted
    const handleResolveRoundMultiplayer = () => {
        // Fetch all decisions from Firestore turn sub-collection
        const roomCode = sessionInfo.roomCode;
        const turn = gameState.currentTurn;
        const sessionRef = FirebaseService.db.collection('sessions').doc(roomCode);
        const turnRef = sessionRef.collection('turns').doc(String(turn));

        Promise.all([sessionRef.get(), turnRef.get()])
            .then(function (docs) {
                var sessionDoc = docs[0];
                var turnDoc = docs[1];
                if (!sessionDoc.exists) {
                    console.error('Session document not found');
                    return;
                }
                var session = sessionDoc.data();
                if (session.currentTurn !== turn) {
                    console.warn('Skipping stale round resolution for turn', turn, 'current round is', session.currentTurn);
                    return;
                }
                if (!turnDoc.exists) {
                    console.error('Round document not found');
                    return;
                }
                var turnData = turnDoc.data();
                var latestGameState = session.gameState || gameState;
                var decisions = {
                    sales: turnData.salesDecision || roundDecisions.sales || {},
                    production: turnData.productionDecision || roundDecisions.production || {},
                    purchasing: turnData.purchasingDecision || roundDecisions.purchasing || {},
                    logistics: turnData.logisticsDecision || roundDecisions.logistics || {}
                };

                var demandContext = session.classCode
                    ? {
                        classCode: session.classCode,
                        demandScenarioSeed: session.demandScenarioSeed || latestGameState.demandScenarioSeed || session.classCode
                    }
                    : {};

                var resolved = resolveRound(latestGameState, decisions, demandContext);
                var finalState = resolved.newGameState;
                
                if (turn < (typeof GAME_CONFIG !== 'undefined' ? GAME_CONFIG.totalTurns : 6)) {
                    finalState = generateNextTurnState(resolved.newGameState, demandContext);
                }

                // Push results + new state to Firestore
                FirebaseService.advanceTurn(
                    roomCode,
                    finalState,
                    turn,
                    resolved.results
                ).then(function () {
                    // Local state will be updated by the onSnapshot listener
                    setRoundDecisions({});
                }).catch(function (err) {
                    console.error('Failed to advance turn:', err);
                });
            });
    };

    // Shared round resolution logic (used by both single & multiplayer)
    const resolveRound = (gs, decisions, context) => {
        const ctx = context || {};
        const turn = gs.currentTurn;
        const sd = decisions.sales || {};
        const pd = decisions.production || {};
        const pu = decisions.purchasing || {};
        const lg = decisions.logistics || {};
        const classCode = ctx.classCode || gs.classCode || null;
        const demandScenarioSeed = ctx.demandScenarioSeed || gs.demandScenarioSeed || classCode || null;

        // ── PHASE 3: Hidden market resolution ──
        const strategicChoices = gs.currentStrategicChoices || (gs.salesData && gs.salesData.strategicDecisions) || createNeutralStrategicChoices();
        const forecast = gs.currentDemandForecast || gs.systemRequirement;
        const forecastMethod = gs.currentForecastMethod || 'sample_forecast';

        const demandHistory = gs.salesData.demandHistory;
        const trendForecast = calculateTrendForecast(demandHistory);
        const expectedDemand = trendForecast * (1 + SALES_CONFIG.marketGrowthRate);
        const demandMultiplier = getDemandMultiplier(strategicChoices);
        const investmentEffects = getActiveInvestmentEffects(gs);
        const variabilityReduction = (investmentEffects && investmentEffects.demandVariabilityReduction) || 0;
        const effectiveVariability = Math.max(0.05, SALES_CONFIG.demandVariability - variabilityReduction);
        const demandScenario = resolveDemandScenario({
            classCode,
            demandScenarioSeed,
            round: turn,
            expectedDemand,
            effectiveVariability,
            demandMultiplier
        });
        const actualDemand = demandScenario.actualDemand;

        // ── PHASE 4: Sales realization ──
        const availableFinishedProducts = gs.inventory.finishedProducts;
        const logisticsDelivered = lg.totalDelivered !== undefined ? lg.totalDelivered : 0;
        const unitsSold = Math.min(actualDemand, availableFinishedProducts, logisticsDelivered);
        const lostSales = Math.max(0, actualDemand - unitsSold);

        const priceMultiplier = getPriceMultiplier(strategicChoices);
        const unitPrice = SALES_CONFIG.basePrice * priceMultiplier;
        const revenue = unitsSold * unitPrice;

        const forecastError = Math.abs(actualDemand - forecast);
        const forecastAccuracy = calculateForecastAccuracy(forecast, actualDemand);
        const strategicCosts = getTotalStrategicCost(strategicChoices);

        // ── PHASE 5: Financial closing ──
        const productionCost = pd.costs ? pd.costs.total : 0;
        const purchasingCost = Math.round(pu.financials ? pu.financials.grandTotal : 0);
        const logisticsCost = lg.transportCost || 0;
        const holdingCostPurch = pu.financials ? (pu.financials.holdingCost || 0) : 0;
        const overflowPenalty = pu.financials ? (pu.financials.overflowPenalty || 0) : 0;

        const lostSalesPenalty = lostSales * (LOGISTICS_CONFIG.lostSalesPenalty || 10);
        const totalCosts = productionCost + purchasingCost + logisticsCost + strategicCosts + lostSalesPenalty;
        const roundProfitLoss = revenue - totalCosts;

        const newRevenueHistory = [...gs.financials.revenueHistory, {
            turn, sales: revenue, total: revenue
        }];

        const newCostHistory = [...gs.financials.costHistory, {
            turn,
            production: productionCost,
            purchasing: purchasingCost,
            logistics: logisticsCost,
            sales: strategicCosts,
            strategic: strategicCosts,
            lostSalesPenalty: lostSalesPenalty,
            total: totalCosts
        }];

        const newNetWorth = calculateNetWorth({
            ...gs.financials,
            revenueHistory: newRevenueHistory,
            costHistory: newCostHistory
        });
        const previousNetWorth = gs.financials.netWorth;
        const netWorthDelta = newNetWorth - previousNetWorth;

        const newNetWorthHistory = [
            ...gs.financials.netWorthHistory,
            { turn, netWorth: newNetWorth }
        ];

        // ── Build alerts ──
        const alerts = [];
        if (pd.crisis) {
            alerts.push({ type: 'crisis', icon: '⚡', title: `Production Crisis: ${pd.crisis.name}`, message: pd.crisis.effect });
        }
        if (pu.crisis) {
            alerts.push({ type: 'crisis', icon: '⚡', title: `Purchasing Crisis: ${pu.crisis.name}`, message: pu.crisis.effect });
        }
        if (lostSales > 0) {
            const penaltyMsg = lostSalesPenalty > 0 ? ` Penalty: ₺${lostSalesPenalty.toLocaleString()} applied.` : '';
            alerts.push({ type: 'warning', icon: '⚠️', title: 'Lost Sales', message: `${lostSales} units could not be fulfilled.${penaltyMsg}` });
        }
        if (pu.projections && (pu.projections.boxShortage > 0 || pu.projections.labelShortage > 0)) {
            alerts.push({ type: 'warning', icon: '📦', title: 'Material Shortage', message: `Boxes: ${pu.projections.boxShortage || 0}, Labels: ${pu.projections.labelShortage || 0} units short.` });
        }
        if (overflowPenalty > 0) {
            alerts.push({ type: 'warning', icon: '🏭', title: 'Overflow Penalty', message: `Warehouse overflow penalty of ₺${overflowPenalty.toLocaleString()} applied.` });
        }
        if (pd.effectiveMPS !== undefined && pd.effectiveMPS < pd.mpsQuantity) {
            alerts.push({ type: 'info', icon: '📦', title: 'Material Constraint', message: `Production capped at ${pd.effectiveMPS} units (planned ${pd.mpsQuantity}).` });
        }

        const results = {
            turn,
            sales: {
                forecast,
                forecastMethod,
                nextForecast: sd.forecast || gs.nextDemandForecast || null,
                actualDemand,
                unitsSold,
                lostSales,
                forecastError,
                forecastAccuracy,
                revenue,
                strategicChoices,
                strategicCosts,
                demandScenario
            },
            production: {
                targetTurn: pd.targetTurn || turn,
                mpsQuantity: pd.mpsQuantity || 0,
                effectiveMPS: pd.effectiveMPS || 0,
                materialCap: pd.materialCap || 0,
                actualProduction: pd.actualProduction || 0,
                scrap: pd.scrap || 0,
                efficiency: pd.efficiency || 0,
                nextGoal: pd.nextGoal || null,
                totalCost: productionCost,
                crisis: pd.crisis || null
            },
            purchasing: {
                orders: pu.orders || { boxes: { quantity: 0 }, labels: { quantity: 0 } },
                targetTurn: pu.projections ? pu.projections.targetTurn : null,
                desiredProduction: pu.projections ? pu.projections.desiredProduction : null,
                endingBoxes: pu.projections ? pu.projections.endingBoxes : gs.inventory.boxes,
                endingLabels: pu.projections ? pu.projections.endingLabels : gs.inventory.labels,
                boxShortage: pu.projections ? pu.projections.boxShortage : 0,
                labelShortage: pu.projections ? pu.projections.labelShortage : 0,
                arrivedOrders: pu.arrivedOrders || [],
                pendingOrders: pu.pendingOrders || gs.purchasing.pendingOrders,
                totalCost: purchasingCost,
                crisis: pu.crisis || null
            },
            logistics: {
                routeDistance: lg.routeDistance || 0,
                transportCost: logisticsCost,
                efficiency: lg.efficiency !== undefined ? lg.efficiency : 0,
                customerCount: lg.customerCount || 0
            },
            financials: {
                revenue,
                productionCost,
                purchasingCost,
                logisticsCost,
                strategicCost: strategicCosts,
                holdingCost: holdingCostPurch + (pd.costs ? pd.costs.holding : 0),
                rawMaterialHolding: holdingCostPurch,
                finishedGoodsHolding: pd.costs ? pd.costs.holding : 0,
                overflowPenalty,
                roundProfitLoss,
                netWorth: newNetWorth,
                netWorthDelta
            },
            alerts
        };

        // ── Update game state with financials (ONCE) ──
        const newInventory = {
            ...gs.inventory,
            finishedProducts: gs.inventory.finishedProducts - unitsSold
        };

        const updatedSalesData = {
            ...gs.salesData,
            forecastHistory: [
                ...gs.salesData.forecastHistory,
                { turn, forecast, forecastMethod, actualDemand, accuracy: forecastAccuracy, revenue }
            ],
            demandHistory: [
                ...gs.salesData.demandHistory,
                { turn, demand: actualDemand }
            ].slice(-10),
            actualDemand,
            unitsSold,
            forecastAccuracy,
            revenue,
            currentForecast: forecast,
            strategicDecisions: strategicChoices,
            totalRevenue: gs.salesData.totalRevenue + revenue
        };

        const newGameState = {
            ...gs,
            classCode,
            demandScenarioSeed,
            demandScenarioHistory: [
                ...(gs.demandScenarioHistory || []),
                demandScenario
            ].slice(-10),
            inventory: newInventory,
            salesData: updatedSalesData,
            financials: {
                ...gs.financials,
                netWorth: newNetWorth,
                revenueHistory: newRevenueHistory,
                costHistory: newCostHistory,
                netWorthHistory: newNetWorthHistory
            }
        };

        return { newGameState, results };
    };

    const generateNextTurnState = (currentState, context) => {
        const nextTurn = currentState.currentTurn + 1;
        let nextPurchasingState = { ...currentState.purchasing, currentTurn: nextTurn };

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
            ...currentState.inventory,
            boxes: currentState.inventory.boxes + boxesArrived,
            labels: currentState.inventory.labels + labelsArrived
        };

        nextPurchasingState.pendingOrders = stillPending;
        nextPurchasingState.arrivedThisTurn = newlyArrived;

        // Check if any warehouse construction finishes at the start of next round
        if (nextPurchasingState.activeConstruction && nextPurchasingState.activeConstruction.arrivalTurn <= nextTurn) {
            const upgConfig = PURCHASING_CONFIG.warehouseUpgrades[nextPurchasingState.activeConstruction.type];
            nextPurchasingState.warehouseCapacity = Math.round(nextPurchasingState.warehouseCapacity * (1 + upgConfig.capacityBoost));
            nextPurchasingState.holdingCostBox = Math.round((nextPurchasingState.holdingCostBox || PURCHASING_CONFIG.holdingCostBox) * (1 - upgConfig.holdingCostReduction) * 100) / 100;
            nextPurchasingState.holdingCostLabel = Math.round((nextPurchasingState.holdingCostLabel || PURCHASING_CONFIG.holdingCostLabel) * (1 - upgConfig.holdingCostReduction) * 100) / 100;
            nextPurchasingState.upgradeCount = (nextPurchasingState.upgradeCount || 0) + 1;
            nextPurchasingState.activeConstruction = null;
        }

        // Expire active investment if it ends this round
        let nextInvestment = { ...currentState.investment };
        if (nextInvestment.activeInvestment && nextInvestment.activeInvestment.endTurn <= nextTurn) {
            nextInvestment.history = [...nextInvestment.history, nextInvestment.activeInvestment];
            nextInvestment.activeInvestment = null;
        }

        const preRollState = {
            ...currentState,
            inventory: nextInventoryState,
            purchasing: nextPurchasingState,
            investment: nextInvestment,
            completedModules: { sales: false, production: false, purchasing: false, logistics: false },
            logistics: { ...currentState.logistics }
        };

        return rollPlanningTargetsForward(preRollState, context || {});
    };

    // Called from RoundSummaryScreen "Continue" button — advances the turn
    const handleAdvanceTurn = () => {
        // In multiplayer, the state is already advanced and synced by handleResolveRoundMultiplayer.
        // "Continue" just dismisses the summary screen and goes to home (or final).
        if (gameMode === 'multi') {
            if (gameState.currentTurn > GAME_CONFIG.totalTurns || gameState.status === 'completed') {
                setScreen('final');
            } else {
                setScreen('home');
            }
            return;
        }

        if (gameState.currentTurn < GAME_CONFIG.totalTurns) {
            // Check if investment vote is needed before advancing
            if (isInvestmentVoteTurn(gameState.currentTurn) && gameState.investment.lastVoteTurn !== gameState.currentTurn) {
                setScreen('investment_vote');
                return;
            }

            const nextState = generateNextTurnState(gameState);

            setGameState(nextState);
            setRoundDecisions({});
            setScreen('home');
        } else {
            setScreen('final');
        }
    };

    const handleInvestmentVote = (chosenInvestment) => {
        let updatedCostHistory = [...gameState.financials.costHistory];
        let newNetWorth = gameState.financials.netWorth;
        let newNetWorthHistory = [...gameState.financials.netWorthHistory];

        if (chosenInvestment) {
            const investmentCost = chosenInvestment.cost;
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

            newNetWorth = calculateNetWorth({ ...gameState.financials, costHistory: updatedCostHistory });
            newNetWorthHistory = [...gameState.financials.netWorthHistory.filter(n => n.turn !== gameState.currentTurn), { turn: gameState.currentTurn, netWorth: newNetWorth }];
        }

        let investmentHistory = [...gameState.investment.history];
        if (gameState.investment.activeInvestment) {
            investmentHistory.push(gameState.investment.activeInvestment);
        }

        setGameState({
            ...gameState,
            investment: {
                activeInvestment: chosenInvestment || null,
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

        setScreen('home');
    };

    const handleRestart = () => {
        setGameState(createInitialGameState());
        setRoundResults(null);
        setRoundDecisions({});
        setSessionInfo(null);
        setGameMode(null);
        setScreen('mode_select');
    };

    const handleBackToHome = () => {
        setScreen('home');
    };

    const handleExitGame = () => {
        setRoundResults(null);
        setRoundDecisions({});
        setSessionInfo(null);
        setSessionData(null);
        setGameMode(null);
        setScreen('mode_select');
    };

    const handleGoToLogistics = () => {
        setScreen('logistics');
    };

    const handleGoToSales = () => {
        setScreen('sales');
    };

    const handleSalesDecision = (decision) => {
        const { forecast, forecastMethod, strategicChoices } = decision;
        const targetTurn = decision.targetTurn || (gameState.currentTurn + 1);

        setRoundDecisions(prev => ({
            ...prev,
            sales: { forecast, forecastMethod, strategicChoices, targetTurn }
        }));

        const newState = {
            ...gameState,
            nextDemandForecast: forecast,
            nextForecastMethod: forecastMethod,
            nextStrategicChoices: strategicChoices,
            salesData: {
                ...gameState.salesData,
                pendingForecast: forecast,
                pendingForecastMethod: forecastMethod,
                pendingStrategicDecisions: strategicChoices
            },
            completedModules: { ...gameState.completedModules, sales: true }
        };

        setGameState(newState);

        // Multiplayer: submit turn and go to home screen
        if (gameMode === 'multi' && sessionInfo) {
            submitAndWait('sales', { forecast, forecastMethod, strategicChoices, targetTurn }, newState);
        } else {
            setScreen('home');
        }
    };

    const handleGoToPurchasing = () => {
        setScreen('purchasing');
    };

    const handlePurchasingDecision = (decision) => {
        const { orders, financials, warehouseUpgrade } = decision;
        const currentTurn = gameState.purchasing.currentTurn;
        const targetTurn = decision.targetTurn || (gameState.productionMRP && gameState.productionMRP.targetTurn) || (currentTurn + 1);
        const desiredProduction = decision.desiredProduction !== undefined
            ? decision.desiredProduction
            : ((gameState.productionMRP && gameState.productionMRP.mpsQuantity) || 0);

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

        // Lead Time: Add orders to pending queue
        let newPendingOrders = [...gameState.purchasing.pendingOrders];

        let newBoxesArrivingByTarget = 0;
        let newLabelsArrivingByTarget = 0;

        if (effectiveBoxQty > 0 && orders.boxes.supplier) {
            const boxLeadTime = orders.boxes.supplier.leadTime;
            const arrivalTurn = currentTurn + boxLeadTime;
            if (arrivalTurn <= targetTurn) newBoxesArrivingByTarget += effectiveBoxQty;
            newPendingOrders.push({
                arrivalTurn,
                boxes: effectiveBoxQty,
                labels: 0,
                supplierName: orders.boxes.supplier.name,
                orderedTurn: currentTurn
            });
        }

        if (effectiveLabelQty > 0 && orders.labels.supplier) {
            const labelLeadTime = orders.labels.supplier.leadTime;
            const arrivalTurn = currentTurn + labelLeadTime;
            if (arrivalTurn <= targetTurn) newLabelsArrivingByTarget += effectiveLabelQty;
            newPendingOrders.push({
                arrivalTurn,
                boxes: 0,
                labels: effectiveLabelQty,
                supplierName: orders.labels.supplier.name,
                orderedTurn: currentTurn
            });
        }

        const arrivedOrders = gameState.purchasing.arrivedThisTurn || [];
        const stillPending = newPendingOrders;

        // Warehouse Construction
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

        // Inventory Projection for Production's saved target turn.
        const startBoxes = gameState.inventory.boxes;
        const startLabels = gameState.inventory.labels;
        const pendingBoxesByTarget = (gameState.purchasing.pendingOrders || [])
            .filter(order => order.arrivalTurn <= targetTurn)
            .reduce((sum, order) => sum + (order.boxes || 0), 0);
        const pendingLabelsByTarget = (gameState.purchasing.pendingOrders || [])
            .filter(order => order.arrivalTurn <= targetTurn)
            .reduce((sum, order) => sum + (order.labels || 0), 0);
        const boxesAvailableByTarget = startBoxes + pendingBoxesByTarget + newBoxesArrivingByTarget;
        const labelsAvailableByTarget = startLabels + pendingLabelsByTarget + newLabelsArrivingByTarget;

        const newBoxes = Math.max(0, boxesAvailableByTarget - desiredProduction);
        const newLabels = Math.max(0, labelsAvailableByTarget - desiredProduction);

        const boxShortage = Math.max(0, desiredProduction - boxesAvailableByTarget);
        const labelShortage = Math.max(0, desiredProduction - labelsAvailableByTarget);

        const boxHoldingRate = gameState.purchasing.holdingCostBox || PURCHASING_CONFIG.holdingCostBox || 1.5;
        const labelHoldingRate = gameState.purchasing.holdingCostLabel || PURCHASING_CONFIG.holdingCostLabel || 1.0;
        const boxHoldingCost = Math.round(startBoxes * boxHoldingRate);
        const labelHoldingCost = Math.round(startLabels * labelHoldingRate);
        const holdingCost = boxHoldingCost + labelHoldingCost;
        const totalInventory = startBoxes + startLabels;
        const overCapacity = Math.max(0, totalInventory - newWarehouseCapacity);
        const overflowPenalty = Math.round(overCapacity * PURCHASING_CONFIG.overflowPenaltyPerUnit);
        const totalStorageCost = holdingCost + overflowPenalty;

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
                targetTurn,
                desiredProduction,
                boxesAvailableByTarget,
                labelsAvailableByTarget,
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

        const newCrisisLog = [...gameState.crisisLog];
        if (crisis) {
            newCrisisLog.push({
                turn: currentTurn,
                role: 'Purchasing',
                crisis: crisis
            });
        }

        setRoundDecisions(prev => ({
            ...prev,
            purchasing: results
        }));

        const newState = {
            ...gameState,
            purchasing: {
                ...gameState.purchasing,
                history: newHistory,
                totalCost: gameState.purchasing.totalCost + grandTotal,
                pendingOrders: stillPending,
                warehouseCapacity: newWarehouseCapacity,
                holdingCostBox: gameState.purchasing.holdingCostBox || PURCHASING_CONFIG.holdingCostBox,
                holdingCostLabel: gameState.purchasing.holdingCostLabel || PURCHASING_CONFIG.holdingCostLabel,
                totalHoldingCost: gameState.purchasing.totalHoldingCost + totalStorageCost,
                activeConstruction: newActiveConstruction,
                currentTurn: currentTurn < GAME_CONFIG.totalTurns ? currentTurn : currentTurn
            },
            completedModules: { ...gameState.completedModules, purchasing: true },
            crisisLog: newCrisisLog
        };

        setGameState(newState);

        // Multiplayer: submit turn and go to home screen
        if (gameMode === 'multi' && sessionInfo) {
            submitAndWait('purchasing', results, newState);
        } else {
            setScreen('home');
        }
    };

    const handleLogisticsDecision = (decision) => {
        const { fleet: fleetPlan, transportCost, totalDelivered, totalDemandTarget, efficiency, truckPurchaseCost, newOwnedFleet } = decision;
        const safeFleetPlan = fleetPlan || [];
        const routeDistance = safeFleetPlan.reduce((sum, truck) => sum + (truck.distance || 0), 0);
        const customerCount = new Set(safeFleetPlan.flatMap(truck => truck.route || [])).size;

        const logisticsBonus = getLogisticsBonus(getCurrentStrategicChoices(gameState));
        const investmentEffects = getActiveInvestmentEffects(gameState);
        const fleetReduction = (investmentEffects && investmentEffects.transportCostReduction) || 0;
        const totalLogisticsDiscount = Math.min(0.5, logisticsBonus + fleetReduction);
        const adjustedRouteCost = Math.round((transportCost || 0) * (1 - totalLogisticsDiscount));
        const adjustedCost = adjustedRouteCost + (truckPurchaseCost || 0);

        const newLogisticsHistory = [...gameState.logistics.history, {
            turn: gameState.currentTurn,
            transportCost: adjustedCost,
            totalDelivered: totalDelivered || 0,
            efficiency: efficiency || 0,
            truckCount: safeFleetPlan.length,
            routeDistance,
            customerCount
        }];

        const logisticsResults = {
            transportCost: adjustedCost,
            totalDelivered: totalDelivered || 0,
            fleet: safeFleetPlan,
            efficiency: efficiency || 0,
            routeDistance,
            customerCount
        };

        setRoundDecisions(prev => ({
            ...prev,
            logistics: logisticsResults
        }));

        const newState = {
            ...gameState,
            completedModules: { ...gameState.completedModules, logistics: true },
            logistics: {
                history: newLogisticsHistory,
                totalCost: gameState.logistics.totalCost + adjustedCost,
                ownedFleet: newOwnedFleet || gameState.logistics.ownedFleet
            }
        };

        setGameState(newState);

        // Multiplayer: submit turn and go to home screen
        if (gameMode === 'multi' && sessionInfo) {
            submitAndWait('logistics', logisticsResults, newState);
        } else {
            setScreen('home');
        }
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

    // Firestore Lobby screen
    if (screen === 'lobby') {
        return (
            <LobbyScreen
                onSessionReady={handleSessionReady}
                onBack={() => setScreen('mode_select')}
                onJoinClass={(code) => {
                    setSessionInfo({ classCode: code });
                    setScreen('class_lobby');
                }}
                onInstructorAccess={(instructorName, numTeams) => {
                    // Create class and go to admin panel
                    FirebaseService.createClass(instructorName, numTeams).then(classCode => {
                        setSessionInfo({ classCode: classCode, isInstructor: true });
                        setScreen('admin_panel');
                    }).catch(err => {
                        alert('Failed to create class: ' + err.message);
                    });
                }}
            />
        );
    }

    // Class Lobby (Students picking a team)
    if (screen === 'class_lobby') {
        return (
            <ClassLobbyScreen
                classCode={sessionInfo.classCode}
                onTeamJoined={handleSessionReady}
                onBack={() => setScreen('lobby')}
            />
        );
    }

    // Admin Panel (Instructor dashboard)
    if (screen === 'admin_panel') {
        return (
            <AdminPanelScreen
                classCode={sessionInfo.classCode}
                onBack={() => setScreen('lobby')}
            />
        );
    }

    // Waiting room screen (for independent multiplayer)
    if (screen === 'waitingRoom') {
        if (sessionInfo.classCode && !sessionData) {
            return <div className="min-h-screen gradient-bg flex items-center justify-center text-white text-2xl animate-pulse">Entering Class...</div>;
        }
        return (
            <WaitingRoomScreen
                roomCode={sessionInfo.roomCode}
                playerName={sessionInfo.playerName}
                role={sessionInfo.role}
                isInstructor={sessionInfo.isInstructor}
                isIndependent={!sessionInfo.classCode}
                onGameStart={handleGameStart}
                onBack={handleLeaveWaitingRoom}
            />
        );
    }

    // Classroom waiting screen (forces view when status is waiting)
    if (sessionData && sessionData.status === 'waiting_for_instructor' && screen !== 'admin_panel') {
        return (
            <div className="min-h-screen gradient-bg flex flex-col items-center justify-center p-6 text-center">
                <div className="bg-gray-800 p-12 rounded-3xl border border-gray-700 shadow-2xl max-w-lg w-full animate-pulse">
                    <div className="text-6xl mb-6">👨‍🏫</div>
                    <h2 className="text-3xl font-bold text-white mb-4">Waiting for Instructor</h2>
                    <p className="text-gray-400 text-lg">
                        You have successfully joined the team. Please wait for the instructor to start the simulation for the entire class.
                    </p>
                </div>
            </div>
        );
    }

    // Waiting for other players screen (after submitting a turn)
    if (screen === 'waitingForPlayers') {
        return (
            <WaitingForPlayersScreen
                roomCode={sessionInfo.roomCode}
                role={sessionInfo.role}
                currentTurn={gameState.currentTurn}
                onTurnAdvance={handleTurnAdvance}
            />
        );
    }



    const showSidebar = screen !== 'final' && screen !== 'investment_vote';
    const contentMargin = showSidebar ? (sidebarExpanded ? 'ml-80' : 'ml-12') : '';

    // Multiplayer connection indicator
    const MultiplayerBanner = () => {
        if (gameMode !== 'multi' || !sessionInfo) return null;
        return (
            <div className="fixed top-0 right-0 z-50 m-3 bg-blue-600 text-white px-4 py-2 rounded-lg shadow-lg text-sm flex items-center gap-3">
                <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></span>
                <span>Room: {sessionInfo.roomCode}</span>
                <span>|</span>
                <span>{ROLE_LABELS[sessionInfo.role] ? ROLE_LABELS[sessionInfo.role].icon : ''} {sessionInfo.isInstructor ? 'Instructor' : (ROLE_LABELS[sessionInfo.role] ? ROLE_LABELS[sessionInfo.role].name : sessionInfo.role)}</span>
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
                        onAdvanceTurn={gameMode === 'multi' ? handleResolveRoundMultiplayer : handleResolveRound}
                        gameState={gameState}
                        gameMode={gameMode}
                        sessionInfo={sessionInfo}
                        sessionData={sessionData}
                        onExit={handleExitGame}
                    />
                )}
                {screen === 'sales' && (
                    <SalesScreen
                        gameState={gameState}
                        onSubmitDecision={handleSalesDecision}
                        onBackToHome={handleBackToHome}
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
                {screen === 'logistics' && (
                    <LogisticsScreen
                        gameState={gameState}
                        onSubmitDecision={handleLogisticsDecision}
                        onBackToHome={handleBackToHome}
                    />
                )}
                {screen === 'round_summary' && roundResults && (
                    <RoundSummaryScreen
                        roundResults={roundResults}
                        gameState={gameState}
                        onContinue={handleAdvanceTurn}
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
