# PumpGuard Deployment Guide 🛡️🚀

To deploy PumpGuard.AI for your hackathon demo, follow these steps to handle the "Frontend vs. Real-Time Backend" architecture.

---

## 1. Frontend: Deploy to Vercel
Vercel is the best home for the PumpGuard dashboard.

1.  **Move to Frontend**: In the Vercel dashboard, import your repository.
2.  **Root Directory**: Set the root directory to `frontend`.
3.  **Environment Variables**: Add these in the Vercel settings:
    - `VITE_API_URL`: The URL of your deployed backend (e.g., `https://pumpguard-api.up.railway.app`)
    - `VITE_WS_URL`: The WebSocket URL of your deployed backend (e.g., `wss://pumpguard-api.up.railway.app`)
4.  **Deploy**: The `vercel.json` I created will handle the routing automaticially.

---

## 2. Backend: Deploy to Railway / Render / DigitalOcean
**CRITICAL**: Because the backend uses WebSockets and background "Sentinel" scanning, it **cannot** run on Vercel Serverless Functions (which time out and don't support persistence).

### Recommended: Railway.app (Fastest)
1.  Connect your GitHub repo.
2.  Set the **Root Directory** to `backend`.
3.  Add your `.env` variables:
    - `TELEGRAM_BOT_TOKEN`
    - `TELEGRAM_CHAT_ID`
    - `CEREBRAS_API_KEY`
    - `PORT`: 5000 (Railway will handle this automatically)
4.  Railway will detect the `package.json` and `npm start` command and keep the Sentinel alive 24/7.

---

## 3. Testing the Bridge
Once both are deployed:
- Open your Vercel URL.
- Check the **CONNECTION: ACTIVE** badge in the top right.
- If it stays "Connecting...", double-check that your `VITE_WS_URL` uses `wss://` (secure websocket) for the production backend.

**LFG! Your high-performance neural sentinel is ready for the world. 🎩🚀**
