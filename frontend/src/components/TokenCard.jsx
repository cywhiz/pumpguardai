const TokenCard = ({ data }) => {
    const { token, riskReport } = data;

    // Determine color based on risk
    const isHighRisk = riskReport.score > 70;
    const isMediumRisk = riskReport.score > 40;

    let borderColor = 'border-green-500';
    let riskLabel = 'LOW RISK';
    let riskColor = 'text-green-400';

    if (isHighRisk) {
        borderColor = 'border-red-600';
        riskLabel = 'HIGH RISK';
        riskColor = 'text-red-500';
    } else if (isMediumRisk) {
        borderColor = 'border-yellow-500';
        riskLabel = 'MEDIUM RISK';
        riskColor = 'text-yellow-400';
    }

    return (
        <div className={`bg-gray-800 rounded-lg p-5 border-l-4 ${borderColor} shadow-lg hover:bg-gray-750 transition-all`}>
            <div className="flex justify-between items-start mb-3">
                <div>
                    <h3 className="text-lg font-bold text-white">{token.symbol}</h3>
                    <p className="text-xs text-gray-400 break-all">{token.address}</p>
                </div>
                <div className={`text-xs font-bold px-2 py-1 rounded bg-gray-900 ${riskColor} border border-gray-700`}>
                    {riskLabel} ({riskReport.score}/100)
                </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-sm mb-4">
                <div className="bg-gray-900 p-2 rounded">
                    <span className="text-gray-500 block text-xs">Liquidity</span>
                    <span className="font-mono text-white">{token.initialLiquidity} SOL</span>
                </div>
            </div>

            {riskReport.risks.length > 0 && (
                <div className="mb-3">
                    <p className="text-xs font-semibold text-gray-400 mb-1">Risk Factors:</p>
                    <div className="flex flex-wrap gap-1">
                        {riskReport.risks.map((risk, i) => (
                            <span key={i} className="text-xs bg-red-900/30 text-red-300 px-2 py-0.5 rounded border border-red-900/50">
                                {risk}
                            </span>
                        ))}
                    </div>
                </div>
            )}

            <div className="bg-gray-900/50 p-3 rounded border border-gray-700/50">
                <p className="text-xs text-gray-300 italic">
                    🤖 "{riskReport.aiAnalysis}"
                </p>
            </div>
        </div>
    );
};

export default TokenCard;
