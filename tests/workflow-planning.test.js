const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..');

function loadBrowserModules(files, exportNames) {
    const context = {
        React: {
            useState: function () {},
            useEffect: function () {},
            useMemo: function (fn) { return fn(); }
        },
        console,
        Math,
        module: { exports: {} }
    };
    vm.createContext(context);

    const body = files.map(file => fs.readFileSync(path.join(root, file), 'utf8')).join('\n');
    const exportCode = '\nmodule.exports = { ' + exportNames.join(', ') + ' };';
    vm.runInContext(body + exportCode, context, { filename: 'browser-modules.js' });
    return context.module.exports;
}

const modules = loadBrowserModules(
    ['js/config/gameConfig.js', 'js/shared/helpers.js'],
    [
        'createInitialGameState',
        'rollPlanningTargetsForward',
        'STRATEGIC_DECISIONS'
    ]
);

const firebaseModules = loadBrowserModules(
    ['js/firebase/firebaseService.js'],
    ['FirebaseService']
);

function assertPlainDeepEqual(actual, expected) {
    assert.deepStrictEqual(JSON.parse(JSON.stringify(actual)), expected);
}

function testInitialStateHasExplicitPlanningFields() {
    const state = modules.createInitialGameState();

    assert.strictEqual(state.currentDemandForecast, 2000);
    assert.strictEqual(state.nextDemandForecast, null);
    assertPlainDeepEqual(state.currentStrategicChoices, { overall_strategy: 'none' });
    assertPlainDeepEqual(state.nextStrategicChoices, { overall_strategy: 'none' });
    assert.ok(state.inventory.finishedProducts >= state.currentDemandForecast);
    assert.strictEqual(state.production.currentGoal.targetTurn, 1);
    assert.strictEqual(state.production.currentGoal.mpsQuantity, 0);
    assert.strictEqual(state.production.nextGoal, null);
    assert.strictEqual(state.production.lastExecutedGoal, null);
    assert.strictEqual(state.productionMRP.targetTurn, 2);
    assert.strictEqual(state.productionMRP.mpsQuantity, 0);
}

function testPlanningTargetsRollForward() {
    const state = modules.createInitialGameState();
    const nextState = modules.rollPlanningTargetsForward({
        ...state,
        currentTurn: 1,
        nextDemandForecast: 2345,
        nextStrategicChoices: { overall_strategy: 'premium' },
        production: {
            ...state.production,
            nextGoal: {
                targetTurn: 2,
                mpsQuantity: 1800,
                boxesNeeded: 1200,
                labelsNeeded: 1100
            }
        }
    });

    assert.strictEqual(nextState.currentDemandForecast, 2345);
    assert.strictEqual(nextState.systemRequirement, 2345);
    assertPlainDeepEqual(nextState.currentStrategicChoices, { overall_strategy: 'premium' });
    assert.strictEqual(nextState.nextDemandForecast, null);
    assertPlainDeepEqual(nextState.nextStrategicChoices, { overall_strategy: 'premium' });
    assert.strictEqual(nextState.production.currentGoal.targetTurn, 2);
    assert.strictEqual(nextState.production.currentGoal.mpsQuantity, 1800);
    assert.strictEqual(nextState.production.nextGoal, null);
    assert.strictEqual(nextState.productionMRP.targetTurn, 3);
    assert.strictEqual(nextState.productionMRP.mpsQuantity, 0);
}

function testPurchasingScreenDoesNotUseHiddenDemandBuffer() {
    const purchasingScreen = fs.readFileSync(path.join(root, 'js/purchasing/PurchasingScreen.js'), 'utf8');
    assert.ok(!purchasingScreen.includes('demandFactor: 1.1'));
}

function testFirebaseSubmissionMergePreservesEarlierRoleState() {
    const latestState = {
        ...modules.createInitialGameState(),
        completedModules: { sales: true, production: false, purchasing: false, logistics: false },
        nextDemandForecast: 2100,
        salesData: {
            ...modules.createInitialGameState().salesData,
            pendingForecast: 2100
        }
    };
    const submittedProductionState = {
        ...modules.createInitialGameState(),
        inventory: { boxes: 1000, labels: 1000, finishedProducts: 2500 },
        completedModules: { sales: false, production: true, purchasing: false, logistics: false },
        productionMRP: { targetTurn: 2, mpsQuantity: 1200, boxesNeeded: 200, labelsNeeded: 200 },
        crisisLog: [{ turn: 1, role: 'Production', crisis: { name: 'Test' } }]
    };

    const merged = firebaseModules.FirebaseService.mergeSubmittedGameState(
        'production',
        latestState,
        submittedProductionState
    );

    assert.strictEqual(merged.nextDemandForecast, 2100);
    assert.strictEqual(merged.completedModules.sales, true);
    assert.strictEqual(merged.completedModules.production, true);
    assert.strictEqual(merged.inventory.boxes, 1000);
    assert.strictEqual(merged.productionMRP.mpsQuantity, 1200);
    assert.strictEqual(merged.crisisLog.length, 1);
}

function testFirebaseSubmissionGuardsTurnAndRoleOrder() {
    const firebaseService = fs.readFileSync(path.join(root, 'js/firebase/firebaseService.js'), 'utf8');
    assert.ok(firebaseService.includes('data.currentTurn !== currentTurn'));
    assert.ok(firebaseService.includes('This role has already submitted'));
    assert.ok(firebaseService.includes("production: ['sales']"));
    assert.ok(firebaseService.includes("purchasing: ['production']"));
    assert.ok(firebaseService.includes("logistics: ['purchasing']"));
}

testInitialStateHasExplicitPlanningFields();
testPlanningTargetsRollForward();
testPurchasingScreenDoesNotUseHiddenDemandBuffer();
testFirebaseSubmissionMergePreservesEarlierRoleState();
testFirebaseSubmissionGuardsTurnAndRoleOrder();

console.log('workflow-planning tests passed');
