import { ChatMessage, MarketItem, OrderBookEntry, GameHistoryItem, LeaderboardUser } from '../types';

export const INITIAL_CHAT_MESSAGES: ChatMessage[] = [
  {
    id: '1',
    user: 'Notch88',
    avatarBg: 'bg-purple-900/50',
    avatarBorder: 'border-purple-500/20',
    userColor: 'text-purple-300',
    text: 'Anyone want to trade TC for some Enchanted Totems?',
    timestamp: '2m ago',
    badge: 'VIP'
  },
  {
    id: '2',
    user: 'MineKing',
    avatarBg: 'bg-indigo-900/50',
    avatarBorder: 'border-indigo-500/20',
    userColor: 'text-indigo-300',
    text: "Just hit a 5.4x multiplier on Crash! Let's go!",
    timestamp: '1m ago',
    badge: 'High Roller'
  },
  {
    id: '3',
    user: 'Admin_X',
    avatarBg: 'bg-pink-900/50',
    avatarBorder: 'border-pink-500/20',
    userColor: 'text-pink-300',
    text: 'Daily conversion limits updated in the Convert section.',
    timestamp: 'Just now',
    badge: 'Staff'
  },
  {
    id: '4',
    user: 'VortexPvP',
    avatarBg: 'bg-blue-900/50',
    avatarBorder: 'border-blue-500/20',
    userColor: 'text-blue-300',
    text: 'Buying 500 TC for 100M Donut Cash DM me on server!',
    timestamp: 'Just now'
  }
];

export const INITIAL_MARKET_ITEMS: MarketItem[] = [
  {
    id: 'tc-donut',
    name: 'DonutSMP Cash (1M)',
    symbol: 'DONUT',
    priceTC: 0.2642,
    priceUSD: 0.26,
    change24h: 0.91,
    volume24h: '1.2M TC',
    category: 'currency',
    icon: 'payments'
  },
  {
    id: 'totem-enchanted',
    name: 'Enchanted Totem of Undying',
    symbol: 'TOTEM',
    priceTC: 45.00,
    priceUSD: 11.70,
    change24h: 4.25,
    volume24h: '420 TC',
    category: 'items',
    icon: 'shield'
  },
  {
    id: 'spawner-blaze',
    name: 'Blaze Spawner [Tier 3]',
    symbol: 'BLAZE-SP',
    priceTC: 180.50,
    priceUSD: 46.93,
    change24h: -1.80,
    volume24h: '850 TC',
    category: 'spawners',
    icon: 'local_fire_department'
  },
  {
    id: 'spawner-creeper',
    name: 'Creeper Spawner [Tier 5]',
    symbol: 'CREEP-SP',
    priceTC: 420.00,
    priceUSD: 109.20,
    change24h: 8.50,
    volume24h: '1.5K TC',
    category: 'spawners',
    icon: 'exploding_head'
  },
  {
    id: 'elytra-god',
    name: 'Unbreaking IV Elytra',
    symbol: 'ELYTRA',
    priceTC: 95.00,
    priceUSD: 24.70,
    change24h: 2.10,
    volume24h: '310 TC',
    category: 'items',
    icon: 'flight'
  },
  {
    id: 'netherite-block',
    name: 'Netherite Block x64',
    symbol: 'NETH-BLK',
    priceTC: 150.00,
    priceUSD: 39.00,
    change24h: -0.45,
    volume24h: '620 TC',
    category: 'items',
    icon: 'view_in_ar'
  }
];

export const INITIAL_ORDER_BOOK: OrderBookEntry[] = [
  { price: 0.2685, amount: 1500, total: 402.75, type: 'sell' },
  { price: 0.2670, amount: 800, total: 213.60, type: 'sell' },
  { price: 0.2660, amount: 2400, total: 638.40, type: 'sell' },
  { price: 0.2650, amount: 1200, total: 318.00, type: 'sell' },
  { price: 0.2642, amount: 3500, total: 924.70, type: 'buy' },
  { price: 0.2635, amount: 1800, total: 474.30, type: 'buy' },
  { price: 0.2620, amount: 5000, total: 1310.00, type: 'buy' },
  { price: 0.2600, amount: 4200, total: 1092.00, type: 'buy' },
];

export const INITIAL_GAME_HISTORY: GameHistoryItem[] = [
  {
    id: 'g1',
    game: 'Crash',
    user: 'MineKing',
    wager: 100,
    multiplier: 5.4,
    payout: 540,
    result: 'win',
    timestamp: '2m ago'
  },
  {
    id: 'g2',
    game: 'Coinflip',
    user: 'DarkShadow',
    wager: 50,
    multiplier: 2.0,
    payout: 100,
    result: 'win',
    timestamp: '4m ago'
  },
  {
    id: 'g3',
    game: 'Dice',
    user: 'VortexPvP',
    wager: 80,
    multiplier: 0,
    payout: 0,
    result: 'loss',
    timestamp: '6m ago'
  },
  {
    id: 'g4',
    game: 'Wheel',
    user: 'Notch88',
    wager: 200,
    multiplier: 3.0,
    payout: 600,
    result: 'win',
    timestamp: '8m ago'
  }
];

export const INITIAL_LEADERBOARD: LeaderboardUser[] = [
  {
    rank: 1,
    username: 'DonutWhale_99',
    avatar: 'DW',
    balanceTC: 142850.20,
    totalWagered: 890400,
    winRate: 64.2,
    badges: ['👑 #1 Whale', '🔥 High Roller', '🛡️ Season Champ']
  },
  {
    rank: 2,
    username: 'MineKing',
    avatar: 'MK',
    balanceTC: 89400.50,
    totalWagered: 520100,
    winRate: 58.7,
    badges: ['⚡ Crash Master', '💎 VIP Gold']
  },
  {
    rank: 3,
    username: 'DarkShadow',
    avatar: 'DS',
    balanceTC: 4250.85,
    totalWagered: 24500,
    winRate: 54.1,
    badges: ['🪙 Coinflip King', '⚡ Active Trader']
  },
  {
    rank: 4,
    username: 'TotemFarmer',
    avatar: 'TF',
    balanceTC: 32100.00,
    totalWagered: 189000,
    winRate: 51.3,
    badges: ['🌾 Spawner Master']
  },
  {
    rank: 5,
    username: 'VortexPvP',
    avatar: 'VP',
    balanceTC: 18500.40,
    totalWagered: 120500,
    winRate: 49.8,
    badges: ['⚔️ Arena Legend']
  }
];
