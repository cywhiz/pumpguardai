require('dotenv').config();
const express = require('express');
const cors = require('cors');
const WebSocket = require('ws');
const http = require('http');
const { startPumpMonitor, pumpMonitor } = require('./services/pumpPortal');
const { startTelegramBot } = require('./bot/telegram');

const { analyzeBatch } = require('./services/aiEngine');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

let activeAlerts = []; // Current coins on screen for batching

const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Basic health check
app.get('/', (req, res) => {
    res.send('PumpGuard Backend is running');
});

const { getSolPrice } = require('./services/coinGecko');

// Broadcast to all connected clients
const broadcast = (data) => {
    wss.clients.forEach(client => {
        if (client.readyState === WebSocket.OPEN) {
            client.send(JSON.stringify(data));
        }
    });
};

// Periodic SOL Price broadcast
const updateGlobalPrice = async () => {
    const price = await getSolPrice();
    broadcast({ type: 'PRICE_UPDATE', data: { solPrice: price } });
};

// Listen for internal pump events and broadcast
pumpMonitor.on('pump', (data) => {
    // Keep track for batching (last 50) - expanded to support dynamic feed limits
    activeAlerts = [data, ...activeAlerts].slice(0, 50);
    broadcast({ type: 'PUMP_ALERT', data });
});

// ⚡ BATCH AI SCAN (Every 30 Seconds)
const runGlobalAIScan = async () => {
    if (activeAlerts.length === 0) return;

    console.log('📡 [BATCH] Starting Neuronal Risk Alignment Sweep...');
    const diagnostics = await analyzeBatch(activeAlerts);

    if (diagnostics && Array.isArray(diagnostics)) {
        diagnostics.forEach((diag, index) => {
            if (activeAlerts[index]) {
                const tokenAddress = activeAlerts[index].token.address;
                const updatedReport = { ...activeAlerts[index].riskReport, aiAnalysis: diag, fastScan: false };
                broadcast({ type: 'RISK_UPDATE', data: { tokenAddress, riskReport: updatedReport } });
            }
        });
        console.log('✅ [BATCH] Neural Scan Synchronized.');
    }
};

app.get('/api/status', (req, res) => {
    res.json({ status: 'active', monitored_source: 'PumpPortal Real-Time API' });
});

server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);

    // Start Services
    startTelegramBot();
    startPumpMonitor();

    // Start price updates
    updateGlobalPrice();
    setInterval(updateGlobalPrice, 60000);

    // Start Global Batch AI
    setInterval(runGlobalAIScan, 30000);
});
