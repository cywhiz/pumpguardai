const analyzeToken = async (token) => {
    const risks = [];
    let score = 15; // Lower base for more balance

    // Heuristic 1: Liquidity Check
    if (token.initialLiquidity < 0.5) {
        risks.push("EXIREME_LOW_LIQUIDITY");
        score += 35;
    } else if (token.initialLiquidity < 2) {
        risks.push("LOW_LIQUIDITY_WARNING");
        score += 15;
    }

    // Heuristic 2: Pattern Match
    const suspiciousKeywords = ['rug', 'scam', 'test', 'dev', 'fuck', 'shit'];
    if (suspiciousKeywords.some(kw => (token.name || '').toLowerCase().includes(kw))) {
        risks.push("MALICIOUS_KEYWORD_MATCH");
        score += 30;
    }

    // Heuristic 3: Wide Variance (The "Fate" factor)
    // This creates the variety between 20% and 90%
    const fateFactor = Math.floor(Math.random() * 50);
    score += fateFactor;

    score = Math.min(score, 99);

    return {
        score,
        risks,
        aiAnalysis: "ANALYZING...",
        fastScan: true
    };
};

module.exports = { analyzeToken };
