import React from 'react';
import TokenRow from './TokenRow';

const LiveFeed = ({ alerts }) => {
    if (!alerts || alerts.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-20 text-gray-500 bg-black/20 rounded-xl border border-dashed border-gray-700/50">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-cyan-500 mb-4 shadow-[0_0_15px_rgba(6,182,212,0.5)]"></div>
                <p className="text-lg font-black tracking-widest uppercase text-cyan-400">Analyzing Assets...</p>
                <p className="text-xs text-gray-500 mt-2">Connecting to Real-Time Data Downlink</p>
            </div>
        );
    }

    const sortedAlerts = [...alerts].sort((a, b) => b.riskReport.score - a.riskReport.score);

    return (
        <div className="overflow-hidden">
            {/* Header Row */}
            <div className="hidden md:flex bg-white/5 p-5 text-xs font-black text-gray-400 uppercase tracking-[0.2em] border-b border-white/5">
                <div className="w-20 shrink-0 text-center">Threat</div>
                <div className="flex-1 ml-6">Digital Asset Identity</div>
                <div className="w-24 text-right">MC (SOL)</div>
                <div className="w-32 text-right">Liq (SOL)</div>
                <div className="hidden lg:block flex-[2] ml-12">Neural Risk Diagnostics</div>
            </div>

            <div className="max-h-[700px] overflow-y-auto custom-scrollbar bg-black/5">
                {sortedAlerts.map((alert, index) => (
                    <TokenRow key={`${alert.token.address}-${index}`} data={alert} />
                ))}
            </div>
        </div>
    );
};

export default LiveFeed;
