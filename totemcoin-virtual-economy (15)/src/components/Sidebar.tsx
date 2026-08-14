import React, { useState, useEffect } from 'react';
import { NavTab, UserProfile } from '../types';
import {
  Home,
  MessageSquare,
  Sparkles,
  Gamepad2,
  TrendingUp,
  Calendar,
  Trophy,
  Gift,
  Shield,
  Menu,
  X,
  History,
  User,
  ArrowUpRight,
  ArrowDownRight,
  Crown
} from 'lucide-react';
import { TotemLogo } from './TotemLogo';

interface SidebarProps {
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
  currentUser: UserProfile | null;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  currentUser
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [onlineCount, setOnlineCount] = useState(1429);

  // Handle dynamic fluctuation to online count for system aesthetic
  useEffect(() => {
    const interval = setInterval(() => {
      setOnlineCount(prev => {
        const delta = Math.floor(Math.random() * 9) - 4; // -4 to +4
        return Math.max(1350, Math.min(1480, prev + delta));
      });
    }, 8000);
    return () => clearInterval(interval);
  }, []);

  const menuGroups = [
    {
      title: 'ECONOMY',
      items: [
        { id: 'home' as NavTab, label: 'HOME', icon: <Home className="w-4 h-4" /> },
        { id: 'market' as NavTab, label: 'MARKET TRENDS', icon: <TrendingUp className="w-4 h-4" /> },
        { id: 'rewards' as NavTab, label: 'DAILY REWARDS', icon: <Gift className="w-4 h-4" /> },
        { id: 'deposit' as NavTab, label: 'DEPOSIT DONUT', icon: <ArrowUpRight className="w-4 h-4" /> },
        { id: 'withdraw' as NavTab, label: 'WITHDRAW COIN', icon: <ArrowDownRight className="w-4 h-4" /> },
      ]
    },
    {
      title: 'PLAY & ENGAGE',
      items: [
        { id: 'chat' as NavTab, label: 'GLOBAL CHAT', icon: <MessageSquare className="w-4 h-4" /> },
        { id: 'games' as NavTab, label: 'VIRTUAL CASINO', icon: <Gamepad2 className="w-4 h-4" /> },
        { id: 'community' as NavTab, label: 'COMMUNITY HUB', icon: <Sparkles className="w-4 h-4" /> },
        { id: 'events' as NavTab, label: 'EVENTS & RAIDS', icon: <Calendar className="w-4 h-4" /> },
        { id: 'leaderboard' as NavTab, label: 'LEADERBOARD', icon: <Trophy className="w-4 h-4" /> },
      ]
    }
  ];

  if (currentUser) {
    menuGroups.push({
      title: 'MY DASHBOARD',
      items: [
        { id: 'profile' as NavTab, label: 'MY PROFILE', icon: <User className="w-4 h-4" /> },
        { id: 'transactions' as NavTab, label: 'TRANSACTION LOGS', icon: <History className="w-4 h-4" /> },
      ]
    });
  }

  // Admin and Owner Categories
  const adminItems = [];
  if (currentUser && (currentUser.role === 'admin' || currentUser.role === 'owner' || currentUser.role === 'moderator')) {
    adminItems.push({ id: 'admin' as NavTab, label: 'ADMIN CONTROL', icon: <Shield className="w-4 h-4" /> });
  }
  if (currentUser && currentUser.role === 'owner') {
    adminItems.push({ id: 'owner' as NavTab, label: 'OWNER CONSOLE', icon: <Crown className="w-4 h-4" /> });
  }

  if (adminItems.length > 0) {
    menuGroups.push({
      title: 'SYSTEM ADMIN',
      items: adminItems
    });
  }

