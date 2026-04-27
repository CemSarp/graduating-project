// Screen for students to browse pre-created teams within an instructor's class
function ClassLobbyScreen({ classCode, onTeamJoined, onBack }) {
    const [teams, setTeams] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedTeam, setSelectedTeam] = useState(null);
    const [playerName, setPlayerName] = useState('');
    const [joinLoading, setJoinLoading] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (!classCode) return;
        const unsubscribe = FirebaseService.subscribeToClass(classCode, (updatedTeams) => {
            // Only show teams that haven't been deleted
            setTeams(updatedTeams.sort((a, b) => a.teamName.localeCompare(b.teamName, undefined, {numeric: true})));
            setLoading(false);
        });
        return () => unsubscribe();
    }, [classCode]);

    const handleJoinTeam = (role) => {
        if (!playerName.trim()) { setError('Please enter your name first'); return; }
        setJoinLoading(true);
        setError('');

        FirebaseService.joinSession(selectedTeam.roomCode, playerName.trim(), role, false, classCode)
            .then(res => {
                if (res.success) {
                    onTeamJoined({
                        roomCode: selectedTeam.roomCode,
                        role: role,
                        playerName: playerName.trim(),
                        isInstructor: false,
                        classCode: classCode
                    });
                } else if (res.isTaken) {
                    const confirmForce = window.confirm(`Role is currently taken by ${res.currentName}. Are you trying to rejoin after a disconnection? Click OK to take over.`);
                    if (confirmForce) {
                        FirebaseService.joinSession(selectedTeam.roomCode, playerName.trim(), role, true, classCode)
                            .then(forceRes => {
                                if (forceRes.success) {
                                    onTeamJoined({
                                        roomCode: selectedTeam.roomCode,
                                        role: role,
                                        playerName: playerName.trim(),
                                        isInstructor: false,
                                        classCode: classCode
                                    });
                                } else {
                                    setError('Force join failed: ' + forceRes.error);
                                }
                                setJoinLoading(false);
                            });
                    } else {
                        setJoinLoading(false);
                    }
                } else {
                    setError(res.error);
                    setJoinLoading(false);
                }
            })
            .catch(err => {
                setError('Failed to join: ' + err.message);
                setJoinLoading(false);
            });
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-gray-900 flex items-center justify-center p-6 text-white text-2xl animate-pulse">
                Loading Class Teams...
            </div>
        );
    }

    if (teams.length === 0) {
        return (
            <div className="min-h-screen bg-gray-900 flex flex-col items-center justify-center p-6 text-center">
                <div className="bg-gray-800 p-10 rounded-3xl border border-gray-700 shadow-2xl max-w-md w-full">
                    <h2 className="text-3xl font-bold text-white mb-4">Class Not Found</h2>
                    <p className="text-gray-400 mb-8">No teams were found for class code <strong className="text-indigo-400">{classCode}</strong>.</p>
                    <button onClick={onBack} className="w-full bg-indigo-600 text-white font-bold px-6 py-3 rounded-full hover:bg-indigo-700">Back to Lobby</button>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-900 text-white p-6">
            <div className="max-w-6xl mx-auto">
                <div className="flex items-center justify-between mb-8">
                    <div>
                        <h1 className="text-4xl font-bold text-white mb-2">Class Lobby</h1>
                        <p className="text-gray-400 text-lg">Class Code: <span className="font-mono text-indigo-400 bg-gray-800 px-3 py-1 rounded-lg ml-2 tracking-widest">{classCode}</span></p>
                    </div>
                    <button onClick={onBack} className="bg-gray-800 border border-gray-700 text-white px-6 py-3 rounded-xl hover:bg-gray-700 font-bold transition-all">
                        ← Leave Class
                    </button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4">
                        {teams.map(team => {
                            const p = team.players;
                            const filledCount = [p.sales, p.production, p.purchasing, p.logistics].filter(Boolean).length;
                            const isSelected = selectedTeam && selectedTeam.roomCode === team.roomCode;
                            
                            let statusBadge = null;
                            if (team.status === 'playing') statusBadge = <span className="bg-green-600/20 text-green-400 px-2 py-1 rounded text-xs font-bold border border-green-600/50">Playing</span>;
                            else if (filledCount === 4) statusBadge = <span className="bg-blue-600/20 text-blue-400 px-2 py-1 rounded text-xs font-bold border border-blue-600/50">Full</span>;
                            else statusBadge = <span className="bg-purple-600/20 text-purple-400 px-2 py-1 rounded text-xs font-bold border border-purple-600/50">{4 - filledCount} Spots Open</span>;

                            return (
                                <button
                                    key={team.roomCode}
                                    onClick={() => { setSelectedTeam(team); setError(''); }}
                                    className={`text-left p-5 rounded-2xl border-2 transition-all ${isSelected ? 'border-indigo-500 bg-indigo-900/30 shadow-[0_0_20px_rgba(99,102,241,0.2)]' : 'border-gray-700 bg-gray-800 hover:border-gray-500 hover:bg-gray-700/50'}`}
                                >
                                    <div className="flex justify-between items-start mb-4">
                                        <h3 className="text-xl font-bold">{team.teamName}</h3>
                                        {statusBadge}
                                    </div>
                                    <div className="flex space-x-2 text-xl">
                                        <span className={`opacity-${p.sales ? '100' : '30 grayscale'}`} title={p.sales ? `Sales: ${p.sales.name}` : 'Sales Open'}>📈</span>
                                        <span className={`opacity-${p.production ? '100' : '30 grayscale'}`} title={p.production ? `Production: ${p.production.name}` : 'Production Open'}>⚙️</span>
                                        <span className={`opacity-${p.purchasing ? '100' : '30 grayscale'}`} title={p.purchasing ? `Purchasing: ${p.purchasing.name}` : 'Purchasing Open'}>🛒</span>
                                        <span className={`opacity-${p.logistics ? '100' : '30 grayscale'}`} title={p.logistics ? `Logistics: ${p.logistics.name}` : 'Logistics Open'}>🚚</span>
                                    </div>
                                </button>
                            );
                        })}
                    </div>

                    <div className="lg:col-span-1">
                        <div className="bg-gray-800 rounded-3xl border border-gray-700 p-6 sticky top-6">
                            {!selectedTeam ? (
                                <div className="text-center text-gray-400 py-12">
                                    <div className="text-5xl mb-4">👈</div>
                                    Select a team from the list to join
                                </div>
                            ) : (
                                <div>
                                    <h3 className="text-2xl font-bold text-white mb-2">{selectedTeam.teamName}</h3>
                                    <p className="text-gray-400 text-sm mb-6">Team Code: <span className="font-mono text-gray-300">{selectedTeam.roomCode}</span></p>

                                    {selectedTeam.status === 'playing' && (
                                        <div className="bg-amber-900/30 border border-amber-500/50 text-amber-200 p-4 rounded-xl mb-6 text-sm">
                                            This team has already started playing. You can only take over an existing role if you disconnected.
                                        </div>
                                    )}

                                    <div className="mb-6">
                                        <label className="block text-gray-300 font-bold mb-2">Your Name</label>
                                        <input
                                            type="text"
                                            value={playerName}
                                            onChange={(e) => setPlayerName(e.target.value)}
                                            className="w-full bg-gray-900 border border-gray-600 text-white rounded-xl px-4 py-3 focus:border-indigo-500 focus:outline-none"
                                            placeholder="Enter your name"
                                            maxLength={20}
                                        />
                                    </div>

                                    <div className="space-y-3">
                                        <label className="block text-gray-300 font-bold mb-2">Select Role to Join</label>
                                        {MULTIPLAYER_ROLES.map(role => {
                                            const info = ROLE_LABELS[role];
                                            const isTaken = selectedTeam.players[role] !== null;
                                            return (
                                                <button
                                                    key={role}
                                                    onClick={() => handleJoinTeam(role)}
                                                    disabled={joinLoading}
                                                    className={`w-full flex items-center p-4 rounded-xl border transition-all ${isTaken ? 'border-gray-600 bg-gray-900/50 hover:border-amber-500' : 'border-gray-600 bg-gray-700 hover:border-indigo-500 hover:bg-gray-600'}`}
                                                >
                                                    <span className="text-3xl mr-4">{info.icon}</span>
                                                    <div className="text-left flex-1">
                                                        <div className="font-bold text-white">{info.name}</div>
                                                        <div className={`text-sm ${isTaken ? 'text-amber-500 font-medium' : 'text-green-400'}`}>
                                                            {isTaken ? `Taken by ${selectedTeam.players[role].name} (Click to reclaim)` : 'Available'}
                                                        </div>
                                                    </div>
                                                </button>
                                            );
                                        })}
                                    </div>
                                    {error && <p className="text-red-400 text-sm text-center mt-6 font-bold">{error}</p>}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
