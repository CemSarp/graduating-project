// Final Summary Screen
function FinalSummary({ gameState, onRestart }) {
    const avgEfficiency = gameState.history.length > 1
        ? gameState.history.slice(1).reduce((sum, h) => sum + h.efficiency, 0) / (gameState.history.length - 1)
        : 0;

    const totalProduction = gameState.history.slice(1).reduce((sum, h) => sum + h.actualProduction, 0);
    const totalScrap = gameState.history.slice(1).reduce((sum, h) => sum + h.scrap, 0);

    return (
        <div className="min-h-screen gradient-bg flex items-center justify-center p-6">
            <div className="bg-white rounded-3xl card-shadow p-12 max-w-4xl w-full">
                <div className="text-center mb-8">
                    <h1 className="text-5xl font-bold text-gray-800 mb-4">🎉 Simulation Complete!</h1>
                    <p className="text-xl text-gray-600">6-Turn Performance Summary</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                    <div className="p-6 bg-purple-50 rounded-xl text-center">
                        <p className="text-gray-600 mb-2">Average Efficiency</p>
                        <p className="text-4xl font-bold text-purple-600">
                            {(avgEfficiency * 100).toFixed(1)}%
                        </p>
                    </div>
                    <div className="p-6 bg-green-50 rounded-xl text-center">
                        <p className="text-gray-600 mb-2">Total Production</p>
                        <p className="text-4xl font-bold text-green-600">
                            {totalProduction}
                        </p>
                    </div>
                    <div className="p-6 bg-red-50 rounded-xl text-center">
                        <p className="text-gray-600 mb-2">Total Scrap</p>
                        <p className="text-4xl font-bold text-red-600">
                            {totalScrap}
                        </p>
                    </div>
                </div>

                <div className="bg-gray-50 rounded-xl p-6 mb-8">
                    <h3 className="text-xl font-bold text-gray-800 mb-4">Turn-by-Turn Performance</h3>
                    <div className="grid grid-cols-6 gap-3">
                        {gameState.history.filter(h => h.turn > 0).map((record, index) => {
                            const maxValue = Math.max(...gameState.history.filter(h => h.turn > 0).map(h => h.actualProduction + h.scrap));
                            const productionHeight = (record.actualProduction / maxValue) * 200;
                            const scrapHeight = (record.scrap / maxValue) * 200;
                            return (
                                <div key={index} className="flex flex-col items-center">
                                    <div className="flex-1 flex flex-col justify-end items-center w-full" style={{ height: '200px' }}>
                                        <div className="w-full bg-green-500 rounded-t" style={{ height: `${productionHeight}px` }}>
                                            <div className="text-xs text-white text-center pt-1 font-bold">{record.actualProduction}</div>
                                        </div>
                                        {record.scrap > 0 && (
                                            <div className="w-full bg-red-500" style={{ height: `${scrapHeight}px` }}>
                                                <div className="text-xs text-white text-center pt-1 font-bold">{record.scrap}</div>
                                            </div>
                                        )}
                                    </div>
                                    <div className="mt-2 text-sm font-medium text-gray-700">Turn {record.turn}</div>
                                </div>
                            );
                        })}
                    </div>
                    <div className="flex justify-center gap-6 mt-4">
                        <div className="flex items-center gap-2">
                            <div className="w-4 h-4 bg-green-500 rounded"></div>
                            <span className="text-sm text-gray-600">Production</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <div className="w-4 h-4 bg-red-500 rounded"></div>
                            <span className="text-sm text-gray-600">Scrap</span>
                        </div>
                    </div>
                </div>

                <div className="bg-blue-50 border-l-4 border-blue-500 p-6 mb-8">
                    <h4 className="font-bold text-blue-800 mb-2">📊 Final Evaluation</h4>
                    <p className="text-blue-700">
                        {avgEfficiency >= 0.8
                            ? "Excellent! You operated with very high efficiency. Your production planning is optimized."
                            : avgEfficiency >= 0.6
                                ? "Good! You demonstrated efficient work. Small improvements can make it even better."
                                : "Room for Improvement. Capacity planning and scrap control can be enhanced."}
                    </p>
                </div>

                <div className="text-center">
                    <button
                        onClick={onRestart}
                        className="gradient-bg text-white font-bold text-xl px-12 py-4 rounded-full hover:shadow-2xl transform hover:scale-105 transition-all duration-300"
                    >
                        Start New Simulation
                    </button>
                </div>
            </div>
        </div>
    );
}
