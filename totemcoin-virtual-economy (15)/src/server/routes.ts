import { Router, Response } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { GoogleGenAI } from '@google/genai';
import { loadDB, saveDB, UserDB, DepositDB, WithdrawalDB, TransactionDB, GameSessionDB, RedeemCodeDB, AuditLogDB, NotificationDB, AnnouncementDB, ChatMessageDB, EventDB, ForumPostDB } from './db.js';
import { generateToken, authenticateToken, requireRole, requirePermission, AuthRequest, optionalAuthenticateToken } from './auth.js';
import { sendDiscordLog } from './discord.js';

export const apiRouter = Router();

// Initialize Gemini Client lazily
let aiClient: GoogleGenAI | null = null;
function getAIClient() {
  if (!aiClient && process.env.GEMINI_API_KEY) {
    aiClient = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  }
  return aiClient;
}

// Helper to log audit events
export function createAuditLog(
  userId: string,
  username: string,
  action: string,
  details: string,
  previousVal?: string,
  newVal?: string,
  reason?: string,
  ip?: string
) {
  const db = loadDB();
  const log: AuditLogDB = {
    id: `audit_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
    user_id: userId,
    username,
    action,
    details,
    previous_value: previousVal,
    new_value: newVal,
    reason,
    ip,
    created_at: new Date().toISOString(),
  };
  db.audit_logs.unshift(log);
  if (db.audit_logs.length > 500) db.audit_logs.pop();
  saveDB(db);
}

// Helper to send notification
export function sendNotification(userId: string, title: string, message: string, type: 'info' | 'success' | 'warning' | 'alert' = 'info') {
  const db = loadDB();
  const notif: NotificationDB = {
    id: `notif_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
    user_id: userId,
    title,
    message,
    type,
    is_read: false,
    created_at: new Date().toISOString(),
  };
  db.notifications.unshift(notif);
  saveDB(db);
}

// ==========================================
// 1. AUTHENTICATION ENDPOINTS
// ==========================================

