import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import { firestoreDb, doc, getDoc, setDoc } from './firebase.js';

const defaultDataDir = path.join(process.cwd(), 'data');
let DATA_DIR = defaultDataDir;
let DB_FILE = path.join(DATA_DIR, 'db.json');

function ensureDataDir() {
  DATA_DIR = defaultDataDir;
  DB_FILE = path.join(DATA_DIR, 'db.json');
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(path.join(DATA_DIR, '.test_write'), 'test', 'utf-8');
    fs.unlinkSync(path.join(DATA_DIR, '.test_write'));
  } catch (e) {
    DATA_DIR = '/tmp';
    DB_FILE = path.join(DATA_DIR, 'totem_db.json');
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
  }
}

export interface DiscordAccountDB {
  id: string;
  username: string;
  global_name?: string;
  avatar?: string;
  discriminator?: string;
  linked_at: string;
}

export interface UserDB {
  id: string;
  username: string;
  email: string;
  minecraft_username: string;
  password_hash: string;
  role: 'user' | 'moderator' | 'admin' | 'owner';
  badge?: string;
  discord_account?: DiscordAccountDB;
  tc_balance: number;
  total_deposited: number;
  total_withdrawn: number;
  total_won: number;
  total_lost: number;
  total_wagered: number;
  games_played: number;
  current_streak: number;
  max_streak: number;
  is_banned: boolean;
  is_suspended: boolean;
  muted_until: string | null;
  permissions: string[]; // Granular permissions
  created_at: string;
  last_login: string;
}

export interface PriceAlertDB {
  id: string;
  user_id: string;
  target_rate: number;
  direction: 'ABOVE' | 'BELOW';
  is_active: boolean;
  created_at: string;
}

export interface DepositDB {
  id: string;
  user_id: string;
  username: string;
  minecraft_username: string;
  email: string;
  donut_amount: number;
  tc_amount: number;
  rate: number;
  proof: string;
  note: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'COMPLETED';
  created_at: string;
  processed_by?: string;
  processed_at?: string;
  reject_reason?: string;
}

export interface WithdrawalDB {
  id: string;
  user_id: string;
  username: string;
  minecraft_username: string;
  donut_username: string;
  tc_amount: number;
  donut_amount: number;
  rate: number;
  note: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'COMPLETED';
  created_at: string;
  processed_by?: string;
  processed_at?: string;
  reject_reason?: string;
}

export interface TransactionDB {
  id: string;
  user_id: string;
  username: string;
  type: 'DEPOSIT' | 'WITHDRAWAL' | 'GAME_WIN' | 'GAME_LOSS' | 'ADMIN_ADJUST' | 'REDEEM' | 'CONVERT';
  amount_tc: number;
  amount_donut: number;
  balance_before: number;
  balance_after: number;
  description: string;
  status: 'COMPLETED' | 'PENDING' | 'REJECTED';
  created_at: string;
}

export interface MarketSettingsDB {
  base_rate: number; // e.g. 0.87 per 1M Donut
  current_rate: number;
  volatility: number;
  is_paused: boolean;
  min_rate: number;
  max_rate: number;
  last_updated: string;
}

export interface GameSessionDB {
  id: string;
  user_id: string;
  username: string;
  game: 'Coinflip' | 'Dice' | 'Roulette' | 'Crash' | 'Mines' | 'HighLow';
  wager_tc: number;
  multiplier: number;
  payout_tc: number;
  result: 'WIN' | 'LOSS';
  game_data: any;
  created_at: string;
}

export interface GameSettingsDB {
  coinflip_enabled: boolean;
  dice_enabled: boolean;
  roulette_enabled: boolean;
  crash_enabled: boolean;
  mines_enabled: boolean;
  highlow_enabled: boolean;
  min_bet: number;
  max_bet: number;
  max_payout: number;
  maintenance_mode: boolean;
  house_edge_percent?: number;
  reward_multiplier?: number;
  surge_active?: boolean;
  daily_reward_tc?: number;
  chat_slowmode?: boolean;
  chat_locked?: boolean;
  discord_webhook_url?: string;
  discord_public_key?: string;
  global_win_probability?: number; // Legacy
  win_probabilities?: {
    roulette: number;
    crash: number;
    mines: number;
    blackjack: number;
  };
}

export interface ChatMessageDB {
  id: string;
  user_id: string;
  username: string;
  text: string;
  timestamp: string;
  badge?: string;
  is_deleted: boolean;
  reply_to?: string;
}

