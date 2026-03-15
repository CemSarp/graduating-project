// Lobby Screen — create/join room, select role
function LobbyScreen({ onGameStart, onBack }) {
    const [mode, setMode] = useState(null); // 'create' or 'join'
    const [roomCode, setRoomCode] = useState('');
    const [playerName, setPlayerName] = useState('');
    const [selectedRole, setSelectedRole] = useState(null);
    const [roomData, setRoomData] = useState(null);
    const [error, setError] = useState('');
    const [isConnected, setIsConnected] = useState(false);
    const [playerId, setPlayerId] = useState(null);

    // Check if Firebase is available
    const firebaseAvailable = typeof firebase !== 'undefined' && firebase.database;

    const handleCreateRoom = () => {
        if (!firebaseAvailable) {
            setError('Firebase not configured. Add your Firebase credentials to firebaseConfig.js');
            return;
        }
        if (!playerName.trim()) { setError('Enter your name'); return; }
        if (!selectedRole) { setError('Select a role'); return; }

        const code = generateRoomCode();
        const db = firebase.database();
        const newPlayerId = db.ref().push().key;

        const room = {
            code: code,
            host: newPlayerId,
            createdAt: firebase.database.ServerValue.TIMESTAMP,
            gameState: initialGameState,
            currentTurn: 1,
            status: 'waiting', // waiting, playing, finished
            players: {
                [newPlayerId]: {
                    name: playerName,
                    role: selectedRole,
                    connected: true,
                    submitted: false
                }
            },
            submissions: {}
        };

        db.ref(`rooms/${code}`).set(room)
            .then(() => {
                setRoomCode(code);
                setPlayerId(newPlayerId);
                setRoomData(room);
                setIsConnected(true);
                setError('');
                // Listen for room changes
                listenToRoom(code);
            })
            .catch(err => setError('Failed to create room: ' + err.message));
    };

    const handleJoinRoom = () => {
        if (!firebaseAvailable) {
            setError('Firebase not configured. Add your Firebase credentials to firebaseConfig.js');
            return;
        }
        if (!playerName.trim()) { setError('Enter your name'); return; }
        if (!roomCode.trim() || roomCode.length !== 6) { setError('Enter a valid 6-character room code'); return; }
        if (!selectedRole) { setError('Select a role'); return; }

        const db = firebase.database();
        const code = roomCode.toUpperCase();

        db.ref(`rooms/${code}`).once('value').then(snapshot => {
            const data = snapshot.val();
            if (!data) {
                setError('Room not found');
                return;
            }
            if (data.status !== 'waiting') {
                setError('Game already in progress');
                return;
            }

            // Check if role is taken
            const players = data.players || {};
            const roleTaken = Object.values(players).some(p => p.role === selectedRole);
            if (roleTaken) {
                setError(`${ROLE_LABELS[selectedRole].name} role is already taken`);
                return;
            }

            const newPlayerId = db.ref().push().key;
            db.ref(`rooms/${code}/players/${newPlayerId}`).set({
                name: playerName,
                role: selectedRole,
                connected: true,
                submitted: false
            }).then(() => {
                setPlayerId(newPlayerId);
                setRoomData(data);
                setIsConnected(true);
                setError('');
                listenToRoom(code);
            }).catch(err => setError('Failed to join: ' + err.message));
        });
    };

    const listenToRoom = (code) => {
        const db = firebase.database();
        db.ref(`rooms/${code}`).on('value', (snapshot) => {
            const data = snapshot.val();
            if (data) {
                setRoomData(data);
                if (data.status === 'playing') {
                    // Game started! Pass data to parent
                    onGameStart({
                        roomCode: code,
                        playerId,
                        role: selectedRole,
                        roomData: data
                    });
                }
            }
        });
    };

    const handleStartGame = () => {
        if (!firebaseAvailable) return;
        const db = firebase.database();
        const players = roomData.players || {};
        const playerCount = Object.keys(players).length;

        if (playerCount < 2) {
            setError('Need at least 2 players to start');
            return;
        }

        db.ref(`rooms/${roomCode}/status`).set('playing');
    };

    const getPlayerCount = () => roomData ? Object.keys(roomData.players || {}).length : 0;
    const getTakenRoles = () => {
        if (!roomData || !roomData.players) return [];
        return Object.values(roomData.players).map(p => p.role);
    };

    // Initial view: create or join
    if (!mode) {
        return (
            <div className="min-h-screen gradient-bg flex items-center justify-center p-6">
                <div className="bg-white rounded-3xl card-shadow p-12 max-w-lg w-full text-center">
                    <h1 className="text-3xl font-bold text-gray-800 mb-2">Multiplayer Lobby</h1>
                    <p className="text-gray-600 mb-8">Create a new game or join an existing room</p>

                    <div className="space-y-4">
                        <button
                            onClick={() => setMode('create')}
                            className="w-full bg-purple-600 text-white font-bold text-xl px-8 py-4 rounded-full hover:bg-purple-700 transition-all"
                        >
                            Create Room
                        </button>
                        <button
                            onClick={() => setMode('join')}
                            className="w-full bg-blue-600 text-white font-bold text-xl px-8 py-4 rounded-full hover:bg-blue-700 transition-all"
                        >
                            Join Room
                        </button>
                        <button
                            onClick={onBack}
                            className="w-full bg-gray-200 text-gray-700 font-bold text-lg px-8 py-3 rounded-full hover:bg-gray-300 transition-all"
                        >
                            ← Back
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    // Connected view: lobby
    if (isConnected && roomData) {
        const players = roomData.players || {};
        const isHost = roomData.host === playerId;

        return (
            <div className="min-h-screen gradient-bg flex items-center justify-center p-6">
                <div className="bg-white rounded-3xl card-shadow p-10 max-w-lg w-full">
                    <div className="text-center mb-6">
                        <h2 className="text-2xl font-bold text-gray-800">Room: {roomCode}</h2>
                        <p className="text-sm text-gray-500 mt-1">Share this code with other players</p>
                        <div className="mt-3 bg-gray-100 rounded-xl p-4 inline-block">
                            <span className="text-4xl font-mono font-bold text-purple-600 tracking-widest">{roomCode}</span>
                        </div>
                    </div>

                    <div className="mb-6">
                        <h3 className="text-sm font-bold text-gray-700 mb-3">Players ({getPlayerCount()}/4)</h3>
                        <div className="space-y-2">
                            {MULTIPLAYER_ROLES.map(role => {
                                const player = Object.values(players).find(p => p.role === role);
                                const roleInfo = ROLE_LABELS[role];
                                return (
                                    <div key={role} className={`p-3 rounded-lg flex items-center justify-between ${player ? 'bg-green-50 border border-green-200' : 'bg-gray-50 border border-gray-200'}`}>
                                        <div className="flex items-center gap-2">
                                            <span className="text-xl">{roleInfo.icon}</span>
                                            <span className="font-medium text-gray-800">{roleInfo.name}</span>
                                        </div>
                                        {player ? (
                                            <span className="text-sm text-green-600 font-medium">{player.name}</span>
                                        ) : (
                                            <span className="text-sm text-gray-400">Waiting...</span>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {isHost && (
                        <button
                            onClick={handleStartGame}
                            disabled={getPlayerCount() < 2}
                            className={`w-full font-bold text-xl px-8 py-4 rounded-full transition-all ${
                                getPlayerCount() >= 2
                                    ? 'gradient-bg text-white hover:shadow-2xl'
                                    : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                            }`}
                        >
                            {getPlayerCount() >= 2 ? 'Start Game' : 'Waiting for players...'}
                        </button>
                    )}

                    {!isHost && (
                        <div className="text-center p-4 bg-blue-50 rounded-xl">
                            <p className="text-blue-700 font-medium">Waiting for host to start the game...</p>
                        </div>
                    )}

                    {error && <p className="text-red-500 text-sm mt-3 text-center">{error}</p>}
                </div>
            </div>
        );
    }

    // Create/Join form view
    return (
        <div className="min-h-screen gradient-bg flex items-center justify-center p-6">
            <div className="bg-white rounded-3xl card-shadow p-10 max-w-lg w-full">
                <h2 className="text-2xl font-bold text-gray-800 mb-6 text-center">
                    {mode === 'create' ? 'Create Room' : 'Join Room'}
                </h2>

                <div className="space-y-4">
                    <div>
                        <label className="block text-gray-700 font-medium mb-1 text-sm">Your Name</label>
                        <input
                            type="text"
                            value={playerName}
                            onChange={(e) => setPlayerName(e.target.value)}
                            className="w-full border-2 border-gray-300 rounded-lg px-4 py-3 focus:border-purple-500 focus:outline-none"
                            placeholder="Enter your name"
                            maxLength={20}
                        />
                    </div>

                    {mode === 'join' && (
                        <div>
                            <label className="block text-gray-700 font-medium mb-1 text-sm">Room Code</label>
                            <input
                                type="text"
                                value={roomCode}
                                onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                                className="w-full border-2 border-gray-300 rounded-lg px-4 py-3 text-center text-2xl font-mono tracking-widest focus:border-blue-500 focus:outline-none"
                                placeholder="ABCD12"
                                maxLength={6}
                            />
                        </div>
                    )}

                    <div>
                        <label className="block text-gray-700 font-medium mb-2 text-sm">Select Your Role</label>
                        <div className="grid grid-cols-2 gap-3">
                            {MULTIPLAYER_ROLES.map(role => {
                                const info = ROLE_LABELS[role];
                                const isTaken = getTakenRoles().includes(role);
                                return (
                                    <button
                                        key={role}
                                        onClick={() => !isTaken && setSelectedRole(role)}
                                        disabled={isTaken}
                                        className={`p-4 rounded-xl border-2 transition-all text-center ${
                                            selectedRole === role
                                                ? 'border-purple-500 bg-purple-50'
                                                : isTaken
                                                    ? 'border-gray-200 bg-gray-100 opacity-50 cursor-not-allowed'
                                                    : 'border-gray-200 hover:border-purple-300'
                                        }`}
                                    >
                                        <span className="text-2xl block">{info.icon}</span>
                                        <span className="text-sm font-bold text-gray-800">{info.name}</span>
                                        {isTaken && <span className="text-xs text-red-500 block">Taken</span>}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {error && <p className="text-red-500 text-sm text-center">{error}</p>}

                    <button
                        onClick={mode === 'create' ? handleCreateRoom : handleJoinRoom}
                        className="w-full gradient-bg text-white font-bold text-xl px-8 py-4 rounded-full hover:shadow-2xl transition-all"
                    >
                        {mode === 'create' ? 'Create Room' : 'Join Room'}
                    </button>

                    <button
                        onClick={() => { setMode(null); setError(''); }}
                        className="w-full bg-gray-200 text-gray-700 font-medium px-6 py-2 rounded-full hover:bg-gray-300 transition-all"
                    >
                        ← Back
                    </button>
                </div>
            </div>
        </div>
    );
}