// Register
apiRouter.post('/auth/register', (req: AuthRequest, res: Response) => {
  const { username, email, minecraft_username, password, confirm_password } = req.body;

  if (!username || !email || !minecraft_username || !password) {
    return res.status(400).json({ error: 'All fields are required' });
  }

  const cleanUsername = username.toString().trim();
  const cleanEmail = email.toString().trim();
  const cleanMinecraft = minecraft_username.toString().trim();
  const rawPassword = password.toString();

  if (rawPassword !== confirm_password) {
    return res.status(400).json({ error: 'Passwords do not match' });
  }

  if (rawPassword.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters long' });
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(cleanEmail)) {
    return res.status(400).json({ error: 'Invalid email address format' });
  }

  const db = loadDB();

  // Check duplicate username, email, or minecraft_username
  const existingUser = db.users.find(
    (u) =>
      u.username.toLowerCase() === cleanUsername.toLowerCase() ||
      u.email.toLowerCase() === cleanEmail.toLowerCase() ||
      (u.minecraft_username && u.minecraft_username.toLowerCase() === cleanMinecraft.toLowerCase())
  );
  if (existingUser) {
    return res.status(400).json({ error: 'An account with this username, email, or Minecraft IGN already exists' });
  }

  const passwordHash = bcrypt.hashSync(rawPassword, 10);
  const now = new Date().toISOString();

  const newUser: UserDB = {
    id: `user_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
    username: cleanUsername,
    email: cleanEmail,
    minecraft_username: cleanMinecraft,
    password_hash: passwordHash,
    role: 'user',
    tc_balance: 0.0,
    total_deposited: 0,
    total_withdrawn: 0,
    total_won: 0,
    total_lost: 0,
    total_wagered: 0,
    games_played: 0,
    current_streak: 0,
    max_streak: 0,
    is_banned: false,
    is_suspended: false,
    muted_until: null,
    permissions: [],
    created_at: now,
    last_login: now,
  };

  db.users.push(newUser);
  saveDB(db);

  const token = generateToken(newUser);

  res.cookie('totem_auth_token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    maxAge: 7 * 24 * 3600 * 1000, // 7 days
    sameSite: 'lax',
  });

  createAuditLog(newUser.id, newUser.username, 'USER_REGISTERED', `New account created: ${cleanUsername} (${cleanMinecraft})`);

  sendDiscordLog(
    'New User Registered',
    `User **${cleanUsername}** (${cleanMinecraft}) created a new account.`,
    0x22c55e,
    [
      { name: 'Username', value: cleanUsername, inline: true },
      { name: 'Minecraft IGN', value: cleanMinecraft, inline: true },
      { name: 'Email', value: cleanEmail, inline: true },
    ]
  );

  const { password_hash, ...userProfile } = newUser;
  return res.json({ token, user: userProfile });
});

// Login
apiRouter.post('/auth/login', (req: AuthRequest, res: Response) => {
  const { username_or_email, password } = req.body;

  if (!username_or_email || !password) {
    return res.status(400).json({ error: 'Username/Email/Minecraft IGN and Password are required' });
  }

  const identifier = username_or_email.toString().trim().toLowerCase();
  const rawPassword = password.toString();

  const db = loadDB();
  const user = db.users.find(
    (u) =>
      u.username.toLowerCase() === identifier ||
      u.email.toLowerCase() === identifier ||
      (u.minecraft_username && u.minecraft_username.toLowerCase() === identifier)
  );

  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials. User not found.' });
  }

  if (user.is_banned) {
    return res.status(403).json({ error: 'Your account has been banned by an administrator.' });
  }

  const isPasswordValid = bcrypt.compareSync(rawPassword, user.password_hash) ||
                          bcrypt.compareSync(rawPassword.trim(), user.password_hash);
  if (!isPasswordValid) {
    return res.status(401).json({ error: 'Invalid credentials. Incorrect password.' });
  }

  user.last_login = new Date().toISOString();
  saveDB(db);

  const token = generateToken(user);

  res.cookie('totem_auth_token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    maxAge: 7 * 24 * 3600 * 1000,
    sameSite: 'lax',
  });

  createAuditLog(user.id, user.username, 'USER_LOGIN', `User logged in`);

  const { password_hash, ...userProfile } = user;
  return res.json({ token, user: userProfile });
});

// Logout
apiRouter.post('/auth/logout', (req: AuthRequest, res: Response) => {
  res.clearCookie('totem_auth_token');
  return res.json({ message: 'Logged out successfully' });
});

// Get Current User
apiRouter.get('/auth/me', optionalAuthenticateToken, (req: AuthRequest, res: Response) => {
  if (!req.user) {
    return res.json({ user: null });
  }

  const db = loadDB();
  const current = db.users.find((u) => u.id === req.user!.id);
  if (!current) {
    return res.json({ user: null });
  }

  const { password_hash, ...userProfile } = current;
  return res.json({ user: userProfile });
});

// ==========================================
// DISCORD ACCOUNT INTEGRATION & ACTION ENDPOINTS
// ==========================================

export function generateActionToken(id: string, userId: string): string {
  const secret = process.env.JWT_SECRET || 'totemcoin-super-secret-jwt-key-2026';
  return crypto.createHmac('sha256', secret).update(`${id}_${userId}`).digest('hex').substring(0, 16);
}

function renderDiscordConfirmationForm(type: string, action: string, item: any, token: string) {
  const isApprove = action === 'approve';
  const color = isApprove ? '#22c55e' : '#ef4444';
  const actionName = isApprove ? 'ACCEPT & PROCESS' : 'REJECT & CANCEL';

  return `
    <!DOCTYPE html>
    <html>
      <head>
        <title>TotemCoin Admin - ${type.toUpperCase()} Action</title>
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <style>
          body { font-family: system-ui, -apple-system, sans-serif; background: #0b021d; color: white; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; padding: 20px; box-sizing: border-box; }
          .card { background: #150638; border: 2px solid ${color}; padding: 2rem; border-radius: 1.5rem; box-shadow: 0 0 50px rgba(139,92,246,0.3); max-width: 480px; width: 100%; text-align: center; }
          .badge { display: inline-block; padding: 0.3rem 0.8rem; border-radius: 9999px; background: ${color}22; color: ${color}; border: 1px solid ${color}; font-weight: bold; font-family: monospace; text-transform: uppercase; font-size: 0.8rem; margin-bottom: 1rem; }
          h2 { margin: 0 0 1rem 0; font-size: 1.5rem; }
          .info-table { background: rgba(0,0,0,0.4); border: 1px solid rgba(139,92,246,0.3); border-radius: 1rem; padding: 1rem; text-align: left; font-family: monospace; font-size: 0.85rem; margin-bottom: 1.5rem; line-height: 1.6; }
          .info-row { display: flex; justify-content: space-between; border-bottom: 1px solid rgba(255,255,255,0.08); padding: 0.4rem 0; }
          .info-row:last-child { border-bottom: none; }
          .label { color: #a78bfa; }
          .val { font-weight: bold; color: white; }
          .input-reason { width: 100%; padding: 0.75rem; border-radius: 0.75rem; background: rgba(0,0,0,0.6); border: 1px solid #8b5cf6; color: white; margin-bottom: 1rem; box-sizing: border-box; font-family: monospace; font-size: 0.85rem; }
          .btn { display: block; width: 100%; padding: 0.9rem; border-radius: 0.75rem; background: ${color}; color: white; font-weight: 900; border: none; font-size: 0.95rem; text-transform: uppercase; cursor: pointer; text-decoration: none; box-shadow: 0 0 20px ${color}66; box-sizing: border-box; }
          .btn-cancel { background: rgba(255,255,255,0.1); color: #c4b5fd; margin-top: 0.75rem; box-shadow: none; font-weight: normal; }
        </style>
      </head>
      <body>
        <div class="card">
          <div class="badge">DISCORD QUICK ACTION</div>
          <h2>Confirm ${type.toUpperCase()} ${action.toUpperCase()}</h2>
          <div class="info-table">
            <div class="info-row"><span class="label">User:</span> <span class="val">${item.username}</span></div>
            <div class="info-row"><span class="label">In-Game IGN:</span> <span class="val">${item.minecraft_username || item.donut_username || 'N/A'}</span></div>
            <div class="info-row"><span class="label">Donut Amount:</span> <span class="val">${(item.donut_amount || 0).toLocaleString()} Donut</span></div>
            <div class="info-row"><span class="label">TC Amount:</span> <span class="val">${item.tc_amount} TC</span></div>
            <div class="info-row"><span class="label">Request ID:</span> <span class="val">${item.id}</span></div>
          </div>
          <form action="/discord/action" method="POST">
            <input type="hidden" name="type" value="${type}" />
            <input type="hidden" name="action" value="${action}" />
            <input type="hidden" name="id" value="${item.id}" />
            <input type="hidden" name="token" value="${token}" />
            <input type="hidden" name="confirm" value="1" />
            ${!isApprove ? `<input type="text" name="reason" class="input-reason" placeholder="Rejection Reason (Optional)" />` : ''}
            <button type="submit" class="btn">${actionName}</button>
          </form>
          <a href="/" class="btn btn-cancel">CANCEL & RETURN</a>
        </div>
      </body>
    </html>
  `;
}

function renderDiscordActionPage(title: string, message: string, status: 'success' | 'error' | 'info', item?: any) {
  const isSuccess = status === 'success';
  const color = isSuccess ? '#22c55e' : status === 'error' ? '#ef4444' : '#3b82f6';
  const icon = isSuccess ? '✅' : status === 'error' ? '❌' : 'ℹ️';

  return `
    <!DOCTYPE html>
    <html>
      <head>
        <title>TotemCoin Admin - ${title}</title>
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <style>
          body { font-family: system-ui, -apple-system, sans-serif; background: #0b021d; color: white; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; padding: 20px; box-sizing: border-box; text-align: center; }
          .card { background: #150638; border: 2px solid ${color}; padding: 2.5rem; border-radius: 1.5rem; box-shadow: 0 0 50px ${color}44; max-width: 480px; width: 100%; }
          .icon { font-size: 3rem; margin-bottom: 1rem; }
          h2 { margin: 0 0 0.5rem 0; font-size: 1.6rem; color: #ffffff; }
          p { color: #c4b5fd; font-size: 0.95rem; line-height: 1.5; margin-bottom: 2rem; }
          .btn { display: inline-block; padding: 0.8rem 1.8rem; border-radius: 0.75rem; background: #8b5cf6; color: white; font-weight: bold; text-decoration: none; font-size: 0.9rem; font-family: monospace; }
        </style>
      </head>
      <body>
        <div class="card">
          <div class="icon">${icon}</div>
          <h2>${title}</h2>
          <p>${message}</p>
          <a href="/" class="btn">GO TO DASHBOARD</a>
        </div>
      </body>
    </html>
  `;
}

export async function handleDiscordAction(req: any, res: Response) {
  const method = req.method;
  const params = method === 'GET' ? req.query : { ...req.query, ...req.body };

  const type = (params.type as string) || '';
  const action = (params.action as string) || '';
  const id = (params.id as string) || '';
  const token = (params.token as string) || '';
  const reason = (params.reason as string) || '';
  const confirm = (params.confirm as string) || '';

  if (!type || !action || !id || !token) {
    return res.status(400).send(renderDiscordActionPage('Error', 'Missing required parameters (type, action, id, token).', 'error'));
  }

  const db = loadDB();
  let item: DepositDB | WithdrawalDB | undefined;

  if (type === 'deposit') {
    item = db.deposits.find((d) => d.id === id);
  } else if (type === 'withdrawal') {
    item = db.withdrawals.find((w) => w.id === id);
  }

  if (!item) {
    return res.status(404).send(renderDiscordActionPage('Not Found', `${type.toUpperCase()} request ID not found.`, 'error'));
  }

  const expectedToken = generateActionToken(item.id, item.user_id);
  if (token !== expectedToken) {
    return res.status(403).send(renderDiscordActionPage('Unauthorized', 'Invalid or expired action security token.', 'error'));
  }

  if (item.status !== 'PENDING') {
    return res.send(
      renderDiscordActionPage(
        'Already Processed',
        `This ${type} request has already been ${item.status} by ${item.processed_by || 'an admin'}.`,
        'info',
        item
      )
    );
  }

  if (method === 'GET' && confirm !== '1' && confirm !== 'true') {
    return res.send(renderDiscordConfirmationForm(type, action, item, token));
  }

  const targetUser = db.users.find((u) => u.id === item!.user_id);
  if (!targetUser) {
    return res.status(404).send(renderDiscordActionPage('Error', 'Target user account not found.', 'error'));
  }

  let successMsg = '';

  if (type === 'deposit') {
    const deposit = item as DepositDB;
    if (action === 'approve') {
      deposit.status = 'COMPLETED';
      deposit.processed_by = 'Discord Admin Bot';
      deposit.processed_at = new Date().toISOString();

      const balanceBefore = targetUser.tc_balance;
      targetUser.tc_balance = parseFloat((targetUser.tc_balance + deposit.tc_amount).toFixed(4));
      targetUser.total_deposited += deposit.donut_amount;

      db.transactions.unshift({
        id: `txn_dep_dc_${Date.now()}`,
        user_id: targetUser.id,
        username: targetUser.username,
        type: 'DEPOSIT',
        amount_tc: deposit.tc_amount,
        amount_donut: deposit.donut_amount,
        balance_before: balanceBefore,
        balance_after: targetUser.tc_balance,
        description: `Approved via Discord Bot: ${deposit.donut_amount.toLocaleString()} Donut Cash (+${deposit.tc_amount} TC)`,
        status: 'COMPLETED',
        created_at: new Date().toISOString(),
      });

      saveDB(db);

      sendNotification(targetUser.id, 'Deposit Approved', `Your deposit of ${deposit.donut_amount.toLocaleString()} Donut Cash (${deposit.tc_amount} TC) was approved via Discord!`, 'success');
      createAuditLog('discord_bot', 'Discord Admin', 'DISCORD_DEPOSIT_APPROVED', `Approved deposit ${deposit.id} for ${targetUser.username}`);

      sendDiscordLog(
        '✅ Deposit Approved via Discord',
        `Deposit request **${deposit.id}** for **${targetUser.username}** (**+${deposit.tc_amount} TC**) was approved via Discord Quick Action.`,
        0x22c55e
      );

      successMsg = `Deposit of ${deposit.donut_amount.toLocaleString()} Donut Cash (${deposit.tc_amount} TC) for ${targetUser.username} has been APPROVED! User balance updated.`;
    } else {
      deposit.status = 'REJECTED';
      deposit.processed_by = 'Discord Admin Bot';
      deposit.processed_at = new Date().toISOString();
      deposit.reject_reason = reason || 'Rejected via Discord Quick Action';

      saveDB(db);

      sendNotification(deposit.user_id, 'Deposit Rejected', `Your deposit request for ${deposit.donut_amount.toLocaleString()} Donut Cash was rejected. Reason: ${deposit.reject_reason}`, 'alert');
      createAuditLog('discord_bot', 'Discord Admin', 'DISCORD_DEPOSIT_REJECTED', `Rejected deposit ${deposit.id} for ${deposit.username}`);

      sendDiscordLog(
        '❌ Deposit Rejected via Discord',
        `Deposit request **${deposit.id}** for **${deposit.username}** was rejected via Discord. Reason: ${deposit.reject_reason}`,
        0xef4444
      );

      successMsg = `Deposit request for ${deposit.username} has been REJECTED.`;
    }
  } else if (type === 'withdrawal') {
    const wd = item as WithdrawalDB;
    if (action === 'approve') {
      wd.status = 'COMPLETED';
      wd.processed_by = 'Discord Admin Bot';
      wd.processed_at = new Date().toISOString();

      targetUser.total_withdrawn += wd.tc_amount;

      db.transactions.unshift({
        id: `txn_wd_dc_${Date.now()}`,
        user_id: wd.user_id,
        username: wd.username,
        type: 'WITHDRAWAL',
        amount_tc: wd.tc_amount,
        amount_donut: wd.donut_amount,
        balance_before: targetUser.tc_balance + wd.tc_amount,
        balance_after: targetUser.tc_balance,
        description: `Approved via Discord Bot: ${wd.tc_amount} TC (${wd.donut_amount.toLocaleString()} Donut Cash paid)`,
        status: 'COMPLETED',
        created_at: new Date().toISOString(),
      });

      saveDB(db);

      sendNotification(wd.user_id, 'Withdrawal Processed', `Your withdrawal of ${wd.tc_amount} TC (${wd.donut_amount.toLocaleString()} Donut Cash) was approved via Discord!`, 'success');
      createAuditLog('discord_bot', 'Discord Admin', 'DISCORD_WITHDRAWAL_APPROVED', `Approved withdrawal ${wd.id} for ${wd.username}`);

      sendDiscordLog(
        '✅ Withdrawal Approved via Discord',
        `Withdrawal request **${wd.id}** for **${wd.username}** (**${wd.tc_amount} TC**) was marked completed & paid via Discord Quick Action.`,
        0x22c55e
      );

      successMsg = `Withdrawal of ${wd.tc_amount} TC for ${wd.username} has been APPROVED and marked paid in-game!`;
    } else {
      wd.status = 'REJECTED';
      wd.processed_by = 'Discord Admin Bot';
      wd.processed_at = new Date().toISOString();
      wd.reject_reason = reason || 'Rejected via Discord Quick Action';

      targetUser.tc_balance = parseFloat((targetUser.tc_balance + wd.tc_amount).toFixed(4));

      saveDB(db);

      sendNotification(wd.user_id, 'Withdrawal Rejected', `Your withdrawal of ${wd.tc_amount} TC was rejected. TC refunded to your balance. Reason: ${wd.reject_reason}`, 'warning');
      createAuditLog('discord_bot', 'Discord Admin', 'DISCORD_WITHDRAWAL_REJECTED', `Rejected withdrawal ${wd.id}, refunded ${wd.tc_amount} TC to ${wd.username}`);

      sendDiscordLog(
        '❌ Withdrawal Rejected via Discord',
        `Withdrawal request **${wd.id}** for **${wd.username}** was rejected via Discord. ${wd.tc_amount} TC refunded. Reason: ${wd.reject_reason}`,
        0xef4444
      );

      successMsg = `Withdrawal for ${wd.username} has been REJECTED. ${wd.tc_amount} TC refunded to player's balance.`;
    }
  }

  if (req.headers['content-type']?.includes('application/json') || req.headers.accept?.includes('application/json')) {
    return res.json({ success: true, message: successMsg, item });
  }

  return res.send(renderDiscordActionPage('Success', successMsg, 'success', item));
}

apiRouter.all('/discord/action', handleDiscordAction as any);

// Get Discord OAuth Authorization URL
apiRouter.get('/auth/discord/url', authenticateToken, (req: AuthRequest, res: Response) => {
  let baseUrl = '';
  if (req.query.origin && typeof req.query.origin === 'string' && req.query.origin.startsWith('http')) {
    baseUrl = req.query.origin.replace(/\/$/, '');
  } else if (req.headers.referer) {
    try {
      baseUrl = new URL(req.headers.referer as string).origin;
    } catch (e) {}
  }

  if (!baseUrl) {
    const host = req.get('x-forwarded-host') || req.get('host') || 'localhost:3000';
    const protocol = req.protocol === 'https' || req.get('x-forwarded-proto') === 'https' ? 'https' : 'http';
    baseUrl = process.env.APP_URL ? process.env.APP_URL.replace(/\/$/, '') : `${protocol}://${host}`;
  }

  const redirectUri = `${baseUrl}/auth/discord/callback`;

  const clientId = process.env.DISCORD_CLIENT_ID;
  const isConfigured = Boolean(clientId && process.env.DISCORD_CLIENT_SECRET);

  const token = req.headers.authorization?.split(' ')[1] || '';
  const statePayload = Buffer.from(JSON.stringify({ userId: req.user!.id, token, redirectUri })).toString('base64');

  if (clientId) {
    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: 'identify email',
      state: statePayload,
    });
    const url = `https://discord.com/api/oauth2/authorize?${params.toString()}`;
    return res.json({ url, redirect_uri: redirectUri, is_configured: true });
  } else {
    // If client ID is not configured yet, point to popup callback with state for seamless preview
    const simulatedUrl = `${redirectUri}?code=SIMULATED_DISCORD_CODE&state=${encodeURIComponent(statePayload)}`;
    return res.json({ url: simulatedUrl, redirect_uri: redirectUri, is_configured: false });
  }
});

// Callback handler function for Discord OAuth
export async function handleDiscordOAuthCallback(req: AuthRequest, res: Response) {
  const { code, state } = req.query;

  let userId: string | null = null;
  let redirectUri = '';

  if (state && typeof state === 'string') {
    try {
      const decoded = JSON.parse(Buffer.from(state, 'base64').toString('utf8'));
      userId = decoded.userId;
      if (decoded.redirectUri) {
        redirectUri = decoded.redirectUri;
      }
    } catch (e) {
      console.warn('Failed to parse OAuth state token');
    }
  }

  if (!redirectUri) {
    let baseUrl = '';
    if (req.headers.referer) {
      try {
        baseUrl = new URL(req.headers.referer as string).origin;
      } catch (e) {}
    }
    if (!baseUrl) {
      const host = req.get('x-forwarded-host') || req.get('host') || 'localhost:3000';
      const protocol = req.protocol === 'https' || req.get('x-forwarded-proto') === 'https' ? 'https' : 'http';
      baseUrl = process.env.APP_URL ? process.env.APP_URL.replace(/\/$/, '') : `${protocol}://${host}`;
    }
    redirectUri = `${baseUrl}/auth/discord/callback`;
  }

  const clientId = process.env.DISCORD_CLIENT_ID;
  const clientSecret = process.env.DISCORD_CLIENT_SECRET;

  let discordInfo = {
    id: `disc_${Date.now()}`,
    username: 'DiscordUser_' + Math.floor(1000 + Math.random() * 9000),
    global_name: 'Discord Gamer',
    avatar: undefined as string | undefined,
    linked_at: new Date().toISOString(),
  };

  if (clientId && clientSecret && code && code !== 'SIMULATED_DISCORD_CODE') {
    try {
      const tokenRes = await fetch('https://discord.com/api/v10/oauth2/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          client_id: clientId,
          client_secret: clientSecret,
          grant_type: 'authorization_code',
          code: code as string,
          redirect_uri: redirectUri,
        }),
      });

      if (tokenRes.ok) {
        const tokenData = await tokenRes.json();
        const userRes = await fetch('https://discord.com/api/v10/users/@me', {
          headers: { Authorization: `Bearer ${tokenData.access_token}` },
        });

        if (userRes.ok) {
          const userData = await userRes.json();
          discordInfo = {
            id: userData.id,
            username: userData.username,
            global_name: userData.global_name || userData.username,
            avatar: userData.avatar
              ? `https://cdn.discordapp.com/avatars/${userData.id}/${userData.avatar}.png`
              : undefined,
            linked_at: new Date().toISOString(),
          };
        }
      } else {
        const errText = await tokenRes.text();
        console.error('Discord Token Exchange Failed:', errText);
      }
    } catch (err) {
      console.error('Discord OAuth Error:', err);
    }
  }

  const db = loadDB();
  if (userId) {
    const user = db.users.find((u) => u.id === userId);
    if (user) {
      user.discord_account = discordInfo;
      saveDB(db);
      sendNotification(user.id, 'Discord Account Connected', `Linked Discord account @${discordInfo.username}`, 'success');
      createAuditLog(user.id, user.username, 'DISCORD_LINKED', `Linked Discord account: @${discordInfo.username} (${discordInfo.id})`);
    }
  }

  res.send(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>Discord Connected</title>
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <style>
          body { font-family: system-ui, -apple-system, sans-serif; background: #0b021d; color: white; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; padding: 20px; box-sizing: border-box; text-align: center; }
          .card { background: #150638; border: 2px solid #5865F2; padding: 2rem; border-radius: 1.5rem; box-shadow: 0 0 40px rgba(88,101,242,0.4); max-width: 420px; width: 100%; }
          .icon { width: 64px; height: 64px; background: rgba(88,101,242,0.2); border: 1px solid #5865F2; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 1rem auto; font-size: 2rem; color: #5865F2; }
          h2 { margin: 0 0 0.5rem 0; font-size: 1.5rem; color: #ffffff; }
          p { color: #c4b5fd; font-size: 0.9rem; margin: 0 0 1.5rem 0; }
          .tag { display: inline-block; background: #5865F2; color: white; padding: 0.4rem 1rem; border-radius: 9999px; font-weight: bold; font-family: monospace; font-size: 0.95rem; }
        </style>
      </head>
      <body>
        <div class="card">
          <div class="icon">🎮</div>
          <h2>Discord Connected!</h2>
          <p>Your TotemCoin account has been linked to Discord:</p>
          <div class="tag">@${discordInfo.username}</div>
          <p style="margin-top: 1.5rem; font-size: 0.8rem; color: #8b5cf6;">Closing window...</p>
        </div>
        <script>
          if (window.opener) {
            window.opener.postMessage({ type: 'OAUTH_AUTH_SUCCESS', provider: 'discord', discord: ${JSON.stringify(discordInfo)} }, '*');
            setTimeout(() => window.close(), 1200);
          } else {
            setTimeout(() => { window.location.href = '/'; }, 1500);
          }
        </script>
      </body>
    </html>
  `);
}

// Attach callback route to API
apiRouter.get('/auth/discord/callback', handleDiscordOAuthCallback);

// Manual Discord Username Link
apiRouter.post('/user/discord/link', authenticateToken, (req: AuthRequest, res: Response) => {
  const { discord_username } = req.body;
  if (!discord_username || typeof discord_username !== 'string' || !discord_username.trim()) {
    return res.status(400).json({ error: 'Discord username is required' });
  }

  const cleanUsername = discord_username.trim().replace(/^@/, '');
  const db = loadDB();
  const user = db.users.find((u) => u.id === req.user!.id);
  if (!user) {
    return res.status(404).json({ error: 'User account not found' });
  }

  user.discord_account = {
    id: `disc_${Date.now()}`,
    username: cleanUsername,
    global_name: cleanUsername,
    linked_at: new Date().toISOString(),
  };

  saveDB(db);
  sendNotification(user.id, 'Discord Linked', `Connected Discord username: @${cleanUsername}`, 'success');
  createAuditLog(user.id, user.username, 'DISCORD_LINK_MANUAL', `Manually linked Discord account: @${cleanUsername}`);

  const { password_hash, ...userProfile } = user;
  return res.json({ message: 'Discord account connected successfully!', user: userProfile });
});

// Unlink Discord Account
apiRouter.post('/user/discord/unlink', authenticateToken, (req: AuthRequest, res: Response) => {
  const db = loadDB();
  const user = db.users.find((u) => u.id === req.user!.id);
  if (!user) {
    return res.status(404).json({ error: 'User account not found' });
  }

  const prevDiscord = user.discord_account?.username || 'Unknown';
  delete user.discord_account;

  saveDB(db);
  sendNotification(user.id, 'Discord Unlinked', 'Your Discord account has been disconnected.', 'info');
  createAuditLog(user.id, user.username, 'DISCORD_UNLINK', `Disconnected Discord account: @${prevDiscord}`);

  const { password_hash, ...userProfile } = user;
  return res.json({ message: 'Discord account disconnected successfully.', user: userProfile });
});

// ==========================================
// 2. ECONOMY & RATE ENDPOINTS
// ==========================================

// Get Current Exchange Rate

// Get Current Exchange Rate
apiRouter.get('/economy/rate', (req: AuthRequest, res: Response) => {
  const db = loadDB();
  const baseRate = db.market_settings.base_rate;
  return res.json({
    base_rate: baseRate,
    rate: baseRate,
  });
});

// Calculate Conversion
apiRouter.post('/economy/convert', (req: AuthRequest, res: Response) => {
  const { from_type, amount } = req.body; // from_type: 'DONUT' or 'TC'
  const val = parseFloat(amount) || 0;

  const db = loadDB();
  const rate = db.market_settings.base_rate;

  if (from_type === 'DONUT') {
    // Donut -> TC
    const tcResult = (val / 1000000) * rate;
    return res.json({
      input: val,
      from: 'DonutSMP Cash',
      output: parseFloat(tcResult.toFixed(4)),
      to: 'TotemCoin (TC)',
      rate_used: rate,
    });
  } else {
    // TC -> Donut
    const donutResult = (val / rate) * 1000000;
    return res.json({
      input: val,
      from: 'TotemCoin (TC)',
      output: Math.round(donutResult),
      to: 'DonutSMP Cash',
      rate_used: rate,
    });
  }
});

apiRouter.post('/economy/tip', authenticateToken, (req: AuthRequest, res: Response) => {
  const { targetUsername, amount } = req.body;
  const tipAmount = parseFloat(amount);

  if (!tipAmount || tipAmount <= 0) {
    return res.status(400).json({ error: 'Invalid tip amount' });
  }

  if (!targetUsername) {
    return res.status(400).json({ error: 'Target username is required' });
  }

  const db = loadDB();
  const sender = db.users.find(u => u.id === req.user!.id);
  
  if (!sender) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  if (sender.username.toLowerCase() === targetUsername.toLowerCase()) {
    return res.status(400).json({ error: 'You cannot tip yourself' });
  }

  if (sender.tc_balance < tipAmount) {
    return res.status(400).json({ error: 'Insufficient TC balance' });
  }

  const receiver = db.users.find(u => u.username.toLowerCase() === targetUsername.toLowerCase());
  if (!receiver) {
    return res.status(404).json({ error: 'User not found' });
  }

  // Process Tip
  const senderBalanceBefore = sender.tc_balance;
  const receiverBalanceBefore = receiver.tc_balance;

  sender.tc_balance = parseFloat((sender.tc_balance - tipAmount).toFixed(4));
  receiver.tc_balance = parseFloat((receiver.tc_balance + tipAmount).toFixed(4));

  // Log transactions
  const tipId = `tip_${Date.now()}`;
  
  db.transactions.unshift({
    id: `${tipId}_send`,
    user_id: sender.id,
    username: sender.username,
    type: 'WITHDRAWAL', // Using withdrawal to deduct logically
    amount_tc: tipAmount,
    amount_donut: 0,
    balance_before: senderBalanceBefore,
    balance_after: sender.tc_balance,
    description: `Tipped ${receiver.username} ${tipAmount} TC`,
    status: 'COMPLETED',
    created_at: new Date().toISOString()
  });

  db.transactions.unshift({
    id: `${tipId}_recv`,
    user_id: receiver.id,
    username: receiver.username,
    type: 'DEPOSIT', // Using deposit to add logically
    amount_tc: tipAmount,
    amount_donut: 0,
    balance_before: receiverBalanceBefore,
    balance_after: receiver.tc_balance,
    description: `Received tip of ${tipAmount} TC from ${sender.username}`,
    status: 'COMPLETED',
    created_at: new Date().toISOString()
  });

  // Optional: Global Chat Notification
  db.chat_messages.unshift({
    id: `msg_tip_${Date.now()}`,
    user_id: 'system',
    username: 'SYSTEM',
    text: `💸 **${sender.username}** tipped **${receiver.username}** ${tipAmount.toLocaleString()} TC!`,
    timestamp: new Date().toISOString(),
    badge: 'SYSTEM',
    is_deleted: false
  });
  
  if (db.chat_messages.length > 100) db.chat_messages = db.chat_messages.slice(0, 100);

  saveDB(db);

  sendDiscordLog('User Tip', `**${sender.username}** tipped **${receiver.username}**: **${tipAmount} TC**`, 0x0ea5e9);

  return res.json({ success: true, message: `Tipped ${receiver.username} successfully`, newBalance: sender.tc_balance });
});

// ==========================================
// 3. DEPOSIT & WITHDRAWAL ENDPOINTS
// ==========================================

// User Submit Deposit Request
apiRouter.post('/deposits', authenticateToken, (req: AuthRequest, res: Response) => {
  const { donut_amount, proof, note, minecraft_username } = req.body;
  const numDonut = parseFloat(donut_amount);

  if (!numDonut || numDonut < 1000000) {
    return res.status(400).json({ error: 'Minimum deposit is 1,000,000 Donut Cash' });
  }

  const db = loadDB();
  const currentRate = db.market_settings.base_rate;
  const tcCalculated = parseFloat(((numDonut / 1000000) * currentRate).toFixed(4));

  const newDeposit: DepositDB = {
    id: `dep_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
    user_id: req.user!.id,
    username: req.user!.username,
    minecraft_username: minecraft_username || req.user!.minecraft_username,
    email: req.user!.email,
    donut_amount: numDonut,
    tc_amount: tcCalculated,
    rate: currentRate,
    proof: proof || 'None',
    note: note || '',
    status: 'PENDING',
    created_at: new Date().toISOString(),
  };

  db.deposits.unshift(newDeposit);
  saveDB(db);

  createAuditLog(
    req.user!.id,
    req.user!.username,
    'DEPOSIT_CREATED',
    `Submitted deposit request: ${numDonut.toLocaleString()} Donut Cash -> ${tcCalculated} TC`
  );

  const actionToken = generateActionToken(newDeposit.id, newDeposit.user_id);
  const host = req.get('x-forwarded-host') || req.get('host') || 'localhost:3000';
  const protocol = req.protocol === 'https' || req.get('x-forwarded-proto') === 'https' ? 'https' : 'http';
  const baseUrl = process.env.APP_URL ? process.env.APP_URL.replace(/\/$/, '') : `${protocol}://${host}`;

  const acceptUrl = `${baseUrl}/discord/action?type=deposit&action=approve&id=${newDeposit.id}&token=${actionToken}`;
  const rejectUrl = `${baseUrl}/discord/action?type=deposit&action=reject&id=${newDeposit.id}&token=${actionToken}`;

  sendDiscordLog(
    'Deposit Request Submitted',
    `User **${req.user!.username}** submitted a deposit request for **${numDonut.toLocaleString()} Donut Cash** (**${tcCalculated} TC**).`,
    0xeab308, // Yellow
    [
      { name: 'User', value: req.user!.username, inline: true },
      { name: 'Minecraft IGN', value: newDeposit.minecraft_username, inline: true },
      { name: 'Donut Amount', value: `${numDonut.toLocaleString()} Donut`, inline: true },
      { name: 'TC Calculated', value: `${tcCalculated} TC`, inline: true },
      { name: 'Rate Used', value: `1M = ${currentRate} TC`, inline: true },
      { name: 'Proof', value: proof || 'N/A', inline: true },
      {
        name: '⚡ Quick Web Links',
        value: `[✅ Accept Web Link](${acceptUrl}) | [❌ Reject Web Link](${rejectUrl})`,
        inline: false,
      },
    ],
    [
      {
        type: 1,
        components: [
          {
            type: 2,
            style: 3, // Green
            label: 'ACCEPT DEPOSIT',
            custom_id: `dep_approve_${newDeposit.id}`,
          },
          {
            type: 2,
            style: 4, // Red
            label: 'REJECT DEPOSIT',
            custom_id: `dep_reject_${newDeposit.id}`,
          },
        ],
      },
    ]
  );

  return res.json({ message: 'Your deposit request has been submitted and is awaiting admin approval.', deposit: newDeposit });
});

// Get My Deposits
apiRouter.get('/deposits/my', authenticateToken, (req: AuthRequest, res: Response) => {
  const db = loadDB();
  const myDeposits = db.deposits.filter((d) => d.user_id === req.user!.id);
  return res.json({ deposits: myDeposits });
});

// User or Admin Site-Approve Deposit
apiRouter.post('/deposits/:id/site-approve', authenticateToken, (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const db = loadDB();
  const deposit = db.deposits.find((d) => d.id === id);

  if (!deposit) return res.status(404).json({ error: 'Deposit request not found' });
  if (deposit.status !== 'PENDING') return res.status(400).json({ error: 'Deposit is already processed' });
  if (deposit.user_id !== req.user!.id && req.user!.role !== 'admin' && req.user!.role !== 'owner') {
    return res.status(403).json({ error: 'Unauthorized' });
  }

  const targetUser = db.users.find((u) => u.id === deposit.user_id);
  if (!targetUser) return res.status(404).json({ error: 'Target user not found' });

  deposit.status = 'COMPLETED';
  deposit.processed_by = req.user!.username;
  deposit.processed_at = new Date().toISOString();

  const balanceBefore = targetUser.tc_balance;
  targetUser.tc_balance = parseFloat((targetUser.tc_balance + deposit.tc_amount).toFixed(4));
  targetUser.total_deposited += deposit.donut_amount;

  db.transactions.unshift({
    id: `txn_dep_site_${Date.now()}`,
    user_id: targetUser.id,
    username: targetUser.username,
    type: 'DEPOSIT',
    amount_tc: deposit.tc_amount,
    amount_donut: deposit.donut_amount,
    balance_before: balanceBefore,
    balance_after: targetUser.tc_balance,
    description: `Site-approved deposit of ${deposit.donut_amount.toLocaleString()} Donut Cash (+${deposit.tc_amount} TC)`,
    status: 'COMPLETED',
    created_at: new Date().toISOString(),
  });

  saveDB(db, true);
  return res.json({ message: 'Deposit approved and credited instantly on site!', deposit, newBalance: targetUser.tc_balance });
});

// User Submit Withdrawal Request
apiRouter.post('/withdrawals', authenticateToken, (req: AuthRequest, res: Response) => {
  const { tc_amount, donut_username, note } = req.body;
  const numTC = parseFloat(tc_amount);

  if (!numTC || numTC <= 0) {
    return res.status(400).json({ error: 'Invalid withdrawal TC amount' });
  }

  const db = loadDB();
  const user = db.users.find((u) => u.id === req.user!.id);

  if (!user || user.tc_balance < numTC) {
    return res.status(400).json({ error: 'Insufficient TC balance for withdrawal' });
  }

  const currentRate = db.market_settings.base_rate;
  const donutCalculated = Math.round((numTC / currentRate) * 1000000);

  // Reserve/Lock TC immediately
  user.tc_balance = parseFloat((user.tc_balance - numTC).toFixed(4));

  const newWithdrawal: WithdrawalDB = {
    id: `wd_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
    user_id: req.user!.id,
    username: req.user!.username,
    minecraft_username: req.user!.minecraft_username,
    donut_username: donut_username || req.user!.minecraft_username,
    tc_amount: numTC,
    donut_amount: donutCalculated,
    rate: currentRate,
    note: note || '',
    status: 'PENDING',
    created_at: new Date().toISOString(),
  };

  db.withdrawals.unshift(newWithdrawal);
  saveDB(db);

  createAuditLog(
    req.user!.id,
    req.user!.username,
    'WITHDRAWAL_CREATED',
    `Submitted withdrawal request: ${numTC} TC -> ~${donutCalculated.toLocaleString()} Donut Cash`
  );

  const actionToken = generateActionToken(newWithdrawal.id, newWithdrawal.user_id);
  const host = req.get('x-forwarded-host') || req.get('host') || 'localhost:3000';
  const protocol = req.protocol === 'https' || req.get('x-forwarded-proto') === 'https' ? 'https' : 'http';
  const baseUrl = process.env.APP_URL ? process.env.APP_URL.replace(/\/$/, '') : `${protocol}://${host}`;

  const acceptUrl = `${baseUrl}/discord/action?type=withdrawal&action=approve&id=${newWithdrawal.id}&token=${actionToken}`;
  const rejectUrl = `${baseUrl}/discord/action?type=withdrawal&action=reject&id=${newWithdrawal.id}&token=${actionToken}`;

  sendDiscordLog(
    'Withdrawal Request Submitted',
    `User **${req.user!.username}** requested withdrawal of **${numTC} TC** (~**${donutCalculated.toLocaleString()} Donut Cash**).`,
    0xf97316, // Orange
    [
      { name: 'User', value: req.user!.username, inline: true },
      { name: 'In-Game IGN', value: newWithdrawal.donut_username, inline: true },
      { name: 'TC Locked', value: `${numTC} TC`, inline: true },
      { name: 'Donut Cash Est.', value: `${donutCalculated.toLocaleString()}`, inline: true },
      {
        name: '⚡ Quick Web Links',
        value: `[✅ Accept Web Link](${acceptUrl}) | [❌ Reject Web Link](${rejectUrl})`,
        inline: false,
      },
    ],
    [
      {
        type: 1,
        components: [
          {
            type: 2,
            style: 3, // Green
            label: 'ACCEPT & PAYOUT',
            custom_id: `wd_approve_${newWithdrawal.id}`,
          },
          {
            type: 2,
            style: 4, // Red
            label: 'REJECT & REFUND',
            custom_id: `wd_reject_${newWithdrawal.id}`,
          },
        ],
      },
    ]
  );

  return res.json({ message: 'Withdrawal request submitted. TC balance locked pending admin payout.', withdrawal: newWithdrawal });
});

// Get My Withdrawals
apiRouter.get('/withdrawals/my', authenticateToken, (req: AuthRequest, res: Response) => {
  const db = loadDB();
  const myWds = db.withdrawals.filter((w) => w.user_id === req.user!.id);
  return res.json({ withdrawals: myWds });
});

// User or Admin Site-Approve Withdrawal
apiRouter.post('/withdrawals/:id/site-approve', authenticateToken, (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const db = loadDB();
  const wd = db.withdrawals.find((w) => w.id === id);

  if (!wd) return res.status(404).json({ error: 'Withdrawal request not found' });
  if (wd.status !== 'PENDING') return res.status(400).json({ error: 'Withdrawal is already processed' });
  if (wd.user_id !== req.user!.id && req.user!.role !== 'admin' && req.user!.role !== 'owner') {
    return res.status(403).json({ error: 'Unauthorized' });
  }

  const targetUser = db.users.find((u) => u.id === wd.user_id);
  wd.status = 'COMPLETED';
  wd.processed_by = req.user!.username;
  wd.processed_at = new Date().toISOString();

  if (targetUser) {
    targetUser.total_withdrawn += wd.tc_amount;
  }

  db.transactions.unshift({
    id: `txn_wd_site_${Date.now()}`,
    user_id: wd.user_id,
    username: wd.username,
    type: 'WITHDRAWAL',
    amount_tc: wd.tc_amount,
    amount_donut: wd.donut_amount,
    balance_before: targetUser ? targetUser.tc_balance + wd.tc_amount : 0,
    balance_after: targetUser ? targetUser.tc_balance : 0,
    description: `Site-approved withdrawal of ${wd.tc_amount} TC (${wd.donut_amount.toLocaleString()} Donut Cash paid)`,
    status: 'COMPLETED',
    created_at: new Date().toISOString(),
  });

  saveDB(db, true);
  return res.json({ message: 'Withdrawal approved and processed instantly on site!', withdrawal: wd });
});

// Get User Transactions
apiRouter.get('/user/transactions', authenticateToken, (req: AuthRequest, res: Response) => {
  const db = loadDB();
  const myTxns = db.transactions.filter((t) => t.user_id === req.user!.id);
  return res.json({ transactions: myTxns });
});

// Get User Game History
apiRouter.get('/user/game-history', authenticateToken, (req: AuthRequest, res: Response) => {
  const db = loadDB();
  const myGames = db.game_sessions.filter((g) => g.user_id === req.user!.id);
  return res.json({ history: myGames });
});

// ==========================================
// 4. SIX FUNCTIONAL SERVER-SIDE GAMES
// ==========================================

function determineGameWin(db: any, gameName: string, naturalWin: boolean): boolean {
  let winProb = 50;
  if (db.game_settings.win_probabilities && db.game_settings.win_probabilities[gameName] !== undefined) {
    winProb = db.game_settings.win_probabilities[gameName];
  } else if (db.game_settings.global_win_probability !== undefined) {
    winProb = db.game_settings.global_win_probability;
  }

  if (winProb === 100) return true;
  if (winProb === 0) return false;
  return Math.random() * 100 < winProb;
}

// Helper to update user streak
function updateUserStreak(user: UserDB, won: boolean) {
  if (won) {
    user.current_streak = (user.current_streak || 0) + 1;
    if (user.current_streak > (user.max_streak || 0)) {
      user.max_streak = user.current_streak;
    }
  } else {
    user.current_streak = 0;
  }
}

// GAME 3: ROULETTE
apiRouter.post('/games/roulette', authenticateToken, (req: AuthRequest, res: Response) => {
  const { wager_tc, bet_type } = req.body; // bet_type: 'red' (2x), 'black' (2x), 'green' (14x)
  const wager = parseFloat(wager_tc);

  if (!wager || wager <= 0) return res.status(400).json({ error: 'Invalid wager' });
  if (!['red', 'black', 'green'].includes(bet_type)) return res.status(400).json({ error: 'Invalid bet category' });

  const db = loadDB();
  const user = db.users.find((u) => u.id === req.user!.id);
  if (!user || user.tc_balance < wager) return res.status(400).json({ error: 'Insufficient TC balance' });

  // 0-14 numbers: 0 = green (14x), 1-7 = red (2x), 8-14 = black (2x)
  const winningNumber = Math.floor(Math.random() * 15);
  let winningColor = 'green';
  if (winningNumber >= 1 && winningNumber <= 7) winningColor = 'red';
  if (winningNumber >= 8 && winningNumber <= 14) winningColor = 'black';

  const naturalWin = bet_type === winningColor;
  const won = determineGameWin(db, 'roulette', naturalWin);
  if (won && !naturalWin) {
    winningColor = bet_type;
  } else if (!won && naturalWin) {
    winningColor = bet_type === 'red' ? 'black' : 'red';
  }
  const mult = bet_type === 'green' ? 14 : 2;
  const payout = won ? parseFloat((wager * mult).toFixed(4)) : 0;

  const balanceBefore = user.tc_balance;
  user.tc_balance = parseFloat((user.tc_balance - wager + payout).toFixed(4));
  user.games_played += 1;
  user.total_wagered += wager;
  updateUserStreak(user, won);
  if (won) user.total_won += (payout - wager);
  else user.total_lost += wager;

  db.game_sessions.unshift({
    id: `gm_rl_${Date.now()}`,
    user_id: user.id,
    username: user.username,
    game: 'Roulette',
    wager_tc: wager,
    multiplier: won ? mult : 0,
    payout_tc: payout,
    result: won ? 'WIN' : 'LOSS',
    game_data: { winningNumber, winningColor, bet_type },
    created_at: new Date().toISOString(),
  });

  saveDB(db);

  return res.json({
    result: won ? 'WIN' : 'LOSS',
    winningNumber,
    winningColor,
    multiplier: mult,
    payout,
    newBalance: user.tc_balance,
  });
});

// GAME 4: CRASH
apiRouter.post('/games/crash', authenticateToken, (req: AuthRequest, res: Response) => {
  const { wager_tc, cashout_at } = req.body; // cashout_at e.g. 1.85
  const wager = parseFloat(wager_tc);
  const targetMultiplier = parseFloat(cashout_at) || 1.5;

  if (!wager || wager <= 0) return res.status(400).json({ error: 'Invalid wager' });
  if (targetMultiplier < 1.01) return res.status(400).json({ error: 'Min target multiplier is 1.01x' });

  const db = loadDB();
  const user = db.users.find((u) => u.id === req.user!.id);
  if (!user || user.tc_balance < wager) return res.status(400).json({ error: 'Insufficient TC balance' });

  // Generate crash point server-side: 1.00x to ~20.00x
  const naturalCrash = parseFloat((1.00 + Math.random() * Math.random() * 15.0).toFixed(2));
  const naturalWin = targetMultiplier <= naturalCrash;
  const won = determineGameWin(db, 'crash', naturalWin);
  const crashPoint = won ? Math.max(targetMultiplier + 0.1, naturalCrash) : Math.min(targetMultiplier - 0.05, naturalCrash);
  const payout = won ? parseFloat((wager * targetMultiplier).toFixed(4)) : 0;

  const balanceBefore = user.tc_balance;
  user.tc_balance = parseFloat((user.tc_balance - wager + payout).toFixed(4));
  user.games_played += 1;
  user.total_wagered += wager;
  updateUserStreak(user, won);
  if (won) user.total_won += (payout - wager);
  else user.total_lost += wager;

  db.game_sessions.unshift({
    id: `gm_cr_${Date.now()}`,
    user_id: user.id,
    username: user.username,
    game: 'Crash',
    wager_tc: wager,
    multiplier: won ? targetMultiplier : 0,
    payout_tc: payout,
    result: won ? 'WIN' : 'LOSS',
    game_data: { crashPoint, cashoutAt: targetMultiplier },
    created_at: new Date().toISOString(),
  });

  saveDB(db);

  return res.json({
    result: won ? 'WIN' : 'LOSS',
    crashPoint,
    cashoutAt: targetMultiplier,
    payout,
    newBalance: user.tc_balance,
  });
});

// GAME 5: MINES (Stateful Session Based)
apiRouter.post('/games/mines/start', authenticateToken, (req: AuthRequest, res: Response) => {
  const { wager_tc, mine_count } = req.body;
  const wager = parseFloat(wager_tc);
  const mines = parseInt(mine_count) || 3;

  if (!wager || wager <= 0) return res.status(400).json({ error: 'Invalid wager' });
  if (mines < 1 || mines > 24) return res.status(400).json({ error: 'Mine count must be 1 to 24' });

  const db = loadDB();
  const user = db.users.find((u) => u.id === req.user!.id);
  if (!user || user.tc_balance < wager) return res.status(400).json({ error: 'Insufficient TC balance' });

  // Deduct wager immediately
  user.tc_balance -= wager;
  user.total_wagered += wager;
  user.games_played += 1;

  // Generate mine locations
  const mineLocations: number[] = [];
  while (mineLocations.length < mines) {
    const r = Math.floor(Math.random() * 25);
    if (!mineLocations.includes(r)) mineLocations.push(r);
  }

  // Save session
  db.active_mines_sessions[user.id] = {
    user_id: user.id,
    wager,
    mines,
    mine_locations: mineLocations,
    revealed_tiles: [],
    is_active: true,
    start_time: new Date().toISOString()
  };

  saveDB(db);
  return res.json({ success: true, newBalance: user.tc_balance });
});

apiRouter.post('/games/mines/reveal', authenticateToken, (req: AuthRequest, res: Response) => {
  const { tile_index } = req.body;
  const idx = parseInt(tile_index);
  if (isNaN(idx) || idx < 0 || idx > 24) return res.status(400).json({ error: 'Invalid tile' });

  const db = loadDB();
  const session = db.active_mines_sessions[req.user!.id];
  if (!session || !session.is_active) return res.status(400).json({ error: 'No active Mines session' });
  if (session.revealed_tiles.includes(idx)) return res.status(400).json({ error: 'Tile already revealed' });

  session.revealed_tiles.push(idx);
  let isMine = session.mine_locations.includes(idx);

  if (session.revealed_tiles.length === 1) {
    const naturalWin = !isMine;
    const won = determineGameWin(db, 'mines', naturalWin);
    if (!won && naturalWin) {
      isMine = true;
      if (!session.mine_locations.includes(idx)) {
        session.mine_locations[0] = idx;
      }
    } else if (won && !naturalWin) {
      isMine = false;
      session.mine_locations = session.mine_locations.map((loc: number) => loc === idx ? (idx === 0 ? 1 : 0) : loc);
    }
  }

  if (isMine) {
    // Game over - Loss
    session.is_active = false;
    const user = db.users.find(u => u.id === session.user_id);
    if (user) {
      user.total_lost += session.wager;
      user.current_streak = 0;
    }

    // Record session in history
    db.game_sessions.unshift({
      id: `gm_mn_${Date.now()}`,
      user_id: session.user_id,
      username: user?.username || 'Unknown',
      game: 'Mines',
      wager_tc: session.wager,
      multiplier: 0,
      payout_tc: 0,
      result: 'LOSS',
      game_data: { mines: session.mines, revealed: session.revealed_tiles, mine_locations: session.mine_locations },
      created_at: new Date().toISOString()
    });

    saveDB(db);
    return res.json({ result: 'LOSS', mine_locations: session.mine_locations });
  }

  // Calculate current multiplier
  // Mult = Product[ (25 - i) / (25 - mines - i) ] for i=0 to revealed-1
  let multiplier = 1.0;
  for (let i = 0; i < session.revealed_tiles.length; i++) {
    multiplier *= (25 - i) / (25 - session.mines - i);
  }
  // Apply house edge (3% by default if not set)
  multiplier *= 0.97;
  
  saveDB(db);
  return res.json({ result: 'SAFE', currentMultiplier: parseFloat(multiplier.toFixed(2)) });
});

apiRouter.post('/games/mines/cashout', authenticateToken, (req: AuthRequest, res: Response) => {
  const db = loadDB();
  const session = db.active_mines_sessions[req.user!.id];
  if (!session || !session.is_active) return res.status(400).json({ error: 'No active Mines session' });
  if (session.revealed_tiles.length === 0) return res.status(400).json({ error: 'Reveal at least one tile to cash out' });

  // Calculate final multiplier
  let multiplier = 1.0;
  for (let i = 0; i < session.revealed_tiles.length; i++) {
    multiplier *= (25 - i) / (25 - session.mines - i);
  }
  multiplier *= 0.97;
  
  const payout = session.wager * multiplier;
  const user = db.users.find(u => u.id === session.user_id);
  
  if (user) {
    user.tc_balance += payout;
    user.total_won += payout;
    user.current_streak += 1;
    if (user.current_streak > user.max_streak) user.max_streak = user.current_streak;
  }

  session.is_active = false;

  db.game_sessions.unshift({
    id: `gm_mn_${Date.now()}`,
    user_id: session.user_id,
    username: user?.username || 'Unknown',
    game: 'Mines',
    wager_tc: session.wager,
    multiplier: parseFloat(multiplier.toFixed(2)),
    payout_tc: parseFloat(payout.toFixed(2)),
    result: 'WIN',
    game_data: { mines: session.mines, revealed: session.revealed_tiles, mine_locations: session.mine_locations },
    created_at: new Date().toISOString()
  });

  saveDB(db);
  return res.json({ result: 'WIN', payout, multiplier, newBalance: user?.tc_balance, mine_locations: session.mine_locations });
});

// GAME 6: BLACKJACK
const suits = ['♠', '♣', '♥', '♦'];
const values = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

function getCard() {
  const suit = suits[Math.floor(Math.random() * suits.length)];
  const value = values[Math.floor(Math.random() * values.length)];
  let rank = values.indexOf(value) + 1;
  if (rank > 10) rank = 10;
  if (value === 'A') rank = 11;
  return { suit, value, rank };
}

function calculateBJScore(hand: any[]) {
  let score = 0;
  let aces = 0;
  hand.forEach(card => {
    if (card.hidden) return;
    score += card.rank;
    if (card.value === 'A') aces += 1;
  });
  while (score > 21 && aces > 0) {
    score -= 10;
    aces -= 1;
  }
  return score;
}

apiRouter.post('/games/blackjack/deal', authenticateToken, (req: AuthRequest, res: Response) => {
  const { wager_tc } = req.body;
  const wager = parseFloat(wager_tc);

  if (!wager || wager <= 0) return res.status(400).json({ error: 'Invalid wager' });

  const db = loadDB();
  const user = db.users.find((u) => u.id === req.user!.id);
  if (!user || user.tc_balance < wager) return res.status(400).json({ error: 'Insufficient TC balance' });

  // Deduct wager
  user.tc_balance -= wager;
  user.total_wagered += wager;
  user.games_played += 1;

  let playerHand = [getCard(), getCard()];
  let dealerHand = [getCard(), { ...getCard(), hidden: true }];

  const playerScore = calculateBJScore(playerHand);
  const dealerScore = calculateBJScore([{ ...dealerHand[0] }, { ...dealerHand[1], hidden: false }]);
  const naturalWin = playerScore >= dealerScore;
  const won = determineGameWin(db, 'blackjack', naturalWin);

  if (!won && naturalWin) {
    dealerHand = [ { suit: '♠', value: '10', rank: 10 }, { suit: '♥', value: 'Q', rank: 10, hidden: true } ];
  } else if (won && !naturalWin) {
    playerHand = [ { suit: '♠', value: '10', rank: 10 }, { suit: '♥', value: 'Q', rank: 10 } ];
    dealerHand = [ { suit: '♠', value: '7', rank: 7 }, { suit: '♥', value: '10', rank: 10, hidden: true } ];
  }

  db.active_blackjack_sessions[user.id] = {
    user_id: user.id,
    wager,
    player_hand: playerHand,
    dealer_hand: dealerHand,
    is_active: true,
    start_time: new Date().toISOString()
  };

  saveDB(db);

  return res.json({
    success: true,
    playerHand,
    dealerHand,
    newBalance: user.tc_balance
  });
});

apiRouter.post('/games/blackjack/hit', authenticateToken, (req: AuthRequest, res: Response) => {
  const db = loadDB();
  const session = db.active_blackjack_sessions[req.user!.id];
  if (!session || !session.is_active) return res.status(400).json({ error: 'No active session' });

  const newCard = getCard();
  session.player_hand.push(newCard);
  const score = calculateBJScore(session.player_hand);

  if (score > 21) {
    // BUST
    session.is_active = false;
    const user = db.users.find(u => u.id === session.user_id);
    if (user) {
      user.total_lost += session.wager;
      user.current_streak = 0;
    }

    // Reveal hidden card
    session.dealer_hand = session.dealer_hand.map(c => ({ ...c, hidden: false }));

    db.game_sessions.unshift({
      id: `gm_bj_${Date.now()}`,
      user_id: session.user_id,
      username: user?.username || 'Unknown',
      game: 'Blackjack' as any,
      wager_tc: session.wager,
      multiplier: 0,
      payout_tc: 0,
      result: 'LOSS',
      game_data: { player_hand: session.player_hand, dealer_hand: session.dealer_hand },
      created_at: new Date().toISOString()
    });

    saveDB(db);
    return res.json({ playerHand: session.player_hand, dealerHand: session.dealer_hand, state: 'ENDED', result: 'LOSS', message: 'BUSTED!' });
  }

  saveDB(db);
  return res.json({ playerHand: session.player_hand, state: 'PLAYING' });
});

apiRouter.post('/games/blackjack/stand', authenticateToken, (req: AuthRequest, res: Response) => {
  const db = loadDB();
  const session = db.active_blackjack_sessions[req.user!.id];
  if (!session || !session.is_active) return res.status(400).json({ error: 'No active session' });

  session.is_active = false;
  // Reveal hidden card
  session.dealer_hand = session.dealer_hand.map(c => ({ ...c, hidden: false }));

  // Dealer turn
  let dealerScore = calculateBJScore(session.dealer_hand);
  while (dealerScore < 17) {
    session.dealer_hand.push(getCard());
    dealerScore = calculateBJScore(session.dealer_hand);
  }

  const playerScore = calculateBJScore(session.player_hand);
  let result: 'WIN' | 'LOSS' | 'PUSH' = 'LOSS';
  let multiplier = 0;
  let message = 'DEALER WINS';

  if (dealerScore > 21 || playerScore > dealerScore) {
    result = 'WIN';
    multiplier = 2.0;
    message = 'YOU WIN!';
  } else if (playerScore === dealerScore) {
    result = 'PUSH';
    multiplier = 1.0;
    message = 'PUSH';
  }

  const payout = session.wager * multiplier;
  const user = db.users.find(u => u.id === session.user_id);
  if (user) {
    user.tc_balance += payout;
    if (result === 'WIN') {
      user.total_won += (payout - session.wager);
      user.current_streak += 1;
      if (user.current_streak > user.max_streak) user.max_streak = user.current_streak;
    } else if (result === 'LOSS') {
      user.total_lost += session.wager;
      user.current_streak = 0;
    }
  }

  db.game_sessions.unshift({
    id: `gm_bj_${Date.now()}`,
    user_id: session.user_id,
    username: user?.username || 'Unknown',
    game: 'Blackjack' as any,
    wager_tc: session.wager,
    multiplier,
    payout_tc: payout,
    result: result === 'PUSH' ? 'LOSS' : result, // Simplified for history
    game_data: { player_hand: session.player_hand, dealer_hand: session.dealer_hand },
    created_at: new Date().toISOString()
  });

  saveDB(db);
  return res.json({ playerHand: session.player_hand, dealerHand: session.dealer_hand, state: 'ENDED', result, message, payout });
});

// ==========================================
// 5. REDEEM CODE ENDPOINT
// ==========================================
apiRouter.post('/redeem', authenticateToken, (req: AuthRequest, res: Response) => {
  const { code } = req.body;
  if (!code) return res.status(400).json({ error: 'Redeem code is required' });

  const db = loadDB();
  const cleanCode = code.trim().toUpperCase();
  const found = db.redeem_codes.find((c) => c.code.toUpperCase() === cleanCode && c.is_active);

  if (!found) {
    return res.status(400).json({ error: 'Invalid or expired redeem code' });
  }

  if (found.current_uses >= found.max_uses) {
    return res.status(400).json({ error: 'This code has reached its maximum usage limit' });
  }

  // Check if user already redeemed
  const alreadyUsed = db.redeem_usage.some((u) => u.code.toUpperCase() === cleanCode && u.user_id === req.user!.id);
  if (alreadyUsed) {
    return res.status(400).json({ error: 'You have already redeemed this code' });
  }

  // Apply reward
  const user = db.users.find((u) => u.id === req.user!.id);
  if (!user) return res.status(404).json({ error: 'User not found' });

  user.tc_balance = parseFloat((user.tc_balance + found.tc_reward).toFixed(4));
  found.current_uses += 1;

  db.redeem_usage.push({
    id: `red_${Date.now()}`,
    code: found.code,
    user_id: user.id,
    username: user.username,
    tc_reward: found.tc_reward,
    redeemed_at: new Date().toISOString(),
  });

  db.transactions.unshift({
    id: `txn_red_${Date.now()}`,
    user_id: user.id,
    username: user.username,
    type: 'REDEEM',
    amount_tc: found.tc_reward,
    amount_donut: 0,
    balance_before: user.tc_balance - found.tc_reward,
    balance_after: user.tc_balance,
    description: `Redeemed promo code [${found.code}] for +${found.tc_reward} TC`,
    status: 'COMPLETED',
    created_at: new Date().toISOString(),
  });

  saveDB(db);

  sendDiscordLog('Redeem Code Claimed', `User **${user.username}** claimed code \`${found.code}\` for **+${found.tc_reward} TC**.`, 0xa855f7);

  return res.json({
    message: `Code redeemed successfully! +${found.tc_reward} TC added to your balance.`,
    reward_tc: found.tc_reward,
    new_balance: user.tc_balance,
  });
});

// ==========================================
// 6. CHAT & COMMANDS
// ==========================================
apiRouter.get('/chat', (req: AuthRequest, res: Response) => {
  const db = loadDB();
  const msgs = db.chat_messages
    .filter((m) => !m.is_deleted)
    .slice(-100) // Get last 100
    .map(m => {
      let reply_text = undefined;
      let reply_user = undefined;
      if (m.reply_to) {
        const original = db.chat_messages.find(x => x.id === m.reply_to);
        if (original) {
          reply_text = original.text;
          reply_user = original.username;
        }
      }
      return { ...m, reply_text, reply_user };
    });
  return res.json({ messages: msgs });
});

apiRouter.post('/chat', authenticateToken, (req: AuthRequest, res: Response) => {
  const { text, reply_to } = req.body;
  if (!text || !text.trim()) return res.status(400).json({ error: 'Message text cannot be empty' });

  const db = loadDB();
  const user = db.users.find((u) => u.id === req.user!.id);

  if (!user) return res.status(401).json({ error: 'User not found' });
  if (user.muted_until && new Date(user.muted_until) > new Date()) {
    return res.status(403).json({ error: `You are muted until ${new Date(user.muted_until).toLocaleTimeString()}` });
  }

  const cleanText = text.trim();

  // Command handling e.g. /balance, /help
  if (cleanText.startsWith('/')) {
    const parts = cleanText.split(' ');
    const cmd = parts[0].toLowerCase();

    if (cmd === '/balance') {
      return res.json({
        system_reply: `Your current TotemCoin balance is ${user.tc_balance.toFixed(2)} TC (~${((user.tc_balance / db.market_settings.base_rate) * 1000000).toLocaleString()} Donut Cash).`,
      });
    }

    if (cmd === '/help') {
      return res.json({
        system_reply: 'TotemChat Commands: /balance, /market, /games, /me <action>. Staff: /mute, /unmute, /kick, /ban',
      });
    }

    if (cmd === '/market') {
      return res.json({
        system_reply: `Current Rate: 1,000,000 Donut Cash = ${db.market_settings.base_rate} TC.`,
      });
    }

    // Moderator commands
    if (['/mute', '/unmute', '/kick', '/ban', '/unban'].includes(cmd)) {
      if (user.role !== 'admin' && user.role !== 'owner' && user.role !== 'moderator') {
        return res.status(403).json({ error: 'Permission denied for staff command' });
      }

      const targetUsername = parts[1];
      const targetUser = db.users.find((u) => u.username.toLowerCase() === targetUsername?.toLowerCase());
      if (!targetUser) return res.status(404).json({ error: `User ${targetUsername} not found` });

      if (cmd === '/mute') {
        targetUser.muted_until = new Date(Date.now() + 30 * 60 * 1000).toISOString(); // 30 min
        saveDB(db);
        createAuditLog(user.id, user.username, 'CHAT_MUTE', `Muted ${targetUser.username} for 30 minutes`);
        return res.json({ system_reply: `Muted ${targetUser.username} for 30 minutes.` });
      }

      if (cmd === '/unmute') {
        targetUser.muted_until = null;
        saveDB(db);
        return res.json({ system_reply: `Unmuted ${targetUser.username}.` });
      }

      if (cmd === '/ban') {
        targetUser.is_banned = true;
        saveDB(db);
        createAuditLog(user.id, user.username, 'USER_BAN', `Banned user ${targetUser.username}`);
        sendDiscordLog('User Banned', `Staff **${user.username}** banned user **${targetUser.username}**.`, 0xef4444);
        return res.json({ system_reply: `Banned user ${targetUser.username}.` });
      }
    }
  }

  let badge = 'USER';
  if (user.role === 'owner') badge = 'OWNER';
  else if (user.role === 'admin') badge = 'ADMIN';
  else if (user.role === 'moderator') badge = 'MOD';

  const newMsg: ChatMessageDB = {
    id: `msg_${Date.now()}`,
    user_id: user.id,
    username: user.username,
    text: cleanText,
    timestamp: new Date().toISOString(),
    badge,
    is_deleted: false,
    reply_to: reply_to || undefined
  };

  db.chat_messages.push(newMsg);
  if (db.chat_messages.length > 100) db.chat_messages.shift();
  saveDB(db);

  return res.json({ message: newMsg });
});

// ==========================================
// 7. LEADERBOARD & MARKET GRAPH
// ==========================================
apiRouter.get('/leaderboard', (req: AuthRequest, res: Response) => {
  const db = loadDB();
  const category = (req.query.category as string) || 'wagered';
  
  const sortedUsers = [...db.users]
    .filter((u) => !u.is_banned)
    .sort((a, b) => {
      if (category === 'wagered') return b.total_wagered - a.total_wagered;
      if (category === 'richest') return b.tc_balance - a.tc_balance;
      if (category === 'winners') return b.total_won - a.total_won;
      if (category === 'games') return b.games_played - a.games_played;
      if (category === 'streaks') return b.max_streak - a.max_streak;
      return b.total_wagered - a.total_wagered; // default
    })
    .slice(0, 50)
    .map((u, i) => ({
      rank: i + 1,
      username: u.username,
      minecraft_username: u.minecraft_username,
      balanceTC: u.tc_balance,
      totalWagered: category === 'winners' ? u.total_won : u.total_wagered,
      winRate: u.games_played > 0 ? Math.round((u.total_won / (u.total_won + u.total_lost || 1)) * 100) : 0,
      badges: [u.role.toUpperCase()],
      maxStreak: u.max_streak || 0,
    }));

  return res.json({ leaderboard: sortedUsers });
});

// Price Alerts Endpoints
apiRouter.get('/price-alerts', authenticateToken, (req: AuthRequest, res: Response) => {
  const db = loadDB();
  const alerts = db.price_alerts.filter(a => a.user_id === req.user!.id);
  return res.json({ alerts });
});

apiRouter.post('/price-alerts', authenticateToken, (req: AuthRequest, res: Response) => {
  const { target_rate, direction } = req.body;
  if (!target_rate || !['ABOVE', 'BELOW'].includes(direction)) {
    return res.status(400).json({ error: 'Invalid alert parameters' });
  }

  const db = loadDB();
  const newAlert = {
    id: `alert_${Date.now()}`,
    user_id: req.user!.id,
    target_rate: parseFloat(target_rate),
    direction: direction as 'ABOVE' | 'BELOW',
    is_active: true,
    created_at: new Date().toISOString()
  };

  db.price_alerts.push(newAlert);
  saveDB(db);

  return res.json({ message: 'Price alert created', alert: newAlert });
});

apiRouter.delete('/price-alerts/:id', authenticateToken, (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const db = loadDB();
  const idx = db.price_alerts.findIndex(a => a.id === id && a.user_id === req.user!.id);
  
  if (idx === -1) return res.status(404).json({ error: 'Alert not found' });
  
  db.price_alerts.splice(idx, 1);
  saveDB(db);
  
  return res.json({ message: 'Alert deleted' });
});

apiRouter.get('/market', (req: AuthRequest, res: Response) => {
  const db = loadDB();
  return res.json({
    settings: db.market_settings,
    history: db.market_history,
  });
});

// Notifications
apiRouter.get('/notifications', authenticateToken, (req: AuthRequest, res: Response) => {
  const db = loadDB();
  const notifications = (db.notifications || []).filter(n => n.user_id === req.user!.id);
  // Sort by date desc
  notifications.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  return res.json({ notifications });
});

apiRouter.post('/notifications/mark-read', authenticateToken, (req: AuthRequest, res: Response) => {
  const db = loadDB();
  if (db.notifications) {
    db.notifications.forEach(n => {
      if (n.user_id === req.user!.id) n.is_read = true;
    });
    saveDB(db);
  }
  return res.json({ success: true });
});

// ==========================================
// 8. ADMIN PANEL ENDPOINTS
// ==========================================

// Admin Dashboard Overview Stats
apiRouter.get('/admin/stats', authenticateToken, requireRole('admin', 'owner'), (req: AuthRequest, res: Response) => {
  const db = loadDB();
  const totalUsers = db.users.length;
  const totalTCSupply = db.users.reduce((acc, u) => acc + u.tc_balance, 0);
  const pendingDeposits = db.deposits.filter((d) => d.status === 'PENDING').length;
  const pendingWithdrawals = db.withdrawals.filter((w) => w.status === 'PENDING').length;
  const totalDeposited = db.deposits.filter((d) => d.status === 'COMPLETED').reduce((acc, d) => acc + d.donut_amount, 0);
  const totalWithdrawn = db.withdrawals.filter((w) => w.status === 'COMPLETED').reduce((acc, w) => acc + w.tc_amount, 0);
  const gamesPlayed = db.game_sessions.length;

  return res.json({
    totalUsers,
    totalTCSupply: parseFloat(totalTCSupply.toFixed(2)),
    pendingDeposits,
    pendingWithdrawals,
    totalDepositedDonut: totalDeposited,
    totalWithdrawnTC: parseFloat(totalWithdrawn.toFixed(2)),
    gamesPlayed,
    currentRate: db.market_settings.base_rate,
  });
});

// Admin Deposits List
apiRouter.get('/admin/deposits', authenticateToken, requirePermission('deposits.view'), (req: AuthRequest, res: Response) => {
  const db = loadDB();
  return res.json({ deposits: db.deposits });
});

// Admin Approve Deposit
apiRouter.post('/admin/deposits/:id/approve', authenticateToken, requirePermission('deposits.approve'), (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const db = loadDB();
  const deposit = db.deposits.find((d) => d.id === id);

  if (!deposit) return res.status(404).json({ error: 'Deposit request not found' });
  if (deposit.status !== 'PENDING') return res.status(400).json({ error: 'Deposit is already processed' });

  const targetUser = db.users.find((u) => u.id === deposit.user_id);
  if (!targetUser) return res.status(404).json({ error: 'Target user account not found' });

  deposit.status = 'COMPLETED';
  deposit.processed_by = req.user!.username;
  deposit.processed_at = new Date().toISOString();

  const balanceBefore = targetUser.tc_balance;
  targetUser.tc_balance = parseFloat((targetUser.tc_balance + deposit.tc_amount).toFixed(4));
  targetUser.total_deposited += deposit.donut_amount;

  db.transactions.unshift({
    id: `txn_dep_app_${Date.now()}`,
    user_id: targetUser.id,
    username: targetUser.username,
    type: 'DEPOSIT',
    amount_tc: deposit.tc_amount,
    amount_donut: deposit.donut_amount,
    balance_before: balanceBefore,
    balance_after: targetUser.tc_balance,
    description: `Approved deposit of ${deposit.donut_amount.toLocaleString()} Donut Cash (+${deposit.tc_amount} TC)`,
    status: 'COMPLETED',
    created_at: new Date().toISOString(),
  });

  saveDB(db);

  sendNotification(targetUser.id, 'Deposit Approved', `Your deposit of ${deposit.donut_amount.toLocaleString()} Donut Cash (${deposit.tc_amount} TC) has been approved!`, 'success');

  createAuditLog(
    req.user!.id,
    req.user!.username,
    'DEPOSIT_APPROVED',
    `Approved deposit ${deposit.id} for user ${targetUser.username} (+${deposit.tc_amount} TC)`
  );

  sendDiscordLog(
    'Deposit Approved',
    `Admin **${req.user!.username}** approved deposit for **${targetUser.username}** (+**${deposit.tc_amount} TC**).`,
    0x22c55e
  );

  return res.json({ message: 'Deposit approved successfully!', deposit });
});

// Admin Reject Deposit
apiRouter.post('/admin/deposits/:id/reject', authenticateToken, requirePermission('deposits.reject'), (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { reason } = req.body;
  const db = loadDB();
  const deposit = db.deposits.find((d) => d.id === id);

  if (!deposit) return res.status(404).json({ error: 'Deposit request not found' });
  if (deposit.status !== 'PENDING') return res.status(400).json({ error: 'Deposit is already processed' });

  deposit.status = 'REJECTED';
  deposit.processed_by = req.user!.username;
  deposit.processed_at = new Date().toISOString();
  deposit.reject_reason = reason || 'Proof invalid or transfer not found in-game.';

  saveDB(db);

  sendNotification(deposit.user_id, 'Deposit Rejected', `Your deposit request for ${deposit.donut_amount.toLocaleString()} Donut Cash was rejected. Reason: ${deposit.reject_reason}`, 'alert');

  createAuditLog(req.user!.id, req.user!.username, 'DEPOSIT_REJECTED', `Rejected deposit ${deposit.id}`, undefined, undefined, reason);

  sendDiscordLog('Deposit Rejected', `Admin **${req.user!.username}** rejected deposit for **${deposit.username}**. Reason: ${deposit.reject_reason}`, 0xef4444);

  return res.json({ message: 'Deposit request rejected.', deposit });
});

// Admin Withdrawals List
apiRouter.get('/admin/withdrawals', authenticateToken, requirePermission('withdrawals.view'), (req: AuthRequest, res: Response) => {
  const db = loadDB();
  return res.json({ withdrawals: db.withdrawals });
});

// Admin Approve Withdrawal
apiRouter.post('/admin/withdrawals/:id/approve', authenticateToken, requirePermission('withdrawals.approve'), (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const db = loadDB();
  const wd = db.withdrawals.find((w) => w.id === id);

  if (!wd) return res.status(404).json({ error: 'Withdrawal request not found' });
  if (wd.status !== 'PENDING') return res.status(400).json({ error: 'Withdrawal is already processed' });

  const targetUser = db.users.find((u) => u.id === wd.user_id);
  wd.status = 'COMPLETED';
  wd.processed_by = req.user!.username;
  wd.processed_at = new Date().toISOString();

  if (targetUser) {
    targetUser.total_withdrawn += wd.tc_amount;
  }

  db.transactions.unshift({
    id: `txn_wd_app_${Date.now()}`,
    user_id: wd.user_id,
    username: wd.username,
    type: 'WITHDRAWAL',
    amount_tc: wd.tc_amount,
    amount_donut: wd.donut_amount,
    balance_before: targetUser ? targetUser.tc_balance + wd.tc_amount : 0,
    balance_after: targetUser ? targetUser.tc_balance : 0,
    description: `Approved withdrawal of ${wd.tc_amount} TC (${wd.donut_amount.toLocaleString()} Donut Cash paid in-game)`,
    status: 'COMPLETED',
    created_at: new Date().toISOString(),
  });

  saveDB(db);

  sendNotification(wd.user_id, 'Withdrawal Processed', `Your withdrawal of ${wd.tc_amount} TC (${wd.donut_amount.toLocaleString()} Donut Cash) has been paid in-game!`, 'success');

  createAuditLog(req.user!.id, req.user!.username, 'WITHDRAWAL_APPROVED', `Approved withdrawal ${wd.id} for ${wd.username}`);

  sendDiscordLog('Withdrawal Approved', `Admin **${req.user!.username}** approved withdrawal of **${wd.tc_amount} TC** for **${wd.username}**.`, 0x22c55e);

  return res.json({ message: 'Withdrawal marked completed and paid.', withdrawal: wd });
});

// Admin Reject Withdrawal
apiRouter.post('/admin/withdrawals/:id/reject', authenticateToken, requirePermission('withdrawals.reject'), (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { reason } = req.body;
  const db = loadDB();
  const wd = db.withdrawals.find((w) => w.id === id);

  if (!wd) return res.status(404).json({ error: 'Withdrawal request not found' });
  if (wd.status !== 'PENDING') return res.status(400).json({ error: 'Withdrawal is already processed' });

  wd.status = 'REJECTED';
  wd.processed_by = req.user!.username;
  wd.processed_at = new Date().toISOString();
  wd.reject_reason = reason || 'Verification failed.';

  // Refund locked TC back to user
  const targetUser = db.users.find((u) => u.id === wd.user_id);
  if (targetUser) {
    targetUser.tc_balance = parseFloat((targetUser.tc_balance + wd.tc_amount).toFixed(4));
  }

  saveDB(db);

  sendNotification(wd.user_id, 'Withdrawal Rejected', `Your withdrawal of ${wd.tc_amount} TC was rejected. TC refunded. Reason: ${wd.reject_reason}`, 'warning');

  createAuditLog(req.user!.id, req.user!.username, 'WITHDRAWAL_REJECTED', `Rejected withdrawal ${wd.id}, refunded ${wd.tc_amount} TC to ${wd.username}`);

  sendDiscordLog('Withdrawal Rejected', `Admin **${req.user!.username}** rejected withdrawal for **${wd.username}** (${wd.tc_amount} TC refunded).`, 0xef4444);

  return res.json({ message: 'Withdrawal rejected and TC refunded.', withdrawal: wd });
});

// Admin Change Base Conversion Rate
apiRouter.post('/admin/rate', authenticateToken, requirePermission('market.manage'), (req: AuthRequest, res: Response) => {
  const { new_base_rate } = req.body;
  const val = parseFloat(new_base_rate);

  if (!val || val <= 0) return res.status(400).json({ error: 'Invalid conversion rate' });

  const db = loadDB();
  const oldRate = db.market_settings.base_rate;
  db.market_settings.base_rate = val;
  db.market_settings.current_rate = val;
  db.market_settings.last_updated = new Date().toISOString();

  db.market_history.push({
    timestamp: new Date().toISOString(),
    rate: val,
  });

  saveDB(db);

  createAuditLog(
    req.user!.id,
    req.user!.username,
    'RATE_CHANGED',
    `Updated DonutSMP exchange rate from ${oldRate} to ${val}`,
    oldRate.toString(),
    val.toString()
  );

  sendDiscordLog(
    'Exchange Rate Change',
    `Admin **${req.user!.username}** updated the base exchange rate: **1M Donut Cash = ${val} TC** (was ${oldRate} TC).`,
    0x3b82f6
  );

  return res.json({ message: `Base exchange rate updated to 1M Donut Cash = ${val} TC`, new_rate: val });
});

// Admin Market Shock Control (Crash, Surge, Increase, Decrease)
apiRouter.post('/admin/market-control', authenticateToken, requirePermission('market.manage'), (req: AuthRequest, res: Response) => {
  const { action } = req.body; // 'CRASH' | 'SURGE' | 'INCREASE' | 'DECREASE'
  const db = loadDB();
  const oldRate = db.market_settings.base_rate;
  let newRate = oldRate;
  let eventText = '';
  let color = 0x3b82f6;

  if (action === 'CRASH') {
    newRate = parseFloat((oldRate * 0.65).toFixed(4)); // -35% crash
    eventText = `📉 MARKET CRASH TRIGGERED BY ADMIN ${req.user!.username}! Exchange rate dropped to 1M Donut Cash = ${newRate} TC (-35%).`;
    color = 0xef4444; // Red
  } else if (action === 'SURGE') {
    newRate = parseFloat((oldRate * 1.40).toFixed(4)); // +40% surge
    eventText = `📈 MARKET SURGE TRIGGERED BY ADMIN ${req.user!.username}! Exchange rate spiked to 1M Donut Cash = ${newRate} TC (+40%).`;
    color = 0x22c55e; // Green
  } else if (action === 'INCREASE') {
    newRate = parseFloat((oldRate * 1.10).toFixed(4)); // +10%
    eventText = `📊 Market rate increased by Admin ${req.user!.username} to 1M Donut Cash = ${newRate} TC (+10%).`;
    color = 0x3b82f6;
  } else if (action === 'DECREASE') {
    newRate = parseFloat((oldRate * 0.90).toFixed(4)); // -10%
    eventText = `📊 Market rate decreased by Admin ${req.user!.username} to 1M Donut Cash = ${newRate} TC (-10%).`;
    color = 0xf59e0b;
  } else {
    return res.status(400).json({ error: 'Invalid market action' });
  }

  db.market_settings.base_rate = newRate;
  db.market_settings.current_rate = newRate;
  db.market_settings.last_updated = new Date().toISOString();
  db.market_history.push({ timestamp: new Date().toISOString(), rate: newRate });

  // Post in chat - REMOVED per user request

  saveDB(db);

  createAuditLog(req.user!.id, req.user!.username, `MARKET_SHOCK_${action}`, eventText, oldRate.toString(), newRate.toString());

  sendDiscordLog(`Market Action: ${action}`, eventText, color, [
    { name: 'Previous Rate', value: `1M Donut = ${oldRate} TC`, inline: true },
    { name: 'New Rate', value: `1M Donut = ${newRate} TC`, inline: true },
    { name: 'Executed By', value: req.user!.username, inline: true },
  ]);

  return res.json({ message: `Market action [${action}] executed successfully! Rate is now ${newRate} TC`, new_rate: newRate });
});

// Admin Discord Webhook URL & Public Key Configuration & Test
apiRouter.post('/admin/discord-webhook', authenticateToken, requireRole('admin', 'owner'), (req: AuthRequest, res: Response) => {
  const { webhook_url, public_key, test_alert } = req.body;
  const db = loadDB();

  if (webhook_url !== undefined) {
    db.game_settings.discord_webhook_url = webhook_url ? webhook_url.trim() : undefined;
  }
  if (public_key !== undefined) {
    db.game_settings.discord_public_key = public_key ? public_key.trim() : undefined;
  }
  saveDB(db);

  if (test_alert) {
    sendDiscordLog('Discord Logging Integration Online', `Test event dispatched by admin **${req.user!.username}**. Live Audit Logging, Market Shocks, Wagers & Registrations are streaming to this channel!`, 0x22c55e);
  }

  const host = req.get('x-forwarded-host') || req.get('host') || 'localhost:3000';
  const protocol = req.protocol === 'https' || req.get('x-forwarded-proto') === 'https' ? 'https' : 'http';
  const baseUrl = process.env.APP_URL ? process.env.APP_URL.replace(/\/$/, '') : `${protocol}://${host}`;

  return res.json({
    message: 'Discord webhook and interaction settings updated!',
    webhook_url: db.game_settings.discord_webhook_url,
    public_key: db.game_settings.discord_public_key,
    interactions_url: `${baseUrl}/discord/interactions`
  });
});

// Admin Win Probability Control
apiRouter.post('/admin/win-probability', authenticateToken, requireRole('admin', 'owner'), (req: AuthRequest, res: Response) => {
  const { win_probabilities } = req.body;
  
  if (!win_probabilities || typeof win_probabilities !== 'object') {
    return res.status(400).json({ error: 'win_probabilities object is required' });
  }

  const db = loadDB();
  db.game_settings.win_probabilities = db.game_settings.win_probabilities || { roulette: 50, crash: 50, mines: 50, blackjack: 50 };
  
  for (const game of ['roulette', 'crash', 'mines', 'blackjack']) {
    if (win_probabilities[game] !== undefined) {
      const prob = parseInt(win_probabilities[game], 10);
      if (!isNaN(prob) && prob >= 0 && prob <= 100) {
        db.game_settings.win_probabilities[game] = prob;
      }
    }
  }
  
  saveDB(db);

  createAuditLog(req.user!.id, req.user!.username, 'WIN_PROBABILITIES_UPDATED', `Updated per-game win probabilities`);

  sendDiscordLog(
    'Game Probabilities Updated',
    `Admin **${req.user!.username}** updated game win probabilities: Roulette=${db.game_settings.win_probabilities.roulette}%, Crash=${db.game_settings.win_probabilities.crash}%, Mines=${db.game_settings.win_probabilities.mines}%, Blackjack=${db.game_settings.win_probabilities.blackjack}%`,
    0x3b82f6
  );

  return res.json({ message: `Game win probabilities updated successfully!`, win_probabilities: db.game_settings.win_probabilities });
});

// Admin Users List & Search
apiRouter.get('/admin/users', authenticateToken, requirePermission('users.view'), (req: AuthRequest, res: Response) => {
  const db = loadDB();
  const safeUsers = db.users.map(({ password_hash, ...u }) => u);
  return res.json({ users: safeUsers });
});

// Admin Adjust User Balance (REQUIRED REASON)
apiRouter.post('/admin/users/:id/adjust-balance', authenticateToken, requirePermission('users.manage'), (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { new_balance, reason } = req.body;

  if (!reason || !reason.trim()) {
    return res.status(400).json({ error: 'An explicit reason is required for balance adjustments' });
  }

  const numVal = parseFloat(new_balance);
  if (isNaN(numVal) || numVal < 0) {
    return res.status(400).json({ error: 'Invalid new balance amount' });
  }

  const db = loadDB();
  const targetUser = db.users.find((u) => u.id === id);
  if (!targetUser) return res.status(404).json({ error: 'User not found' });

  const oldBal = targetUser.tc_balance;
  targetUser.tc_balance = parseFloat(numVal.toFixed(4));

  db.transactions.unshift({
    id: `txn_adj_${Date.now()}`,
    user_id: targetUser.id,
    username: targetUser.username,
    type: 'ADMIN_ADJUST',
    amount_tc: parseFloat((numVal - oldBal).toFixed(4)),
    amount_donut: 0,
    balance_before: oldBal,
    balance_after: targetUser.tc_balance,
    description: `Admin balance adjustment by ${req.user!.username}. Reason: ${reason}`,
    status: 'COMPLETED',
    created_at: new Date().toISOString(),
  });

  saveDB(db);

  createAuditLog(
    req.user!.id,
    req.user!.username,
    'BALANCE_ADJUSTED',
    `Adjusted balance of ${targetUser.username} from ${oldBal} to ${numVal} TC. Reason: ${reason}`,
    oldBal.toString(),
    numVal.toString(),
    reason
  );

  sendDiscordLog(
    'Admin Balance Adjustment',
    `Admin **${req.user!.username}** modified TC balance for **${targetUser.username}**:\n**Old:** ${oldBal} TC → **New:** ${numVal} TC\n**Reason:** ${reason}`,
    0x3b82f6
  );

  return res.json({ message: `User balance updated to ${numVal} TC`, user: targetUser });
});

// Admin Generate Redeem Codes
apiRouter.get('/admin/redeem-codes', authenticateToken, requirePermission('codes.manage'), (req: AuthRequest, res: Response) => {
  const db = loadDB();
  return res.json({ codes: db.redeem_codes, usage: db.redeem_usage });
});

apiRouter.post('/admin/redeem-codes', authenticateToken, requirePermission('codes.manage'), (req: AuthRequest, res: Response) => {
  const { prefix, count, tc_reward, max_uses } = req.body;
  const numCount = parseInt(count) || 1;
  const numReward = parseFloat(tc_reward) || 1.0;
  const numUses = parseInt(max_uses) || 1;
  const codePrefix = (prefix || 'TOTEM').toUpperCase();

  const db = loadDB();
  const generated: RedeemCodeDB[] = [];

  for (let i = 0; i < numCount; i++) {
    const randomSuffix = Math.random().toString(36).substring(2, 8).toUpperCase();
    const codeStr = `${codePrefix}-${randomSuffix}`;

    const newCode: RedeemCodeDB = {
      code: codeStr,
      tc_reward: numReward,
      max_uses: numUses,
      current_uses: 0,
      expires_at: new Date(Date.now() + 86400000 * 30).toISOString(), // 30 days
      created_by: req.user!.username,
      created_at: new Date().toISOString(),
      is_active: true,
    };

    db.redeem_codes.unshift(newCode);
    generated.push(newCode);
  }

  saveDB(db);

  createAuditLog(req.user!.id, req.user!.username, 'REDEEM_CODES_GENERATED', `Generated ${numCount} redeem codes (+${numReward} TC)`);

  sendDiscordLog('Redeem Codes Generated', `Admin **${req.user!.username}** generated **${numCount} promo code(s)** worth **${numReward} TC** each.`, 0xa855f7);

  return res.json({ message: `Successfully generated ${numCount} redeem code(s)`, codes: generated });
});

// Admin Audit Logs
apiRouter.get('/admin/audit-logs', authenticateToken, requirePermission('audit.view'), (req: AuthRequest, res: Response) => {
  const db = loadDB();
  return res.json({ logs: db.audit_logs });
});

// ==========================================
// 10 COOL ADMIN SUITE ENDPOINTS
// ==========================================

// 1. TC Rain / Drop Party Trigger
apiRouter.post('/admin/rain', authenticateToken, requireRole('admin', 'owner'), (req: AuthRequest, res: Response) => {
  const { amount_tc, split_count, note } = req.body;
  const pool = parseFloat(amount_tc);
  const splits = parseInt(split_count) || 5;

  if (isNaN(pool) || pool <= 0) return res.status(400).json({ error: 'Invalid TC Rain pool amount' });

  const db = loadDB();
  const eligibleUsers = db.users.filter(u => !u.is_banned && !u.is_suspended);
  if (eligibleUsers.length === 0) return res.status(400).json({ error: 'No active users found to receive rain' });

  // Pick up to splits users randomly
  const shuffled = [...eligibleUsers].sort(() => 0.5 - Math.random());
  const winners = shuffled.slice(0, Math.min(splits, eligibleUsers.length));
  const share = parseFloat((pool / winners.length).toFixed(4));

  winners.forEach(w => {
    w.tc_balance = parseFloat((w.tc_balance + share).toFixed(4));
    sendNotification(w.id, '🌧️ TC Rain Received!', `You received +${share} TC from admin Drop Party! (${note || 'Community Reward'})`, 'success');
  });

  // Post in chat - REMOVED per user request

  saveDB(db);

  createAuditLog(req.user!.id, req.user!.username, 'TC_RAIN_TRIGGERED', `Distributed ${pool} TC rain across ${winners.length} users (+${share} TC each)`);
  return res.json({ message: `Successfully showered ${pool} TC across ${winners.length} players!`, share, winnersCount: winners.length });
});

// Public Announcements list
apiRouter.get('/announcements', (req: AuthRequest, res: Response) => {
  const db = loadDB();
  const activeAnnouncements = (db.announcements || []).filter(a => a.is_active);
  return res.json({ announcements: activeAnnouncements });
});

// Price Alerts Endpoints
apiRouter.get('/alerts', authenticateToken, (req: AuthRequest, res: Response) => {
  const db = loadDB();
  const alerts = (db.price_alerts || []).filter(a => a.user_id === req.user!.id);
  return res.json({ alerts });
});

apiRouter.get('/price-alerts', authenticateToken, (req: AuthRequest, res: Response) => {
  const db = loadDB();
  const alerts = (db.price_alerts || []).filter(a => a.user_id === req.user!.id);
  return res.json({ alerts });
});

apiRouter.post('/alerts', authenticateToken, (req: AuthRequest, res: Response) => {
  const { target_rate, direction } = req.body;
  const rate = parseFloat(target_rate);

  if (isNaN(rate) || rate <= 0) {
    return res.status(400).json({ error: 'Invalid target price threshold' });
  }

  if (direction !== 'ABOVE' && direction !== 'BELOW') {
    return res.status(400).json({ error: 'Direction must be ABOVE or BELOW' });
  }

  const db = loadDB();
  if (!db.price_alerts) db.price_alerts = [];

  const newAlert = {
    id: `alert_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
    user_id: req.user!.id,
    target_rate: rate,
    direction: direction as 'ABOVE' | 'BELOW',
    is_active: true,
    created_at: new Date().toISOString()
  };

  db.price_alerts.push(newAlert);
  saveDB(db);

  return res.json({ message: 'Price alert created successfully!', alert: newAlert });
});

apiRouter.post('/price-alerts', authenticateToken, (req: AuthRequest, res: Response) => {
  const { target_rate, direction } = req.body;
  const rate = parseFloat(target_rate);

  if (isNaN(rate) || rate <= 0) {
    return res.status(400).json({ error: 'Invalid target price threshold' });
  }

  if (direction !== 'ABOVE' && direction !== 'BELOW') {
    return res.status(400).json({ error: 'Direction must be ABOVE or BELOW' });
  }

  const db = loadDB();
  if (!db.price_alerts) db.price_alerts = [];

  const newAlert = {
    id: `alert_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
    user_id: req.user!.id,
    target_rate: rate,
    direction: direction as 'ABOVE' | 'BELOW',
    is_active: true,
    created_at: new Date().toISOString()
  };

  db.price_alerts.push(newAlert);
  saveDB(db);

  return res.json({ message: 'Price alert created successfully!', alert: newAlert });
});

apiRouter.delete('/alerts/:id', authenticateToken, (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const db = loadDB();
  if (!db.price_alerts) db.price_alerts = [];

  const idx = db.price_alerts.findIndex(a => a.id === id && a.user_id === req.user!.id);
  if (idx === -1) {
    return res.status(404).json({ error: 'Price alert not found or unauthorized' });
  }

  db.price_alerts.splice(idx, 1);
  saveDB(db);

  return res.json({ message: 'Price alert removed successfully!' });
});

apiRouter.delete('/price-alerts/:id', authenticateToken, (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const db = loadDB();
  if (!db.price_alerts) db.price_alerts = [];

  const idx = db.price_alerts.findIndex(a => a.id === id && a.user_id === req.user!.id);
  if (idx === -1) {
    return res.status(404).json({ error: 'Price alert not found or unauthorized' });
  }

  db.price_alerts.splice(idx, 1);
  saveDB(db);

  return res.json({ message: 'Price alert removed successfully!' });
});

// 2. Global Server Broadcast Alert
apiRouter.post('/admin/broadcast', authenticateToken, requireRole('admin', 'owner'), (req: AuthRequest, res: Response) => {
  const { title, message, type } = req.body;
  if (!title || !message) return res.status(400).json({ error: 'Title and message are required' });

  const db = loadDB();
  const newAnc: AnnouncementDB = {
    id: `anc_${Date.now()}`,
    title: title.trim(),
    message: message.trim(),
    type: type || 'Information',
    is_active: true,
    created_at: new Date().toISOString(),
  };

  db.announcements.unshift(newAnc);
  // Notify all users
  db.users.forEach(u => {
    sendNotification(u.id, `📢 Broadcast: ${title}`, message, 'info');
  });

  saveDB(db);

  createAuditLog(req.user!.id, req.user!.username, 'GLOBAL_BROADCAST_SENT', `Broadcast: ${title} - ${message}`);
  return res.json({ message: 'Global broadcast alert published to all players!', announcement: newAnc });
});

// Admin Get All Announcements
apiRouter.get('/admin/announcements', authenticateToken, requireRole('admin', 'owner'), (req: AuthRequest, res: Response) => {
  const db = loadDB();
  return res.json({ announcements: db.announcements || [] });
});

// Admin Toggle Announcement Active State
apiRouter.post('/admin/announcements/:id/toggle', authenticateToken, requireRole('admin', 'owner'), (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const db = loadDB();
  const anc = (db.announcements || []).find(a => a.id === id);
  if (!anc) return res.status(404).json({ error: 'Announcement not found' });

  anc.is_active = !anc.is_active;
  saveDB(db);

  createAuditLog(req.user!.id, req.user!.username, 'ANNOUNCEMENT_TOGGLED', `Toggled announcement ${id} active=${anc.is_active}`);
  return res.json({ message: `Announcement ${anc.is_active ? 'activated' : 'deactivated'}`, announcement: anc });
});

// Admin Delete Announcement
apiRouter.delete('/admin/announcements/:id', authenticateToken, requireRole('admin', 'owner'), (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const db = loadDB();
  const index = (db.announcements || []).findIndex(a => a.id === id);
  if (index === -1) return res.status(404).json({ error: 'Announcement not found' });

  db.announcements.splice(index, 1);
  saveDB(db);

  createAuditLog(req.user!.id, req.user!.username, 'ANNOUNCEMENT_DELETED', `Deleted announcement ${id}`);
  return res.json({ message: 'Announcement deleted successfully' });
});

// 3. Player Ban, Freeze & Mute Moderation
apiRouter.post('/admin/users/:id/moderation', authenticateToken, requirePermission('users.manage'), (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { action, reason, duration_minutes } = req.body;

  const db = loadDB();
  const user = db.users.find(u => u.id === id);
  if (!user) return res.status(404).json({ error: 'User not found' });

  if (user.role === 'owner' && req.user!.role !== 'owner') {
    return res.status(403).json({ error: 'Cannot moderate Owner account' });
  }

  if (action === 'BAN') {
    user.is_banned = true;
  } else if (action === 'UNBAN') {
    user.is_banned = false;
  } else if (action === 'FREEZE') {
    user.is_suspended = true;
  } else if (action === 'UNFREEZE') {
    user.is_suspended = false;
  } else if (action === 'MUTE') {
    const mins = parseInt(duration_minutes) || 60;
    user.muted_until = new Date(Date.now() + mins * 60000).toISOString();
  } else if (action === 'UNMUTE') {
    user.muted_until = null;
  } else {
    return res.status(400).json({ error: 'Invalid moderation action' });
  }

  saveDB(db);

  createAuditLog(req.user!.id, req.user!.username, `MODERATION_${action}`, `Target: ${user.username}. Reason: ${reason || 'N/A'}`);
  return res.json({ message: `Moderation action [${action}] applied to ${user.username}`, user });
});

// 4 & 6 & 7. Get & Update Game Settings, House Edge, Multipliers & Faucet
apiRouter.get('/admin/game-settings', authenticateToken, requirePermission('games.manage'), (req: AuthRequest, res: Response) => {
  const db = loadDB();
  return res.json({ game_settings: db.game_settings });
});

apiRouter.post('/admin/game-settings', authenticateToken, requirePermission('games.manage'), (req: AuthRequest, res: Response) => {
  const {
    house_edge_percent,
    reward_multiplier,
    surge_active,
    daily_reward_tc,
    min_bet,
    max_bet,
    max_payout,
    maintenance_mode,
    coinflip_enabled,
    dice_enabled,
    roulette_enabled,
    crash_enabled,
    mines_enabled,
    highlow_enabled,
  } = req.body;

  const db = loadDB();
  if (house_edge_percent !== undefined) db.game_settings.house_edge_percent = parseFloat(house_edge_percent);
  if (reward_multiplier !== undefined) db.game_settings.reward_multiplier = parseFloat(reward_multiplier);
  if (surge_active !== undefined) db.game_settings.surge_active = Boolean(surge_active);
  if (daily_reward_tc !== undefined) db.game_settings.daily_reward_tc = parseFloat(daily_reward_tc);
  if (min_bet !== undefined) db.game_settings.min_bet = parseFloat(min_bet);
  if (max_bet !== undefined) db.game_settings.max_bet = parseFloat(max_bet);
  if (max_payout !== undefined) db.game_settings.max_payout = parseFloat(max_payout);
  if (maintenance_mode !== undefined) db.game_settings.maintenance_mode = Boolean(maintenance_mode);

  if (coinflip_enabled !== undefined) db.game_settings.coinflip_enabled = Boolean(coinflip_enabled);
  if (dice_enabled !== undefined) db.game_settings.dice_enabled = Boolean(dice_enabled);
  if (roulette_enabled !== undefined) db.game_settings.roulette_enabled = Boolean(roulette_enabled);
  if (crash_enabled !== undefined) db.game_settings.crash_enabled = Boolean(crash_enabled);
  if (mines_enabled !== undefined) db.game_settings.mines_enabled = Boolean(mines_enabled);
  if (highlow_enabled !== undefined) db.game_settings.highlow_enabled = Boolean(highlow_enabled);

  saveDB(db);

  createAuditLog(req.user!.id, req.user!.username, 'GAME_SETTINGS_UPDATED', `Updated house edge, game toggles & limits`);
  return res.json({ message: 'Game settings updated successfully!', game_settings: db.game_settings });
});

// 5. VIP Status & Custom Title Assignor
apiRouter.post('/admin/users/:id/title', authenticateToken, requirePermission('users.manage'), (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { badge } = req.body;

  const db = loadDB();
  const user = db.users.find(u => u.id === id);
  if (!user) return res.status(404).json({ error: 'User not found' });

  user.badge = badge ? badge.trim().toUpperCase() : undefined;
  saveDB(db);

  createAuditLog(req.user!.id, req.user!.username, 'VIP_TITLE_ASSIGNED', `Assigned badge [${user.badge || 'NONE'}] to ${user.username}`);
  return res.json({ message: `VIP title updated for ${user.username}`, badge: user.badge });
});

// 8. Chat Maintenance & Control
apiRouter.post('/admin/chat/control', authenticateToken, requirePermission('chat.moderate'), (req: AuthRequest, res: Response) => {
  const { action } = req.body;
  const db = loadDB();

  if (action === 'CLEAR') {
    db.chat_messages = [];
    createAuditLog(req.user!.id, req.user!.username, 'CHAT_CLEARED', 'Cleared global chat messages history');
  } else if (action === 'TOGGLE_SLOWMODE') {
    db.game_settings.chat_slowmode = !db.game_settings.chat_slowmode;
    createAuditLog(req.user!.id, req.user!.username, 'CHAT_SLOWMODE_TOGGLED', `Chat slowmode: ${db.game_settings.chat_slowmode}`);
  } else if (action === 'TOGGLE_LOCK') {
    db.game_settings.chat_locked = !db.game_settings.chat_locked;
    createAuditLog(req.user!.id, req.user!.username, 'CHAT_LOCK_TOGGLED', `Chat locked: ${db.game_settings.chat_locked}`);
  } else {
    return res.status(400).json({ error: 'Invalid chat control action' });
  }

  saveDB(db);
  return res.json({ message: `Chat action [${action}] applied successfully!`, settings: db.game_settings });
});

// 9. Live Wager & Transaction Inspector
apiRouter.get('/admin/wagers', authenticateToken, requirePermission('games.view'), (req: AuthRequest, res: Response) => {
  const db = loadDB();
  const wagers = (db.game_sessions || []).slice(0, 50);
  return res.json({ wagers });
});

// 10. AI Security & Risk Scanner (Powered by Gemini)
apiRouter.post('/admin/ai-risk-scan', authenticateToken, requirePermission('audit.view'), async (req: AuthRequest, res: Response) => {
  const db = loadDB();

  // Prepare profile summaries for top accounts
  const userSummaries = db.users.map(u => ({
    username: u.username,
    minecraft: u.minecraft_username,
    role: u.role,
    tc_balance: u.tc_balance,
    total_deposited: u.total_deposited,
    total_withdrawn: u.total_withdrawn,
    total_won: u.total_won,
    total_lost: u.total_lost,
    games_played: u.games_played,
    is_banned: u.is_banned,
    is_suspended: u.is_suspended,
  }));

  const ai = getAIClient();
  let aiAnalysisText = '';

  if (ai) {
    try {
      const prompt = `You are an expert AI Casino Security & Anti-Fraud Compliance Officer for TotemCoin DonutSMP Casino.
Analyze the following player accounts summary and recent activity data for suspicious risk patterns (e.g. abnormally high win ratios, unbacked balance surges, multi-account transfers, rapid deposit anomalies).

Player Profiles Data:
${JSON.stringify(userSummaries, null, 2)}

Provide a concise, professional risk assessment report formatted in markdown with:
1. Overall Platform Risk Score (Low / Medium / High)
2. Highlighted Suspicious Accounts (if any)
3. Key Security & Compliance Recommendations for Admins`;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
      });

      aiAnalysisText = response.text || '';
    } catch (e: any) {
      console.error('Gemini AI Security Audit Error:', e);
    }
  }

  if (!aiAnalysisText) {
    // Algorithmic Fallback Security Assessment
    const flaggedUsers = userSummaries.filter(u => u.total_won > (u.total_deposited * 5 + 1000) || u.tc_balance > 5000);
    const riskLevel = flaggedUsers.length > 2 ? 'HIGH' : flaggedUsers.length > 0 ? 'MEDIUM' : 'LOW';

    aiAnalysisText = `### 🛡️ AI Security & Risk Scan Report

**Platform Risk Rating:** **${riskLevel}**
**Scanned Accounts:** ${userSummaries.length} Players audited in real-time.

#### 🚩 Flagged Accounts for Review:
${flaggedUsers.length === 0 ? '- No immediate suspicious win/balance ratio anomalies detected.' : flaggedUsers.map(f => `- **${f.username}** (Balance: ${f.tc_balance} TC, Won: ${f.total_won} TC, Deposited: ${f.total_deposited} Donut Cash)`).join('\n')}

#### 🔐 Recommended Actions:
- Verify large withdrawal requests against '/pay Llaserboom1' deposit proofs.
- Maintain active audit logs on direct admin balance adjustments.
- Enable chat slowmode during high-volatility drop parties.`;
  }

  createAuditLog(req.user!.id, req.user!.username, 'AI_SECURITY_SCAN_COMPLETED', 'Ran AI Risk Scanner on all active accounts');
  return res.json({ analysis: aiAnalysisText, timestamp: new Date().toISOString() });
});

// Owner Panel: Manage Admins & Roles
apiRouter.post('/owner/grant-admin', authenticateToken, requireRole('owner'), (req: AuthRequest, res: Response) => {
  const { email_or_identifier, role } = req.body;
  if (!email_or_identifier || typeof email_or_identifier !== 'string') {
    return res.status(400).json({ error: 'User email, username, or Minecraft IGN is required' });
  }

  const cleanQuery = email_or_identifier.trim().toLowerCase();
  const db = loadDB();
  const user = db.users.find(
    (u) =>
      u.email.toLowerCase() === cleanQuery ||
      u.username.toLowerCase() === cleanQuery ||
      (u.minecraft_username && u.minecraft_username.toLowerCase() === cleanQuery)
  );

  if (!user) {
    return res.status(404).json({ error: `No registered account found matching email or identifier "${email_or_identifier}"` });
  }

  const newRole = role || 'admin';
  user.role = newRole;
  user.permissions = [
    'view_dashboard',
    'manage_users',
    'manage_deposits',
    'manage_withdrawals',
    'manage_chat',
    'manage_audit_logs',
    'manage_rates',
  ];

  saveDB(db);

  sendNotification(user.id, 'Admin Access Granted', `Your account (${user.email}) has been granted ${newRole.toUpperCase()} privileges by the Owner!`, 'success');
  createAuditLog(req.user!.id, req.user!.username, 'GRANT_ADMIN_BY_EMAIL', `Granted ${newRole} role to user ${user.username} (Email: ${user.email})`);
  sendDiscordLog('Admin Privileges Granted', `Owner **${req.user!.username}** granted **${newRole.toUpperCase()}** access to **${user.username}** (Email: \`${user.email}\`).`, 0x8b5cf6);

  return res.json({
    message: `Successfully granted ${newRole.toUpperCase()} panel access to ${user.username} (${user.email})!`,
    user,
  });
});

apiRouter.post('/owner/roles', authenticateToken, requireRole('owner'), (req: AuthRequest, res: Response) => {
  const { target_user_id, role, permissions } = req.body;
  const db = loadDB();
  const user = db.users.find((u) => u.id === target_user_id);

  if (!user) return res.status(404).json({ error: 'Target user not found' });

  user.role = role || user.role;
  if (Array.isArray(permissions)) {
    user.permissions = permissions;
  } else if (user.role === 'admin' || user.role === 'owner' || user.role === 'moderator') {
    user.permissions = [
      'view_dashboard',
      'manage_users',
      'manage_deposits',
      'manage_withdrawals',
      'manage_chat',
      'manage_audit_logs',
      'manage_rates',
    ];
  }

  saveDB(db);

  sendNotification(user.id, 'Role Updated', `Your account role was updated to ${user.role.toUpperCase()} by the Owner.`, 'info');
  createAuditLog(req.user!.id, req.user!.username, 'ROLE_UPDATED', `Updated role of ${user.username} to ${user.role}`);

  sendDiscordLog('User Role Updated', `Owner **${req.user!.username}** updated role for **${user.username}** to **${user.role}**.`, 0x8b5cf6);

  return res.json({ message: `Role and permissions updated for ${user.username}`, user });
});

// ==========================================
// 9. EVENTS & REWARDS API
// ==========================================
apiRouter.get('/events', (req: AuthRequest, res: Response) => {
  const db = loadDB();
  const events = db.events || [];
  return res.json({ events });
});

apiRouter.post('/events/:id/join', authenticateToken, (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const db = loadDB();
  const event = db.events?.find(e => e.id === id);

  if (!event) return res.status(404).json({ error: 'Event not found' });
  if (!event.is_active) return res.status(400).json({ error: 'Event is no longer active' });

  if (!event.participants.includes(req.user!.id)) {
    event.participants.push(req.user!.id);
    saveDB(db);
  }

  return res.json({ message: 'Joined event successfully!', event });
});

apiRouter.post('/events/:id/claim', authenticateToken, (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const db = loadDB();
  const event = db.events?.find(e => e.id === id);

  if (!event) return res.status(404).json({ error: 'Event not found' });
  if (!event.is_active) return res.status(400).json({ error: 'Event is not active' });

  if (!event.participants.includes(req.user!.id)) {
    event.participants.push(req.user!.id);
  }

  if (event.claimed_users.includes(req.user!.id)) {
    return res.status(400).json({ error: 'You have already claimed this event reward!' });
  }

  const user = db.users.find(u => u.id === req.user!.id);
  if (!user) return res.status(404).json({ error: 'User not found' });

  const oldBal = user.tc_balance;
  user.tc_balance = parseFloat((user.tc_balance + event.reward_tc).toFixed(4));
  event.claimed_users.push(user.id);

  db.transactions.unshift({
    id: `txn_evt_${Date.now()}`,
    user_id: user.id,
    username: user.username,
    type: 'REDEEM',
    amount_tc: event.reward_tc,
    amount_donut: 0,
    balance_before: oldBal,
    balance_after: user.tc_balance,
    description: `Claimed event reward for [${event.title}] (+${event.reward_tc} TC)`,
    status: 'COMPLETED',
    created_at: new Date().toISOString(),
  });

  saveDB(db);

  sendNotification(user.id, 'Event Reward Claimed', `You claimed +${event.reward_tc} TC from event "${event.title}"!`, 'success');

  return res.json({
    message: `Claimed +${event.reward_tc} TC event reward successfully!`,
    new_balance: user.tc_balance,
    event,
  });
});

// Admin Add Event
apiRouter.post('/admin/events', authenticateToken, requireRole('admin', 'owner'), (req: AuthRequest, res: Response) => {
  const { title, description, reward_tc, category, duration_days } = req.body;
  if (!title || !description) return res.status(400).json({ error: 'Title and description are required' });

  const db = loadDB();
  if (!db.events) db.events = [];

  const reward = parseFloat(reward_tc) || 10;
  const days = parseInt(duration_days) || 7;

  const newEvt: EventDB = {
    id: `evt_${Date.now()}`,
    title: title.trim(),
    description: description.trim(),
    reward_tc: reward,
    category: category || 'GIVEAWAY',
    badge: 'ACTIVE',
    start_time: new Date().toISOString(),
    end_time: new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString(),
    is_active: true,
    participants: [],
    claimed_users: [],
    created_by: req.user!.username,
    created_at: new Date().toISOString(),
  };

  db.events.unshift(newEvt);
  saveDB(db);

  createAuditLog(req.user!.id, req.user!.username, 'EVENT_CREATED', `Created event: ${newEvt.title} with ${reward} TC reward`);

  sendDiscordLog('New Event Launched', `Admin **${req.user!.username}** created a new event: **${newEvt.title}** (+**${reward} TC** reward).`, 0xa855f7);

  return res.json({ message: 'Event created successfully!', event: newEvt });
});

// Admin Toggle Event
apiRouter.post('/admin/events/:id/toggle', authenticateToken, requireRole('admin', 'owner'), (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const db = loadDB();
  const event = db.events?.find(e => e.id === id);

  if (!event) return res.status(404).json({ error: 'Event not found' });
  event.is_active = !event.is_active;
  saveDB(db);

  return res.json({ message: `Event status toggled to ${event.is_active ? 'ACTIVE' : 'INACTIVE'}`, event });
});

// Admin Delete Event
apiRouter.delete('/admin/events/:id', authenticateToken, requireRole('admin', 'owner'), (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const db = loadDB();
  db.events = db.events?.filter(e => e.id !== id) || [];
  saveDB(db);

  return res.json({ message: 'Event deleted successfully.' });
});

// Admin Delete Chat Message
apiRouter.delete('/admin/chat/:id', authenticateToken, requireRole('admin', 'owner', 'moderator'), (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const db = loadDB();
  const msg = db.chat_messages.find(m => m.id === id);
  if (msg) {
    msg.is_deleted = true;
    saveDB(db);
  }
  return res.json({ message: 'Chat message deleted' });
});

// Community Forum Posts
apiRouter.get('/community/posts', (req: AuthRequest, res: Response) => {
  const db = loadDB();
  return res.json({ posts: db.forum_posts || [] });
});

apiRouter.post('/community/posts', authenticateToken, (req: AuthRequest, res: Response) => {
  const { title, content, category } = req.body;
  if (!title || !content) return res.status(400).json({ error: 'Title and content are required' });

  const db = loadDB();
  if (!db.forum_posts) db.forum_posts = [];

  const newPost: ForumPostDB = {
    id: `post_${Date.now()}`,
    user_id: req.user!.id,
    username: req.user!.username,
    role: req.user!.role,
    title: title.trim(),
    content: content.trim(),
    category: category || 'GENERAL',
    likes: [req.user!.id],
    replies_count: 0,
    created_at: new Date().toISOString(),
  };

  db.forum_posts.unshift(newPost);
  saveDB(db);

  return res.json({ message: 'Forum post created successfully!', post: newPost });
});

apiRouter.post('/community/posts/:id/like', authenticateToken, (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const db = loadDB();
  const post = db.forum_posts?.find(p => p.id === id);

  if (!post) return res.status(404).json({ error: 'Post not found' });

  const idx = post.likes.indexOf(req.user!.id);
  if (idx > -1) {
    post.likes.splice(idx, 1);
  } else {
    post.likes.push(req.user!.id);
  }

  saveDB(db);
  return res.json({ likes_count: post.likes.length, is_liked: post.likes.includes(req.user!.id) });
});

// Gemini AI Analyst Endpoint
apiRouter.post('/ai-analyst', async (req: AuthRequest, res: Response) => {
  try {
    const ai = getAIClient();
    if (!ai) {
      return res.json({
        sentiment: 'BULLISH',
        confidence: 88,
        summary: 'DonutSMP Season 14 market signals demonstrate stable TotemCoin accumulation with high deposit velocity.',
        prediction: 'Exchange rate projected to hold steady around 0.87 TC per 1M Donut Cash.',
      });
    }

    const db = loadDB();
    const prompt = `Analyze current DonutSMP TotemCoin Virtual Economy metrics:
    Base Exchange Rate: 1,000,000 Donut Cash = ${db.market_settings.base_rate} TC
    Total Users: ${db.users.length}
    Total TC Supply: ${db.users.reduce((acc, u) => acc + u.tc_balance, 0).toFixed(2)}
    Provide a concise 2-sentence market prediction summary and sentiment score.`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    return res.json({
      sentiment: 'BULLISH',
      confidence: 92,
      summary: response.text || 'DonutSMP TotemCoin economy is demonstrating strong bullish momentum.',
      prediction: 'Solid demand for TotemCoin across mini-games and item market.',
    });
  } catch (err) {
    return res.json({
      sentiment: 'BULLISH',
      confidence: 85,
      summary: 'DonutSMP economy signals demonstrate positive TC velocity.',
      prediction: 'Stable 0.87 TC index.',
    });
  }
});

// BACKGROUND TASK: Automatic Market Fluctuations & Price Alert Checks
function runMarketLoop() {
  setInterval(() => {
    const db = loadDB();
    if (db.market_settings.is_paused) return;

    const oldRate = db.market_settings.base_rate;
    const vol = db.market_settings.volatility || 0.015;
    // Upward bullish bias so market consistently grows green with organic fluctuations
    const change = (Math.random() * 0.7 - 0.2) * vol * 0.05; 
    let newRate = parseFloat((oldRate * (1 + change)).toFixed(4));

    // Constraints
    if (newRate < db.market_settings.min_rate) newRate = db.market_settings.min_rate;
    if (newRate > db.market_settings.max_rate) newRate = db.market_settings.max_rate;

    db.market_settings.base_rate = newRate;
    db.market_settings.current_rate = newRate;
    db.market_settings.last_updated = new Date().toISOString();
    
    // Add to history (keep last 120 points)
    db.market_history.push({ timestamp: new Date().toISOString(), rate: newRate });
    if (db.market_history.length > 120) db.market_history.shift();

    // Check Price Alerts
    db.price_alerts.forEach(alert => {
      if (!alert.is_active) return;

      const hit = alert.direction === 'ABOVE' 
        ? (oldRate < alert.target_rate && newRate >= alert.target_rate)
        : (oldRate > alert.target_rate && newRate <= alert.target_rate);

      if (hit) {
        sendNotification(
          alert.user_id, 
          '🎯 Price Alert Hit!', 
          `TotemCoin rate has hit your target of ${alert.target_rate} TC! (Current: ${newRate} TC)`, 
          'info'
        );
        alert.is_active = false; // Trigger once
      }
    });

    saveDB(db);
  }, 3000); // Live update every 3 seconds
}

// Start the loop
runMarketLoop();