export interface RedeemCodeDB {
  code: string;
  tc_reward: number;
  max_uses: number;
  current_uses: number;
  expires_at: string | null;
  created_by: string;
  created_at: string;
  is_active: boolean;
}

export interface RedeemUsageDB {
  id: string;
  code: string;
  user_id: string;
  username: string;
  tc_reward: number;
  redeemed_at: string;
}

export interface NotificationDB {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'alert';
  is_read: boolean;
  created_at: string;
}

export interface AnnouncementDB {
  id: string;
  title: string;
  message: string;
  type: 'Information' | 'Update' | 'Warning' | 'Event';
  is_active: boolean;
  created_at: string;
}

export interface EventDB {
  id: string;
  title: string;
  description: string;
  reward_tc: number;
  category: 'DOUBLE_XP' | 'TOURNAMENT' | 'GIVEAWAY' | 'DROP_PARTY';
  badge?: string;
  start_time: string;
  end_time: string;
  is_active: boolean;
  participants: string[];
  claimed_users: string[];
  created_by: string;
  created_at: string;
}

export interface ForumPostDB {
  id: string;
  user_id: string;
  username: string;
  role: string;
  title: string;
  content: string;
  category: 'GENERAL' | 'STRATEGY' | 'TRADING' | 'SUGGESTIONS';
  likes: string[];
  replies_count: number;
  created_at: string;
}

export interface AuditLogDB {
  id: string;
  user_id: string;
  username: string;
  action: string;
  details: string;
  previous_value?: string;
  new_value?: string;
  reason?: string;
  ip?: string;
  created_at: string;
}

export interface MinesSession {
  user_id: string;
  wager: number;
  mines: number;
  mine_locations: number[];
  revealed_tiles: number[];
  is_active: boolean;
  start_time: string;
}

export interface BlackjackSession {
  user_id: string;
  wager: number;
  player_hand: { suit: string; value: string; rank: number }[];
  dealer_hand: { suit: string; value: string; rank: number }[];
  is_active: boolean;
  start_time: string;
}

export interface DatabaseSchema {
  users: UserDB[];
  deposits: DepositDB[];
  withdrawals: WithdrawalDB[];
  transactions: TransactionDB[];
  market_settings: MarketSettingsDB;
  market_history: { timestamp: string; rate: number }[];
  game_sessions: GameSessionDB[];
  active_mines_sessions: Record<string, MinesSession>;
  active_blackjack_sessions: Record<string, BlackjackSession>;
  game_settings: GameSettingsDB;
  chat_messages: ChatMessageDB[];
  redeem_codes: RedeemCodeDB[];
  redeem_usage: RedeemUsageDB[];
  notifications: NotificationDB[];
  price_alerts: PriceAlertDB[];
  announcements: AnnouncementDB[];
  audit_logs: AuditLogDB[];
  events: EventDB[];
  forum_posts: ForumPostDB[];
}

let dbMemoryCache: DatabaseSchema | null = null;



