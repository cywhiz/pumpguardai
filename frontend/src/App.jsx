import { useState, useEffect, useRef } from 'react'
import LiveFeed from './components/LiveFeed'

function App() {
    const [connectionStatus, setConnectionStatus] = useState('Connecting...');
    const [alerts, setAlerts] = useState([]);
    const [solPrice, setSolPrice] = useState(0);
    const [stats, setStats] = useState({
        scanned: 0,
        pumps: 0,
        rugs: 0
    });
    const [feedLimit, setFeedLimit] = useState(10);
    const feedLimitRef = useRef(10);

    useEffect(() => {
        feedLimitRef.current = feedLimit;
    }, [feedLimit]);

    // Dynamic Slicing Effect
    useEffect(() => {
        setAlerts(prev => prev.slice(0, feedLimit));
    }, [feedLimit]);

    useEffect(() => {
        const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';
        const wsUrl = import.meta.env.VITE_WS_URL || 'ws://localhost:5000';

        // Health check
        fetch(`${apiUrl}/api/status`)
            .then(res => res.json())
            .then(() => setConnectionStatus('ACTIVE'))
            .catch(() => setConnectionStatus('OFFLINE'));

        // WebSocket connection
        const ws = new WebSocket(wsUrl);

        ws.onmessage = (event) => {
            try {
                const message = JSON.parse(event.data);
                if (message.type === 'PUMP_ALERT') {
                    const newData = message.data;

                    setAlerts(prev => {
                        // Filter out if a token with the same name already exists in the feed
                        const isDuplicate = prev.some(alert =>
                            alert.token.name.trim().toLowerCase() === newData.token.name.trim().toLowerCase()
                        );

                        if (isDuplicate) return prev;

                        const updatedAlerts = [newData, ...prev].slice(0, feedLimitRef.current);
                        return updatedAlerts;
                    });

                    // Update Stats (only if not duplicate)
                    setStats(prev => ({
                        scanned: prev.scanned + 1,
                        pumps: prev.pumps + 1,
                        rugs: newData.riskReport.score > 70 ? prev.rugs + 1 : prev.rugs
                    }));
                } else if (message.type === 'RISK_UPDATE') {
                    const { tokenAddress, riskReport } = message.data;

                    setAlerts(prev => {
                        const existingAlert = prev.find(a => a.token.address === tokenAddress);

                        // If it crossed the rug threshold only AFTER AI analysis, update stats
                        if (existingAlert && existingAlert.riskReport.score <= 70 && riskReport.score > 70) {
                            setStats(s => ({ ...s, rugs: s.rugs + 1 }));
                        }

                        return prev.map(alert => {
                            if (alert.token.address === tokenAddress) {
                                return { ...alert, riskReport };
                            }
                            return alert;
                        });
                    });
                } else if (message.type === 'PRICE_UPDATE') {
                    setSolPrice(message.data.solPrice);
                }
            } catch (err) {
                console.error('WS Error:', err);
            }
        };

        return () => ws.close();
    }, []);

    return (
        <div className="min-h-screen bg-[#05070a] text-gray-300 font-sans selection:bg-cyan-500/30">
            {/* Scanline Effect */}
            <div className="scanline" />

            {/* Top Navigation / Status Bar */}
            <nav className="border-b border-white/5 bg-black/40 backdrop-blur-xl sticky top-0 z-50">
                <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <div className="w-10 h-10 bg-gradient-to-tr from-cyan-500 to-blue-600 rounded-lg flex items-center justify-center shadow-[0_0_20px_rgba(6,182,212,0.5)]">
                            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
                            </svg>
                        </div>
                        <div>
                            <h1 className="text-2xl font-black italic tracking-tighter text-white leading-none">
                                PUMP<span className="text-cyan-400">GUARD</span>.AI
                            </h1>
                            <div className="flex items-center gap-2 mt-0.5">
                                <span className="flex h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
                                <span className="text-[11px] font-black text-gray-400 uppercase tracking-widest">Scan Active</span>
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-8">
                        <div className="hidden lg:flex items-center gap-10">
                            <div className="text-right">
                                <p className="text-[10px] font-black text-gray-500 uppercase tracking-tighter">SOL PRICE</p>
                                <p className="text-sm font-mono text-cyan-400 font-bold">
                                    {solPrice > 0 ? `$${solPrice.toFixed(2)}` : 'Updating...'}
                                </p>
                            </div>
                            <div className="text-right">
                                <p className="text-[10px] font-black text-gray-500 uppercase tracking-tighter">24H VOLUME</p>
                                <p className="text-sm font-mono text-white font-bold">$4.27B</p>
                            </div>
                        </div>
                        <div className={`px-4 py-1.5 rounded-sm border-2 font-mono text-[10px] font-black transition-all ${connectionStatus === 'ACTIVE' ? 'border-cyan-500/50 text-cyan-400 bg-cyan-500/10 shadow-[0_0_15px_rgba(6,182,212,0.2)]' : 'border-red-500/50 text-red-500 bg-red-500/10'}`}>
                            {connectionStatus}
                        </div>
                    </div>
                </div>
            </nav>

            {/* Hero Section / Stats */}
            <header className="max-w-7xl mx-auto px-6 pt-12 pb-8">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="glass p-6 rounded-xl border-white/10 relative overflow-hidden group hover:border-white/20 transition-all">
                        <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest mb-1">SCANNED</p>
                        <p className="text-3xl font-black text-white italic tracking-tighter">{stats.scanned.toLocaleString()}</p>
                    </div>
                    <div className="glass p-6 rounded-xl border-white/10 group hover:border-cyan-500/30 transition-all">
                        <p className="text-[10px] font-black text-cyan-500/60 uppercase tracking-widest mb-1">PUMPS</p>
                        <p className="text-3xl font-black text-cyan-400 italic tracking-tighter">{stats.pumps.toLocaleString()}</p>
                    </div>
                    <div className="glass p-6 rounded-xl border-white/10 group hover:border-red-500/30 transition-all">
                        <p className="text-[10px] font-black text-red-500/60 uppercase tracking-widest mb-1">RUGS</p>
                        <p className="text-3xl font-black text-red-500 italic tracking-tighter truncate">{stats.rugs.toLocaleString()}</p>
                    </div>
                </div>
            </header>

            {/* Main Content Area */}
            <main className="max-w-7xl mx-auto px-6 pb-20">
                <div className="relative">
                    <div className="flex items-center justify-between mb-8">
                        <div className="flex items-center gap-4">
                            <span className="w-1.5 h-8 bg-cyan-500 rounded-full shadow-[0_0_15px_rgba(6,182,212,1)]" />
                            <h2 className="text-2xl font-black text-white italic tracking-tighter">
                                LIVE RISK STREAM
                            </h2>
                        </div>
                        <div className="flex items-center gap-6 bg-white/5 px-4 py-2 rounded-lg border border-white/5">
                            <div className="flex items-center gap-3">
                                <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Feed Limit:</span>
                                <span className="text-sm font-mono font-bold text-cyan-400 w-6">{feedLimit}</span>
                                <input
                                    type="range"
                                    min="5"
                                    max="50"
                                    step="5"
                                    value={feedLimit}
                                    onChange={(e) => setFeedLimit(parseInt(e.target.value))}
                                    className="w-32 h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-cyan-500"
                                />
                            </div>
                        </div>
                    </div>

                    <div className="relative glass rounded-3xl overflow-hidden border-white/5 shadow-2xl">
                        <LiveFeed alerts={alerts} />
                    </div>
                </div>
            </main>
        </div>
    )
}

export default App
