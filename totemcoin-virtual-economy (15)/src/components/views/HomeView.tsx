import React from 'react';
import { UserProfile, NavTab } from '../../types';
import { Sparkles, Gamepad2, ArrowRight, Users, Coins, Trophy } from 'lucide-react';
import { CurrencyIcon } from '../CurrencyIcon';

interface HomeViewProps {
  currentUser: UserProfile | null;
  baseRate: number;
  setActiveTab: (tab: NavTab) => void;
  onOpenAuth: (mode: 'login' | 'register') => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  currentUser,
  baseRate,
  setActiveTab,
  onOpenAuth,
}) => {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Hero Container (Matching Image 1) */}
      <div className="relative bg-[#0d0522]/90 border border-purple-900/40 rounded-3xl p-6 sm:p-12 shadow-[0_0_50px_rgba(112,26,239,0.15)] overflow-hidden flex flex-col lg:flex-row items-center justify-between gap-8">
        
        {/* Left Column Text & Action Buttons */}
        <div className="space-y-6 max-w-2xl z-10">
          {/* Capsule Badge */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-purple-950/80 border border-purple-500/30 rounded-full">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span className="text-[11px] font-black tracking-widest text-purple-300 uppercase">
              WELCOME TO THE TOTEM ERA
            </span>
          </div>

          {/* Big Typography */}
          <div className="space-y-1 font-sans">
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-white tracking-tight uppercase leading-[0.95]">
              YOUR DONUTSMP
            </h1>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-white tracking-tight uppercase leading-[0.95]">
              WEALTH.
            </h1>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight uppercase leading-[0.95] bg-gradient-to-r from-purple-400 via-indigo-300 to-cyan-300 bg-clip-text text-transparent drop-shadow-[0_0_25px_rgba(168,85,247,0.8)]">
              YOUR TOTEMCOIN.
            </h1>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-white tracking-tight uppercase leading-[0.95]">
              YOUR GAME.
            </h1>
          </div>

          {/* Subtitle */}
          <p className="text-sm sm:text-base text-purple-200/70 leading-relaxed max-w-xl font-normal">
            Convert your DonutSMP money into TotemCoin and enter the ultimate TotemCoin gaming ecosystem. Play 24 custom arcade games, participate in reference markets, and claim daily rewards.
          </p>

          {/* Action Buttons */}
          <div className="flex flex-wrap gap-4 pt-2">
            <button
              onClick={() => {
                if (!currentUser) onOpenAuth('register');
                else setActiveTab('games');
              }}
              className="px-6 py-3.5 bg-purple-600 hover:bg-purple-500 text-white font-black text-xs uppercase tracking-wider rounded-2xl shadow-[0_0_25px_rgba(168,85,247,0.6)] flex items-center gap-2 transition-all group"
            >
              <span>GET STARTED</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </button>

            <button
              onClick={() => setActiveTab('games')}
              className="px-6 py-3.5 bg-[#140833] hover:bg-[#1f0d4a] text-white font-black text-xs uppercase tracking-wider rounded-2xl border border-purple-800/50 flex items-center gap-2 transition-all"
            >
              <Gamepad2 className="w-4 h-4 text-purple-400" />
              <span>ENTER ARCADE</span>
            </button>
          </div>
        </div>

        {/* Right Column Orbital Coin Badge Graphic (Matching Image 2) */}
        <div className="relative shrink-0 flex items-center justify-center p-8 z-10">
          {/* Grid Container */}
          <div 
            className="w-64 h-64 sm:w-72 sm:h-72 rounded-full border border-purple-500/20 bg-purple-950/5 shadow-[0_0_50px_rgba(168,85,247,0.15)] flex flex-col items-center justify-center relative overflow-hidden"
            style={{
              backgroundImage: 'radial-gradient(circle, rgba(168,85,247,0.15) 1.5px, transparent 1.5px)',
              backgroundSize: '24px 24px'
            }}
          >
            {/* Outer Logo Container (Purple to Blue Gradient Card) */}
            <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-[24px] bg-gradient-to-br from-purple-600 via-indigo-600 to-blue-700 p-0.5 flex items-center justify-center shadow-[0_0_35px_rgba(168,85,247,0.5)] border border-purple-400/40 relative group hover:scale-105 transition-transform duration-500">
              {/* Inner Dark Square */}
              <div className="w-full h-full bg-[#1b0841]/90 rounded-[22px] flex items-center justify-center border border-purple-500/20">
                {/* Large Overlapping Gold Coins */}
                <CurrencyIcon size={48} className="drop-shadow-[0_0_15px_rgba(245,158,11,0.5)] animate-pulse" />
              </div>
            </div>

            {/* Bottom Exchange Rate Capsule Pill */}
            <div className="mt-6 px-5 py-2.5 bg-purple-950/90 border border-purple-500/40 rounded-full shadow-[0_0_20px_rgba(168,85,247,0.3)] z-10">
              <span className="text-xs font-black text-white font-mono flex items-center gap-1.5 tracking-wide">
                1M Donut = {(Number(baseRate) || 2.43).toFixed(2)} <CurrencyIcon size={14} />
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 4 Platform Metrics Grid (Matching Image 1) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            title: 'TOTAL PLAYERS',
            value: '1,420+',
            icon: <Users className="w-5 h-5 text-purple-400" />,
          },
          {
            title: 'TOTAL TC CIRCULATION',
            value: '45,800 TC',
            icon: <Coins className="w-5 h-5 text-amber-400" />,
          },
          {
            title: 'TOTAL GAMES PLAYED',
            value: '89,250+',
            icon: <Gamepad2 className="w-5 h-5 text-cyan-400" />,
          },
          {
            title: 'TOTAL PAYOUTS',
            value: '32,100 TC',
            icon: <Trophy className="w-5 h-5 text-indigo-400" />,
          },
        ].map((stat) => (
          <div
            key={stat.title}
            className="bg-[#0e0524]/90 border border-purple-900/40 rounded-2xl p-5 flex items-center justify-between shadow-lg"
          >
            <div className="space-y-1">
              <span className="text-[10px] font-black tracking-widest text-purple-300/60 uppercase">
                {stat.title}
              </span>
              <div className="text-xl sm:text-2xl font-black text-white tracking-tight flex items-center gap-2">
                {stat.value.includes(' TC') ? (
                  <>
                    {stat.value.replace(' TC', '')} <CurrencyIcon size={18} />
                  </>
                ) : (
                  stat.value
                )}
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-purple-950/60 border border-purple-800/30 flex items-center justify-center">
              {stat.icon}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