export function loadDB(forceReload: boolean = false): DatabaseSchema {
  if (dbMemoryCache && !forceReload) return dbMemoryCache;
  ensureDataDir();

  if (!fs.existsSync(DB_FILE)) {
    const initialDB = createDefaultDB();
    saveDB(initialDB);
    dbMemoryCache = initialDB;
    return initialDB;
  }

  try {
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    const parsed: DatabaseSchema = JSON.parse(raw);

    let dirty = false;

    parsed.users.forEach(u => {
      if (u.current_streak === undefined) u.current_streak = 0;
      if (u.max_streak === undefined) u.max_streak = 0;
    });

    if (!parsed.price_alerts) {
      parsed.price_alerts = [];
      dirty = true;
    }

    if (!parsed.active_mines_sessions) {
      parsed.active_mines_sessions = {};
      dirty = true;
    }

    if (!parsed.active_blackjack_sessions) {
      parsed.active_blackjack_sessions = {};
      dirty = true;
    }

    if (!parsed.redeem_usage) {
      parsed.redeem_usage = [];
      dirty = true;
    }

    if (!parsed.notifications) {
      parsed.notifications = [];
      dirty = true;
    }

    if (!parsed.announcements) {
      parsed.announcements = [];
      dirty = true;
    }

    if (!parsed.audit_logs) {
      parsed.audit_logs = [];
      dirty = true;
    }

    // Ensure owner account exists and has owner role and permissions
    const ownerEmail = 'nroxxy98@gmail.com';
    const salt = bcrypt.genSaltSync(10);
    const ownerHash = bcrypt.hashSync('aastha2026', salt);
    const now = new Date().toISOString();
    const defaultPermissions = [
      'market.view', 'market.manage',
      'deposits.view', 'deposits.approve', 'deposits.reject',
      'withdrawals.view', 'withdrawals.approve', 'withdrawals.reject',
      'games.view', 'games.manage',
      'users.view', 'users.manage',
      'chat.moderate', 'codes.manage',
      'audit.view', 'settings.manage'
    ];

    let ownerUser = parsed.users.find(u => 
      u.email.toLowerCase() === ownerEmail.toLowerCase() || 
      u.username.toLowerCase() === 'llaserboom1' || 
      u.username.toLowerCase() === 'nroxxu'
    );

    if (ownerUser) {
      if (ownerUser.role !== 'owner') {
        ownerUser.role = 'owner';
        ownerUser.permissions = defaultPermissions;
        ownerUser.is_banned = false;
        ownerUser.is_suspended = false;
        dirty = true;
      }
    } else {
      parsed.users.unshift({
        id: 'user_owner_nroxxy',
        username: 'Llaserboom1',
        email: ownerEmail,
        minecraft_username: 'Llaserboom1',
        password_hash: ownerHash,
        role: 'owner',
        tc_balance: 10000.0,
        total_deposited: 10000.0,
        total_withdrawn: 0,
        total_won: 5000.0,
        total_lost: 2000.0,
        total_wagered: 0,
        games_played: 100,
        current_streak: 0,
        max_streak: 0,
        is_banned: false,
        is_suspended: false,
        muted_until: null,
        permissions: defaultPermissions,
        created_at: now,
        last_login: now,
      });
      dirty = true;
    }

    if (!parsed.events) {
      parsed.events = [
        {
          id: 'evt_double_xp_1',
          title: '🔥 Double XP Weekend Surge',
          description: 'Gain 2x Level XP on every wager across Jackpot, Crash, Mines, Coin Flip, and Roulette! Plus 10 TC event claim reward!',
          reward_tc: 10,
          category: 'DOUBLE_XP',
          badge: 'ACTIVE',
          start_time: new Date().toISOString(),
          end_time: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
          is_active: true,
          participants: [],
          claimed_users: [],
          created_by: 'Llaserboom1',
          created_at: new Date().toISOString(),
        },
        {
          id: 'evt_high_roller_1',
          title: '🏆 DonutSMP High Roller Tournament',
          description: 'Top wagerers on DonutSMP TotemCoin this week win an exclusive 50 TC Bonus reward and Legend Badge!',
          reward_tc: 50,
          category: 'TOURNAMENT',
          badge: 'FEATURED',
          start_time: new Date().toISOString(),
          end_time: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
          is_active: true,
          participants: [],
          claimed_users: [],
          created_by: 'Llaserboom1',
          created_at: new Date().toISOString(),
        }
      ];
      dirty = true;
    }

    if (!parsed.forum_posts) {
      parsed.forum_posts = [
        {
          id: 'post_1',
          user_id: 'user_owner_nroxxy',
          username: 'Llaserboom1',
          role: 'owner',
          title: 'Welcome to TotemCoin Official Platform!',
          content: 'Convert your DonutSMP in-game money into TC, play arena games, and participate in daily events! In-game payment command is /pay Llaserboom1 [amount].',
          category: 'GENERAL',
          likes: ['user_owner_nroxxy'],
          replies_count: 5,
          created_at: new Date().toISOString(),
        }
      ];
      dirty = true;
    }

    if (dirty) {
      fs.writeFileSync(DB_FILE, JSON.stringify(parsed, null, 2), 'utf-8');
    }

    dbMemoryCache = parsed;
    return dbMemoryCache!;
  } catch (e) {
    console.error('Failed to parse DB file, resetting to default', e);
    const initialDB = createDefaultDB();
    saveDB(initialDB);
    dbMemoryCache = initialDB;
    return initialDB;
  }
}

let isFirestoreSynced = false;
let firestoreQuotaExhausted = true; // Disabled due to quota limit

