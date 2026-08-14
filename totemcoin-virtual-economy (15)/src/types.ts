export type NavTab =
  | 'home'
  | 'chat'
  | 'community'
  | 'games'
  | 'market'
  | 'events'
  | 'leaderboard'
  | 'rewards'
  | 'deposit'
  | 'withdraw'
  | 'redeem'
  | 'transactions'
  | 'profile'
  | 'admin'
  | 'owner';

export interface DiscordAccountInfo {
  id: string;
  username: string;
  global_name?: string;
  avatar?: string;
  discriminator?: string;
  linked_at: string;
}

export interface UserProfile {
  id: string;
  username: string;
  email: string;
  minecraft_username: string;
  role: 'user' | 'moderator' | 'admin' | 'owner';
  discord_account?: DiscordAccountInfo;
  tc_balance: number;
  total_deposited: number;
  total_withdrawn: number;
  total_won: number;
  total_lost: number;
  total_wagered: number;
  games_played: number;
  current_streak?: number;
  max_streak?: number;
  is_banned: boolean;
  is_suspended: boolean;
  permissions: string[];
  created_at: string;
  last_login: string;
}

export interface ChatMessage {
  id: string;
  username?: string;
  user?: string;
  text: string;
  timestamp: string;
  badge?: string;
  avatarBg?: string;
  avatarBorder?: string;
  userColor?: string;
  is_deleted?: boolean;
}

export interface MarketItem {
  id: string;
  name: string;
  symbol: string;
  priceTC: number;
  priceUSD: number;
  change24h: number;
  volume24h: string;
  category: 'currency' | 'items' | 'spawners';
  icon: string;
}

export interface OrderBookEntry {
  price: number;
  amount: number;
  total: number;
  type: 'buy' | 'sell';
}

export interface DepositRequest {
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
  reject_reason?: string;
}

export interface WithdrawalRequest {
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
  reject_reason?: string;
}

export interface TransactionRecord {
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

export interface GameHistoryItem {
  id: string;
  game: 'Coinflip' | 'Dice' | 'Roulette' | 'Crash' | 'Mines' | 'HighLow' | 'Wheel' | 'Blackjack';
  username?: string;
  user?: string;
  wager_tc?: number;
  wager?: number;
  multiplier: number;
  payout_tc?: number;
  payout?: number;
  result: 'WIN' | 'LOSS' | 'win' | 'loss';
  created_at?: string;
  timestamp?: string;
}

export interface LeaderboardUser {
  rank: number;
  username: string;
  minecraft_username?: string;
  balanceTC: number;
  totalWagered: number;
  winRate: number;
  badges: string[];
  avatar?: string;
  maxStreak?: number;
}

export interface PriceAlert {
  id: string;
  user_id: string;
  target_rate: number;
  direction: 'ABOVE' | 'BELOW';
  is_active: boolean;
  created_at: string;
}

export interface AppNotification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  is_read: boolean;
  created_at: string;
}

export interface AuditLog {
  id: string;
  user_id: string;
  username: string;
  action: string;
  details: string;
  created_at: string;
  reason?: string;
}

export interface RedeemCode {
  code: string;
  tc_reward: number;
  max_uses: number;
  current_uses: number;
  expires_at: string | null;
  created_by: string;
  created_at: string;
  is_active: boolean;
}

export interface AiAnalysisResult {
  summary: string;
  recommendation: 'BUY' | 'SELL' | 'HOLD';
  confidence: number;
  factors: string[];
}
