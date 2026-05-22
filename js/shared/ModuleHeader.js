// Shared Module Header
function ModuleHeader({ title, currentTurn, totalTurns, subtitle, onBack }) {
    const defaultSubtitle = `${formatRoundLabel(currentTurn)} / ${totalTurns || (typeof GAME_CONFIG !== 'undefined' ? GAME_CONFIG.totalTurns : 10)}`;
    return (
        <div className="max-w-7xl mx-auto mb-6">
            <div className="bg-white rounded-xl card-shadow p-6 flex justify-between items-center">
                <div>
                    <h1 className="text-3xl font-bold text-gray-800">{title}</h1>
                    <p className="text-gray-600 mt-1">{subtitle || defaultSubtitle}</p>
                </div>
                <button
                    onClick={onBack}
                    className="bg-gray-200 text-gray-700 px-6 py-2 rounded-lg hover:bg-gray-300 transition-colors"
                >
                    ← Home
                </button>
            </div>
        </div>
    );
}
