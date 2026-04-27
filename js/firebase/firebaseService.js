// Firebase Firestore Service for Label & Co. multiplayer
// Plain JS — no JSX, no imports. Exposes global FirebaseService object.

var FirebaseService = {
    db: null,

    // Initialize Firebase app and get Firestore instance
    init: function () {
        try {
            if (typeof firebase === 'undefined') {
                console.warn('Firebase SDK not loaded');
                return false;
            }
            if (!firebase.apps || firebase.apps.length === 0) {
                firebase.initializeApp(FIREBASE_CONFIG);
            }
            this.db = firebase.firestore();
            console.log('FirebaseService initialized (Firestore)');
            return true;
        } catch (e) {
            console.warn('FirebaseService init failed:', e.message);
            return false;
        }
    },

    // Create a new multiplayer session (instructor)
    createSession: function (instructorName) {
        var db = this.db;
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
    },

    // Join an existing session as a player
    joinSession: function (roomCode, playerName, role) {
        var db = this.db;
        var code = roomCode.toUpperCase();
        var docRef = db.collection('sessions').doc(code);

        return docRef.get().then(function (doc) {
            if (!doc.exists) {
                return { success: false, error: 'Room not found' };
            }
            var data = doc.data();
            if (data.status !== 'lobby') {
                return { success: false, error: 'Game already in progress' };
            }
            if (data.players[role] !== null) {
                return { success: false, error: 'That role is already taken' };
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
        var turnDocRef = db.collection('sessions').doc(roomCode)
            .collection('turns').doc(String(currentTurn));

        var turnUpdate = {};
        turnUpdate[role + 'Decision'] = decisionData;

        var submissionUpdate = {};
        submissionUpdate['submissions.' + role] = true;
        
        if (newGameState) {
            submissionUpdate['gameState'] = newGameState;
        }

        return turnDocRef.set(turnUpdate, { merge: true })
            .then(function () {
                return db.collection('sessions').doc(roomCode).update(submissionUpdate);
            });
    },

    // Advance to the next turn (called when all submissions are in)
    advanceTurn: function (roomCode, newGameState, currentTurn, results) {
        var db = this.db;
        var sessionRef = db.collection('sessions').doc(roomCode);

        return db.runTransaction(function (transaction) {
            return transaction.get(sessionRef).then(function (doc) {
                if (!doc.exists) throw new Error('Session not found');

                var data = doc.data();
                var totalTurns = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.totalTurns) || 20;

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
    }
};
