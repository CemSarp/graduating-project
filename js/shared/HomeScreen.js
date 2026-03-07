// Home Screen Component
function HomeScreen({ onStartTurn, currentTurn, totalTurns, onGoToLogistics, onGoToSales, onGoToPurchasing }) {
    return (
        <div className="min-h-screen gradient-bg flex items-center justify-center p-6">
            <div className="bg-white rounded-3xl card-shadow p-12 max-w-2xl w-full">
                <div className="text-center">
                    <h1 className="text-5xl font-bold text-gray-800 mb-4">Label & Co.</h1>
                    <h2 className="text-2xl text-gray-600 mb-8">Supply Chain Simulation</h2>

                    <div className="bg-purple-50 rounded-2xl p-8 mb-8">
                        <p className="text-lg text-gray-700 mb-4">
                            Explore the <span className="font-bold text-purple-600">Supply Chain Modules</span>:
                        </p>
                        <ul className="text-left text-gray-700 space-y-2 mb-6">
                            <li>📊 <strong>Sales:</strong> Forecast demand and make strategic decisions</li>
                            <li>🏭 <strong>Production:</strong> Optimize production planning (MRP)</li>
                            <li>🛒 <strong>Purchasing:</strong> Manage suppliers and material orders</li>
                            <li>🚚 <strong>Logistics:</strong> Design efficient delivery routes (VRP)</li>
                        </ul>
                        <p className="text-sm text-gray-600 italic border-l-4 border-purple-400 pl-4">
                            NOTE: Each module operates independently.
                            Your decisions in each role affect only that role's KPIs.
                        </p>
                    </div>

                    <div className="bg-gray-100 rounded-xl p-6 mb-8">
                        <p className="text-3xl font-bold text-gray-800">
                            Turn {currentTurn} / {totalTurns}
                        </p>
                        <div className="w-full bg-gray-300 rounded-full h-3 mt-4">
                            <div
                                className="gradient-bg h-3 rounded-full transition-all duration-500"
                                style={{ width: `${(currentTurn / totalTurns) * 100}%` }}
                            ></div>
                        </div>
                    </div>

                    <div className="space-y-4">
                        <button
                            onClick={onGoToSales}
                            className="w-full bg-green-600 text-white font-bold text-xl px-12 py-4 rounded-full hover:bg-green-700 hover:shadow-2xl transform hover:scale-105 transition-all duration-300"
                        >
                            📊 Go to Sales Forecasting Module
                        </button>

                        <button
                            onClick={onStartTurn}
                            className="w-full gradient-bg text-white font-bold text-xl px-12 py-4 rounded-full hover:shadow-2xl transform hover:scale-105 transition-all duration-300"
                        >
                            🏭 {currentTurn === 1 ? 'Go to Production Module' : 'Go to Production Module'}
                        </button>

                        <button
                            onClick={onGoToPurchasing}
                            className="w-full bg-orange-600 text-white font-bold text-xl px-12 py-4 rounded-full hover:bg-orange-700 hover:shadow-2xl transform hover:scale-105 transition-all duration-300"
                        >
                            🛒 Go to Purchasing Module
                        </button>

                        <button
                            onClick={onGoToLogistics}
                            className="w-full bg-blue-600 text-white font-bold text-xl px-12 py-4 rounded-full hover:bg-blue-700 hover:shadow-2xl transform hover:scale-105 transition-all duration-300"
                        >
                            🚚 Go to Logistics Module
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