export async function initFirestoreDB(): Promise<DatabaseSchema> {
  const localDb = loadDB();
  if (firestoreDb && !firestoreQuotaExhausted) {
    try {
      const docRef = doc(firestoreDb, 'system_state', 'app_db');
      const snap = await getDoc(docRef);
      if (snap.exists()) {
        const firestoreData = snap.data() as DatabaseSchema;
        if (firestoreData && Array.isArray(firestoreData.users) && firestoreData.users.length > 0) {
          // Merge users and records from local and firestore to prevent data loss
          const mergedUsers = [...firestoreData.users];
          localDb.users.forEach(lu => {
            if (!mergedUsers.some(mu => mu.id === lu.id || mu.username.toLowerCase() === lu.username.toLowerCase())) {
              mergedUsers.push(lu);
            }
          });

          const mergedDeposits = [...(firestoreData.deposits || [])];
          (localDb.deposits || []).forEach(ld => {
            if (!mergedDeposits.some(md => md.id === ld.id)) {
              mergedDeposits.push(ld);
            }
          });

          const mergedWithdrawals = [...(firestoreData.withdrawals || [])];
          (localDb.withdrawals || []).forEach(lw => {
            if (!mergedWithdrawals.some(mw => mw.id === lw.id)) {
              mergedWithdrawals.push(lw);
            }
          });

          const mergedEvents = [...(firestoreData.events || [])];
          (localDb.events || []).forEach(le => {
            if (!mergedEvents.some(me => me.id === le.id)) {
              mergedEvents.push(le);
            }
          });

          firestoreData.users = mergedUsers;
          firestoreData.deposits = mergedDeposits;
          firestoreData.withdrawals = mergedWithdrawals;
          firestoreData.events = mergedEvents;

          dbMemoryCache = firestoreData;
          ensureDataDir();
          fs.writeFileSync(DB_FILE, JSON.stringify(firestoreData, null, 2), 'utf-8');
          console.log(`🔥 [Firestore] Successfully merged & loaded app database with ${firestoreData.users.length} users and ${firestoreData.events?.length || 0} events!`);
          isFirestoreSynced = true;
          return firestoreData;
        }
      } else {
        console.log('🔥 [Firestore] First boot - initializing app database document in Firestore...');
        await setDoc(docRef, JSON.parse(JSON.stringify(localDb)));
        isFirestoreSynced = true;
      }
    } catch (err: any) {
      if (err?.message?.includes('RESOURCE_EXHAUSTED') || err?.code === 8 || err?.message?.includes('quota')) {
        firestoreQuotaExhausted = true;
        console.log('🔥 [Firestore] Daily quota limit reached. Using high-performance local file persistence.');
      } else {
        console.error('⚠️ [Firestore] Connection error during startup, falling back to local storage:', err);
      }
    }
  }
  return localDb;
}

let isSyncingToFirestore = false;
let hasPendingFirestoreSync = false;
let firestoreDebounceTimeout: NodeJS.Timeout | null = null;

async function performFirestoreSync() {
  if (!firestoreDb || !dbMemoryCache || firestoreQuotaExhausted) return;
  if (isSyncingToFirestore) {
    hasPendingFirestoreSync = true;
    return;
  }

  isSyncingToFirestore = true;
  hasPendingFirestoreSync = false;

  try {
    const docRef = doc(firestoreDb, 'system_state', 'app_db');
    const snapshotData = JSON.parse(JSON.stringify(dbMemoryCache));
    await setDoc(docRef, snapshotData);
  } catch (err: any) {
    if (err?.message?.includes('RESOURCE_EXHAUSTED') || err?.code === 8 || err?.message?.includes('quota')) {
      firestoreQuotaExhausted = true;
      console.log('🔥 [Firestore] Quota limit reached during write. Disabling cloud sync and running locally.');
    } else {
      console.error('⚠️ [Firestore] Sync notice:', err?.message || err);
    }
  } finally {
    isSyncingToFirestore = false;
    if (hasPendingFirestoreSync && !firestoreQuotaExhausted) {
      hasPendingFirestoreSync = false;
      scheduleFirestoreSync(1000);
    }
  }
}

function scheduleFirestoreSync(delayMs: number = 800) {
  if (firestoreDebounceTimeout) {
    clearTimeout(firestoreDebounceTimeout);
  }
  firestoreDebounceTimeout = setTimeout(() => {
    firestoreDebounceTimeout = null;
    performFirestoreSync();
  }, delayMs);
}

export function saveDB(db: DatabaseSchema, immediate: boolean = false): void {
  ensureDataDir();
  dbMemoryCache = db;

  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed writing DB file:', err);
  }

  // Cloud sync to Firestore
  if (firestoreDb) {
    if (immediate) {
      performFirestoreSync();
    } else {
      scheduleFirestoreSync(500);
    }
  }
}

