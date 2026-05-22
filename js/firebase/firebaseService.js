// Firebase Firestore Service for Label & Co. multiplayer
// Plain JS — no JSX, no imports. Exposes global FirebaseService object.

var FirebaseService = {
    db: null,
    initPromise: null,

    // Initialize Firebase app and get Firestore instance
    init: function () {
        var self = this;

        if (this.db) {
            return Promise.resolve(true);
        }

        if (this.initPromise) {
            return this.initPromise;
        }

        this.initPromise = Promise.resolve()
            .then(function () {
                if (typeof FirebaseConfigLoader !== 'undefined') {
                    return FirebaseConfigLoader.load();
                }
                if (typeof FIREBASE_CONFIG !== 'undefined' && FIREBASE_CONFIG) {
                    return FIREBASE_CONFIG;
                }
                throw new Error('Firebase runtime config loader is not available');
            })
            .then(function (config) {
            if (typeof firebase === 'undefined') {
                    throw new Error('Firebase SDK not loaded');
            }
            if (!firebase.apps || firebase.apps.length === 0) {
                    firebase.initializeApp(config);
            }
                self.db = firebase.firestore();
            console.log('FirebaseService initialized (Firestore)');
            return true;
            })
            .catch(function (e) {
            console.warn('FirebaseService init failed:', e.message);
                self.initPromise = null;
            return false;
            });

        return this.initPromise;
    },

    // Helper: Check if adding new sessions will exceed the global limit (100)
    checkGameLimit: function (numToAdd) {
        var db = this.db;
        return db.collection('sessions').get().then(function(snapshot) {
            if (snapshot.size + numToAdd > 100) {
                throw new Error('Global game limit reached (100). Please use the Admin Panel to clean up old database sessions.');
            }
            return true;
        });
    },

    // Create a new multiplayer session (instructor)
    createSession: function (instructorName) {
        var self = this;
        var db = this.db;
        
        return this.checkGameLimit(1).then(function() {
            var roomCode = generateRoomCode();
            var initialState = createInitialGameState();

            var sessionDoc = {
                roomCode: roomCode,
                status: 'lobby',
                currentTurn: 0,
                createdAt: firebase.firestore.FieldValue.serverTimestamp(),
                instructorName: instructorName,
                players: {
                    sales: null,
                    production: null,
                    purchasing: null,
                    logistics: null
                },
                gameState: initialState,
                submissions: {
                    sales: false,
                    production: false,
                    purchasing: false,
                    logistics: false
                }
            };

            return db.collection('sessions').doc(roomCode).set(sessionDoc)
                .then(function () {
                    return roomCode;
                });
        });
    },

    // Join an existing session as a player
    joinSession: function (roomCode, playerName, role, forceJoin, expectedClassCode) {
        var db = this.db;
        var code = roomCode.toUpperCase();
        var docRef = db.collection('sessions').doc(code);

        return docRef.get().then(function (doc) {
            if (!doc.exists) {
                return { success: false, error: 'Room not found' };
            }
            var data = doc.data();
            if (data.status !== 'lobby' && data.status !== 'waiting_for_instructor' && data.status !== 'playing') {
                return { success: false, error: 'Cannot join this game right now' };
            }
            if (data.classCode && data.classCode !== expectedClassCode) {
                return { success: false, error: 'This room belongs to a class. Please join via the Join Class menu.' };
            }
            if (data.players[role] !== null) {
                if (!forceJoin) {
                    return { success: false, error: 'Role taken', isTaken: true, currentName: data.players[role].name };
                } else {
                    // forceJoin is true. Validate name match for reclaim
                    if (playerName.trim().toLowerCase() !== data.players[role].name.trim().toLowerCase()) {
                        return { success: false, error: 'Name mismatch. You must use the exact name (' + data.players[role].name + ') to reclaim this role.' };
                    }
                }
            }

            var update = {};
            update['players.' + role] = { name: playerName };
            return docRef.update(update).then(function () {
                return { success: true };
            });
        });
    },

    // Start the game (instructor only)
    startGame: function (roomCode) {
        return this.db.collection('sessions').doc(roomCode).update({
            status: 'playing',
            currentTurn: 1
        });
    },

    // Subscribe to session changes in real-time
    subscribeToSession: function (roomCode, callback) {
        var docRef = this.db.collection('sessions').doc(roomCode);
        return docRef.onSnapshot(function (doc) {
            if (doc.exists) {
                callback(doc.data());
            }
        });
    },

    // Submit a player's turn decision
    submitTurn: function (roomCode, role, decisionData, currentTurn, newGameState) {
        var db = this.db;
        var self = this;
        var sessionRef = db.collection('sessions').doc(roomCode);
        var turnDocRef = sessionRef.collection('turns').doc(String(currentTurn));

        var turnUpdate = {};
        turnUpdate[role + 'Decision'] = decisionData;
        turnUpdate[role + 'SubmittedAt'] = firebase.firestore.FieldValue.serverTimestamp();

        var submissionUpdate = {};
        submissionUpdate['submissions.' + role] = true;
        submissionUpdate.updatedAt = firebase.firestore.FieldValue.serverTimestamp();
        
        return db.runTransaction(function (transaction) {
            return transaction.get(sessionRef).then(function (doc) {
                if (!doc.exists) throw new Error('Session not found');

                var data = doc.data();
                if (data.currentTurn !== currentTurn) {
                    throw new Error('This round is no longer active. Refresh the game state before submitting.');
                }
                if (data.submissions && data.submissions[role]) {
                    throw new Error('This role has already submitted for the current round.');
                }
                var requiredRoles = {
                    production: ['sales'],
                    purchasing: ['production'],
                    logistics: ['purchasing']
                }[role] || [];
                for (var i = 0; i < requiredRoles.length; i++) {
                    if (!data.submissions || !data.submissions[requiredRoles[i]]) {
                        throw new Error('Previous role must submit before ' + role + '.');
                    }
                }

                if (newGameState) {
                    submissionUpdate.gameState = self.mergeSubmittedGameState(role, data.gameState, newGameState);
                }

                transaction.set(turnDocRef, turnUpdate, { merge: true });
                transaction.update(sessionRef, submissionUpdate);
            });
        });
    },

    // Merge only the submitting role's state changes into the latest Firestore state.
    // This keeps a stale/reloaded tab from replacing earlier role updates in the same turn.
    mergeSubmittedGameState: function (role, latestState, submittedState) {
        if (!submittedState) return latestState;
        if (!latestState) return submittedState;

        var merged = Object.assign({}, latestState);

        var latestCompleted = latestState.completedModules || {};
        var submittedCompleted = submittedState.completedModules || {};
        merged.completedModules = {};
        ['sales', 'production', 'purchasing', 'logistics'].forEach(function (moduleName) {
            merged.completedModules[moduleName] = Boolean(latestCompleted[moduleName] || submittedCompleted[moduleName]);
        });
        merged.completedModules[role] = true;

        switch (role) {
            case 'sales':
                merged.nextDemandForecast = submittedState.nextDemandForecast;
                merged.nextForecastMethod = submittedState.nextForecastMethod;
                merged.nextStrategicChoices = submittedState.nextStrategicChoices;
                merged.salesData = Object.assign(
                    {},
                    latestState.salesData || {},
                    {
                        pendingForecast: submittedState.salesData && submittedState.salesData.pendingForecast,
                        pendingForecastMethod: submittedState.salesData && submittedState.salesData.pendingForecastMethod,
                        pendingStrategicDecisions: submittedState.salesData && submittedState.salesData.pendingStrategicDecisions
                    }
                );
                break;
            case 'production':
                merged.inventory = submittedState.inventory;
                merged.capacity = submittedState.capacity;
                merged.production = submittedState.production;
                merged.productionMRP = submittedState.productionMRP;
                merged.history = submittedState.history;
                merged.totalCost = submittedState.totalCost;
                break;
            case 'purchasing':
                merged.purchasing = submittedState.purchasing;
                break;
            case 'logistics':
                merged.logistics = submittedState.logistics;
                break;
        }

        var latestLog = latestState.crisisLog || [];
        var submittedLog = submittedState.crisisLog || [];
        var seen = {};
        merged.crisisLog = [];
        latestLog.concat(submittedLog).forEach(function (entry) {
            var key = JSON.stringify(entry);
            if (!seen[key]) {
                seen[key] = true;
                merged.crisisLog.push(entry);
            }
        });

        return merged;
    },

    // Advance to the next round (called when all submissions are in)
    advanceTurn: function (roomCode, newGameState, currentTurn, results) {
        var db = this.db;
        var sessionRef = db.collection('sessions').doc(roomCode);

        return db.runTransaction(function (transaction) {
            return transaction.get(sessionRef).then(function (doc) {
                if (!doc.exists) throw new Error('Session not found');

                var data = doc.data();
                var totalTurns = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.totalTurns) || 20;
                if (data.currentTurn !== currentTurn) {
                    throw new Error('This round has already been resolved.');
                }

                // Write results to the turn sub-document
                var turnRef = sessionRef.collection('turns').doc(String(currentTurn));
                transaction.set(turnRef, { results: results }, { merge: true });

                // Reset submissions
                var resetSubmissions = {
                    sales: false,
                    production: false,
                    purchasing: false,
                    logistics: false
                };

                if (currentTurn >= totalTurns) {
                    // Game over
                    transaction.update(sessionRef, {
                        gameState: newGameState,
                        submissions: resetSubmissions,
                        status: 'completed'
                    });
                } else {
                    // Advance turn
                    transaction.update(sessionRef, {
                        gameState: newGameState,
                        submissions: resetSubmissions,
                        currentTurn: currentTurn + 1,
                        lastRoundResults: results // Save results for players to see the summary screen
                    });
                }
            });
        });
    },

    // -------------------------------------------------------------------------
    // CLASSROOM MODE / ADMIN METHODS
    // -------------------------------------------------------------------------

    // Create a class and pre-generate N teams
    createClass: function (instructorName, numTeams) {
        var self = this;
        var db = this.db;
        
        return this.checkGameLimit(numTeams).then(function() {
            var classCode = generateRoomCode();
            var batch = db.batch();
            var initialState = createInitialGameState({
                classCode: classCode,
                demandScenarioSeed: classCode
            });

            // We omit creating a root 'classes' document to avoid Firestore permission issues.
            // The class is defined implicitly by the sessions sharing the same classCode.
            for (var i = 1; i <= numTeams; i++) {
                var roomCode = generateRoomCode();
                var sessionRef = db.collection('sessions').doc(roomCode);
                batch.set(sessionRef, {
                    roomCode: roomCode,
                    classCode: classCode,
                    teamName: 'Team ' + i,
                    demandScenarioSeed: classCode,
                    status: 'waiting_for_instructor', // New status for synchronized start
                    currentTurn: 0,
                    createdAt: firebase.firestore.FieldValue.serverTimestamp(),
                    players: { sales: null, production: null, purchasing: null, logistics: null },
                    gameState: initialState,
                    submissions: { sales: false, production: false, purchasing: false, logistics: false }
                });
            }

            return batch.commit().then(function () {
                return classCode;
            });
        });
    },

    // Subscribe to all teams within a class for the Admin Panel
    subscribeToClass: function (classCode, callback) {
        var query = this.db.collection('sessions').where('classCode', '==', classCode);
        return query.onSnapshot(function (snapshot) {
            var teams = [];
            snapshot.forEach(function (doc) {
                teams.push(doc.data());
            });
            callback(teams);
        });
    },

    // Start all teams in a class simultaneously and delete empty teams
    startClassGames: function (classCode) {
        var db = this.db;
        return db.collection('sessions').where('classCode', '==', classCode).get()
            .then(function (snapshot) {
                var batch = db.batch();
                snapshot.forEach(function (doc) {
                    var data = doc.data();
                    // Check if team is completely empty
                    var p = data.players;
                    var isEmpty = !p.sales && !p.production && !p.purchasing && !p.logistics;
                    
                    if (isEmpty) {
                        batch.delete(doc.ref);
                    } else {
                        batch.update(doc.ref, {
                            status: 'playing',
                            currentTurn: 1
                        });
                    }
                });
                return batch.commit();
            });
    },

    // Delete all sessions except the currently active class
    cleanupOldSessions: function (currentClassCode) {
        var db = this.db;
        return db.collection('sessions').get()
            .then(function (snapshot) {
                if (snapshot.empty) return 0;
                var batch = db.batch();
                var count = 0;
                snapshot.forEach(function (doc) {
                    var data = doc.data();
                    if (data.classCode !== currentClassCode) {
                        batch.delete(doc.ref);
                        count++;
                    }
                });
                if (count === 0) return 0;
                return batch.commit().then(function() { return count; });
            });
    }
};
