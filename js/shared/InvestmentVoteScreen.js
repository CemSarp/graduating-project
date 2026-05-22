// Investment Vote Screen — appears every 4 turns
function InvestmentVoteScreen({ gameState, onVoteSubmit }) {
    const [selectedOption, setSelectedOption] = useState(null);

    const handleSubmit = () => {
        if (selectedOption !== null) {
            if (selectedOption === 'skip') {
                onVoteSubmit(null);
            } else {
                const chosen = INVESTMENT_OPTIONS[selectedOption];
                onVoteSubmit({
                    id: chosen.id,
                    name: chosen.name,
                    icon: chosen.icon,
                    cost: chosen.cost,
                    startTurn: gameState.currentTurn,
                    endTurn: gameState.currentTurn + chosen.duration,
                    effects: chosen.effects
                });
            }
        }
    };

    const canAfford = (cost) => gameState.financials.netWorth >= cost;

    return (
        <div className="min-h-screen gradient-bg flex items-center justify-center p-6">
            <div className="bg-white rounded-3xl card-shadow p-10 max-w-4xl w-full">
                <div className="text-center mb-8">
                    <h1 className="text-4xl font-bold text-gray-800 mb-2">Strategic Investment Vote</h1>
                    <p className="text-lg text-gray-600">
                        Round {gameState.currentTurn} — Choose a company-wide investment for the next 4 rounds
                    </p>
                    <p className="text-sm text-gray-500 mt-2">
                        Each investment costs <span className="font-bold text-purple-600">₺25,000</span> and provides benefits for 4 rounds.
                    </p>
                    <div className="mt-3 inline-block bg-gray-100 rounded-lg px-4 py-2">
                        <span className="text-gray-600">Current Net Worth: </span>
                        <span className={`font-bold text-lg ${gameState.financials.netWorth >= 25000 ? 'text-green-600' : 'text-red-600'}`}>
                            ₺{gameState.financials.netWorth.toLocaleString()}
                        </span>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
                    {INVESTMENT_OPTIONS.map((option, index) => {
                        const affordable = canAfford(option.cost);
                        const isSelected = selectedOption === index;

                        return (
                            <button
                                key={option.id}
                                onClick={() => affordable && setSelectedOption(index)}
                                disabled={!affordable}
                                className={`p-6 rounded-xl border-3 transition-all text-left ${
                                    isSelected
                                        ? 'border-purple-500 bg-purple-50 shadow-lg transform scale-105'
                                        : affordable
                                            ? 'border-gray-200 hover:border-purple-300 hover:shadow-md'
                                            : 'border-gray-200 bg-gray-50 opacity-60 cursor-not-allowed'
                                }`}
                            >
                                <div className="flex items-start gap-3">
                                    <span className="text-3xl">{option.icon}</span>
                                    <div className="flex-1">
                                        <h3 className="text-lg font-bold text-gray-800">{option.name}</h3>
                                        <p className="text-sm text-gray-600 mt-1">{option.description}</p>

                                        <div className="mt-3 space-y-1">
                                            {option.effects.demandVariabilityReduction && (
                                                <p className="text-xs text-green-700 bg-green-50 px-2 py-1 rounded">
                                                    Demand uncertainty reduced by {(option.effects.demandVariabilityReduction * 100)}%
                                                </p>
                                            )}
                                            {option.effects.capacityBonus && (
                                                <p className="text-xs text-blue-700 bg-blue-50 px-2 py-1 rounded">
                                                    +{option.effects.capacityBonus} production capacity
                                                </p>
                                            )}
                                            {option.effects.scrapReduction && (
                                                <p className="text-xs text-blue-700 bg-blue-50 px-2 py-1 rounded">
                                                    -{(option.effects.scrapReduction * 100)}% scrap rate
                                                </p>
                                            )}
                                            {option.effects.materialCostReduction && (
                                                <p className="text-xs text-amber-700 bg-amber-50 px-2 py-1 rounded">
                                                    -{(option.effects.materialCostReduction * 100)}% material costs
                                                </p>
                                            )}
                                            {option.effects.leadTimeReduction && (
                                                <p className="text-xs text-amber-700 bg-amber-50 px-2 py-1 rounded">
                                                    -{formatRoundDuration(option.effects.leadTimeReduction)} lead time
                                                </p>
                                            )}
                                            {option.effects.transportCostReduction && (
                                                <p className="text-xs text-purple-700 bg-purple-50 px-2 py-1 rounded">
                                                    -{(option.effects.transportCostReduction * 100)}% transport costs
                                                </p>
                                            )}
                                        </div>

                                        <div className="mt-3 flex justify-between items-center">
                                            <span className="text-sm font-bold text-purple-600">₺{option.cost.toLocaleString()}</span>
                                            <span className="text-xs text-gray-500">Lasts {option.duration} rounds</span>
                                        </div>

                                        {!affordable && (
                                            <p className="text-xs text-red-500 mt-2 font-medium">Insufficient funds</p>
                                        )}
                                    </div>
                                </div>

                                {isSelected && (
                                    <div className="mt-3 text-center">
                                        <span className="text-sm font-bold text-purple-600">Selected</span>
                                    </div>
                                )}
                            </button>
                        );
                    })}

                    {/* Skip Option */}
                    <button
                        onClick={() => setSelectedOption('skip')}
                        className={`p-6 rounded-xl border-3 transition-all text-left ${
                            selectedOption === 'skip'
                                ? 'border-gray-500 bg-gray-100 shadow-lg transform scale-105'
                                : 'border-gray-200 hover:border-gray-300 hover:shadow-md'
                        }`}
                    >
                        <div className="flex items-start gap-3">
                            <span className="text-3xl">⏭️</span>
                            <div className="flex-1">
                                <h3 className="text-lg font-bold text-gray-800">Skip Investment</h3>
                                <p className="text-sm text-gray-600 mt-1">Do not make any strategic investment this cycle. Save your funds for operations.</p>

                                <div className="mt-3 flex justify-between items-center">
                                    <span className="text-sm font-bold text-gray-600">₺0</span>
                                </div>
                            </div>
                        </div>

                        {selectedOption === 'skip' && (
                            <div className="mt-3 text-center">
                                <span className="text-sm font-bold text-gray-600">Selected</span>
                            </div>
                        )}
                    </button>
                </div>

                {/* Past Investment History */}
                {gameState.investment.history.length > 0 && (
                    <div className="mb-6 p-4 bg-gray-50 rounded-xl">
                        <h4 className="text-sm font-bold text-gray-700 mb-2">Previous Investments:</h4>
                        <div className="flex flex-wrap gap-2">
                            {gameState.investment.history.map((inv, i) => (
                                <span key={i} className="text-xs bg-white px-3 py-1 rounded-full border border-gray-200">
                                    {inv.icon} {inv.name} (R{inv.startTurn}-R{inv.endTurn})
                                </span>
                            ))}
                        </div>
                    </div>
                )}

                <div className="text-center">
                    <button
                        onClick={handleSubmit}
                        disabled={selectedOption === null}
                        className={`font-bold text-xl px-12 py-4 rounded-full transition-all duration-300 ${
                            selectedOption !== null
                                ? 'gradient-bg text-white hover:shadow-2xl transform hover:scale-105'
                                : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                        }`}
                    >
                        {selectedOption !== null ? 'Confirm Choice' : 'Select an option'}
                    </button>
                </div>
            </div>
        </div>
    );
}