function createDefaultDB(): DatabaseSchema {
  const salt = bcrypt.genSaltSync(10);
  const ownerHash = bcrypt.hashSync('aastha2026', salt);
  const adminHash = bcrypt.hashSync('admin123!', salt);
  const userHash = bcrypt.hashSync('user123!', salt);

  const now = new Date().toISOString();

  const defaultPermissions = [
    'market.view', 'market.manage',
    'deposits.view', 'deposits.approve', 'deposits.reject',
    'withdrawals.view', 'withdrawals.approve', 'withdrawals.reject',
    'games.view', 'games.manage',
    'users.view', 'users.manage',
    'chat.moderate', 'codes.manage',
    'audit.view', 'settings.manage'
  ];

  return {
    users: [
      {
        id: 'user_owner_nroxxy',
        username: 'Llaserboom1',
        email: 'nroxxy98@gmail.com',
        minecraft_username: 'Llaserboom1',
        password_hash: ownerHash,
        role: 'owner',
        tc_balance: 10000.0,
        total_deposited: 10000.0,
        total_withdrawn: 0,
        total_won: 5000.0,
        total_lost: 2000.0,
        total_wagered: 7000.0,
        current_streak: 5,
        max_streak: 12,
        games_played: 100,
        is_banned: false,
        is_suspended: false,
        muted_until: null,
        permissions: defaultPermissions,
        created_at: now,
        last_login: now,
      },
      {
        id: 'user_owner_1',
        username: 'owner',
        email: 'owner@totemcoin.org',
        minecraft_username: 'Owner_Totem',
        password_hash: ownerHash,
        role: 'owner',
        tc_balance: 1000.0,
        total_deposited: 1000.0,
        total_withdrawn: 0,
        total_won: 500.0,
        total_lost: 200.0,
        total_wagered: 700.0,
        current_streak: 3,
        max_streak: 5,
        games_played: 25,
        is_banned: false,
        is_suspended: false,
        muted_until: null,
        permissions: defaultPermissions,
        created_at: now,
        last_login: now,
      },
      {
        id: 'user_admin_1',
        username: 'admin',
        email: 'admin@totemcoin.org',
        minecraft_username: 'Admin_Donut',
        password_hash: adminHash,
        role: 'admin',
        tc_balance: 500.0,
        total_deposited: 500.0,
        total_withdrawn: 0,
        total_won: 250.0,
        total_lost: 100.0,
        total_wagered: 350.0,
        current_streak: 2,
        max_streak: 4,
        games_played: 15,
        is_banned: false,
        is_suspended: false,
        muted_until: null,
        permissions: defaultPermissions,
        created_at: now,
        last_login: now,
      },
      {
        id: 'user_notch88',
        username: 'Notch88',
        email: 'notch@minecraft.net',
        minecraft_username: 'Notch88',
        password_hash: userHash,
        role: 'user',
        tc_balance: 12.48,
        total_deposited: 25.0,
        total_withdrawn: 10.0,
        total_won: 15.5,
        total_lost: 18.02,
        total_wagered: 33.52,
        current_streak: 0,
        max_streak: 2,
        games_played: 12,
        is_banned: false,
        is_suspended: false,
        muted_until: null,
        permissions: [],
        created_at: now,
        last_login: now,
      },
    ],
    deposits: [
      {
        id: 'dep_1001',
        user_id: 'user_notch88',
        username: 'Notch88',
        minecraft_username: 'Notch88',
        email: 'notch@minecraft.net',
        donut_amount: 10000000, // 10M Donut
        tc_amount: 8.70, // 10M * 0.87 / 1M = 8.70 TC
        rate: 0.87,
        proof: 'TXN_DONUT_9941',
        note: 'First deposit via TotemBot in-game',
        status: 'COMPLETED',
        created_at: new Date(Date.now() - 86400000).toISOString(),
        processed_by: 'admin',
        processed_at: new Date(Date.now() - 82400000).toISOString(),
      },
    ],
    withdrawals: [],
    transactions: [
      {
        id: 'txn_init_100',
        user_id: 'user_notch88',
        username: 'Notch88',
        type: 'DEPOSIT',
        amount_tc: 8.70,
        amount_donut: 10000000,
        balance_before: 3.78,
        balance_after: 12.48,
        description: 'Approved deposit of 10,000,000 Donut Cash (8.70 TC)',
        status: 'COMPLETED',
        created_at: new Date(Date.now() - 82400000).toISOString(),
      },
    ],
    market_settings: {
      base_rate: 0.9850, // 1,000,000 Donut = 0.9850 TC
      current_rate: 0.9850,
      volatility: 0.015,
      is_paused: false,
      min_rate: 0.50,
      max_rate: 3.50,
      last_updated: now,
    },
    market_history: [
      { timestamp: new Date(Date.now() - 3600000 * 24).toISOString(), rate: 0.7500 },
      { timestamp: new Date(Date.now() - 3600000 * 18).toISOString(), rate: 0.8100 },
      { timestamp: new Date(Date.now() - 3600000 * 12).toISOString(), rate: 0.8850 },
      { timestamp: new Date(Date.now() - 3600000 * 6).toISOString(), rate: 0.9320 },
      { timestamp: now, rate: 0.9850 },
    ],
    game_sessions: [
      {
        id: 'gm_101',
        user_id: 'user_notch88',
        username: 'Notch88',
        game: 'Coinflip',
        wager_tc: 2.0,
        multiplier: 2.0,
        payout_tc: 4.0,
        result: 'WIN',
        game_data: { side: 'heads', rolled: 'heads' },
        created_at: new Date(Date.now() - 3600000).toISOString(),
      },
    ],
    active_mines_sessions: {},
    active_blackjack_sessions: {},
    game_settings: {
      coinflip_enabled: true,
      dice_enabled: true,
      roulette_enabled: true,
      crash_enabled: true,
      mines_enabled: true,
      highlow_enabled: true,
      min_bet: 0.1,
      max_bet: 500.0,
      max_payout: 5000.0,
      maintenance_mode: false,
      house_edge_percent: 2.0,
      reward_multiplier: 1.0,
      surge_active: false,
      daily_reward_tc: 1.5,
      chat_slowmode: false,
      chat_locked: false,
      global_win_probability: 50,
      win_probabilities: {
        roulette: 50,
        crash: 50,
        mines: 50,
        blackjack: 50
      },
    },
    chat_messages: [
      {
        id: 'msg_1',
        user_id: 'user_owner_1',
        username: 'owner',
        text: 'Welcome to TotemCoin DonutSMP Economy! Exchange rate set to 1M Donut = 0.87 TC.',
        timestamp: new Date(Date.now() - 7200000).toISOString(),
        badge: 'OWNER',
        is_deleted: false,
      },
      {
        id: 'msg_2',
        user_id: 'user_notch88',
        username: 'Notch88',
        text: 'Just deposited 10M Donut Cash and received 8.70 TC instantly!',
        timestamp: new Date(Date.now() - 3600000).toISOString(),
        badge: 'VIP',
        is_deleted: false,
      },
    ],
    redeem_codes: [
      {
        code: 'TOTEM-WELCOME-100',
        tc_reward: 1.0,
        max_uses: 100,
        current_uses: 1,
        expires_at: new Date(Date.now() + 86400000 * 30).toISOString(),
        created_by: 'owner',
        created_at: now,
        is_active: true,
      },
    ],
    redeem_usage: [
      {
        id: 'use_1',
        code: 'TOTEM-WELCOME-100',
        user_id: 'user_notch88',
        username: 'Notch88',
        tc_reward: 1.0,
        redeemed_at: new Date(Date.now() - 80000000).toISOString(),
      },
    ],
    notifications: [
      {
        id: 'notif_1',
        user_id: 'user_notch88',
        title: 'Deposit Approved',
        message: 'Your deposit of 10,000,000 Donut Cash (8.70 TC) has been approved!',
        type: 'success',
        is_read: false,
        created_at: new Date(Date.now() - 82400000).toISOString(),
      },
    ],
    price_alerts: [],
    announcements: [
      {
        id: 'anc_1',
        title: 'DonutSMP Season 14 Launch',
        message: 'Official exchange rate configured: 1,000,000 Donut Cash = 0.87 TC.',
        type: 'Event',
        is_active: true,
        created_at: now,
      },
    ],
    events: [],
    forum_posts: [],
    audit_logs: [
      {
        id: 'audit_1',
        user_id: 'user_owner_1',
        username: 'owner',
        action: 'CONVERSION_RATE_INITIALIZED',
        details: 'Set default base conversion rate to 0.87 TC per 1M Donut Cash',
        created_at: now,
      },
    ],
  };
}
