import React, { useState, useEffect, useRef } from 'react';
import { NavTab, UserProfile, AppNotification } from '../types';
import { apiFetch } from '../lib/apiClient';
import {
  Home,
  MessageSquare,
  Sparkles,
  Gamepad2,
  TrendingUp,
  Calendar,
  Trophy,
  Gift,
  Volume2,
  VolumeX,
  Bell,
  ChevronDown,
  Shield,
  LogOut,
  User,
  ArrowRightLeft,
  ArrowUpRight,
  ArrowDownRight,
  Clock,
  CheckCheck
} from 'lucide-react';
import { CurrencyIcon } from './CurrencyIcon';
import { TotemLogo } from './TotemLogo';

interface HeaderProps {
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
  currentUser: UserProfile | null;
  baseRate: number;
  onOpenAuth: (mode: 'login' | 'register') => void;
  onLogout: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  currentUser,
  baseRate,
  onOpenAuth,
  onLogout,
}) => {
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [notifMenuOpen, setNotifMenuOpen] = useState(false);
  const [volume, setVolume] = useState(70);
  const [muted, setMuted] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  
  // Balance Flash Animation State
  const prevBalanceRef = useRef<number | null>(null);
  const [balanceDelta, setBalanceDelta] = useState<number | null>(null);
  const [flashType, setFlashType] = useState<'increase' | 'decrease' | null>(null);

  // Keep track of notified IDs to avoid duplicate browser popups
  const notifiedIdsRef = useRef<Set<string>>(new Set());

  const fetchNotifications = () => {
    if (!currentUser) return;
    apiFetch('/api/notifications')
      .then(res => res.json())
      .then(data => {
        if (data.notifications) {
          setNotifications(data.notifications);

          // HTML5 Web Notifications Integration
          if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
            data.notifications.forEach((notif: any) => {
              if (!notif.is_read && !notifiedIdsRef.current.has(notif.id)) {
                notifiedIdsRef.current.add(notif.id);

                // Only dispatch desktop popups for newly created unread notifications (< 30 seconds old)
                const isRecent = (Date.now() - new Date(notif.created_at).getTime()) < 30000;
                if (isRecent) {
                  try {
                    new Notification(notif.title, {
                      body: notif.message,
                    });
                  } catch (e) {
                    console.warn('HTML5 Notification error:', e);
                  }
                }
              }
            });
          }
        }
      })
      .catch(console.error);
  };

  const markNotifsRead = () => {
    apiFetch('/api/notifications/mark-read', { method: 'POST' })
      .then(() => fetchNotifications());
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 15000);

    // Prompt user for desktop notifications cleanly on first mount
    if (typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'default') {
        Notification.requestPermission().catch(console.error);
      }
    }

    return () => clearInterval(interval);
  }, [currentUser]);

  useEffect(() => {
    if (currentUser) {
      if (prevBalanceRef.current !== null && prevBalanceRef.current !== currentUser.tc_balance) {
        const diff = currentUser.tc_balance - prevBalanceRef.current;
        if (Math.abs(diff) > 0.0001) {
          setBalanceDelta(diff);
          setFlashType(diff > 0 ? 'increase' : 'decrease');
          const timer = setTimeout(() => {
            setBalanceDelta(null);
            setFlashType(null);
          }, 3000);
          return () => clearTimeout(timer);
        }
      }
      prevBalanceRef.current = currentUser.tc_balance;
    }
  }, [currentUser?.tc_balance]);

  const mainTabs: { id: NavTab; label: string; icon: React.ReactNode }[] = [
    { id: 'home', label: 'HOME', icon: <Home className="w-3.5 h-3.5" /> },
    { id: 'chat', label: 'CHAT', icon: <MessageSquare className="w-3.5 h-3.5" /> },
    { id: 'community', label: 'COMMUNITY', icon: <Sparkles className="w-3.5 h-3.5" /> },
    { id: 'games', label: 'GAMES', icon: <Gamepad2 className="w-3.5 h-3.5" /> },
    { id: 'market', label: 'MARKET', icon: <TrendingUp className="w-3.5 h-3.5" /> },
    { id: 'events', label: 'EVENTS', icon: <Calendar className="w-3.5 h-3.5" /> },
    { id: 'leaderboard', label: 'LEADERBOARD', icon: <Trophy className="w-3.5 h-3.5" /> },
    { id: 'rewards', label: 'REWARDS', icon: <Gift className="w-3.5 h-3.5" /> },
  ];

  const userInitials = currentUser
    ? currentUser.username.substring(0, 2).toUpperCase()
    : 'GUEST';

  return (
    <nav className="h-16 flex items-center justify-between px-3 lg:px-6 bg-[#0a0219]/95 backdrop-blur-md border-b border-purple-900/40 z-30 sticky top-0 shadow-lg">
      {/* Brand Logo & Subtitle */}
      <div className="flex items-center gap-3 shrink-0">
        <div
          onClick={() => setActiveTab('home')}
          className="flex items-center gap-2 cursor-pointer group"
        >
          <TotemLogo size={46} className="group-hover:scale-105 transition-transform duration-300" />
          <div className="flex flex-col">
            <span className="text-base sm:text-lg font-black tracking-wider text-white leading-none font-sans group-hover:text-purple-300 transition-colors">
              TOTEM COIN
            </span>
            <span className="text-[9px] font-extrabold tracking-widest text-purple-400/80 uppercase leading-tight mt-0.5">
              DONUTSMP PORTAL
            </span>
          </div>
        </div>
      </div>

      {/* View Title Display */}
      <div className="hidden md:flex items-center gap-2 px-4 py-1.5 bg-purple-950/20 border border-purple-900/15 rounded-xl font-mono text-[10px] font-black uppercase tracking-widest text-purple-300">
        <span className="w-1.5 h-1.5 bg-purple-500 rounded-full animate-pulse shadow-[0_0_8px_rgba(168,85,247,0.8)]" />
        <span>CURRENT DIRECTORY: {activeTab}</span>
      </div>

      {/* Right Side Actions / Balance / User Controls */}
      <div className="flex items-center gap-2.5 shrink-0">
        {currentUser ? (
          <>
            {/* Balance Pill */}
            <div className="relative">
              <div
                onClick={() => setActiveTab('deposit')}
                className={`flex items-center gap-2 bg-[#170938] hover:bg-[#200d4d] px-3 py-1.5 rounded-2xl cursor-pointer transition-all ${
                  flashType === 'increase'
                    ? 'border-2 border-emerald-400 shadow-[0_0_20px_rgba(52,211,153,0.8)] scale-105'
                    : flashType === 'decrease'
                    ? 'border-2 border-red-500 shadow-[0_0_20px_rgba(239,68,68,0.8)]'
                    : 'border border-purple-600/40 shadow-[0_0_10px_rgba(126,34,206,0.2)]'
                }`}
              >
                <div className={`w-5 h-5 rounded-lg flex items-center justify-center transition-colors ${
                  flashType === 'increase' ? 'bg-emerald-500' : flashType === 'decrease' ? 'bg-red-500' : 'bg-purple-600/80'
                }`}>
                  <CurrencyIcon size={12} />
                </div>
                <div className="flex flex-col items-start leading-none">
                  <span className="text-[8px] font-bold uppercase tracking-widest text-purple-300 opacity-60">
                    BALANCE
                  </span>
                  <span className={`text-xs font-mono font-black mt-0.5 transition-colors flex items-center gap-1 ${
                    flashType === 'increase' ? 'text-emerald-300 font-extrabold' : flashType === 'decrease' ? 'text-red-300 font-extrabold' : 'text-white'
                  }`}>
                    {currentUser.tc_balance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} <CurrencyIcon size={12} />
                  </span>
                </div>
              </div>

              {/* Floating Delta Flash Indicator */}
              {balanceDelta !== null && (
                <div
                  className={`absolute -bottom-6 right-0 px-2 py-0.5 rounded-full text-[10px] font-black font-mono shadow-xl flex items-center gap-0.5 animate-bounce z-50 ${
                    balanceDelta > 0
                      ? 'bg-emerald-500 text-black border border-emerald-300'
                      : 'bg-red-500 text-white border border-red-300'
                  }`}
                >
                  {balanceDelta > 0 ? (
                    <>
                      <ArrowUpRight className="w-3 h-3 stroke-[3]" />
                      <span>+{balanceDelta.toFixed(2)}</span>
                      <CurrencyIcon size={10} />
                    </>
                  ) : (
                    <>
                      <ArrowDownRight className="w-3 h-3 stroke-[3]" />
                      <span>{balanceDelta.toFixed(2)}</span>
                      <CurrencyIcon size={10} />
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Volume Toggle Pill */}
            <button
              onClick={() => setMuted(!muted)}
              className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 bg-[#170938] hover:bg-[#200d4d] border border-purple-900/40 rounded-xl text-xs font-bold text-purple-300 transition-all"
              title="Volume Control"
            >
              {muted ? (
                <VolumeX className="w-3.5 h-3.5 text-red-400" />
              ) : (
                <Volume2 className="w-3.5 h-3.5 text-purple-400" />
              )}
              <span className="text-[11px] font-mono">{muted ? '0%' : `${volume}%`}</span>
            </button>

            {/* Notification Bell Dropdown */}
            <div className="relative">
              <button
                onClick={() => {
                  setNotifMenuOpen(!notifMenuOpen);
                  if (!notifMenuOpen) markNotifsRead();
                }}
                className="w-8 h-8 rounded-xl bg-[#170938] hover:bg-[#200d4d] border border-purple-900/40 flex items-center justify-center text-purple-300 hover:text-white transition-all relative"
              >
                <Bell className="w-3.5 h-3.5" />
                {notifications.some(n => !n.is_read) && (
                  <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-purple-500 rounded-full animate-ping" />
                )}
              </button>

              {notifMenuOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-[#12072b] border border-purple-800/40 rounded-2xl shadow-2xl z-50 flex flex-col overflow-hidden animate-in fade-in slide-in-from-top-2">
                  <div className="px-4 py-3 border-b border-purple-900/30 flex items-center justify-between bg-[#170938]">
                    <h3 className="text-[10px] font-black text-white uppercase tracking-wider flex items-center gap-2">
                      <Bell className="w-3 h-3 text-purple-400" /> Notifications
                    </h3>
                    {notifications.length > 0 && (
                      <button 
                        onClick={markNotifsRead}
                        className="text-[9px] font-bold text-purple-400 hover:text-purple-200 uppercase flex items-center gap-1"
                      >
                        <CheckCheck className="w-2.5 h-2.5" /> Mark Read
                      </button>
                    )}
                  </div>
                  
                  <div className="max-h-96 overflow-y-auto divide-y divide-purple-900/20">
                    {notifications.length === 0 ? (
                      <div className="px-4 py-8 text-center">
                        <p className="text-[10px] font-mono text-purple-300/40 uppercase font-bold">
                          No notifications yet
                        </p>
                      </div>
                    ) : (
                      notifications.map(notif => (
                        <div key={notif.id} className={`px-4 py-3 hover:bg-white/5 transition-colors ${!notif.is_read ? 'bg-purple-900/10' : ''}`}>
                          <div className="flex items-start gap-2.5">
                            <div className={`mt-0.5 w-1.5 h-1.5 rounded-full shrink-0 ${
                              notif.type === 'success' ? 'bg-emerald-500' :
                              notif.type === 'error' ? 'bg-red-500' :
                              notif.type === 'warning' ? 'bg-amber-500' : 'bg-purple-500'
                            }`} />
                            <div className="space-y-0.5">
                              <p className="text-[11px] font-black text-white leading-tight">{notif.title}</p>
                              <p className="text-[10px] text-purple-300/70 leading-relaxed">{notif.message}</p>
                              <div className="flex items-center gap-1 text-[8px] text-purple-400/50 font-mono mt-1">
                                <Clock className="w-2 h-2" />
                                {new Date(notif.created_at).toLocaleString()}
                              </div>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Admin Badge Pill (If Admin / Owner / Mod) */}
            {(currentUser.role === 'admin' || currentUser.role === 'owner' || currentUser.role === 'moderator') && (
              <button
                onClick={() => setActiveTab('admin')}
                className={`flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-black tracking-wide transition-all ${
                  activeTab === 'admin'
                    ? 'bg-purple-600 text-white shadow-[0_0_15px_rgba(168,85,247,0.8)]'
                    : 'bg-purple-600/90 hover:bg-purple-500 text-white shadow-[0_0_10px_rgba(168,85,247,0.4)]'
                }`}
              >
                <Shield className="w-3.5 h-3.5" />
                <span>ADMIN</span>
              </button>
            )}

            {/* Owner Badge Pill (If Owner) */}
            {currentUser.role === 'owner' && (
              <button
                onClick={() => setActiveTab('owner')}
                className={`flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-black tracking-wide transition-all ${
                  activeTab === 'owner'
                    ? 'bg-amber-500 text-black shadow-[0_0_15px_rgba(245,158,11,0.8)] font-extrabold'
                    : 'bg-amber-600/90 hover:bg-amber-500 text-white shadow-[0_0_10px_rgba(245,158,11,0.4)]'
                }`}
              >
                <span>👑 OWNER</span>
              </button>
            )}

            {/* User Dropdown */}
            <div className="relative">
              <button
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                className="flex items-center gap-1.5 px-2.5 py-1 bg-[#170938] hover:bg-[#200d4d] border border-purple-900/40 rounded-xl text-xs font-bold text-white transition-all"
              >
                <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-[10px] font-black">
                  {userInitials}
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-purple-400" />
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 mt-2 w-48 bg-[#12072b] border border-purple-800/40 rounded-2xl shadow-2xl p-2 z-50 flex flex-col gap-1">
                  <div className="px-3 py-2 border-b border-purple-900/30">
                    <p className="text-xs font-bold text-white truncate">{currentUser.username}</p>
                    <div className="flex items-center justify-between gap-1 mt-0.5">
                      <p className="text-[10px] font-mono text-purple-400 uppercase">{currentUser.role}</p>
                      {currentUser.discord_account ? (
                        <span className="text-[9px] font-mono text-[#5865F2] bg-[#5865F2]/20 px-1.5 py-0.2 rounded font-bold border border-[#5865F2]/30">
                          @{currentUser.discord_account.username}
                        </span>
                      ) : (
                        <span className="text-[8px] font-mono text-purple-300/50">Discord Off</span>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setActiveTab('profile');
                      setUserMenuOpen(false);
                    }}
                    className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-purple-200 hover:bg-white/5 rounded-xl transition-all"
                  >
                    <User className="w-3.5 h-3.5" /> Profile & Stats
                  </button>
                  <button
                    onClick={() => {
                      setActiveTab('deposit');
                      setUserMenuOpen(false);
                    }}
                    className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-purple-200 hover:bg-white/5 rounded-xl transition-all"
                  >
                    <ArrowRightLeft className="w-3.5 h-3.5" /> Deposit / Withdraw
                  </button>
                  <button
                    onClick={() => {
                      onLogout();
                      setUserMenuOpen(false);
                    }}
                    className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-red-400 hover:bg-red-500/10 rounded-xl transition-all"
                  >
                    <LogOut className="w-3.5 h-3.5" /> Logout
                  </button>
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="flex items-center gap-2">
            <button
              onClick={() => onOpenAuth('login')}
              className="px-4 py-1.5 bg-[#0d0420] hover:bg-[#180938] border border-purple-800/50 text-white rounded-xl text-xs font-extrabold uppercase transition-all"
            >
              LOG IN
            </button>
            <button
              onClick={() => onOpenAuth('register')}
              className="px-4 py-1.5 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-black uppercase tracking-wider shadow-[0_0_15px_rgba(168,85,247,0.5)] transition-all"
            >
              REGISTER
            </button>
          </div>
        )}
      </div>
    </nav>
  );
};