  const selectTab = (tab: NavTab) => {
    setActiveTab(tab);
    setMobileOpen(false);
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-[#0a0219]/95 border-r border-purple-900/30 overflow-y-auto select-none">
      {/* Brand Header Logo with our custom design */}
      <div className="p-5 flex items-center justify-between border-b border-purple-950/40 bg-[#0e0424]/50">
        <div
          onClick={() => selectTab('home')}
          className="flex items-center gap-3 cursor-pointer group"
        >
          <TotemLogo size={42} className="group-hover:scale-105 transition-transform duration-300" />
          <div className="flex flex-col">
            <span className="text-base font-black tracking-wider text-white leading-none font-sans group-hover:text-purple-300 transition-colors">
              TOTEM COIN
            </span>
            <span className="text-[9px] font-extrabold tracking-widest text-purple-400/80 uppercase leading-tight mt-1">
              DONUTSMP PORTAL
            </span>
          </div>
        </div>
        {/* Mobile Close Button */}
        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1 rounded-lg hover:bg-white/10 text-purple-400 hover:text-white"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation Groups Container */}
      <div className="flex-1 px-3 py-6 space-y-6">
        {menuGroups.map((group, idx) => (
          <div key={idx} className="space-y-1.5">
            <p className="text-[9px] font-black tracking-widest text-purple-400/50 uppercase pl-3">
              {group.title}
            </p>
            <div className="space-y-1">
              {group.items.map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => selectTab(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold tracking-wide transition-all relative group cursor-pointer ${
                      isActive
                        ? 'bg-purple-600/30 text-white font-extrabold border-l-2 border-purple-500 pl-4 shadow-[inset_0_0_10px_rgba(168,85,247,0.2)]'
                        : 'text-purple-300/70 hover:text-white hover:bg-purple-950/20 border-l-2 border-transparent'
                    }`}
                  >
                    <span className={`transition-transform duration-300 group-hover:scale-110 ${
                      isActive ? 'text-purple-400' : 'text-purple-500/60 group-hover:text-purple-400'
                    }`}>
                      {item.icon}
                    </span>
                    <span className="uppercase text-[11px] font-sans tracking-wide">{item.label}</span>
                    
                    {/* Glowing point for active item */}
                    {isActive && (
                      <span className="absolute right-3.5 w-1.5 h-1.5 rounded-full bg-purple-500 shadow-[0_0_8px_rgba(168,85,247,1)]" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Minecraft Status Tray */}
      <div className="p-4 border-t border-purple-950/30 bg-[#070114]/80 text-[10px] text-purple-400/60 font-mono flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_6px_rgba(16,185,129,0.8)]" />
          <span>DONUTSMP: {onlineCount.toLocaleString()} PLAYERS</span>
        </div>
        <span className="text-[8px] bg-purple-900/20 border border-purple-900/30 px-1.5 py-0.5 rounded font-bold">ONLINE</span>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile Top Header (Hamburguer trigger) */}
      <div className="lg:hidden h-14 bg-[#0a0219] border-b border-purple-900/30 flex items-center justify-between px-4 z-40 sticky top-0 shadow-md">
        <button
          onClick={() => setMobileOpen(true)}
          className="p-1.5 rounded-lg text-purple-300 hover:text-white hover:bg-white/5 transition-all"
        >
          <Menu className="w-5.5 h-5.5" />
        </button>
        
        <div className="flex items-center gap-2">
          <TotemLogo size={28} />
          <span className="text-xs font-black tracking-wider text-white">TOTEM COIN</span>
        </div>

        <div className="w-6 h-6" /> {/* Spacer */}
      </div>

      {/* Desktop Sidebar (Permanent Side Drawer) */}
      <aside className="hidden lg:block w-64 h-full shrink-0">
        <SidebarContent />
      </aside>

      {/* Mobile Side Drawer Overlay and Panel */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          {/* Backdrop */}
          <div
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
          />
          {/* Drawer content panel */}
          <div className="relative w-64 h-full flex flex-col z-50 animate-in slide-in-from-left duration-300">
            <SidebarContent />
          </div>
        </div>
      )}
    </>
  );
};
