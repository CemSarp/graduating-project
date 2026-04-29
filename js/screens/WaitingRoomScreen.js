// Waiting Room Screen — shows players joining, instructor can start
function WaitingRoomScreen({ roomCode, playerName, role, isInstructor, isIndependent, onGameStart, onBack }) {
    const [session, setSession] = useState(null);
    const [copied, setCopied] = useState(false);

    useEffect(function () {
        var unsubscribe = FirebaseService.subscribeToSession(roomCode, function (data) {
            setSession(data);
            if (data.status === 'playing') {
                onGameStart(data.gameState);
            }
        });
        return function () {
            if (unsubscribe) unsubscribe();
        };
    }, [roomCode]);

    const handleCopy = () => {
        navigator.clipboard.writeText(roomCode).then(function () {
            setCopied(true);
            setTimeout(function () { setCopied(false); }, 2000);
        });
    };

    const handleStart = () => {
        FirebaseService.startGame(roomCode);
    };

    const players = session ? session.players : { sales: null, production: null, purchasing: null, logistics: null };
    const allRolesFilled = MULTIPLAYER_ROLES.every(function (r) { return players[r] !== null; });

    return (
        <div className="min-h-screen gradient-bg flex items-center justify-center p-6">
            <div className="bg-gray-800 rounded-3xl shadow-2xl p-10 max-w-xl w-full border border-gray-700">
                {onBack && (
                    <div className="flex justify-end mb-6">
                        <button
                            onClick={onBack}
                            className="bg-gray-700 text-gray-200 font-medium px-5 py-2 rounded-full hover:bg-red-600 hover:text-white transition-colors"
                        >
                            Exit
                        </button>
                    </div>
                )}
                <div className="text-center mb-6">
                    <h2 className="text-2xl font-bold text-white mb-1">Waiting Room</h2>
                    <p className="text-gray-400 text-sm">
                        {isInstructor ? 'Share the room code with your students' : 'Waiting for other players to join'}
                    </p>
                </div>

                {/* Room code display */}
                <div className="text-center mb-8">
                    <p className="text-gray-400 text-xs uppercase tracking-wider mb-2">Room Code</p>
                    <div className="inline-flex items-center gap-3 bg-gray-700 rounded-xl px-6 py-4">
                        <span className="text-4xl font-mono font-bold text-purple-400 tracking-widest">{roomCode}</span>
                        <button
                            onClick={handleCopy}
                            className="bg-gray-600 text-white px-3 py-1 rounded-lg text-sm hover:bg-gray-500 transition-colors"
                        >
                            {copied ? 'Copied!' : 'Copy'}
                        </button>
                    </div>
                </div>

                {/* 2x2 role grid */}
                <div className="grid grid-cols-2 gap-4 mb-8">
                    {MULTIPLAYER_ROLES.map(function (r) {
                        var info = ROLE_LABELS[r];
                        var player = players[r];
                        var joined = player !== null;

                        return (
                            <div
                                key={r}
                                className={`p-4 rounded-xl border-2 text-center transition-all ${
                                    joined
                                        ? 'border-green-500 bg-green-900/20'
                                        : 'border-gray-600 bg-gray-700'
                                }`}
                            >
                                <span className="text-3xl block mb-2">{info.icon}</span>
                                <p className="font-bold text-white text-sm">{info.name}</p>
                                {joined ? (
                                    <p className="text-green-400 text-xs mt-1">{player.name}</p>
                                ) : (
                                    <div className="flex items-center justify-center gap-1 mt-1">
                                        <span className="inline-block w-2 h-2 bg-gray-500 rounded-full animate-pulse"></span>
                                        <span className="text-gray-400 text-xs">Waiting...</span>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>

                {/* Start / waiting message */}
                {(isInstructor || isIndependent) ? (
                    <button
                        onClick={handleStart}
                        disabled={!allRolesFilled}
                        className={`w-full font-bold text-xl px-8 py-4 rounded-full transition-all ${
                            allRolesFilled
                                ? 'bg-green-600 text-white hover:bg-green-700 hover:shadow-xl'
                                : 'bg-gray-600 text-gray-400 cursor-not-allowed'
                        }`}
                    >
                        {allRolesFilled ? 'Start Game' : 'Waiting for all 4 roles to fill...'}
                    </button>
                ) : (
                    <div className="text-center p-4 bg-gray-700 rounded-xl">
                        <p className="text-gray-300 font-medium">Waiting for instructor to start the game...</p>
                    </div>
                )}

                <p className="text-center text-gray-500 text-xs mt-4">
                    You are: <span className="text-white font-medium">{playerName}</span>
                    {!isInstructor && (
                        <span> ({ROLE_LABELS[role] ? ROLE_LABELS[role].name : role})</span>
                    )}
                </p>
            </div>
        </div>
    );
}
