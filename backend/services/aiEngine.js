const axios = require('axios');

const URL = "https://hkproxy.vercel.app/api/chat/completions";
const MODEL = "llama-3.3-70b";

const analyzeBatch = async (tokens) => {
    if (!tokens || tokens.length === 0) return null;

    try {
        console.log(`🤖 [AI] Launching Batch Scan for ${tokens.length} tokens...`);

        const tokenList = tokens.map(t =>
            `- ${t.token.symbol} (${t.token.address}): MC ${t.token.marketCap.toFixed(2)} SOL, Risk Score ${t.riskReport.score}%`
        ).join('\n');

        const prompt = `You are a legendary Degen Rug-Detective. Analyze these ${tokens.length} tokens:
        ${tokenList}

        For each token, give a 1-sentence diagnostic in a high-energy "Crypto Bro" tone. 
        Use slang like: LFG, Rug, Moon, Degen, Bullish, Bearish, Ser, Whales, Jeets.
        Be brutal but technically accurate.
        Format your response as a JSON array of strings in the exact same order as the input list.
        Return ONLY the raw JSON array.`;

        const response = await axios.post(URL, {
            model: MODEL,
            messages: [{ role: "user", content: prompt }]
        }, { timeout: 20000 });

        let content = response.data.choices[0].message.content;

        // Sanitize JSON
        if (content.includes('```json')) content = content.split('```json')[1].split('```')[0].trim();
        else if (content.includes('```')) content = content.split('```')[1].split('```')[0].trim();

        return JSON.parse(content);
    } catch (err) {
        console.error('❌ AI Batch Scan Failed:', err.message);
        return null;
    }
};

module.exports = { analyzeBatch };
