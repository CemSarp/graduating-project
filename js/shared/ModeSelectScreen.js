// Mode Selection Screen — Single Player or Multiplayer
function ModeSelectScreen({ onSelectSinglePlayer, onSelectMultiplayer }) {
    return (
        <div className="min-h-screen gradient-bg flex items-center justify-center p-6">
            <div className="bg-white rounded-3xl card-shadow p-12 max-w-2xl w-full">
                <div className="text-center mb-10">
                    <h1 className="text-5xl font-bold text-gray-800 mb-4">Label & Co.</h1>
                    <h2 className="text-2xl text-gray-600 mb-2">Supply Chain Simulation</h2>
                    <p className="text-gray-500">Choose your game mode</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <button
                        onClick={onSelectSinglePlayer}
                        className="p-8 rounded-2xl border-3 border-gray-200 hover:border-purple-400 hover:shadow-xl transition-all text-left group"
                    >
                        <div className="text-center">
                            <span className="text-5xl block mb-4">👤</span>
                            <h3 className="text-2xl font-bold text-gray-800 mb-2">Single Player</h3>
                            <p className="text-sm text-gray-600">
                                Play all 4 roles yourself. Make decisions for Sales, Production, Purchasing, and Logistics each round.
                            </p>
                            <div className="mt-4 text-purple-600 font-medium group-hover:underline">
                                Start Solo Game →
                            </div>
                        </div>
                    </button>

                    <button
                        onClick={onSelectMultiplayer}
                        className="p-8 rounded-2xl border-3 border-gray-200 hover:border-blue-400 hover:shadow-xl transition-all text-left group"
                    >
                        <div className="text-center">
                            <span className="text-5xl block mb-4">👥</span>
                            <h3 className="text-2xl font-bold text-gray-800 mb-2">Multiplayer</h3>
                            <p className="text-sm text-gray-600">
                                4 players, 4 roles. Each player manages one department.
                                Decisions sync in real-time via Firebase.
                            </p>
                            <div className="mt-4 text-blue-600 font-medium group-hover:underline">
                                Join or Create Room →
                            </div>
                        </div>
                    </button>
                </div>
            </div>
        </div>
    );
}
