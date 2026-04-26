// Lobby Screen — Create or Join a Firestore multiplayer session
function LobbyScreen({ onSessionReady }) {
    const [view, setView] = useState('menu'); // 'menu' | 'create' | 'join'
    const [name, setName] = useState('');
    const [roomCode, setRoomCode] = useState('');
    const [selectedRole, setSelectedRole] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleCreate = () => {
        if (!name.trim()) { setError('Please enter your name'); return; }
        setLoading(true);
        setError('');

        FirebaseService.createSession(name.trim())
            .then(function (code) {
                onSessionReady({
                    roomCode: code,
                    role: 'instructor',
                    playerName: name.trim(),
                    isInstructor: true
                });
            })
            .catch(function (err) {
                setError('Failed to create session: ' + err.message);
                setLoading(false);
            });
    };

    const handleJoin = () => {
        if (!name.trim()) { setError('Please enter your name'); return; }
        if (!roomCode.trim() || roomCode.trim().length !== 6) { setError('Enter a valid 6-character room code'); return; }
        if (!selectedRole) { setError('Please select a role'); return; }
        setLoading(true);
        setError('');

        FirebaseService.joinSession(roomCode.trim().toUpperCase(), name.trim(), selectedRole)
            .then(function (result) {
                if (result.success) {
                    onSessionReady({
                        roomCode: roomCode.trim().toUpperCase(),
                        role: selectedRole,
                        playerName: name.trim(),
                        isInstructor: false
                    });
                } else {
                    setError(result.error);
                    setLoading(false);
                }
            })
            .catch(function (err) {
                setError('Failed to join: ' + err.message);
                setLoading(false);
            });
    };

    // Main menu
    if (view === 'menu') {
        return (
            <div className="min-h-screen bg-gray-900 flex items-center justify-center p-6">
                <div className="bg-gray-800 rounded-3xl shadow-2xl p-12 max-w-lg w-full text-center border border-gray-700">
                    <h1 className="text-5xl font-bold text-white mb-2">Label & Co.</h1>
                    <p className="text-gray-400 mb-10">Multiplayer Supply Chain Simulation</p>

                    <div className="space-y-4">
                        <button
                            onClick={() => setView('create')}
                            className="w-full bg-purple-600 text-white font-bold text-xl px-8 py-4 rounded-full hover:bg-purple-700 hover:shadow-xl transition-all"
                        >
                            Create Session
                        </button>
                        <button
                            onClick={() => setView('join')}
                            className="w-full bg-blue-600 text-white font-bold text-xl px-8 py-4 rounded-full hover:bg-blue-700 hover:shadow-xl transition-all"
                        >
                            Join Session
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    // Create session form
    if (view === 'create') {
        return (
            <div className="min-h-screen bg-gray-900 flex items-center justify-center p-6">
                <div className="bg-gray-800 rounded-3xl shadow-2xl p-10 max-w-lg w-full border border-gray-700">
                    <h2 className="text-2xl font-bold text-white mb-6 text-center">Create Session</h2>

                    <div className="space-y-4">
                        <div>
                            <label className="block text-gray-300 font-medium mb-1 text-sm">Your Name</label>
                            <input
                                type="text"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                className="w-full bg-gray-700 border-2 border-gray-600 text-white rounded-lg px-4 py-3 focus:border-purple-500 focus:outline-none"
                                placeholder="Instructor name"
                                maxLength={20}
                            />
                        </div>

                        {error && <p className="text-red-400 text-sm text-center">{error}</p>}

                        <button
                            onClick={handleCreate}
                            disabled={loading}
                            className={`w-full font-bold text-xl px-8 py-4 rounded-full transition-all ${
                                loading
                                    ? 'bg-gray-600 text-gray-400 cursor-not-allowed'
                                    : 'bg-purple-600 text-white hover:bg-purple-700 hover:shadow-xl'
                            }`}
                        >
                            {loading ? 'Creating...' : 'Create Session'}
                        </button>

                        <button
                            onClick={() => { setView('menu'); setError(''); }}
                            className="w-full bg-gray-700 text-gray-300 font-medium px-6 py-2 rounded-full hover:bg-gray-600 transition-all"
                        >
                            Back
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    // Join session form
    return (
        <div className="min-h-screen bg-gray-900 flex items-center justify-center p-6">
            <div className="bg-gray-800 rounded-3xl shadow-2xl p-10 max-w-lg w-full border border-gray-700">
                <h2 className="text-2xl font-bold text-white mb-6 text-center">Join Session</h2>

                <div className="space-y-4">
                    <div>
                        <label className="block text-gray-300 font-medium mb-1 text-sm">Room Code</label>
                        <input
                            type="text"
                            value={roomCode}
                            onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                            className="w-full bg-gray-700 border-2 border-gray-600 text-white rounded-lg px-4 py-3 text-center text-2xl font-mono tracking-widest focus:border-blue-500 focus:outline-none"
                            placeholder="ABC123"
                            maxLength={6}
                        />
                    </div>

                    <div>
                        <label className="block text-gray-300 font-medium mb-1 text-sm">Your Name</label>
                        <input
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            className="w-full bg-gray-700 border-2 border-gray-600 text-white rounded-lg px-4 py-3 focus:border-blue-500 focus:outline-none"
                            placeholder="Your name"
                            maxLength={20}
                        />
                    </div>

                    <div>
                        <label className="block text-gray-300 font-medium mb-2 text-sm">Select Your Role</label>
                        <div className="grid grid-cols-2 gap-3">
                            {MULTIPLAYER_ROLES.map(function (role) {
                                const info = ROLE_LABELS[role];
                                return (
                                    <button
                                        key={role}
                                        onClick={() => setSelectedRole(role)}
                                        className={`p-4 rounded-xl border-2 transition-all text-center ${
                                            selectedRole === role
                                                ? 'border-blue-500 bg-blue-900/40'
                                                : 'border-gray-600 hover:border-blue-400 bg-gray-700'
                                        }`}
                                    >
                                        <span className="text-2xl block">{info.icon}</span>
                                        <span className="text-sm font-bold text-white">{info.name}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {error && <p className="text-red-400 text-sm text-center">{error}</p>}

                    <button
                        onClick={handleJoin}
                        disabled={loading}
                        className={`w-full font-bold text-xl px-8 py-4 rounded-full transition-all ${
                            loading
                                ? 'bg-gray-600 text-gray-400 cursor-not-allowed'
                                : 'bg-blue-600 text-white hover:bg-blue-700 hover:shadow-xl'
                        }`}
                    >
                        {loading ? 'Joining...' : 'Join Session'}
                    </button>

                    <button
                        onClick={() => { setView('menu'); setError(''); }}
                        className="w-full bg-gray-700 text-gray-300 font-medium px-6 py-2 rounded-full hover:bg-gray-600 transition-all"
                    >
                        Back
                    </button>
                </div>
            </div>
        </div>
    );
}
