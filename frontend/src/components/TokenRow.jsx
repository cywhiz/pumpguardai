const TokenRow = ({ data }) => {
    const { token, riskReport } = data;

    const isHighRisk = riskReport.score > 70;
    const isMediumRisk = riskReport.score > 40;

    let statusClass = 'neon-text-green';
    let borderColor = 'border-emerald-500/30';
    let riskLabel = 'SECURE';

    if (isHighRisk) {
        statusClass = 'neon-text-red';
        borderColor = 'border-red-500/50';
        riskLabel = 'DANGER';
    } else if (isMediumRisk) {
        statusClass = 'neon-text-blue';
        borderColor = 'border-blue-500/40';
        riskLabel = 'UNSTABLE';
    }

    return (
        <a
            href={`https://pump.fun/coin/${token.address}`}
            target="_blank"
            rel="noopener noreferrer"
            className="group relative border-b border-gray-800 p-4 flex items-center gap-6 hover:bg-white/5 transition-all duration-300 animate-in fade-in slide-in-from-right-4 block decoration-transparent"
        >
            {/* Animated Glow Backdrop */}
            <div className={`absolute inset-0 opacity-0 group-hover:opacity-10 transition-opacity bg-gradient-to-r ${isHighRisk ? 'from-red-600' : isMediumRisk ? 'from-blue-600' : 'from-emerald-600'} to-transparent`} />

            {/* Risk Terminal */}
            <div className="flex flex-col items-center justify-center w-20 shrink-0 relative z-10">
                <div className={`text-[10px] font-black tracking-widest mb-1 ${statusClass}`}>
                    {riskLabel}
                </div>
                <div className={`text-2xl font-black font-mono leading-none ${statusClass}`}>
                    {riskReport.score}<span className="text-[10px]">%</span>
                </div>
            </div>

            {/* Token Identity */}
            <div className="flex-1 min-w-0 relative z-10">
                <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-lg overflow-hidden bg-gradient-to-br from-gray-700 to-gray-900 border border-gray-600 flex items-center justify-center font-black text-lg text-gray-300 shadow-xl shrink-0">
                        {token.image ? (
                            <img
                                src={token.image}
                                alt={token.symbol}
                                className="w-full h-full object-cover"
                                onError={(e) => { e.target.style.display = 'none'; e.target.parentElement.innerText = token.symbol[0]; }}
                            />
                        ) : (
                            token.symbol ? token.symbol[0] : '?'
                        )}
                    </div>
                    <div>
                        <div className="flex items-center gap-2">
                            <span className="text-2xl font-black text-white tracking-tight uppercase group-hover:neon-text-blue transition-colors italic">
                                {token.symbol || 'UNKNOWN'}
                            </span>
                            <span className={`text-[10px] px-2 py-0.5 rounded font-bold ${riskReport.fastScan ? 'bg-amber-500/20 text-amber-500 border border-amber-500/30' : 'bg-white/10 text-gray-300'}`}>
                                {riskReport.fastScan ? 'ANALYZING...' : 'VERIFIED'}
                            </span>
                        </div>
                        <div className="flex items-center gap-2 mt-1">
                            <span className="text-[10px] text-gray-500 font-mono tracking-tighter truncate max-w-[120px]">{token.address || 'No Address'}</span>
                            <div className="text-gray-600 group-hover:text-white transition-colors">
                                <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path d="M8 3a1 1 0 011-1h2a1 1 0 110 2H9a1 1 0 01-1-1z"></path><path d="M6 3a2 2 0 00-2 2v11a2 2 0 002 2h8a2 2 0 002-2V5a2 2 0 00-2-2 3 3 0 01-3 3H9a3 3 0 01-3-3z"></path></svg>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Performance Stats */}
            <div className="hidden md:flex gap-8 text-sm relative z-10">
                <div className="w-24 text-right">
                    <span className="text-gray-600 text-[9px] font-black uppercase tracking-tighter block">Market Cap</span>
                    <span className="font-mono text-white font-black text-base italic">
                        {token.marketCap ? Number(token.marketCap).toFixed(2) : '0.00'}<span className="text-[10px] ml-0.5">SOL</span>
                    </span>
                </div>
                <div className="w-24 text-right">
                    <span className="text-gray-600 text-[9px] font-black uppercase tracking-tighter block">Liquidity</span>
                    <span className="font-mono text-white font-black text-base italic">
                        {token.initialLiquidity ? Number(token.initialLiquidity).toFixed(2) : '0.00'}<span className="text-[10px] ml-0.5">SOL</span>
                    </span>
                </div>
            </div>

            {/* AI Explanation Engine */}
            <div className="hidden lg:block flex-[2] relative z-10">
                <div className="absolute -left-4 top-0 bottom-0 w-[1px] bg-gradient-to-b from-transparent via-gray-700 to-transparent" />
                <p className={`text-sm leading-relaxed font-bold line-clamp-2 pl-4 ${riskReport.fastScan ? 'text-cyan-400/80 italic animate-pulse font-mono' : 'text-gray-200'}`}>
                    <span className={`${riskReport.fastScan ? 'text-cyan-400' : 'text-blue-400'} font-mono text-[10px] mr-2`}>
                        [AI_LOG]:
                    </span>
                    {riskReport.aiAnalysis}
                </p>
            </div>
        </a>
    );
};

export default TokenRow;
