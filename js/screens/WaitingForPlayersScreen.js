// Waiting For Players Screen — shown after a player submits their turn
function WaitingForPlayersScreen({ roomCode, role, currentTurn, onTurnAdvance }) {
    const [session, setSession] = useState(null);
    const [advancing, setAdvancing] = useState(false);

    useEffect(function () {
        var unsubscribe = FirebaseService.subscribeToSession(roomCode, function (data) {
            setSession(data);

            // Check if game completed
            if (data.status === 'completed') {
                onTurnAdvance(data.gameState, data.currentTurn, true);
                return;
            }

            // Check if turn advanced (currentTurn increased beyond what we submitted)
            if (data.currentTurn > currentTurn) {
                onTurnAdvance(data.gameState, data.currentTurn, false);
                return;
            }
        });
        return function () {
            if (unsubscribe) unsubscribe();
        };
    }, [roomCode, currentTurn]);

    // When all 4 submissions are in and this is the "sales" role, trigger advanceTurn
    useEffect(function () {
        if (!session || advancing) return;
        var subs = session.submissions || {};
        var allSubmitted = MULTIPLAYER_ROLES.every(function (r) { return subs[r] === true; });

        if (allSubmitted && role === 'sales') {
            setAdvancing(true);
            // The sales player triggers the round resolution.
            // The actual game state computation happens in app.js via onTurnAdvance,
            // but we need to signal that all are ready. We call advanceTurn with current gameState.
            // app.js will handle computing results and calling FirebaseService.advanceTurn.
            onTurnAdvance(session.gameState, currentTurn, false, true);
        }
    }, [session, advancing, role, currentTurn]);

    var subs = session ? (session.submissions || {}) : {};

    return (
        <div className="min-h-screen bg-gray-900 flex items-center justify-center p-6">
            <div className="bg-gray-800 rounded-3xl shadow-2xl p-10 max-w-lg w-full border border-gray-700">
                <div className="text-center mb-6">
                    <h2 className="text-2xl font-bold text-white mb-2">
                        Round {currentTurn} Submitted!
                    </h2>
                    <p className="text-gray-400">Waiting for other players...</p>
                </div>

                {/* Submission checklist */}
                <div className="space-y-3 mb-8">
                    {MULTIPLAYER_ROLES.map(function (r) {
                        var info = ROLE_LABELS[r];
                        var submitted = subs[r] === true;

                        return (
                            <div
                                key={r}
                                className={`flex items-center justify-between p-4 rounded-xl border-2 transition-all ${
                                    submitted
                                        ? 'border-green-500 bg-green-900/20'
                                        : 'border-gray-600 bg-gray-700'
                                }`}
                            >
                                <div className="flex items-center gap-3">
                                    <span className="text-xl">{info.icon}</span>
                                    <span className="font-bold text-white">{info.name}</span>
                                </div>
                                {submitted ? (
                                    <span className="text-green-400 text-xl">&#10003;</span>
                                ) : (
                                    <span className="inline-block w-4 h-4 border-2 border-gray-400 border-t-transparent rounded-full animate-spin"></span>
                                )}
                            </div>
                        );
                    })}
                </div>

                {advancing && (
                    <div className="text-center p-4 bg-purple-900/30 rounded-xl border border-purple-600">
                        <p className="text-purple-300 font-medium">Processing round results...</p>
                    </div>
                )}

                <p className="text-center text-gray-500 text-xs mt-4">
                    Room: <span className="text-white font-mono">{roomCode}</span> | Round {currentTurn}
                </p>
            </div>
        </div>
    );
}
