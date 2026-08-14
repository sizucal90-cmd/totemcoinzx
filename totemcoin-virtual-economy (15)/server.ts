import express from 'express';
import path from 'path';
import http from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import cookieParser from 'cookie-parser';
import jwt from 'jsonwebtoken';
import { apiRouter, handleDiscordOAuthCallback, handleDiscordAction } from './src/server/routes.js';
import { handleDiscordInteractions } from './src/server/discordInteractions.js';
import { crashEngine } from './src/server/crashEngine.js';
import { initFirestoreDB } from './src/server/db.js';

const app = express();
const server = http.createServer(app);
const wss = new WebSocketServer({ server });

const PORT = 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'totemcoin-super-secret-jwt-key-2026';

app.use(express.json({
  verify: (req: any, res, buf) => {
    req.rawBody = buf;
  }
}));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Discord OAuth Callback, Direct Actions & Interactions
app.get(['/auth/discord/callback', '/auth/discord/callback/'], handleDiscordOAuthCallback as any);
app.all(['/discord/action', '/discord/action/'], handleDiscordAction as any);
app.post(['/discord/interactions', '/discord/interactions/'], handleDiscordInteractions as any);

// Mount Backend API Routes FIRST
app.use('/api', apiRouter);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'TotemCoin DonutSMP Economy Server' });
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'TotemCoin DonutSMP Economy Server' });
});

// WebSocket Logic
crashEngine.setWss(wss);
crashEngine.start();

wss.on('connection', (ws: WebSocket, req) => {
  let user: any = null;

  ws.on('message', (data: any) => {
    try {
      const message = data.toString();
      const { type, payload, token } = JSON.parse(message);

      // Auth check
      if (token) {
        try {
          user = jwt.verify(token, JWT_SECRET);
        } catch (e) {
          ws.send(JSON.stringify({ type: 'ERROR', payload: 'Invalid token' }));
          return;
        }
      }

      if (type === 'PLACE_BET') {
        if (!user) return ws.send(JSON.stringify({ type: 'ERROR', payload: 'Not authenticated' }));
        if (!payload) return ws.send(JSON.stringify({ type: 'ERROR', payload: 'Invalid payload' }));
        const result = crashEngine.placeBet(user.id, user.username, payload.amount, payload.autoCashout);
        if (result.error) {
          ws.send(JSON.stringify({ type: 'ERROR', payload: result.error }));
        } else {
          ws.send(JSON.stringify({ type: 'BET_PLACED', payload: true }));
        }
      }

      if (type === 'CASHOUT') {
        if (!user) return ws.send(JSON.stringify({ type: 'ERROR', payload: 'Not authenticated' }));
        const result = crashEngine.cashout(user.id);
        if (result.error) {
          ws.send(JSON.stringify({ type: 'ERROR', payload: result.error }));
        } else {
          ws.send(JSON.stringify({ type: 'CASHED_OUT', payload: result }));
        }
      }
    } catch (e) {
      console.error('WS Message error:', e);
    }
  });
});

async function setupAndStartServer() {
  try {
    await initFirestoreDB();
  } catch (err) {
    console.error('Failed to initialize Firestore DB:', err);
  }

  if (process.env.NODE_ENV !== 'production' && process.env.VERCEL !== '1') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/')) {
        return res.status(404).json({ error: 'API route not found' });
      }
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  if (!process.env.VERCEL) {
    server.listen(PORT, '0.0.0.0', () => {
      console.log(`🛡️ TotemCoin Express Backend Server running on http://0.0.0.0:${PORT}`);
    });
  }
}

setupAndStartServer();

export default app;
