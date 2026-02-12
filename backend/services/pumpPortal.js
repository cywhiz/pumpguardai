const WebSocket = require('ws');
const EventEmitter = require('events');
const axios = require('axios');
const { analyzeToken } = require('./riskAnalyzer');
const { sendAlert } = require('../bot/telegram');

class PumpPortal extends EventEmitter { }
const pumpMonitor = new PumpPortal();

const PUMP_PORTAL_WS_URL = 'wss://pumpportal.fun/api/data';

let activeWs = null;

const resolveImageUrl = (url) => {
    if (!url) return null;
    if (url.startsWith('ipfs://')) {
        return url.replace('ipfs://', 'https://gateway.pinata.cloud/ipfs/');
    }
    return url;
};

const fetchTokenMetadata = async (uri) => {
    try {
        if (!uri) return null;
        // Handle IPFS URIs for metadata too
        const fetchUri = resolveImageUrl(uri);
        const response = await axios.get(fetchUri, { timeout: 3000 });
        if (response.data && response.data.image) {
            return resolveImageUrl(response.data.image);
        }
        return null;
    } catch (err) {
        return null;
    }
};

const startPumpMonitor = () => {
    if (activeWs) return; // Ensure only one connection

    console.log(`🔌 Connecting to REAL PumpPortal: ${PUMP_PORTAL_WS_URL}...`);

    const connect = () => {
        const ws = new WebSocket(PUMP_PORTAL_WS_URL);
        activeWs = ws;

        ws.on('open', () => {
            console.log('✅ Real-Time PumpPortal Connected (Single Thread)');

            // Subscribe to new tokens
            ws.send(JSON.stringify({
                method: "subscribeNewToken"
            }));
        });

        ws.on('message', async (data) => {
            try {
                const message = JSON.parse(data.toString());

                // Handle "create" event (new token)
                if ((message.txType === 'create' || message.mint) && message.mint) {

                    // 1. Resolve Data (Instant fields first)
                    let imageUrl = resolveImageUrl(message.imageUri || message.vUri || message.image);

                    const token = {
                        symbol: message.symbol || 'UNKNOWN',
                        address: message.mint,
                        initialLiquidity: message.solAmount || 0,
                        marketCap: message.marketCapSol || 0,
                        name: message.name || 'Unnamed',
                        image: imageUrl
                    };

                    // 2. TRUE INSTANT ANALYSIS
                    const riskReport = await analyzeToken(token);

                    // Emit immediately before any network requests
                    pumpMonitor.emit('pump', { token, riskReport });
                    sendAlert(token, riskReport);

                    console.log(`🚀 [INSTANT] ${token.symbol} | MC: ${token.marketCap.toFixed(2)} SOL | Score: ${riskReport.score}%`);

                    // 3. Resolve Image Metadata in background (if missing)
                    if (!imageUrl && message.uri) {
                        fetchTokenMetadata(message.uri).then(resolvedImage => {
                            if (resolvedImage) {
                                token.image = resolvedImage;
                                // Emit a specific update just for the image if needed, 
                                // or just let the batch AI update everything later.
                            }
                        });
                    }
                }
            } catch (err) {
                console.error('PumpPortal Message Error:', err);
            }
        });

        ws.on('error', (err) => {
            console.error('PumpPortal WS Error:', err.message);
        });

        ws.on('close', () => {
            console.log('❌ PumpPortal Connection Closed. Reconnecting...');
            activeWs = null;
            setTimeout(connect, 5000);
        });
    };

    connect();
};

module.exports = { startPumpMonitor, pumpMonitor };
