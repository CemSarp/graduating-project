// Lobby Screen — Main entry point for Multiplayer (Classroom, Independent, Admin)
function LobbyScreen({ onSessionReady, onJoinClass, onInstructorAccess, onBack }) {
    const [view, setView] = useState('menu'); // 'menu' | 'join_class' | 'independent' | 'instructor_pin' | 'create_class' | 'create_indep' | 'join_indep'
    const [name, setName] = useState('');
    const [roomCode, setRoomCode] = useState('');
    const [classCode, setClassCode] = useState('');
    const [pin, setPin] = useState('');
    const [numTeams, setNumTeams] = useState(10);
    const [selectedRole, setSelectedRole] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    // -- Independent Multiplayer Methods --
    const handleCreateIndependent = () => {
        if (!name.trim()) { setError('Please enter your name'); return; }
        if (!selectedRole) { setError('Please select a role to play as'); return; }
        setLoading(true);
        setError('');

        FirebaseService.createSession(name.trim())
            .then(function (code) {
                // Automatically join the newly created room
                return FirebaseService.joinSession(code, name.trim(), selectedRole, false).then(function(res) {
                    if (res.success) {
                        onSessionReady({
                            roomCode: code,
                            role: selectedRole,
                            playerName: name.trim(),
                            isInstructor: false // They are a player, not an observer
                        });
                    } else {
                        throw new Error(res.error);
                    }
                });
            })
            .catch(function (err) {
                setError('Failed to create room: ' + err.message);
                setLoading(false);
            });
    };

    const handleJoinIndependent = () => {
        if (!name.trim()) { setError('Please enter your name'); return; }
        if (!roomCode.trim() || roomCode.trim().length !== 6) { setError('Enter a valid 6-character room code'); return; }
        if (!selectedRole) { setError('Please select a role'); return; }
        setLoading(true);
        setError('');

        FirebaseService.joinSession(roomCode.trim().toUpperCase(), name.trim(), selectedRole, false)
            .then(function (result) {
                if (result.success) {
                    onSessionReady({
                        roomCode: roomCode.trim().toUpperCase(),
                        role: selectedRole,
                        playerName: name.trim(),
                        isInstructor: false
                    });
                } else if (result.isTaken) {
                    // Let them force join
                    const confirmForce = window.confirm(`Role is currently taken by ${result.currentName}. Are you trying to rejoin after a disconnection? Click OK to take over.`);
                    if (confirmForce) {
                        FirebaseService.joinSession(roomCode.trim().toUpperCase(), name.trim(), selectedRole, true)
                            .then(res => {
                                if (res.success) {
                                    onSessionReady({
                                        roomCode: roomCode.trim().toUpperCase(),
                                        role: selectedRole,
                                        playerName: name.trim(),
                                        isInstructor: false
                                    });
                                } else {
                                    setError('Force join failed: ' + res.error);
                                }
                                setLoading(false);
                            });
                    } else {
                        setLoading(false);
                    }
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

    // -- Instructor Methods --
    const handleVerifyPin = () => {
        const expectedPin = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.instructorPin) ? GAME_CONFIG.instructorPin : 'admin1234';
        if (pin === expectedPin) {
            setError('');
            setPin('');
            setView('create_class');
        } else {
            setError('Invalid PIN');
        }
    };

    const handleCreateClass = () => {
        if (!name.trim()) { setError('Please enter your name'); return; }
        const teams = parseInt(numTeams);
        if (isNaN(teams) || teams < 1 || teams > 40) { setError('Teams must be between 1 and 40'); return; }
        
        setLoading(true);
        setError('');
        onInstructorAccess(name.trim(), teams);
    };

    // -- Component Helpers --
    const renderBackButton = (targetView = 'menu') => (
        <button
            onClick={() => { setView(targetView); setError(''); }}
            className="w-full bg-gray-200 text-gray-700 font-medium px-6 py-2 rounded-full hover:bg-gray-300 transition-all mt-4"
        >
            Back
        </button>
    );

    // ==========================================
    // RENDER VIEWS
    // ==========================================

    if (view === 'menu') {
        return (
            <div className="min-h-screen gradient-bg flex items-center justify-center p-6">
                <div className="bg-white rounded-3xl card-shadow p-12 max-w-lg w-full text-center">
                    {onBack && (
                        <button
                            onClick={onBack}
                            className="mb-8 inline-flex items-center text-gray-600 font-medium hover:text-purple-700 transition-colors"
                        >
                            ← Back
                        </button>
                    )}
                    <h1 className="text-5xl font-bold text-gray-800 mb-2">Label & Co.</h1>
                    <p className="text-gray-500 mb-10">Multiplayer Supply Chain Simulation</p>

                    <div className="space-y-4">
                        <button
                            onClick={() => setView('join_class')}
                            className="w-full gradient-bg text-white font-bold text-xl px-8 py-4 rounded-full hover:shadow-2xl transform hover:scale-105 transition-all"
                        >
                            👨‍🎓 Join Class
                        </button>
                        <button
                            onClick={() => setView('independent')}
                            className="w-full bg-blue-600 text-white font-bold text-xl px-8 py-4 rounded-full hover:bg-blue-700 hover:shadow-xl transition-all"
                        >
                            🎲 Independent Room
                        </button>
                        <div className="pt-6 border-t border-gray-200 mt-6">
                            <button
                                onClick={() => setView('instructor_pin')}
                                className="w-full bg-gray-100 text-gray-700 font-bold text-lg px-8 py-3 rounded-full hover:bg-purple-100 hover:text-purple-700 transition-all"
                            >
                                👨‍🏫 Instructor Access
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    if (view === 'join_class') {
        return (
            <div className="min-h-screen gradient-bg flex items-center justify-center p-6">
                <div className="bg-white rounded-3xl card-shadow p-10 max-w-lg w-full text-center">
                    <h2 className="text-3xl font-bold text-gray-800 mb-6">Join Class</h2>
                    <p className="text-gray-500 mb-6">Enter the class code provided by your instructor.</p>
                    <input
                        type="text"
                        value={classCode}
                        onChange={(e) => setClassCode(e.target.value.toUpperCase())}
                        className="w-full bg-white border-2 border-gray-200 text-gray-800 rounded-lg px-4 py-4 text-center text-3xl font-mono tracking-widest focus:border-indigo-500 focus:outline-none mb-6"
                        placeholder="CLASS1"
                        maxLength={6}
                    />
                    <button
                        onClick={() => {
                            if (classCode.trim().length < 3) setError('Invalid code');
                            else onJoinClass(classCode.trim());
                        }}
                        className="w-full bg-indigo-600 text-white font-bold text-xl px-8 py-4 rounded-full hover:bg-indigo-700 transition-all mb-2"
                    >
                        Browse Teams
                    </button>
                    {error && <p className="text-red-400 text-sm mb-4">{error}</p>}
                    {renderBackButton()}
                </div>
            </div>
        );
    }

    if (view === 'independent') {
        return (
            <div className="min-h-screen gradient-bg flex items-center justify-center p-6">
                <div className="bg-white rounded-3xl card-shadow p-10 max-w-lg w-full text-center">
                    <h2 className="text-2xl font-bold text-gray-800 mb-6">Independent Room</h2>
                    <div className="space-y-4">
                        <button
                            onClick={() => setView('create_indep')}
                            className="w-full bg-blue-600 text-white font-bold text-xl px-8 py-4 rounded-full hover:bg-blue-700 transition-all"
                        >
                            Create New Room
                        </button>
                        <button
                            onClick={() => setView('join_indep')}
                            className="w-full bg-green-600 text-white font-bold text-xl px-8 py-4 rounded-full hover:bg-green-700 transition-all"
                        >
                            Join Existing Room
                        </button>
                    </div>
                    {renderBackButton()}
                </div>
            </div>
        );
    }

    // -- Independent Create / Join Views (Preserved from old implementation) --
    if (view === 'create_indep') {
        return (
            <div className="min-h-screen gradient-bg flex items-center justify-center p-6">
                <div className="bg-white rounded-3xl card-shadow p-10 max-w-lg w-full">
                    <h2 className="text-2xl font-bold text-gray-800 mb-6 text-center">Create Room</h2>
                    <div className="space-y-4">
                        <div>
                            <label className="block text-gray-700 font-medium mb-1 text-sm">Your Name</label>
                            <input
                                type="text"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                className="w-full bg-white border-2 border-gray-200 text-gray-800 rounded-lg px-4 py-3 mb-2 focus:border-blue-500 focus:outline-none"
                                placeholder="Your name"
                                maxLength={20}
                            />
                        </div>
                        <div>
                            <label className="block text-gray-700 font-medium mb-2 text-sm">Select Your Role</label>
                            <div className="grid grid-cols-2 gap-3">
                                {MULTIPLAYER_ROLES.map(role => {
                                    const info = ROLE_LABELS[role];
                                    return (
                                        <button
                                            key={role}
                                            onClick={() => setSelectedRole(role)}
                                            className={`p-3 rounded-xl border-2 transition-all text-center ${selectedRole === role ? 'border-blue-500 bg-blue-50 shadow-md' : 'border-gray-200 hover:border-blue-400 bg-gray-50'}`}
                                        >
                                            <span className="text-xl block">{info.icon}</span>
                                            <span className="text-xs font-bold text-gray-800">{info.name}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                        {error && <p className="text-red-400 text-sm text-center">{error}</p>}
                        <button
                            onClick={handleCreateIndependent}
                            disabled={loading}
                            className={`w-full font-bold text-xl px-8 py-4 rounded-full transition-all ${loading ? 'bg-gray-200 text-gray-500 cursor-not-allowed' : 'bg-blue-600 text-white hover:bg-blue-700'}`}
                        >
                            {loading ? 'Creating...' : 'Create & Join Room'}
                        </button>
                        {renderBackButton('independent')}
                    </div>
                </div>
            </div>
        );
    }

    if (view === 'join_indep') {
        return (
            <div className="min-h-screen gradient-bg flex items-center justify-center p-6">
                <div className="bg-white rounded-3xl card-shadow p-10 max-w-lg w-full">
                    <h2 className="text-2xl font-bold text-gray-800 mb-6 text-center">Join Room</h2>
                    <div className="space-y-4">
                        <input
                            type="text"
                            value={roomCode}
                            onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                            className="w-full bg-white border-2 border-gray-200 text-gray-800 rounded-lg px-4 py-3 text-center text-2xl font-mono tracking-widest mb-2 focus:border-blue-500 focus:outline-none"
                            placeholder="CODE"
                            maxLength={6}
                        />
                        <input
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            className="w-full bg-white border-2 border-gray-200 text-gray-800 rounded-lg px-4 py-3 mb-2 focus:border-blue-500 focus:outline-none"
                            placeholder="Your Name"
                            maxLength={20}
                        />
                        <div>
                            <label className="block text-gray-700 font-medium mb-2 text-sm">Select Your Role</label>
                            <div className="grid grid-cols-2 gap-3">
                                {MULTIPLAYER_ROLES.map(role => {
                                    const info = ROLE_LABELS[role];
                                    return (
                                        <button
                                            key={role}
                                            onClick={() => setSelectedRole(role)}
                                            className={`p-3 rounded-xl border-2 transition-all text-center ${selectedRole === role ? 'border-blue-500 bg-blue-50 shadow-md' : 'border-gray-200 hover:border-blue-400 bg-gray-50'}`}
                                        >
                                            <span className="text-xl block">{info.icon}</span>
                                            <span className="text-xs font-bold text-gray-800">{info.name}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                        {error && <p className="text-red-400 text-sm text-center">{error}</p>}
                        <button
                            onClick={handleJoinIndependent}
                            disabled={loading}
                            className={`w-full font-bold text-xl px-8 py-4 rounded-full transition-all ${loading ? 'bg-gray-200 text-gray-500 cursor-not-allowed' : 'bg-green-600 text-white hover:bg-green-700'}`}
                        >
                            {loading ? 'Joining...' : 'Join Room'}
                        </button>
                        {renderBackButton('independent')}
                    </div>
                </div>
            </div>
        );
    }

    // -- Instructor Views --
    if (view === 'instructor_pin') {
        return (
            <div className="min-h-screen gradient-bg flex items-center justify-center p-6">
                <div className="bg-white rounded-3xl card-shadow p-10 max-w-lg w-full text-center">
                    <h2 className="text-2xl font-bold text-gray-800 mb-6">Instructor Access</h2>
                    <input
                        type="password"
                        value={pin}
                        onChange={(e) => setPin(e.target.value)}
                        className="w-full bg-white border-2 border-gray-200 text-gray-800 rounded-lg px-4 py-3 text-center text-2xl tracking-widest mb-6 focus:border-purple-500 focus:outline-none"
                        placeholder="PIN"
                    />
                    <button
                        onClick={handleVerifyPin}
                        className="w-full bg-purple-600 text-white font-bold text-xl px-8 py-4 rounded-full hover:bg-purple-700 transition-all mb-2"
                    >
                        Verify
                    </button>
                    {error && <p className="text-red-400 text-sm mb-4">{error}</p>}
                    {renderBackButton()}
                </div>
            </div>
        );
    }

    if (view === 'create_class') {
        return (
            <div className="min-h-screen gradient-bg flex items-center justify-center p-6">
                <div className="bg-white rounded-3xl card-shadow p-10 max-w-lg w-full">
                    <h2 className="text-2xl font-bold text-gray-800 mb-6 text-center">Create Tournament Class</h2>
                    <div className="space-y-4">
                        <div>
                            <label className="block text-gray-700 font-medium mb-1 text-sm">Instructor Name</label>
                            <input
                                type="text"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                className="w-full bg-white border-2 border-gray-200 text-gray-800 rounded-lg px-4 py-3 focus:border-purple-500 focus:outline-none"
                                placeholder="Prof. Smith"
                                maxLength={20}
                            />
                        </div>
                        <div>
                            <label className="block text-gray-700 font-medium mb-1 text-sm">Number of Teams (Max 40)</label>
                            <input
                                type="number"
                                min="1"
                                max="40"
                                value={numTeams}
                                onChange={(e) => setNumTeams(e.target.value)}
                                className="w-full bg-white border-2 border-gray-200 text-gray-800 rounded-lg px-4 py-3 focus:border-purple-500 focus:outline-none"
                            />
                            <p className="text-xs text-gray-500 mt-1">Pre-generates isolated game sessions for students to join.</p>
                        </div>
                        {error && <p className="text-red-400 text-sm text-center">{error}</p>}
                        <button
                            onClick={handleCreateClass}
                            disabled={loading}
                            className={`w-full font-bold text-xl px-8 py-4 rounded-full transition-all ${loading ? 'bg-gray-200 text-gray-500 cursor-not-allowed' : 'bg-purple-600 text-white hover:bg-purple-700'}`}
                        >
                            {loading ? 'Creating...' : 'Create Class'}
                        </button>
                        {renderBackButton()}
                    </div>
                </div>
            </div>
        );
    }

    return null;
}
