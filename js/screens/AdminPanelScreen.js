// Admin Panel Screen — Instructor dashboard for monitoring all teams in a class
function AdminPanelScreen({ classCode, onBack }) {
    const [teams, setTeams] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!classCode) return;
        const unsubscribe = FirebaseService.subscribeToClass(classCode, (updatedTeams) => {
            // Sort by net worth descending (leaderboard)
            setTeams(updatedTeams.sort((a, b) => b.gameState.financials.netWorth - a.gameState.financials.netWorth));
            setLoading(false);
        });
        return () => unsubscribe();
    }, [classCode]);

    const handleStartAll = () => {
        const confirmStart = window.confirm("Are you sure you want to start the simulation? Empty teams will be deleted.");
        if (confirmStart) {
            FirebaseService.startClassGames(classCode)
                .then(() => alert('All active teams started!'))
                .catch(err => alert('Failed to start teams: ' + err.message));
        }
    };

    const handleCleanup = () => {
        const confirmClean = window.confirm("This will permanently delete ALL active multiplayer sessions across the entire game database, EXCEPT for the teams in this current class. Proceed?");
        if (confirmClean) {
            FirebaseService.cleanupOldSessions(classCode)
                .then((count) => alert(`Successfully cleaned up ${count} other sessions.`))
                .catch(err => alert('Cleanup failed: ' + err.message));
        }
    };

    if (loading) {
        return <div className="min-h-screen gradient-bg flex items-center justify-center p-6 text-white text-2xl animate-pulse">Loading Admin Panel...</div>;
    }

    const allStarted = teams.length > 0 && teams.every(t => t.status !== 'waiting_for_instructor');

    return (
        <div className="min-h-screen gradient-bg text-white p-6">
            <div className="max-w-7xl mx-auto">
                <div className="flex flex-col md:flex-row items-center justify-between mb-8 bg-gray-800 p-6 rounded-3xl border border-gray-700 shadow-xl">
                    <div>
                        <h1 className="text-4xl font-bold text-white mb-2">Classroom Admin Panel</h1>
                        <p className="text-gray-400 text-lg">
                            Class Code: <span className="font-mono text-indigo-400 bg-gray-900 px-3 py-1 rounded-lg ml-2 tracking-widest">{classCode}</span>
                            <span className="ml-4 text-sm bg-gray-700 px-3 py-1 rounded-full">{teams.length} Active Teams</span>
                        </p>
                    </div>
                    <div className="flex space-x-4 mt-6 md:mt-0">
                        {!allStarted && (
                            <button onClick={handleStartAll} className="bg-green-600 text-white px-8 py-3 rounded-xl hover:bg-green-700 font-bold transition-all shadow-lg hover:shadow-green-600/30 flex items-center">
                                <span className="mr-2">▶️</span> Start All Teams
                            </button>
                        )}
                        <button onClick={handleCleanup} className="bg-red-900/50 text-red-300 border border-red-700/50 px-6 py-3 rounded-xl hover:bg-red-800/50 font-bold transition-all">
                            🗑️ DB Cleanup
                        </button>
                        <button onClick={onBack} className="bg-gray-700 text-white px-6 py-3 rounded-xl hover:bg-gray-600 font-bold transition-all">
                            Exit
                        </button>
                    </div>
                </div>

                {teams.length === 0 ? (
                    <div className="text-center py-20 bg-gray-800 rounded-3xl border border-gray-700">
                        <p className="text-2xl text-gray-400 mb-4">No active teams found.</p>
                        <p className="text-gray-500">Wait for students to join or ensure teams were generated properly.</p>
                    </div>
                ) : (
                    <div className="bg-gray-800 rounded-3xl border border-gray-700 overflow-hidden shadow-2xl">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="bg-gray-900/80 border-b border-gray-700 text-gray-400">
                                    <th className="p-4 font-bold uppercase tracking-wider">Rank</th>
                                    <th className="p-4 font-bold uppercase tracking-wider">Team Name</th>
                                    <th className="p-4 font-bold uppercase tracking-wider">Status</th>
                                    <th className="p-4 font-bold uppercase tracking-wider">Net Worth</th>
                                    <th className="p-4 font-bold uppercase tracking-wider">Players (Sa/Pr/Pu/Lo)</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-700">
                                {teams.map((team, index) => {
                                    const p = team.players;
                                    const fin = team.gameState.financials;
                                    const isCompleted = team.status === 'completed';
                                    
                                    let statusEl;
                                    if (team.status === 'waiting_for_instructor') statusEl = <span className="text-amber-400 bg-amber-400/10 px-2 py-1 rounded text-xs">Waiting</span>;
                                    else if (isCompleted) statusEl = <span className="text-purple-400 bg-purple-400/10 px-2 py-1 rounded text-xs font-bold">Finished</span>;
                                    else statusEl = <span className="text-green-400 bg-green-400/10 px-2 py-1 rounded text-xs">Round {team.currentTurn} / {GAME_CONFIG.totalTurns}</span>;

                                    return (
                                        <tr key={team.roomCode} className="hover:bg-gray-700/30 transition-colors">
                                            <td className="p-4">
                                                <span className={`inline-flex items-center justify-center w-8 h-8 rounded-full font-bold ${index === 0 ? 'bg-yellow-500/20 text-yellow-500 border border-yellow-500/50' : index === 1 ? 'bg-gray-300/20 text-gray-300 border border-gray-300/50' : index === 2 ? 'bg-amber-700/30 text-amber-500 border border-amber-700/50' : 'bg-gray-800 text-gray-500'}`}>
                                                    {index + 1}
                                                </span>
                                            </td>
                                            <td className="p-4">
                                                <div className="font-bold text-lg">{team.teamName}</div>
                                                <div className="text-xs text-gray-500 font-mono mt-1">Room: {team.roomCode}</div>
                                            </td>
                                            <td className="p-4">{statusEl}</td>
                                            <td className="p-4">
                                                <span className={`font-mono text-lg font-bold ${fin.netWorth >= 100000 ? 'text-green-400' : 'text-red-400'}`}>
                                                    ₺{fin.netWorth.toLocaleString()}
                                                </span>
                                            </td>
                                            <td className="p-4">
                                                <div className="flex space-x-2 text-sm">
                                                    <span className={`w-8 h-8 flex items-center justify-center rounded-full border ${p.sales ? 'bg-indigo-900/50 border-indigo-500 text-white' : 'bg-gray-800 border-gray-600 text-gray-600'}`} title={p.sales?.name || 'Empty'}>Sa</span>
                                                    <span className={`w-8 h-8 flex items-center justify-center rounded-full border ${p.production ? 'bg-blue-900/50 border-blue-500 text-white' : 'bg-gray-800 border-gray-600 text-gray-600'}`} title={p.production?.name || 'Empty'}>Pr</span>
                                                    <span className={`w-8 h-8 flex items-center justify-center rounded-full border ${p.purchasing ? 'bg-emerald-900/50 border-emerald-500 text-white' : 'bg-gray-800 border-gray-600 text-gray-600'}`} title={p.purchasing?.name || 'Empty'}>Pu</span>
                                                    <span className={`w-8 h-8 flex items-center justify-center rounded-full border ${p.logistics ? 'bg-amber-900/50 border-amber-500 text-white' : 'bg-gray-800 border-gray-600 text-gray-600'}`} title={p.logistics?.name || 'Empty'}>Lo</span>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}
