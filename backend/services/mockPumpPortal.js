const EventEmitter = require('events');
const { analyzeToken } = require('./riskAnalyzer');
const { sendAlert } = require('../bot/telegram');

class MockPumpPortal extends EventEmitter { }
const pumpMonitor = new MockPumpPortal();

// Mock Data Generators
const randomToken = () => {
    const prefixes = ['PEPE', 'DOGE', 'ELON', 'MOON', 'SAFE', 'CAT'];
    const suffixes = ['AI', 'GPT', 'INU', 'VERSE', 'DAO', 'COIN'];
    const name = `${prefixes[Math.floor(Math.random() * prefixes.length)]}${suffixes[Math.floor(Math.random() * suffixes.length)]}`;
    return {
        symbol: name,
        address: `So1111${Math.random().toString(36).substring(7)}`,
        initialLiquidity: Math.floor(Math.random() * 50) + 10 // 10-60 SOL
    };
};

const startPumpMonitor = () => {
    console.log('🔌 Connected to Mock PumpPortal (HIGH SPEED)...');

    // Simulate "New Token" events every 3 seconds
    setInterval(async () => {
        const token = randomToken();
        console.log(`[MockPortal] New Token: ${token.symbol} (${token.address})`);

        // Simulate a "Pump" scenario (randomly)
        if (Math.random() > 0.6) { // Slightly higher probability
            console.log(`🚀 PUMP DETECTED: ${token.symbol}`);

            // Trigger Layer 2 & 3 Analysis
            const riskReport = await analyzeToken(token);

            // Send Alert
            sendAlert(token, riskReport);

            // Emit event for frontend (via WebSocket or polling - for MVP we use console/bot first)
            pumpMonitor.emit('pump', { token, riskReport });
        }

    }, 10000);
};

module.exports = { startPumpMonitor, pumpMonitor };
