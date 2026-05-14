function RoleInfoPanel({ role, title, children }) {
    const [isOpen, setIsOpen] = useState(false);

    return (
        <div className="bg-white rounded-xl card-shadow border border-indigo-100 overflow-hidden">
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="w-full px-5 py-4 flex items-center justify-between text-left hover:bg-indigo-50 transition-colors"
            >
                <div>
                    <p className="text-xs font-bold uppercase tracking-wide text-indigo-500">Role Information</p>
                    <h3 className="text-lg font-bold text-gray-800">{title || role}</h3>
                </div>
                <span className="text-xl font-bold text-indigo-600">{isOpen ? '-' : '+'}</span>
            </button>
            {isOpen && (
                <div className="px-5 pb-5 text-sm text-gray-600 leading-relaxed border-t border-indigo-100">
                    {children}
                </div>
            )}
        </div>
    );
}
