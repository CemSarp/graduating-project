// Multiplayer Sync Module — Firebase Realtime Database integration

// Sync manager class (used as a plain object in global scope)
const MultiplayerSync = {
    db: null,
    roomRef: null,
    roomCode: null,
    playerId: null,
    role: null,
    listeners: [],

    // Initialize connection
    init(roomCode, playerId, role) {
        if (typeof firebase === 'undefined' || !firebase.database) {
            console.warn('Firebase not available');
            return false;
        }
        this.db = firebase.database();
        this.roomCode = roomCode;
        this.playerId = playerId;
        this.role = role;
        this.roomRef = this.db.ref(`rooms/${roomCode}`);

        // Set up disconnect handler
        this.roomRef.child(`players/${playerId}/connected`).onDisconnect().set(false);
        this.roomRef.child(`players/${playerId}/connected`).set(true);

        return true;
    },

    // Listen for room state changes
    onRoomUpdate(callback) {
        if (!this.roomRef) return;
        const listener = this.roomRef.on('value', (snapshot) => {
            const data = snapshot.val();
            if (data) callback(data);
        });
        this.listeners.push({ ref: this.roomRef, event: 'value', listener });
    },

    // Submit a role's decision for the current round
    submitDecision(turn, roleDecision) {
        if (!this.roomRef) return Promise.reject('Not connected');
        return this.roomRef.child(`submissions/turn${turn}/${this.role}`).set({
            decision: roleDecision,
            submittedAt: firebase.database.ServerValue.TIMESTAMP,
            playerId: this.playerId
        }).then(() => {
            // Mark player as submitted
            return this.roomRef.child(`players/${this.playerId}/submitted`).set(true);
        });
    },

    // Check if all roles have submitted for a turn
    checkAllSubmitted(roomData, turn) {
        const submissions = roomData.submissions && roomData.submissions[`turn${turn}`];
        if (!submissions) return false;

        const players = roomData.players || {};
        const activeRoles = Object.values(players)
            .filter(p => p.connected)
            .map(p => p.role);

        return activeRoles.every(role => submissions[role]);
    },

    // Get all submissions for a turn
    getSubmissions(roomData, turn) {
        return (roomData.submissions && roomData.submissions[`turn${turn}`]) || {};
    },

    // Update shared game state (host only)
    updateGameState(newState) {
        if (!this.roomRef) return Promise.reject('Not connected');
        return this.roomRef.child('gameState').set(newState);
    },

    // Advance to next round (host only)
    advanceTurn(newTurn) {
        if (!this.roomRef) return Promise.reject('Not connected');
        return Promise.all([
            this.roomRef.child('currentTurn').set(newTurn),
            // Reset submitted flags for all players
            this.roomRef.child('players').once('value').then(snap => {
                const players = snap.val() || {};
                const updates = {};
                Object.keys(players).forEach(pid => {
                    updates[`players/${pid}/submitted`] = false;
                });
                return this.roomRef.update(updates);
            })
        ]);
    },

    // Submit investment vote
    submitVote(turn, investmentId) {
        if (!this.roomRef) return Promise.reject('Not connected');
        return this.roomRef.child(`votes/turn${turn}/${this.playerId}`).set({
            investmentId,
            role: this.role
        });
    },

    // Resolve investment vote (majority wins, random tiebreak)
    resolveVotes(roomData, turn) {
        const votes = roomData.votes && roomData.votes[`turn${turn}`];
        if (!votes) return null;

        const voteCounts = {};
        Object.values(votes).forEach(v => {
            voteCounts[v.investmentId] = (voteCounts[v.investmentId] || 0) + 1;
        });

        // Find max votes
        const maxVotes = Math.max(...Object.values(voteCounts));
        const winners = Object.keys(voteCounts).filter(id => voteCounts[id] === maxVotes);

        // Random tiebreak
        const winnerId = winners[Math.floor(Math.random() * winners.length)];
        return INVESTMENT_OPTIONS.find(o => o.id === winnerId);
    },

    // Set room status
    setStatus(status) {
        if (!this.roomRef) return Promise.reject('Not connected');
        return this.roomRef.child('status').set(status);
    },

    // Clean up listeners
    cleanup() {
        this.listeners.forEach(({ ref, event, listener }) => {
            ref.off(event, listener);
        });
        this.listeners = [];
        if (this.roomRef && this.playerId) {
            this.roomRef.child(`players/${this.playerId}/connected`).set(false);
        }
    },

    // Get connected player count
    getConnectedPlayers(roomData) {
        const players = roomData.players || {};
        return Object.values(players).filter(p => p.connected);
    },

    // Check if current player is host
    isHost(roomData) {
        return roomData.host === this.playerId;
    }
};
