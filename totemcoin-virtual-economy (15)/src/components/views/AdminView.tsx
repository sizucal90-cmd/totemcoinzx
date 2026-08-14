import React, { useState, useEffect } from 'react';
import { UserProfile, DepositRequest, WithdrawalRequest, AuditLog, RedeemCode } from '../../types';
import { apiFetch } from '../../lib/apiClient';
import {
  ShieldAlert,
  BarChart3,
  CreditCard,
  ArrowUpRight,
  ArrowDownRight,
  Users,
  Key,
  FileText,
  Search,
  CheckCircle2,
  XCircle,
  Sparkles,
  Zap,
  TrendingUp,
  DollarSign,
  AlertCircle,
  CloudRain,
  Volume2,
  UserX,
  Sliders,
  Award,
  Gift,
  MessageSquare,
  Activity,
  Cpu,
  RefreshCw,
  Flame,
  ShieldCheck,
  Lock,
  Unlock,
  Ban,
  Trash2,
} from 'lucide-react';
import { AdminGamesControlView } from './AdminGamesControlView';
import { CurrencyIcon } from '../CurrencyIcon';

interface AdminViewProps {
  currentUser: UserProfile;
  onRefreshUser: () => void;
}

export const AdminView: React.FC<AdminViewProps> = ({ currentUser, onRefreshUser }) => {
  const [activeTab, setActiveTab] = useState<'stats' | 'cool_tools' | 'deposits' | 'withdrawals' | 'rate' | 'users' | 'codes' | 'audit' | 'games_control'>('stats');

  // Stats
  const [stats, setStats] = useState<any>(null);

  // Data collections
  const [deposits, setDeposits] = useState<DepositRequest[]>([]);
  const [withdrawals, setWithdrawals] = useState<WithdrawalRequest[]>([]);
  const [usersList, setUsersList] = useState<UserProfile[]>([]);
  const [redeemCodes, setRedeemCodes] = useState<RedeemCode[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);

  // 10 Cool Admin Suite States
  const [rainAmount, setRainAmount] = useState('25');
  const [rainSplits, setRainSplits] = useState('5');
  const [rainNote, setRainNote] = useState('Admin Community Rain');

  const [broadcastTitle, setBroadcastTitle] = useState('');
  const [broadcastMessage, setBroadcastMessage] = useState('');
  const [broadcastType, setBroadcastType] = useState<'Information' | 'Event' | 'Warning' | 'Update'>('Event');
  const [announcementsList, setAnnouncementsList] = useState<any[]>([]);

  const [modUser, setModUser] = useState('');
  const [modReason, setModReason] = useState('');

  const [gameSettings, setGameSettings] = useState<any>(null);
  const [houseEdge, setHouseEdge] = useState('2.0');
  const [dailyRewardTC, setDailyRewardTC] = useState('1.5');
  const [minBetTC, setMinBetTC] = useState('0.1');
  const [maxBetTC, setMaxBetTC] = useState('500');
  const [winProbRoulette, setWinProbRoulette] = useState('50');
  const [winProbCrash, setWinProbCrash] = useState('50');
  const [winProbMines, setWinProbMines] = useState('50');
  const [winProbBlackjack, setWinProbBlackjack] = useState('50');

  const handleUpdateWinProbability = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiFetch('/api/admin/win-probability', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          win_probabilities: {
            roulette: parseInt(winProbRoulette, 10),
            crash: parseInt(winProbCrash, 10),
            mines: parseInt(winProbMines, 10),
            blackjack: parseInt(winProbBlackjack, 10)
          }
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setMessage({ text: data.message, type: 'success' });
    } catch (err: any) {
      setMessage({ text: err.message, type: 'error' });
    }
  };

  const [vipUser, setVipUser] = useState('');
  const [vipBadge, setVipBadge] = useState('👑 TOTEM KING');

  const [balanceSearch, setBalanceSearch] = useState('');
  const [balanceDropdownOpen, setBalanceDropdownOpen] = useState(false);

  const [modSearch, setModSearch] = useState('');
  const [modDropdownOpen, setModDropdownOpen] = useState(false);

  const [vipSearch, setVipSearch] = useState('');
  const [vipDropdownOpen, setVipDropdownOpen] = useState(false);

  const [wagerList, setWagerList] = useState<any[]>([]);
  const [aiScanResult, setAiScanResult] = useState<string | null>(null);
  const [aiScanning, setAiScanning] = useState(false);

  // Search Filters
  const [userSearch, setUserSearch] = useState('');
  const [discordWebhookUrl, setDiscordWebhookUrl] = useState('');

  // Market Shock Control Handler
  const handleMarketShock = async (action: 'CRASH' | 'SURGE' | 'INCREASE' | 'DECREASE') => {
    try {
      const res = await apiFetch('/api/admin/market-control', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setMessage({ text: data.message, type: 'success' });
      fetchStats();
    } catch (err: any) {
      setMessage({ text: err.message, type: 'error' });
    }
  };

  // Discord Webhook Config Handler
  const handleUpdateDiscordWebhook = async (testAlert: boolean = false) => {
    try {
      const res = await apiFetch('/api/admin/discord-webhook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ webhook_url: discordWebhookUrl, test_alert: testAlert }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setMessage({ text: data.message, type: 'success' });
    } catch (err: any) {
      setMessage({ text: err.message, type: 'error' });
    }
  };
  const [depositFilter, setDepositFilter] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'>('ALL');

  // Rate Form
  const [newRate, setNewRate] = useState<string>('0.87');

  // User Balance Adjust Form
  const [selectedUserId, setSelectedUserId] = useState<string>('');
  const [newBalance, setNewBalance] = useState<string>('');
  const [adjustReason, setAdjustReason] = useState<string>('');

  // Code Gen Form
  const [codePrefix, setCodePrefix] = useState('DONUT');
  const [codeCount, setCodeCount] = useState(5);
  const [codeReward, setCodeReward] = useState(1.0);
  const [codeUses, setCodeUses] = useState(10);

  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const fetchStats = async () => {
    try {
      const res = await apiFetch('/api/admin/stats');
      if (res.ok) {
        const data = await res.json();
        setStats(data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchDeposits = async () => {
    try {
      const res = await apiFetch('/api/admin/deposits');
      if (res.ok) {
        const data = await res.json();
        setDeposits(data.deposits || []);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchWithdrawals = async () => {
    try {
      const res = await apiFetch('/api/admin/withdrawals');
      if (res.ok) {
        const data = await res.json();
        setWithdrawals(data.withdrawals || []);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchUsers = async () => {
    try {
      const res = await apiFetch('/api/admin/users');
      if (res.ok) {
        const data = await res.json();
        setUsersList(data.users || []);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchCodes = async () => {
    try {
      const res = await apiFetch('/api/admin/redeem-codes');
      if (res.ok) {
        const data = await res.json();
        setRedeemCodes(data.codes || []);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchAudit = async () => {
    try {
      const res = await apiFetch('/api/admin/audit-logs');
      if (res.ok) {
        const data = await res.json();
        setAuditLogs(data.logs || []);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchGameSettings = async () => {
    try {
      const res = await apiFetch('/api/admin/game-settings');
      if (res.ok) {
        const data = await res.json();
        setGameSettings(data.game_settings);
        if (data.game_settings) {
          setHouseEdge((data.game_settings.house_edge_percent ?? 2.0).toString());
          setDailyRewardTC((data.game_settings.daily_reward_tc ?? 1.5).toString());
          setMinBetTC((data.game_settings.min_bet ?? 0.1).toString());
          setMaxBetTC((data.game_settings.max_bet ?? 500).toString());
          if (data.game_settings.win_probabilities) {
            setWinProbRoulette(data.game_settings.win_probabilities.roulette?.toString() || '50');
            setWinProbCrash(data.game_settings.win_probabilities.crash?.toString() || '50');
            setWinProbMines(data.game_settings.win_probabilities.mines?.toString() || '50');
            setWinProbBlackjack(data.game_settings.win_probabilities.blackjack?.toString() || '50');
          } else if (data.game_settings.global_win_probability !== undefined) {
            setWinProbRoulette(data.game_settings.global_win_probability.toString());
            setWinProbCrash(data.game_settings.global_win_probability.toString());
            setWinProbMines(data.game_settings.global_win_probability.toString());
            setWinProbBlackjack(data.game_settings.global_win_probability.toString());
          }
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchWagers = async () => {
    try {
      const res = await apiFetch('/api/admin/wagers');
      if (res.ok) {
        const data = await res.json();
        setWagerList(data.wagers || []);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchAnnouncementsList = async () => {
    try {
      const res = await apiFetch('/api/admin/announcements');
      if (res.ok) {
        const data = await res.json();
        setAnnouncementsList(data.announcements || []);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleToggleAnnouncement = async (id: string) => {
    try {
      const res = await apiFetch(`/api/admin/announcements/${id}/toggle`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setMessage({ text: data.message, type: 'success' });
      fetchAnnouncementsList();
    } catch (err: any) {
      setMessage({ text: err.message, type: 'error' });
    }
  };

  const handleDeleteAnnouncement = async (id: string) => {
    try {
      const res = await apiFetch(`/api/admin/announcements/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setMessage({ text: data.message, type: 'success' });
      fetchAnnouncementsList();
    } catch (err: any) {
      setMessage({ text: err.message, type: 'error' });
    }
  };

  useEffect(() => {
    fetchStats();
    fetchDeposits();
    fetchWithdrawals();
    fetchUsers();
    fetchCodes();
    fetchAudit();
    fetchGameSettings();
    fetchWagers();
    fetchAnnouncementsList();
  }, []);

  // 1. TC Rain Handler
  const handleTriggerRain = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiFetch('/api/admin/rain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount_tc: rainAmount, split_count: rainSplits, note: rainNote }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setMessage({ text: data.message, type: 'success' });
      fetchUsers();
      fetchStats();
    } catch (err: any) {
      setMessage({ text: err.message, type: 'error' });
    }
  };

  // 2. Broadcast Handler
  const handleSendBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiFetch('/api/admin/broadcast', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: broadcastTitle, message: broadcastMessage, type: broadcastType }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setMessage({ text: data.message, type: 'success' });
      setBroadcastTitle('');
      setBroadcastMessage('');
      fetchAnnouncementsList();
    } catch (err: any) {
      setMessage({ text: err.message, type: 'error' });
    }
  };

  // 3. User Moderation Handler
  const handleUserModeration = async (userId: string, action: string, reason?: string) => {
    try {
      const res = await apiFetch(`/api/admin/users/${userId}/moderation`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, reason }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setMessage({ text: data.message, type: 'success' });
      fetchUsers();
    } catch (err: any) {
      setMessage({ text: err.message, type: 'error' });
    }
  };

  // 4, 6, 7. Save Game Settings / RTP / Faucet / Multipliers
  const handleSaveGameSettings = async (updates: any) => {
    try {
      const res = await apiFetch('/api/admin/game-settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setMessage({ text: data.message, type: 'success' });
      fetchGameSettings();
    } catch (err: any) {
      setMessage({ text: err.message, type: 'error' });
    }
  };

  // 5. Assign VIP Title
  const handleAssignVipBadge = async (userId: string, badge: string) => {
    try {
      const res = await apiFetch(`/api/admin/users/${userId}/title`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ badge }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setMessage({ text: data.message, type: 'success' });
      fetchUsers();
    } catch (err: any) {
      setMessage({ text: err.message, type: 'error' });
    }
  };

  // 8. Chat Control
  const handleChatControl = async (action: string) => {
    try {
      const res = await apiFetch('/api/admin/chat/control', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setMessage({ text: data.message, type: 'success' });
    } catch (err: any) {
      setMessage({ text: err.message, type: 'error' });
    }
  };

  // 10. Run AI Security Risk Scan
  const handleRunAiRiskScan = async () => {
    setAiScanning(true);
    try {
      const res = await apiFetch('/api/admin/ai-risk-scan', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setAiScanResult(data.analysis);
      setMessage({ text: 'AI Risk Security Scan completed!', type: 'success' });
    } catch (err: any) {
      setMessage({ text: err.message, type: 'error' });
    } finally {
      setAiScanning(false);
    }
  };

  // Deposit Actions
  const handleApproveDeposit = async (id: string) => {
    setMessage(null);
    try {
      const res = await apiFetch(`/api/admin/deposits/${id}/approve`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setMessage({ text: data.message, type: 'success' });
      fetchDeposits();
      fetchStats();
      onRefreshUser();
    } catch (err: any) {
      setMessage({ text: err.message, type: 'error' });
    }
  };

  const handleRejectDeposit = async (id: string) => {
    const reason = prompt('Enter reason for rejecting deposit:');
    if (!reason) return;
    setMessage(null);
    try {
      const res = await apiFetch(`/api/admin/deposits/${id}/reject`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setMessage({ text: data.message, type: 'success' });
      fetchDeposits();
    } catch (err: any) {
      setMessage({ text: err.message, type: 'error' });
    }
  };

  // Withdrawal Actions
  const handleApproveWithdrawal = async (id: string) => {
    setMessage(null);
    try {
      const res = await apiFetch(`/api/admin/withdrawals/${id}/approve`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setMessage({ text: data.message, type: 'success' });
      fetchWithdrawals();
      fetchStats();
    } catch (err: any) {
      setMessage({ text: err.message, type: 'error' });
    }
  };

  const handleRejectWithdrawal = async (id: string) => {
    const reason = prompt('Enter reason for rejecting withdrawal (TC will be refunded):');
    if (!reason) return;
    setMessage(null);
    try {
      const res = await apiFetch(`/api/admin/withdrawals/${id}/reject`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setMessage({ text: data.message, type: 'success' });
      fetchWithdrawals();
      onRefreshUser();
    } catch (err: any) {
      setMessage({ text: err.message, type: 'error' });
    }
  };

  // Rate Action
  const handleUpdateRate = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    try {
      const res = await apiFetch('/api/admin/rate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ new_base_rate: newRate }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setMessage({ text: data.message, type: 'success' });
      fetchStats();
    } catch (err: any) {
      setMessage({ text: err.message, type: 'error' });
    }
  };

  // Balance Adjust Action
  const handleAdjustBalance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUserId) {
      setMessage({ text: 'Please select a user', type: 'error' });
      return;
    }
    if (!adjustReason.trim()) {
      setMessage({ text: 'An explicit reason is required for balance adjustment', type: 'error' });
      return;
    }

    setMessage(null);
    try {
      const res = await apiFetch(`/api/admin/users/${selectedUserId}/adjust-balance`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          new_balance: newBalance,
          reason: adjustReason,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setMessage({ text: data.message, type: 'success' });
      setAdjustReason('');
      setSelectedUserId('');
      setBalanceSearch('');
      fetchUsers();
      fetchStats();
      onRefreshUser();
    } catch (err: any) {
      setMessage({ text: err.message, type: 'error' });
    }
  };

  // Code Gen Action
  const handleGenerateCodes = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    try {
      const res = await apiFetch('/api/admin/redeem-codes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prefix: codePrefix,
          count: codeCount,
          tc_reward: codeReward,
          max_uses: codeUses,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setMessage({ text: data.message, type: 'success' });
      fetchCodes();
    } catch (err: any) {
      setMessage({ text: err.message, type: 'error' });
    }
  };

  const filteredDeposits = deposits.filter(d => depositFilter === 'ALL' || d.status === depositFilter);
  const filteredUsers = usersList.filter(u =>
    u.username.toLowerCase().includes(userSearch.toLowerCase()) ||
    u.minecraft_username?.toLowerCase().includes(userSearch.toLowerCase())
  );

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 space-y-6">
      {/* Admin Title Card */}
      <div className="bg-gradient-to-r from-red-950/80 via-[#18042b]/90 to-purple-950/80 border border-red-500/40 rounded-3xl p-6 sm:p-8 shadow-[0_0_40px_rgba(239,68,68,0.2)] flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-red-500/20 border border-red-500/40 rounded-full text-red-300 text-[10px] font-mono font-bold tracking-widest uppercase">
            <ShieldAlert className="w-3.5 h-3.5 text-red-400" />
            ADMINISTRATOR COMMAND CENTER
          </div>
          <h1 className="text-3xl font-black text-white tracking-tight uppercase">
            TotemCoin Platform Control
          </h1>
          <p className="text-xs text-purple-200/70">
            Real-time transaction queue, balance audits, exchange rate control, and promo code distribution.
          </p>
        </div>

        {/* Tab Nav */}
        <div className="flex flex-wrap gap-2 text-xs font-mono">
          {[
            { id: 'stats', label: 'Overview', icon: BarChart3 },
            { id: 'cool_tools', label: '🔥 10 Cool Tools', icon: Flame },
            { id: 'deposits', label: 'Deposits', icon: ArrowUpRight, badge: stats?.pendingDeposits },
            { id: 'withdrawals', label: 'Withdrawals', icon: ArrowDownRight, badge: stats?.pendingWithdrawals },
            { id: 'rate', label: 'Rate Control', icon: TrendingUp },
            { id: 'users', label: 'User Balances', icon: Users },
            { id: 'codes', label: 'Promo Codes', icon: Key },
            { id: 'audit', label: 'Audit Trail', icon: FileText },
            { id: 'games_control', label: 'Game Control', icon: Sliders },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => {
                  setActiveTab(t.id as any);
                  setMessage(null);
                }}
                className={`px-3.5 py-2.5 rounded-xl border font-bold transition-all flex items-center gap-2 ${
                  activeTab === t.id
                    ? 'bg-red-600 border-red-400 text-white shadow-[0_0_15px_rgba(239,68,68,0.5)]'
                    : 'bg-white/5 border-white/10 text-purple-200/70 hover:text-white hover:bg-white/10'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t.label}</span>
                {t.badge > 0 && (
                  <span className="px-1.5 py-0.5 text-[9px] bg-red-500 text-white font-black rounded-full animate-pulse">
                    {t.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {message && (
        <div
          className={`p-4 rounded-2xl text-xs font-bold border flex items-center gap-2.5 shadow-lg ${
            message.type === 'success'
              ? 'bg-emerald-950/80 border-emerald-500/50 text-emerald-300'
              : 'bg-red-950/80 border-red-500/50 text-red-300'
          }`}
        >
          {message.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
          <span>{message.text}</span>
        </div>
      )}

      {/* OVERVIEW STATS */}
      {activeTab === 'stats' && stats && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-[#0e0524]/90 border border-purple-900/40 rounded-2xl p-6 space-y-2 shadow-xl">
            <div className="flex items-center justify-between text-purple-300/60 text-xs font-bold uppercase tracking-wider">
              <span>REGISTERED PLAYERS</span>
              <Users className="w-4 h-4 text-purple-400" />
            </div>
            <div className="text-3xl font-black text-white font-mono">{stats.totalUsers}</div>
            <div className="text-[10px] text-purple-300/50 font-mono">Total DonutSMP platform users</div>
          </div>

          <div className="bg-[#0e0524]/90 border border-purple-900/40 rounded-2xl p-6 space-y-2 shadow-xl">
            <div className="flex items-center justify-between text-purple-300/60 text-xs font-bold uppercase tracking-wider">
              <span>TOTAL TC CIRCULATION</span>
              <Zap className="w-4 h-4 text-cyan-400" />
            </div>
            <div className="text-3xl font-black text-cyan-300 font-mono flex items-center gap-2">
              {stats.totalTCSupply} <CurrencyIcon size={24} />
            </div>
            <div className="text-[10px] text-purple-300/50 font-mono">Active user balances total</div>
          </div>

          <div className="bg-[#0e0524]/90 border border-purple-900/40 rounded-2xl p-6 space-y-2 shadow-xl">
            <div className="flex items-center justify-between text-amber-300/70 text-xs font-bold uppercase tracking-wider">
              <span>PENDING DEPOSITS</span>
              <ArrowUpRight className="w-4 h-4 text-amber-400" />
            </div>
            <div className="text-3xl font-black text-amber-400 font-mono">{stats.pendingDeposits}</div>
            <div className="text-[10px] text-amber-300/60 font-mono">Requires staff confirmation</div>
          </div>

          <div className="bg-[#0e0524]/90 border border-purple-900/40 rounded-2xl p-6 space-y-2 shadow-xl">
            <div className="flex items-center justify-between text-orange-300/70 text-xs font-bold uppercase tracking-wider">
              <span>PENDING WITHDRAWALS</span>
              <ArrowDownRight className="w-4 h-4 text-orange-400" />
            </div>
            <div className="text-3xl font-black text-orange-400 font-mono">{stats.pendingWithdrawals}</div>
            <div className="text-[10px] text-orange-300/60 font-mono">In-game cash payouts pending</div>
          </div>
        </div>
      )}

      {/* 10 COOL ADMIN TOOLS DASHBOARD */}
      {activeTab === 'cool_tools' && (
        <div className="space-y-6">
          {/* Top Banner */}
          <div className="bg-gradient-to-r from-purple-950 via-red-950 to-amber-950 border border-amber-500/30 rounded-2xl p-5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shadow-2xl">
            <div className="space-y-1">
              <span className="px-2.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] uppercase font-mono font-bold flex items-center gap-1.5 w-fit">
                <Sparkles className="w-3 h-3 text-amber-400" /> Executive Admin Power Suite
              </span>
              <h2 className="text-xl font-black text-white uppercase tracking-tight flex items-center gap-2">
                10 Advanced Platform Command Tools
              </h2>
            </div>
            <button
              onClick={handleRunAiRiskScan}
              disabled={aiScanning}
              className="px-4 py-2.5 bg-gradient-to-r from-amber-600 to-red-600 hover:from-amber-500 hover:to-red-500 text-white font-black text-xs uppercase rounded-xl tracking-wider shadow-[0_0_20px_rgba(245,158,11,0.4)] flex items-center gap-2 transition-all shrink-0 cursor-pointer"
            >
              <Cpu className={`w-4 h-4 ${aiScanning ? 'animate-spin' : ''}`} />
              <span>{aiScanning ? 'Running AI Scan...' : '10. Run AI Security Audit'}</span>
            </button>
          </div>

          {/* Grid of Tools 1-8 */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Tool 1: TC Rain / Drop Party */}
            <div className="bg-[#0e0524]/90 border border-amber-500/30 rounded-2xl p-5 space-y-4 shadow-xl">
              <div className="flex items-center gap-2.5 pb-2 border-b border-white/10">
                <div className="p-2 bg-amber-500/20 rounded-xl border border-amber-500/30 text-amber-400">
                  <CloudRain className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-white uppercase tracking-wider">1. TC Rain / Drop Party</h3>
                  <p className="text-[10px] text-purple-300/60 font-mono">Shower free TC across active users</p>
                </div>
              </div>

              <form onSubmit={handleTriggerRain} className="space-y-3 font-mono text-xs">
                <div>
                  <label className="text-[10px] uppercase text-purple-300/70 block mb-1">Pool Amount (TC)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={rainAmount}
                    onChange={(e) => setRainAmount(e.target.value)}
                    className="w-full bg-black/60 border border-white/10 rounded-xl px-3 py-2 text-white outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="text-[10px] uppercase text-purple-300/70 block mb-1">Number of Splits</label>
                  <input
                    type="number"
                    value={rainSplits}
                    onChange={(e) => setRainSplits(e.target.value)}
                    className="w-full bg-black/60 border border-white/10 rounded-xl px-3 py-2 text-white outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="text-[10px] uppercase text-purple-300/70 block mb-1">Event Note / Label</label>
                  <input
                    type="text"
                    value={rainNote}
                    onChange={(e) => setRainNote(e.target.value)}
                    className="w-full bg-black/60 border border-white/10 rounded-xl px-3 py-2 text-white outline-none focus:border-amber-500"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs uppercase rounded-xl shadow-[0_0_15px_rgba(245,158,11,0.3)] transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <CloudRain className="w-3.5 h-3.5" />
                  <span>Shower TC Rain</span>
                </button>
              </form>
            </div>

            {/* Tool 2: Global Broadcast Banner */}
            <div className="bg-[#0e0524]/90 border border-red-500/30 rounded-2xl p-5 space-y-4 shadow-xl">
              <div className="flex items-center gap-2.5 pb-2 border-b border-white/10">
                <div className="p-2 bg-red-500/20 rounded-xl border border-red-500/30 text-red-400">
                  <Volume2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-white uppercase tracking-wider">2. Global Broadcast Alert</h3>
                  <p className="text-[10px] text-purple-300/60 font-mono">Publish alert banner to all players</p>
                </div>
              </div>

              <form onSubmit={handleSendBroadcast} className="space-y-3 font-mono text-xs">
                <div>
                  <label className="text-[10px] uppercase text-purple-300/70 block mb-1">Announcement Title</label>
                  <input
                    type="text"
                    placeholder="e.g. 2x XP Event Live!"
                    value={broadcastTitle}
                    onChange={(e) => setBroadcastTitle(e.target.value)}
                    className="w-full bg-black/60 border border-white/10 rounded-xl px-3 py-2 text-white outline-none focus:border-red-500"
                  />
                </div>
                <div>
                  <label className="text-[10px] uppercase text-purple-300/70 block mb-1">Message Body</label>
                  <input
                    type="text"
                    placeholder="Double rewards active across all games..."
                    value={broadcastMessage}
                    onChange={(e) => setBroadcastMessage(e.target.value)}
                    className="w-full bg-black/60 border border-white/10 rounded-xl px-3 py-2 text-white outline-none focus:border-red-500"
                  />
                </div>
                <div>
                  <label className="text-[10px] uppercase text-purple-300/70 block mb-1">Category</label>
                  <select
                    value={broadcastType}
                    onChange={(e) => setBroadcastType(e.target.value as any)}
                    className="w-full bg-black/60 border border-white/10 rounded-xl px-3 py-2 text-white outline-none focus:border-red-500"
                  >
                    <option value="Event">EVENT</option>
                    <option value="Update">UPDATE</option>
                    <option value="Warning">WARNING</option>
                    <option value="Information">INFORMATION</option>
                  </select>
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 bg-red-600 hover:bg-red-500 text-white font-bold text-xs uppercase rounded-xl shadow-[0_0_15px_rgba(239,68,68,0.3)] transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>Send Broadcast Alert</span>
                </button>
              </form>

              {announcementsList.length > 0 && (
                <div className="pt-3 border-t border-white/10 space-y-2 font-mono">
                  <h4 className="text-[10px] font-extrabold text-purple-300 uppercase tracking-wider">
                    Active & Past Announcements ({announcementsList.length})
                  </h4>
                  <div className="max-h-48 overflow-y-auto space-y-2 pr-1">
                    {announcementsList.map((anc) => (
                      <div key={anc.id} className="bg-black/50 border border-white/10 rounded-xl p-2.5 flex items-center justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${
                              anc.is_active ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-gray-500/20 text-gray-400 border border-gray-500/30'
                            }`}>
                              {anc.is_active ? 'ACTIVE' : 'OFF'}
                            </span>
                            <span className="font-bold text-white text-xs truncate">{anc.title}</span>
                          </div>
                          <p className="text-[10px] text-purple-200/70 truncate mt-0.5">{anc.message}</p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleToggleAnnouncement(anc.id)}
                            className={`px-2 py-1 rounded-lg text-[10px] font-bold uppercase transition-all cursor-pointer ${
                              anc.is_active
                                ? 'bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/30'
                                : 'bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30'
                            }`}
                          >
                            {anc.is_active ? 'Disable' : 'Enable'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteAnnouncement(anc.id)}
                            className="p-1.5 bg-red-500/20 hover:bg-red-500/30 text-red-300 border border-red-500/30 rounded-lg text-[10px] transition-all cursor-pointer"
                            title="Delete announcement"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Tool 3: Player Ban, Freeze & Mute */}
            <div className="bg-[#0e0524]/90 border border-purple-500/30 rounded-2xl p-5 space-y-4 shadow-xl">
              <div className="flex items-center gap-2.5 pb-2 border-b border-white/10">
                <div className="p-2 bg-purple-500/20 rounded-xl border border-purple-500/30 text-purple-400">
                  <UserX className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-white uppercase tracking-wider">3. Player Moderation</h3>
                  <p className="text-[10px] text-purple-300/60 font-mono">Ban, Freeze or Mute target player</p>
                </div>
              </div>

              <div className="space-y-3 font-mono text-xs">
                <div className="relative">
                  <label className="text-[10px] uppercase text-purple-300/70 block mb-1">Select Target Account</label>
                  <input
                    type="text"
                    value={modSearch}
                    onChange={(e) => {
                      const val = e.target.value;
                      setModSearch(val);
                      setModDropdownOpen(true);
                      const exact = usersList.find(u => u.username.toLowerCase() === val.toLowerCase() || u.minecraft_username?.toLowerCase() === val.toLowerCase());
                      if (exact) {
                        setModUser(exact.id);
                      } else if (!val) {
                        setModUser('');
                      }
                    }}
                    onFocus={() => setModDropdownOpen(true)}
                    onBlur={() => {
                      setTimeout(() => setModDropdownOpen(false), 200);
                    }}
                    placeholder="Type username or IGN..."
                    className="w-full bg-black/60 border border-white/10 rounded-xl px-3 py-2 text-white outline-none focus:border-purple-500 font-mono text-xs placeholder-purple-400/40"
                  />
                  {modDropdownOpen && (
                    <div className="absolute z-50 w-full mt-1 bg-[#12072b] border border-purple-900/50 rounded-xl max-h-48 overflow-y-auto shadow-2xl divide-y divide-purple-950/40 p-1">
                      {usersList
                        .filter(u => {
                          const s = modSearch.toLowerCase();
                          return u.username.toLowerCase().includes(s) || (u.minecraft_username && u.minecraft_username.toLowerCase().includes(s));
                        })
                        .map(u => (
                          <div
                            key={u.id}
                            onMouseDown={() => {
                              setModSearch(u.username);
                              setModUser(u.id);
                              setModDropdownOpen(false);
                            }}
                            className="p-2 hover:bg-purple-600/30 cursor-pointer text-white flex justify-between items-center transition-all text-xs"
                          >
                            <span>{u.username} <span className="text-[10px] text-purple-400">({u.minecraft_username || 'No IGN'})</span></span>
                            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${u.is_banned ? 'bg-red-500/20 text-red-300' : u.is_suspended ? 'bg-amber-500/20 text-amber-300' : 'bg-emerald-500/20 text-emerald-300'}`}>
                              {u.is_banned ? 'BANNED' : u.is_suspended ? 'FROZEN' : 'ACTIVE'}
                            </span>
                          </div>
                        ))}
                      {usersList.filter(u => {
                        const s = modSearch.toLowerCase();
                        return u.username.toLowerCase().includes(s) || (u.minecraft_username && u.minecraft_username.toLowerCase().includes(s));
                      }).length === 0 && (
                        <div className="p-2 text-purple-400/60 text-center text-[10px]">No users found</div>
                      )}
                    </div>
                  )}
                </div>

                <div>
                  <label className="text-[10px] uppercase text-purple-300/70 block mb-1">Reason (Optional)</label>
                  <input
                    type="text"
                    placeholder="Violation reason..."
                    value={modReason}
                    onChange={(e) => setModReason(e.target.value)}
                    className="w-full bg-black/60 border border-white/10 rounded-xl px-3 py-2 text-white outline-none focus:border-purple-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    disabled={!modUser}
                    onClick={() => handleUserModeration(modUser, 'BAN', modReason)}
                    className="py-2 bg-red-600/80 hover:bg-red-500 disabled:opacity-40 text-white rounded-lg text-[10px] font-bold uppercase flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Ban className="w-3 h-3" /> Ban
                  </button>
                  <button
                    disabled={!modUser}
                    onClick={() => handleUserModeration(modUser, 'UNBAN', modReason)}
                    className="py-2 bg-emerald-600/80 hover:bg-emerald-500 disabled:opacity-40 text-white rounded-lg text-[10px] font-bold uppercase flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3 h-3" /> Unban
                  </button>
                  <button
                    disabled={!modUser}
                    onClick={() => handleUserModeration(modUser, 'FREEZE', modReason)}
                    className="py-2 bg-amber-600/80 hover:bg-amber-500 disabled:opacity-40 text-white rounded-lg text-[10px] font-bold uppercase flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Lock className="w-3 h-3" /> Freeze
                  </button>
                  <button
                    disabled={!modUser}
                    onClick={() => handleUserModeration(modUser, 'UNFREEZE', modReason)}
                    className="py-2 bg-blue-600/80 hover:bg-blue-500 disabled:opacity-40 text-white rounded-lg text-[10px] font-bold uppercase flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Unlock className="w-3 h-3" /> Unfreeze
                  </button>
                </div>
              </div>
            </div>

            {/* Tool 4: House Edge & RTP Calibration */}
            <div className="bg-[#0e0524]/90 border border-cyan-500/30 rounded-2xl p-5 space-y-4 shadow-xl">
              <div className="flex items-center gap-2.5 pb-2 border-b border-white/10">
                <div className="p-2 bg-cyan-500/20 rounded-xl border border-cyan-500/30 text-cyan-400">
                  <Sliders className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-white uppercase tracking-wider">4. House Edge & RTP</h3>
                  <p className="text-[10px] text-purple-300/60 font-mono">Calibrate game return to player</p>
                </div>
              </div>

              <div className="space-y-3 font-mono text-xs">
                <div>
                  <div className="flex justify-between text-[10px] text-purple-300/70 mb-1">
                    <span>House Edge %</span>
                    <span className="text-cyan-300 font-bold">{(100 - parseFloat(houseEdge || '2.0')).toFixed(1)}% RTP</span>
                  </div>
                  <input
                    type="range"
                    min="0.5"
                    max="10.0"
                    step="0.5"
                    value={houseEdge}
                    onChange={(e) => setHouseEdge(e.target.value)}
                    className="w-full accent-cyan-400"
                  />
                  <div className="text-right text-[10px] text-cyan-400 font-bold">{houseEdge}% House Fee</div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] uppercase text-purple-300/70 block mb-1">Min Bet (TC)</label>
                    <input
                      type="number"
                      value={minBetTC}
                      onChange={(e) => setMinBetTC(e.target.value)}
                      className="w-full bg-black/60 border border-white/10 rounded-xl px-2.5 py-1.5 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] uppercase text-purple-300/70 block mb-1">Max Bet (TC)</label>
                    <input
                      type="number"
                      value={maxBetTC}
                      onChange={(e) => setMaxBetTC(e.target.value)}
                      className="w-full bg-black/60 border border-white/10 rounded-xl px-2.5 py-1.5 text-white"
                    />
                  </div>
                </div>

                <button
                  onClick={() => handleSaveGameSettings({ house_edge_percent: houseEdge, min_bet: minBetTC, max_bet: maxBetTC })}
                  className="w-full py-2 bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs uppercase rounded-xl shadow-[0_0_15px_rgba(6,182,212,0.3)] transition-all cursor-pointer"
                >
                  Save RTP & Bet Limits
                </button>
              </div>
            </div>

            {/* Tool 5: VIP Custom Title Assignor */}
            <div className="bg-[#0e0524]/90 border border-amber-500/30 rounded-2xl p-5 space-y-4 shadow-xl">
              <div className="flex items-center gap-2.5 pb-2 border-b border-white/10">
                <div className="p-2 bg-amber-500/20 rounded-xl border border-amber-500/30 text-amber-400">
                  <Award className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-white uppercase tracking-wider">5. VIP Custom Titles</h3>
                  <p className="text-[10px] text-purple-300/60 font-mono">Assign special badges to players</p>
                </div>
              </div>

              <div className="space-y-3 font-mono text-xs">
                <div className="relative">
                  <label className="text-[10px] uppercase text-purple-300/70 block mb-1">Select Account</label>
                  <input
                    type="text"
                    value={vipSearch}
                    onChange={(e) => {
                      const val = e.target.value;
                      setVipSearch(val);
                      setVipDropdownOpen(true);
                      const exact = usersList.find(u => u.username.toLowerCase() === val.toLowerCase() || u.minecraft_username?.toLowerCase() === val.toLowerCase());
                      if (exact) {
                        setVipUser(exact.id);
                      } else if (!val) {
                        setVipUser('');
                      }
                    }}
                    onFocus={() => setVipDropdownOpen(true)}
                    onBlur={() => {
                      setTimeout(() => setVipDropdownOpen(false), 200);
                    }}
                    placeholder="Type username or IGN..."
                    className="w-full bg-black/60 border border-white/10 rounded-xl px-3 py-2 text-white outline-none focus:border-amber-500 font-mono text-xs placeholder-purple-400/40"
                  />
                  {vipDropdownOpen && (
                    <div className="absolute z-50 w-full mt-1 bg-[#12072b] border border-purple-900/50 rounded-xl max-h-48 overflow-y-auto shadow-2xl divide-y divide-purple-950/40 p-1">
                      {usersList
                        .filter(u => {
                          const s = vipSearch.toLowerCase();
                          return u.username.toLowerCase().includes(s) || (u.minecraft_username && u.minecraft_username.toLowerCase().includes(s));
                        })
                        .map(u => (
                          <div
                            key={u.id}
                            onMouseDown={() => {
                              setVipSearch(u.username);
                              setVipUser(u.id);
                              setVipDropdownOpen(false);
                            }}
                            className="p-2 hover:bg-purple-600/30 cursor-pointer text-white flex justify-between items-center transition-all text-xs"
                          >
                            <span>{u.username} <span className="text-[10px] text-purple-400">({u.minecraft_username || 'No IGN'})</span></span>
                            <span className="text-[10px] font-bold text-amber-300 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20">
                              {u.badge || 'STANDARD'}
                            </span>
                          </div>
                        ))}
                      {usersList.filter(u => {
                        const s = vipSearch.toLowerCase();
                        return u.username.toLowerCase().includes(s) || (u.minecraft_username && u.minecraft_username.toLowerCase().includes(s));
                      }).length === 0 && (
                        <div className="p-2 text-purple-400/60 text-center text-[10px]">No users found</div>
                      )}
                    </div>
                  )}
                </div>

                <div>
                  <label className="text-[10px] uppercase text-purple-300/70 block mb-1">Preset Badges</label>
                  <div className="flex flex-wrap gap-1.5">
                    {['👑 TOTEM KING', '💎 HIGH ROLLER', '⚡ DONUT LEGEND', '🔥 SPONSOR', '🛡️ MODERATOR'].map((b) => (
                      <button
                        key={b}
                        type="button"
                        onClick={() => setVipBadge(b)}
                        className={`px-2 py-1 rounded text-[10px] font-bold cursor-pointer ${
                          vipBadge === b ? 'bg-amber-500 text-black' : 'bg-white/10 text-purple-200 hover:bg-white/20'
                        }`}
                      >
                        {b}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  disabled={!vipUser}
                  onClick={() => handleAssignVipBadge(vipUser, vipBadge)}
                  className="w-full py-2 bg-amber-600 hover:bg-amber-500 disabled:opacity-40 text-white font-bold text-xs uppercase rounded-xl transition-all cursor-pointer"
                >
                  Apply VIP Badge
                </button>
              </div>
            </div>

            {/* Tool 6: 2x XP Multiplier Surge */}
            <div className="bg-[#0e0524]/90 border border-purple-500/30 rounded-2xl p-5 space-y-4 shadow-xl">
              <div className="flex items-center gap-2.5 pb-2 border-b border-white/10">
                <div className="p-2 bg-purple-500/20 rounded-xl border border-purple-500/30 text-purple-400">
                  <Zap className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-white uppercase tracking-wider">6. Double XP Surge</h3>
                  <p className="text-[10px] text-purple-300/60 font-mono">1-click 2x reward multiplier event</p>
                </div>
              </div>

              <div className="space-y-4 font-mono text-xs">
                <div className="p-3 bg-white/5 rounded-xl border border-white/10 flex justify-between items-center">
                  <div>
                    <span className="text-purple-300 text-[10px]">CURRENT SURGE STATE:</span>
                    <div className="text-base font-black text-white">
                      {gameSettings?.surge_active ? '⚡ 2.0x DOUBLE XP ACTIVE' : '1.0x STANDARD MODE'}
                    </div>
                  </div>
                  <div className={`w-3 h-3 rounded-full ${gameSettings?.surge_active ? 'bg-emerald-400 animate-ping' : 'bg-purple-800'}`} />
                </div>

                <button
                  onClick={() =>
                    handleSaveGameSettings({
                      surge_active: !gameSettings?.surge_active,
                      reward_multiplier: gameSettings?.surge_active ? 1.0 : 2.0,
                    })
                  }
                  className={`w-full py-3 rounded-xl font-black text-xs uppercase tracking-wider transition-all cursor-pointer shadow-lg ${
                    gameSettings?.surge_active
                      ? 'bg-red-600 hover:bg-red-500 text-white shadow-red-600/30'
                      : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-600/30'
                  }`}
                >
                  {gameSettings?.surge_active ? 'Disable Double XP Surge' : '⚡ Enable 2x Double XP Surge'}
                </button>
              </div>
            </div>

            {/* Tool 7: Daily Faucet Reward Config */}
            <div className="bg-[#0e0524]/90 border border-emerald-500/30 rounded-2xl p-5 space-y-4 shadow-xl">
              <div className="flex items-center gap-2.5 pb-2 border-b border-white/10">
                <div className="p-2 bg-emerald-500/20 rounded-xl border border-emerald-500/30 text-emerald-400">
                  <Gift className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-white uppercase tracking-wider">7. Faucet Config</h3>
                  <p className="text-[10px] text-purple-300/60 font-mono">Daily free TC reward value</p>
                </div>
              </div>

              <div className="space-y-3 font-mono text-xs">
                <div>
                  <label className="text-[10px] uppercase text-purple-300/70 block mb-1">Base Daily Claim (TC)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={dailyRewardTC}
                    onChange={(e) => setDailyRewardTC(e.target.value)}
                    className="w-full bg-black/60 border border-white/10 rounded-xl px-3 py-2 text-white"
                  />
                </div>

                <button
                  onClick={() => handleSaveGameSettings({ daily_reward_tc: dailyRewardTC })}
                  className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs uppercase rounded-xl transition-all cursor-pointer"
                >
                  Update Daily Reward
                </button>
              </div>
            </div>

            {/* Tool 8: Global Chat Control */}
            <div className="bg-[#0e0524]/90 border border-blue-500/30 rounded-2xl p-5 space-y-4 shadow-xl">
              <div className="flex items-center gap-2.5 pb-2 border-b border-white/10">
                <div className="p-2 bg-blue-500/20 rounded-xl border border-blue-500/30 text-blue-400">
                  <MessageSquare className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-white uppercase tracking-wider">8. Chat Control Room</h3>
                  <p className="text-[10px] text-purple-300/60 font-mono">Chat maintenance & moderation</p>
                </div>
              </div>

              <div className="space-y-2 font-mono text-xs">
                <button
                  onClick={() => handleChatControl('CLEAR')}
                  className="w-full py-2 bg-red-600/80 hover:bg-red-500 text-white font-bold rounded-lg text-[10px] uppercase flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <XCircle className="w-3.5 h-3.5" /> Clear All Chat Messages
                </button>
                <button
                  onClick={() => handleChatControl('TOGGLE_SLOWMODE')}
                  className="w-full py-2 bg-amber-600/80 hover:bg-amber-500 text-white font-bold rounded-lg text-[10px] uppercase flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Activity className="w-3.5 h-3.5" /> Toggle 5s Slowmode
                </button>
                <button
                  onClick={() => handleChatControl('TOGGLE_LOCK')}
                  className="w-full py-2 bg-purple-600/80 hover:bg-purple-500 text-white font-bold rounded-lg text-[10px] uppercase flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Lock className="w-3.5 h-3.5" /> Lock / Unlock Chat
                </button>
              </div>
            </div>
          </div>

          {/* Tool 9: Real-Time Wager & Game Session Inspector */}
          <div className="bg-[#0e0524]/90 border border-purple-900/40 rounded-2xl p-6 space-y-4 shadow-xl">
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-purple-500/20 rounded-xl text-purple-400">
                  <Activity className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-white uppercase tracking-wider">
                    9. Real-Time Game Session Inspector
                  </h3>
                  <p className="text-[10px] text-purple-300/60 font-mono">Live wager monitoring feed across all games</p>
                </div>
              </div>

              <button
                onClick={fetchWagers}
                className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-purple-200 rounded-lg text-xs font-mono font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Refresh
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left font-mono text-xs">
                <thead>
                  <tr className="border-b border-purple-900/40 text-purple-300/60 text-[10px] uppercase">
                    <th className="pb-3">Player</th>
                    <th className="pb-3">Game</th>
                    <th className="pb-3">Wager (TC)</th>
                    <th className="pb-3">Multiplier</th>
                    <th className="pb-3">Result</th>
                    <th className="pb-3">Payout</th>
                    <th className="pb-3">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-purple-900/20">
                  {wagerList.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-6 text-center text-purple-300/50">
                        No recent wagers recorded yet.
                      </td>
                    </tr>
                  ) : (
                    wagerList.map((w: any) => (
                      <tr key={w.id} className="hover:bg-white/5 transition-all">
                        <td className="py-3 font-bold text-white">{w.username}</td>
                        <td className="py-3 text-purple-300">{w.game}</td>
                        <td className="py-3 font-mono text-cyan-300 flex items-center gap-1">
                          {w.wager_tc} <CurrencyIcon size={10} />
                        </td>
                        <td className="py-3 text-amber-300">{w.multiplier}x</td>
                        <td className="py-3">
                          <span
                            className={`px-2 py-0.5 rounded text-[9px] font-black uppercase ${
                              w.result === 'WIN'
                                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                                : 'bg-red-500/20 text-red-300 border border-red-500/30'
                            }`}
                          >
                            {w.result}
                          </span>
                        </td>
                        <td className="py-3 font-bold text-white flex items-center gap-1">
                          {w.payout_tc} <CurrencyIcon size={10} />
                        </td>
                        <td className="py-3 text-[10px] text-purple-300/50">{new Date(w.created_at).toLocaleTimeString()}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Tool 10: Gemini AI Anti-Fraud Risk Security Report Viewer */}
          {aiScanResult && (
            <div className="bg-[#0e0524]/90 border border-amber-500/40 rounded-2xl p-6 space-y-4 shadow-2xl">
              <div className="flex items-center gap-2.5 text-amber-400 font-black text-base uppercase tracking-wider pb-2 border-b border-amber-500/20">
                <Cpu className="w-5 h-5 text-amber-400" />
                <span>10. Gemini AI Anti-Fraud & Risk Security Report</span>
              </div>
              <div className="prose prose-invert max-w-none font-mono text-xs text-purple-100 bg-black/60 p-5 rounded-xl border border-white/10 leading-relaxed whitespace-pre-wrap">
                {aiScanResult}
              </div>
            </div>
          )}
        </div>
      )}

      {/* DEPOSITS APPROVAL TABLE */}
      {activeTab === 'deposits' && (
        <div className="bg-[#0e0524]/90 border border-purple-900/40 rounded-2xl p-6 space-y-5 shadow-2xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-black text-white tracking-wide uppercase">Deposit Requests Queue</h2>
              <p className="text-xs text-purple-300/60">Confirm in-game pay to `/pay Llaserboom1` and credit player balances.</p>
            </div>

            <div className="flex gap-2">
              {(['ALL', 'PENDING', 'APPROVED', 'REJECTED'] as const).map(f => (
                <button
                  key={f}
                  onClick={() => setDepositFilter(f)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold transition-all ${
                    depositFilter === f ? 'bg-purple-600 text-white' : 'bg-white/5 text-purple-300 hover:bg-white/10'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-purple-900/30">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[#140833] border-b border-purple-900/40 text-purple-300 font-mono">
                  <th className="p-3">User / Minecraft IGN</th>
                  <th className="p-3">Donut Cash Paid</th>
                  <th className="p-3">TC Reward</th>
                  <th className="p-3">Proof / Reference</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-purple-900/20 font-mono bg-[#09011a]/60">
                {filteredDeposits.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-6 text-center text-purple-300/50">No deposit requests found in this view.</td>
                  </tr>
                ) : (
                  filteredDeposits.map((d) => (
                    <tr key={d.id} className="hover:bg-white/5 transition-all">
                      <td className="p-3 text-white font-bold">
                        <div>{d.username}</div>
                        <div className="text-[10px] text-purple-400 font-normal">IGN: {d.minecraft_username}</div>
                      </td>
                      <td className="p-3 text-amber-300 font-bold flex items-center gap-1">
                        <CurrencyIcon size={12} /> {d.donut_amount.toLocaleString()} Donut
                      </td>
                      <td className="p-3 text-emerald-400 font-bold flex items-center gap-1">
                        + {d.tc_amount} <CurrencyIcon size={12} />
                      </td>
                      <td className="p-3 text-purple-200/80 max-w-xs truncate">{d.proof}</td>
                      <td className="p-3">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            d.status === 'APPROVED'
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                              : d.status === 'REJECTED'
                              ? 'bg-red-500/20 text-red-300 border border-red-500/30'
                              : 'bg-amber-500/20 text-amber-300 border border-amber-500/30 animate-pulse'
                          }`}
                        >
                          {d.status}
                        </span>
                      </td>
                      <td className="p-3 text-right">
                        {d.status === 'PENDING' && (
                          <div className="flex justify-end gap-2">
                            <button
                              onClick={() => handleApproveDeposit(d.id)}
                              className="px-3 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-bold text-[11px] shadow-md transition-all"
                            >
                              APPROVE
                            </button>
                            <button
                              onClick={() => handleRejectDeposit(d.id)}
                              className="px-3 py-1 bg-red-600 hover:bg-red-500 text-white rounded-lg font-bold text-[11px] shadow-md transition-all"
                            >
                              REJECT
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* WITHDRAWALS APPROVAL TABLE */}
      {activeTab === 'withdrawals' && (
        <div className="bg-[#0e0524]/90 border border-purple-900/40 rounded-2xl p-6 space-y-5 shadow-2xl">
          <h2 className="text-lg font-black text-white tracking-wide uppercase">Withdrawal Requests Queue</h2>
          <div className="overflow-x-auto rounded-xl border border-purple-900/30">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[#140833] border-b border-purple-900/40 text-purple-300 font-mono">
                  <th className="p-3">User / Recipient IGN</th>
                  <th className="p-3">TC Locked</th>
                  <th className="p-3">Donut Cash Payout</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-purple-900/20 font-mono bg-[#09011a]/60">
                {withdrawals.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-6 text-center text-purple-300/50">No withdrawal requests found.</td>
                  </tr>
                ) : (
                  withdrawals.map((w) => (
                    <tr key={w.id} className="hover:bg-white/5 transition-all">
                      <td className="p-3 text-white font-bold">
                        {w.username} → <span className="text-amber-300">{w.donut_username}</span>
                      </td>
                      <td className="p-3 text-purple-300 font-bold flex items-center gap-1">
                        {w.tc_amount} <CurrencyIcon size={12} />
                      </td>
                      <td className="p-3 text-amber-300 font-bold flex items-center gap-1">
                        <CurrencyIcon size={12} /> {w.donut_amount.toLocaleString()} Donut
                      </td>
                      <td className="p-3">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            w.status === 'APPROVED'
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                              : w.status === 'REJECTED'
                              ? 'bg-red-500/20 text-red-300 border border-red-500/30'
                              : 'bg-amber-500/20 text-amber-300 border border-amber-500/30 animate-pulse'
                          }`}
                        >
                          {w.status}
                        </span>
                      </td>
                      <td className="p-3 text-right">
                        {w.status === 'PENDING' && (
                          <div className="flex justify-end gap-2">
                            <button
                              onClick={() => handleApproveWithdrawal(w.id)}
                              className="px-3 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-bold text-[11px]"
                            >
                              PAY & APPROVE
                            </button>
                            <button
                              onClick={() => handleRejectWithdrawal(w.id)}
                              className="px-3 py-1 bg-red-600 hover:bg-red-500 text-white rounded-lg font-bold text-[11px]"
                            >
                              REJECT
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* RATE MANAGER & MARKET SHOCKS */}
      {activeTab === 'rate' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Base Exchange Rate Config */}
          <div className="bg-[#0e0524]/90 border border-purple-900/40 rounded-2xl p-6 space-y-4 shadow-2xl">
            <h2 className="text-lg font-black text-white uppercase tracking-wider">Global Exchange Rate Config</h2>
            <p className="text-xs text-purple-200/70 leading-relaxed">
              Update the reference rate between DonutSMP Cash and TotemCoin across all deposit and withdrawal calculators.
            </p>

            <form onSubmit={handleUpdateRate} className="space-y-4 bg-white/5 p-5 rounded-xl border border-white/10">
              <div>
                <label className="text-xs uppercase font-mono text-purple-300/80 block mb-1">
                  Base Rate (TC per 1,000,000 Donut Cash)
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={newRate}
                  onChange={(e) => setNewRate(e.target.value)}
                  placeholder="0.87"
                  className="w-full bg-black/60 border border-white/10 rounded-xl px-4 py-3 font-mono text-white outline-none focus:border-red-500"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3.5 bg-red-600 hover:bg-red-500 font-black text-xs uppercase text-white rounded-xl tracking-wider shadow-[0_0_20px_rgba(239,68,68,0.4)] transition-all cursor-pointer"
              >
                APPLY GLOBAL EXCHANGE RATE
              </button>
            </form>
          </div>

          {/* Global Game Win Probability Control */}
          <div className="bg-[#0e0524]/90 border border-purple-900/40 rounded-2xl p-6 space-y-4 shadow-2xl">
            <h2 className="text-lg font-black text-purple-300 uppercase tracking-wider">Per-Game Win Probability</h2>
            <p className="text-xs text-purple-200/70 leading-relaxed">
              Control the winning probability (0% to 100%) for each individual game. 
            </p>

            <form onSubmit={handleUpdateWinProbability} className="space-y-4 bg-white/5 p-5 rounded-xl border border-white/10">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs uppercase font-mono text-purple-300/80 block mb-1">Roulette %</label>
                  <input type="number" min="0" max="100" required value={winProbRoulette} onChange={(e) => setWinProbRoulette(e.target.value)} className="w-full bg-black/60 border border-white/10 rounded-xl px-4 py-3 font-mono text-white outline-none focus:border-purple-500" />
                </div>
                <div>
                  <label className="text-xs uppercase font-mono text-purple-300/80 block mb-1">Crash %</label>
                  <input type="number" min="0" max="100" required value={winProbCrash} onChange={(e) => setWinProbCrash(e.target.value)} className="w-full bg-black/60 border border-white/10 rounded-xl px-4 py-3 font-mono text-white outline-none focus:border-purple-500" />
                </div>
                <div>
                  <label className="text-xs uppercase font-mono text-purple-300/80 block mb-1">Mines %</label>
                  <input type="number" min="0" max="100" required value={winProbMines} onChange={(e) => setWinProbMines(e.target.value)} className="w-full bg-black/60 border border-white/10 rounded-xl px-4 py-3 font-mono text-white outline-none focus:border-purple-500" />
                </div>
                <div>
                  <label className="text-xs uppercase font-mono text-purple-300/80 block mb-1">Blackjack %</label>
                  <input type="number" min="0" max="100" required value={winProbBlackjack} onChange={(e) => setWinProbBlackjack(e.target.value)} className="w-full bg-black/60 border border-white/10 rounded-xl px-4 py-3 font-mono text-white outline-none focus:border-purple-500" />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3.5 bg-purple-600 hover:bg-purple-500 font-black text-xs uppercase text-white rounded-xl tracking-wider shadow-[0_0_20px_rgba(168,85,247,0.4)] transition-all cursor-pointer"
              >
                APPLY WIN PROBABILITIES
              </button>
            </form>
          </div>

          {/* Admin Market Shock Control (Crash & Surge) */}
          <div className="bg-[#0e0524]/90 border border-amber-500/30 rounded-2xl p-6 space-y-4 shadow-2xl">
            <h2 className="text-lg font-black text-amber-300 uppercase tracking-wider flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-amber-400" /> Admin Market Shock Controls
            </h2>
            <p className="text-xs text-purple-200/70 leading-relaxed">
              Trigger instant market movements across the DonutSMP economy. Broadcasts live alerts to global chat & Discord!
            </p>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                onClick={() => handleMarketShock('CRASH')}
                className="py-3.5 px-4 bg-red-600 hover:bg-red-500 text-white font-black text-xs uppercase rounded-xl shadow-[0_0_15px_rgba(239,68,68,0.4)] flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <ArrowDownRight className="w-4 h-4" />
                <span>📉 Crash Market (-35%)</span>
              </button>

              <button
                onClick={() => handleMarketShock('SURGE')}
                className="py-3.5 px-4 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs uppercase rounded-xl shadow-[0_0_15px_rgba(34,197,94,0.4)] flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <ArrowUpRight className="w-4 h-4" />
                <span>📈 Surge Market (+40%)</span>
              </button>

              <button
                onClick={() => handleMarketShock('INCREASE')}
                className="py-2.5 px-4 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs uppercase rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <span>➕ Increase (+10%)</span>
              </button>

              <button
                onClick={() => handleMarketShock('DECREASE')}
                className="py-2.5 px-4 bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs uppercase rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <span>➖ Decrease (-10%)</span>
              </button>
            </div>

            {/* Discord Webhook Live Config */}
            <div className="pt-4 border-t border-purple-900/40 space-y-3">
              <label className="text-xs uppercase font-mono text-purple-300/80 block font-bold">
                Discord Webhook Channel URL
              </label>
              <input
                type="text"
                value={discordWebhookUrl}
                onChange={(e) => setDiscordWebhookUrl(e.target.value)}
                placeholder="https://discord.com/api/webhooks/..."
                className="w-full bg-black/60 border border-white/10 rounded-xl px-3 py-2.5 text-xs font-mono text-white outline-none focus:border-amber-500"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => handleUpdateDiscordWebhook(false)}
                  className="flex-1 py-2 bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold uppercase rounded-lg cursor-pointer"
                >
                  Save Webhook URL
                </button>
                <button
                  type="button"
                  onClick={() => handleUpdateDiscordWebhook(true)}
                  className="flex-1 py-2 bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold uppercase rounded-lg cursor-pointer"
                >
                  🧪 Test Discord Alert
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* USER BALANCES & AUDIT ADJUSTMENT */}
      {activeTab === 'users' && (
        <div className="bg-[#0e0524]/90 border border-purple-900/40 rounded-2xl p-6 space-y-6 shadow-2xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-black text-white uppercase tracking-wider">User Account Management</h2>
              <p className="text-xs text-purple-300/60">Direct balance adjustment requires a mandatory audit log reason.</p>
            </div>

            <div className="relative w-64">
              <Search className="w-3.5 h-3.5 absolute left-3 top-3 text-purple-400" />
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search username or IGN..."
                className="w-full bg-black/60 border border-white/10 rounded-xl pl-8 pr-3 py-2 text-xs font-mono text-white outline-none focus:border-purple-500"
              />
            </div>
          </div>

          <form onSubmit={handleAdjustBalance} className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-white/5 p-5 rounded-xl border border-white/10">
            <div className="relative">
              <label className="text-xs uppercase font-mono text-purple-300/80 block mb-1">Select User</label>
              <input
                type="text"
                value={balanceSearch}
                onChange={(e) => {
                  const val = e.target.value;
                  setBalanceSearch(val);
                  setBalanceDropdownOpen(true);
                  const exact = usersList.find(u => u.username.toLowerCase() === val.toLowerCase() || u.minecraft_username?.toLowerCase() === val.toLowerCase());
                  if (exact) {
                    setSelectedUserId(exact.id);
                    setNewBalance(exact.tc_balance.toString());
                  } else if (!val) {
                    setSelectedUserId('');
                    setNewBalance('');
                  }
                }}
                onFocus={() => setBalanceDropdownOpen(true)}
                onBlur={() => {
                  setTimeout(() => setBalanceDropdownOpen(false), 200);
                }}
                placeholder="Type username or IGN..."
                className="w-full bg-black/80 border border-white/10 rounded-xl px-3 py-2.5 text-xs font-mono text-white placeholder-purple-400/40 outline-none focus:border-purple-500"
              />
              {balanceDropdownOpen && (
                <div className="absolute z-50 w-full mt-1 bg-[#12072b] border border-purple-900/50 rounded-xl max-h-48 overflow-y-auto shadow-2xl divide-y divide-purple-950/40 p-1">
                  {usersList
                    .filter(u => {
                      const s = balanceSearch.toLowerCase();
                      return u.username.toLowerCase().includes(s) || (u.minecraft_username && u.minecraft_username.toLowerCase().includes(s));
                    })
                    .map(u => (
                      <div
                        key={u.id}
                        onMouseDown={() => {
                          setBalanceSearch(u.username);
                          setSelectedUserId(u.id);
                          setNewBalance(u.tc_balance.toString());
                          setBalanceDropdownOpen(false);
                        }}
                        className="p-2.5 hover:bg-purple-600/30 cursor-pointer text-white flex justify-between items-center transition-all text-xs"
                      >
                        <span>{u.username} <span className="text-[10px] text-purple-400">({u.minecraft_username || 'No IGN'})</span></span>
                        <span className="text-[10px] font-bold text-emerald-400">
                          {(Number(u.tc_balance) || 0).toFixed(2)} TC
                        </span>
                      </div>
                    ))}
                  {usersList.filter(u => {
                    const s = balanceSearch.toLowerCase();
                    return u.username.toLowerCase().includes(s) || (u.minecraft_username && u.minecraft_username.toLowerCase().includes(s));
                  }).length === 0 && (
                    <div className="p-2 text-purple-400/60 text-center text-[10px]">No users found</div>
                  )}
                </div>
              )}
            </div>

            <div>
              <label className="text-xs uppercase font-mono text-purple-300/80 block mb-1">New Target Balance (TC)</label>
              <input
                type="number"
                step="0.01"
                required
                value={newBalance}
                onChange={(e) => setNewBalance(e.target.value)}
                className="w-full bg-black/80 border border-white/10 rounded-xl px-3 py-2.5 text-xs font-mono text-white"
              />
            </div>

            <div>
              <label className="text-xs uppercase font-mono text-purple-300/80 block mb-1">Audit Reason (Required)</label>
              <input
                type="text"
                required
                value={adjustReason}
                onChange={(e) => setAdjustReason(e.target.value)}
                placeholder="e.g. In-game manual deposit verification"
                className="w-full bg-black/80 border border-white/10 rounded-xl px-3 py-2.5 text-xs font-mono text-white"
              />
            </div>

            <div className="md:col-span-3">
              <button
                type="submit"
                className="w-full py-3 bg-red-600 hover:bg-red-500 font-black text-xs uppercase text-white rounded-xl tracking-wider shadow-[0_0_15px_rgba(239,68,68,0.4)]"
              >
                COMMIT AUDITED BALANCE ADJUSTMENT
              </button>
            </div>
          </form>

          {/* Users Table */}
          <div className="overflow-x-auto rounded-xl border border-purple-900/30">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[#140833] border-b border-purple-900/40 text-purple-300 font-mono">
                  <th className="p-3">User Account</th>
                  <th className="p-3">Role</th>
                  <th className="p-3">TC Balance</th>
                  <th className="p-3">Total Deposited</th>
                  <th className="p-3">Total Withdrawn</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-purple-900/20 font-mono bg-[#09011a]/60">
                {filteredUsers.map((u) => (
                  <tr key={u.id} className="hover:bg-white/5 transition-all">
                    <td className="p-3 text-white font-bold">
                      {u.username} <span className="text-purple-400 font-normal">({u.minecraft_username})</span>
                    </td>
                    <td className="p-3">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-500/20 text-purple-300 uppercase">
                        {u.role}
                      </span>
                    </td>
                    <td className="p-3 text-emerald-400 font-bold flex items-center gap-1">
                      {(Number(u.tc_balance) || 0).toFixed(2)} <CurrencyIcon size={12} />
                    </td>
                    <td className="p-3 text-amber-300 font-bold flex items-center gap-1">
                      <CurrencyIcon size={12} /> {(Number(u.total_deposited) || 0).toLocaleString()} Donut
                    </td>
                    <td className="p-3 text-purple-300 font-bold flex items-center gap-1">
                      {(Number(u.total_withdrawn) || 0).toFixed(2)} <CurrencyIcon size={12} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* PROMO CODES GENERATOR */}
      {activeTab === 'codes' && (
        <div className="bg-[#0e0524]/90 border border-purple-900/40 rounded-2xl p-6 space-y-6 shadow-2xl">
          <h2 className="text-lg font-black text-white uppercase tracking-wider">Generate Promo Redeem Codes</h2>

          <form onSubmit={handleGenerateCodes} className="grid grid-cols-1 sm:grid-cols-4 gap-4 bg-white/5 p-5 rounded-xl border border-white/10">
            <div>
              <label className="text-xs uppercase font-mono text-purple-300/80 block mb-1">Code Prefix</label>
              <input
                type="text"
                value={codePrefix}
                onChange={(e) => setCodePrefix(e.target.value.toUpperCase())}
                className="w-full bg-black/80 border border-white/10 rounded-xl px-3 py-2 text-xs font-mono text-white"
              />
            </div>
            <div>
              <label className="text-xs uppercase font-mono text-purple-300/80 block mb-1">Batch Count</label>
              <input
                type="number"
                value={codeCount}
                onChange={(e) => setCodeCount(parseInt(e.target.value))}
                className="w-full bg-black/80 border border-white/10 rounded-xl px-3 py-2 text-xs font-mono text-white"
              />
            </div>
            <div>
              <label className="text-xs uppercase font-mono text-purple-300/80 block mb-1">TC Reward per Code</label>
              <input
                type="number"
                step="0.1"
                value={codeReward}
                onChange={(e) => setCodeReward(parseFloat(e.target.value))}
                className="w-full bg-black/80 border border-white/10 rounded-xl px-3 py-2 text-xs font-mono text-white"
              />
            </div>
            <div>
              <label className="text-xs uppercase font-mono text-purple-300/80 block mb-1">Max Claims per Code</label>
              <input
                type="number"
                value={codeUses}
                onChange={(e) => setCodeUses(parseInt(e.target.value))}
                className="w-full bg-black/80 border border-white/10 rounded-xl px-3 py-2 text-xs font-mono text-white"
              />
            </div>
            <div className="sm:col-span-4">
              <button
                type="submit"
                className="w-full py-3 bg-red-600 hover:bg-red-500 font-black text-xs uppercase text-white rounded-xl tracking-wider shadow-[0_0_15px_rgba(239,68,68,0.4)]"
              >
                GENERATE PROMO BATCH
              </button>
            </div>
          </form>

          {/* Active Codes List */}
          <div className="space-y-3">
            <h3 className="text-xs font-black text-white uppercase tracking-wider">Active Redeemable Codes</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-60 overflow-y-auto">
              {redeemCodes.map((c) => (
                <div key={c.code} className="p-3.5 bg-white/5 border border-white/10 rounded-xl flex justify-between items-center text-xs font-mono">
                  <div>
                    <span className="text-amber-300 font-extrabold tracking-wider">{c.code}</span>
                    <span className="text-emerald-400 font-bold ml-2">+{c.tc_reward} TC</span>
                  </div>
                  <span className="text-purple-300/70 text-[10px]">
                    Claims: {c.current_uses} / {c.max_uses}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* AUDIT LOGS */}
      {activeTab === 'audit' && (
        <div className="bg-[#0e0524]/90 border border-purple-900/40 rounded-2xl p-6 space-y-4 shadow-2xl">
          <h2 className="text-lg font-black text-white uppercase tracking-wider">System Audit Trail Log</h2>
          <div className="space-y-2 max-h-[500px] overflow-y-auto font-mono text-xs">
            {auditLogs.map((log) => (
              <div key={log.id} className="p-3.5 bg-white/5 border border-white/10 rounded-xl space-y-1">
                <div className="flex justify-between items-center text-purple-300">
                  <span className="font-extrabold text-amber-300">[{log.action}]</span>
                  <span className="text-[10px] opacity-60">{new Date(log.created_at).toLocaleString()}</span>
                </div>
                <p className="text-purple-100">{log.details}</p>
                {log.reason && <p className="text-amber-400/90 text-[10px] italic">Reason: {log.reason}</p>}
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'games_control' && <AdminGamesControlView currentUser={currentUser} />}

    </div>
  );
};
