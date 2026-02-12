const TelegramBot = require('node-telegram-bot-api');

const token = process.env.TELEGRAM_BOT_TOKEN;
let bot;

if (token) {
    bot = new TelegramBot(token, { polling: true });
} else {
    console.warn("⚠️ No TELEGRAM_BOT_TOKEN found. Bot will run in MOCK mode.");
    bot = {
        sendMessage: (chatId, text) => console.log(`[MOCK BOT] Sending to ${chatId}: \n${text}`)
    };
}

let broadcastChatId = process.env.TELEGRAM_CHAT_ID;
const alertQueue = [];
const processedTokens = new Set();
let isDraining = false;

const startTelegramBot = () => {
    if (token) {
        bot.onText(/\/start/, (msg) => {
            const chatId = msg.chat.id;
            broadcastChatId = chatId;
            bot.sendMessage(chatId, "🛡️ PumpGuard Bot Activated!\n\n⚠️ **Mode**: Critical Threats Only (Score > 70%)\n⏱️ **Rate**: Max 5 alerts / min");
            console.log(`Bot started by ${chatId}`);
        });
    }

    // Start the Queue Drainer - 12 seconds interval for max 5 per min
    setInterval(drainQueue, 12000);
};

const drainQueue = async () => {
    if (alertQueue.length === 0 || !broadcastChatId) return;

    // Batching: If queue is large, send a digest
    if (alertQueue.length >= 3) {
        const batch = alertQueue.splice(0, 5); // Take up to 5
        let summary = "🚨 **CRITICAL RUG ALERTS**\n\n";

        batch.forEach(item => {
            summary += `🚩 **${item.token.symbol}** (${item.riskReport.score}%)\n\`${item.token.address}\`\n\n`;
        });

        summary += "_Multiple high-risk signatures detected simultaneously._";
        bot.sendMessage(broadcastChatId, summary, { parse_mode: 'Markdown' });
    } else {
        // Individual Alert
        const item = alertQueue.shift();
        const message = `
🚨 **CRITICAL THREAT: ${item.token.symbol}**
📍 Address: \`${item.token.address}\`
💧 Liq: ${item.token.initialLiquidity} SOL
📊 Risk Score: ${item.riskReport.score}%

🧠 **AI**: "${item.riskReport.aiAnalysis}"
        `;
        bot.sendMessage(broadcastChatId, message, { parse_mode: 'Markdown' });
    }

    // Reset processed set occasionally to allow re-alerts after a while
    if (processedTokens.size > 100) processedTokens.clear();
};

const sendAlert = (tokenData, riskReport) => {
    // Only send CRITICAL threats (Score > 70)
    if (riskReport.score <= 70) return;

    // Deduplication
    if (processedTokens.has(tokenData.address)) return;

    processedTokens.add(tokenData.address);
    alertQueue.push({ token: tokenData, riskReport });
};

module.exports = { startTelegramBot, sendAlert };
