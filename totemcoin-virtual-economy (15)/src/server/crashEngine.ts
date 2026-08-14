import { WebSocket, WebSocketServer } from 'ws';
import { loadDB, saveDB } from './db.js';

interface PlayerBet {
  userId: string;
  username: string;
  amount: number;
  autoCashout: number | null;
  cashedOutMultiplier: number | null;
  payout: number | null;
}

export class CrashEngine {
  public state: 'PREPARING' | 'IN_PROGRESS' | 'CRASHED' = 'PREPARING';
  public multiplier: number = 1.0;
  public timer: number = 10.0; // Countdown
  public history: number[] = [1.25, 4.5, 12.08, 1.05, 2.3, 1.45, 8.9, 1.12, 1.16, 26.28];
  public players: PlayerBet[] = [];
  public pendingPlayers: PlayerBet[] = [];
  private crashPoint: number = 0;
  private startTime: number = 0;
  private interval: NodeJS.Timeout | null = null;
  private wss: WebSocketServer | null = null;

  constructor() {
    this.reset();
  }

  public setWss(wss: WebSocketServer) {
    this.wss = wss;
  }

  private reset() {
    this.state = 'PREPARING';
    this.timer = 10.0;
    this.multiplier = 1.0;
    this.players = [...this.pendingPlayers];
    this.pendingPlayers = [];
    
    // Crash point logic
    const houseEdge = 0.03;
    const r = Math.random();
    // 1 / (1 - r) with edge
    this.crashPoint = Math.max(1, (1 - houseEdge) / (1 - r));
    if (r < houseEdge) this.crashPoint = 1.00;
    
    // Cap for safety
    if (this.crashPoint > 1000) this.crashPoint = 1000;
  }

  public start() {
    if (this.interval) return;
    this.interval = setInterval(() => this.tick(), 100);
  }

  private tick() {
    if (this.state === 'PREPARING') {
      this.timer -= 0.1;
      if (this.timer <= 0) {
        this.state = 'IN_PROGRESS';
        this.startTime = Date.now();
      }
    } else if (this.state === 'IN_PROGRESS') {
      const elapsed = Date.now() - this.startTime;
      // Exponential growth
      this.multiplier = Math.floor(100 * Math.pow(Math.E, 0.00006 * elapsed)) / 100;
      
      if (this.multiplier >= this.crashPoint) {
        this.multiplier = this.crashPoint;
        this.state = 'CRASHED';
        this.history.unshift(parseFloat(this.multiplier.toFixed(2)));
        if (this.history.length > 20) this.history.pop();
        
        // Mark remaining players as lost
        this.players.forEach(p => {
          if (!p.cashedOutMultiplier) {
            p.payout = 0;
            const db = loadDB();
            const user = db.users.find(u => u.id === p.userId);
            if (user) {
              user.total_lost += p.amount;
              user.current_streak = 0;
              
              db.game_sessions.unshift({
                id: `gm_cr_loss_${Date.now()}`,
                user_id: user.id,
                username: user.username,
                game: 'Crash',
                wager_tc: p.amount,
                multiplier: 0,
                payout_tc: 0,
                result: 'LOSS',
                game_data: { crash_point: this.multiplier },
                created_at: new Date().toISOString(),
              });
            }
            saveDB(db);
          }
        });

        setTimeout(() => this.reset(), 5000);
      } else {
        // Auto-cashout check
        this.players.forEach(p => {
          if (!p.cashedOutMultiplier && p.autoCashout && this.multiplier >= p.autoCashout) {
            this.cashout(p.userId);
          }
        });
      }
    }

    this.broadcast();
  }

  private broadcast() {
    if (!this.wss) return;
    const data = JSON.stringify({
      type: 'CRASH_TICK',
      payload: {
        state: this.state,
        multiplier: parseFloat(this.multiplier.toFixed(2)),
        timer: parseFloat(this.timer.toFixed(1)),
        history: this.history,
        players: this.players,
        pendingPlayers: this.pendingPlayers,
      }
    });
    this.wss.clients.forEach(client => {
      if (client.readyState === 1) { // OPEN
        client.send(data);
      }
    });
  }

  public placeBet(userId: string, username: string, amount: number, autoCashout: number | null) {
    if (this.players.find(p => p.userId === userId) || this.pendingPlayers.find(p => p.userId === userId)) {
      return { error: 'Already placed bet' };
    }
    if (amount <= 0) return { error: 'Invalid amount' };

    const db = loadDB();
    const user = db.users.find(u => u.id === userId);
    if (!user || user.tc_balance < amount) return { error: 'Insufficient balance' };

    user.tc_balance -= amount;
    user.total_wagered += amount;
    user.games_played += 1;
    saveDB(db);

    const bet = {
      userId,
      username,
      amount,
      autoCashout,
      cashedOutMultiplier: null,
      payout: null,
    };

    if (this.state === 'PREPARING') {
      this.players.push(bet);
    } else {
      this.pendingPlayers.push(bet);
    }

    return { success: true };
  }

  public cashout(userId: string) {
    if (this.state !== 'IN_PROGRESS') return { error: 'Game not running' };
    const player = this.players.find(p => p.userId === userId);
    if (!player) return { error: 'Invalid cashout' };
    
    // If already cashed out, return success with current details (avoids race condition errors)
    if (player.cashedOutMultiplier) {
      return { success: true, payout: player.payout, multiplier: player.cashedOutMultiplier, alreadyCashedOut: true };
    }

    player.cashedOutMultiplier = this.multiplier;
    player.payout = player.amount * this.multiplier;

    const db = loadDB();
    const user = db.users.find(u => u.id === userId);
    if (user) {
      user.tc_balance += player.payout;
      user.total_won += player.payout;
      user.current_streak += 1;
      if (user.current_streak > user.max_streak) user.max_streak = user.current_streak;
      
      db.game_sessions.unshift({
        id: `gm_cr_win_${Date.now()}`,
        user_id: user.id,
        username: user.username,
        game: 'Crash',
        wager_tc: player.amount,
        multiplier: parseFloat(player.cashedOutMultiplier.toFixed(2)),
        payout_tc: parseFloat(player.payout.toFixed(2)),
        result: 'WIN',
        game_data: { crash_point: player.cashedOutMultiplier },
        created_at: new Date().toISOString(),
      });
    }
    saveDB(db);

    return { success: true, payout: player.payout, multiplier: player.cashedOutMultiplier };
  }
}

export const crashEngine = new CrashEngine();
