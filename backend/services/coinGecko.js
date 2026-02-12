const axios = require('axios');

let cachedSolPrice = 143.0; // Fallback
let lastFetch = 0;
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

const getSolPrice = async () => {
    const now = Date.now();

    // Return cached price if fresh
    if (now - lastFetch < CACHE_DURATION) {
        return cachedSolPrice;
    }

    try {
        console.log('🦎 Fetching fresh SOL price from CoinGecko...');
        const response = await axios.get('https://api.coingecko.com/api/v3/simple/price?ids=solana&vs_currencies=usd');

        if (response.data && response.data.solana && response.data.solana.usd) {
            cachedSolPrice = response.data.solana.usd;
            lastFetch = now;
            console.log(`✅ SOL Price Updated: $${cachedSolPrice}`);
        }
        return cachedSolPrice;
    } catch (err) {
        console.error('❌ CoinGecko Error:', err.message);
        return cachedSolPrice; // Return stale cache on error
    }
};

module.exports = { getSolPrice };
