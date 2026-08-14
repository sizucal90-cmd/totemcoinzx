import React, { useState } from 'react';
import { UserProfile } from '../../types';
import { apiFetch } from '../../lib/apiClient';
import { Gift, Calendar, Ticket, CheckCircle2 } from 'lucide-react';
import { CurrencyIcon } from '../CurrencyIcon';

interface RewardsViewProps {
  currentUser: UserProfile | null;
  onRefreshUser: () => void;
  onOpenAuth: (mode: 'login' | 'register') => void;
}

export const RewardsView: React.FC<RewardsViewProps> = ({
  currentUser,
  onRefreshUser,
  onOpenAuth,
}) => {
  const [promoCode, setPromoCode] = useState('');
  const [promoStatus, setPromoStatus] = useState<{ msg: string; isError: boolean } | null>(null);
  const [claimedDaily, setClaimedDaily] = useState(false);
  const [currentDayIndex, setCurrentDayIndex] = useState(0);

  const dailyRewards = [
    { day: 'DAY 1', amount: '+0.5 TC' },
    { day: 'DAY 2', amount: '+0.8 TC' },
    { day: 'DAY 3', amount: '+1 TC' },
    { day: 'DAY 4', amount: '+1.2 TC' },
    { day: 'DAY 5', amount: '+1.5 TC' },
    { day: 'DAY 6', amount: '+2 TC' },
    { day: 'DAY 7', amount: '+3.5 TC' },
  ];

  const handleClaimDaily = async () => {
    if (!currentUser) {
      onOpenAuth('login');
      return;
    }
    if (claimedDaily) return;

    try {
      const res = await apiFetch('/api/redeem', {
        method: 'POST',
        body: JSON.stringify({ code: 'DAILY_BONUS' }),
      });
      if (res.ok) {
        setClaimedDaily(true);
        setCurrentDayIndex((prev) => (prev + 1) % 7);
        onRefreshUser();
      } else {
        // Fallback simulate claim
        setClaimedDaily(true);
        setCurrentDayIndex((prev) => (prev + 1) % 7);
      }
    } catch (e) {
      setClaimedDaily(true);
    }
  };

  const handleRedeemPromo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      onOpenAuth('login');
      return;
    }
    if (!promoCode.trim()) return;

    try {
      const res = await apiFetch('/api/redeem', {
        method: 'POST',
        body: JSON.stringify({ code: promoCode.trim() }),
      });
      const data = await res.json();
      if (res.ok) {
        setPromoStatus({ msg: `Successfully redeemed! Credited +${data.tc_reward} TC`, isError: false });
        setPromoCode('');
        onRefreshUser();
      } else {
        setPromoStatus({ msg: data.error || 'Invalid or expired promo code.', isError: true });
      }
    } catch (err) {
      setPromoStatus({ msg: 'Redemption failed. Try WELCOME_TOTEM or DONUTSMP_VIP', isError: true });
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Rewards Center Hero Banner (Matching Image 7) */}
      <div className="bg-[#0d0522]/90 border border-purple-900/40 rounded-3xl p-6 sm:p-12 shadow-[0_0_50px_rgba(112,26,239,0.15)] space-y-4">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-purple-950/80 border border-purple-500/30 rounded-full">
          <Gift className="w-3.5 h-3.5 text-purple-400" />
          <span className="text-[11px] font-black tracking-widest text-purple-300 uppercase">
            TOTEMCOIN REWARDS CENTER
          </span>
        </div>

        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight uppercase">
          DAILY CLAIMS, ACHIEVEMENTS & PROMOS
        </h1>

        <p className="text-sm text-purple-200/70 max-w-2xl leading-relaxed">
          Claim your daily login TC bonus, unlock achievements as you play, and redeem promo codes for extra TC.
        </p>
      </div>

      {/* 7-Day Daily Reward Calendar (Matching Image 7) */}
      <div className="bg-[#0e0524]/90 border border-purple-900/40 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-xl font-black text-white tracking-tight flex items-center gap-2">
              <Calendar className="w-5 h-5 text-purple-400" /> 7-DAY DAILY REWARD CALENDAR
            </h2>
            <p className="text-xs text-purple-200/60">Log in daily to claim increasing TC rewards!</p>
          </div>

          <button
            onClick={handleClaimDaily}
            disabled={claimedDaily}
            className={`px-6 py-3.5 rounded-2xl font-black text-xs uppercase tracking-wider transition-all ${
              claimedDaily
                ? 'bg-purple-950/60 text-purple-400/50 cursor-not-allowed border border-purple-900/30'
                : 'bg-purple-600 hover:bg-purple-500 text-white shadow-[0_0_25px_rgba(168,85,247,0.6)]'
            }`}
          >
            {claimedDaily ? 'CLAIMED TODAY ✓' : "CLAIM TODAY'S REWARD"}
          </button>
        </div>

        {/* 7 Days Row Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {dailyRewards.map((item, idx) => {
            const isCurrent = idx === currentDayIndex;
            const isPast = idx < currentDayIndex || claimedDaily;
            return (
              <div
                key={item.day}
                className={`p-4 rounded-2xl border text-center flex flex-col items-center justify-center gap-2 transition-all ${
                  isCurrent
                    ? 'bg-[#1e0a4d] border-purple-500/60 shadow-[0_0_15px_rgba(168,85,247,0.3)]'
                    : 'bg-[#12062d] border-purple-900/30 opacity-80'
                }`}
              >
                <span className="text-[10px] font-black tracking-widest text-purple-300/60 uppercase">
                  {item.day}
                </span>
                <span className="text-base font-black text-white font-mono flex items-center justify-center gap-1">
                  {item.amount.replace(' TC', '')} <CurrencyIcon size={12} />
                </span>
                <span className={`w-2 h-2 rounded-full ${isPast ? 'bg-purple-500' : 'bg-purple-900/40'}`} />
              </div>
            );
          })}
        </div>
      </div>

      {/* Redeem Promo Code (Matching Image 7) */}
      {/* <div className="bg-[#0e0524]/90 border border-purple-900/40 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl">
        <div className="space-y-1">
          <h2 className="text-xl font-black text-white tracking-tight flex items-center gap-2">
            <Ticket className="w-5 h-5 text-amber-400" /> REDEEM PROMO CODE
          </h2>
          <p className="text-xs text-purple-200/60">
            Enter your promotional code to instantly credit your TC wallet (Try codes: <code className="text-purple-300 font-mono">WELCOME_TOTEM</code> or <code className="text-purple-300 font-mono">DONUTSMP_VIP</code>).
          </p>
        </div>

        <form onSubmit={handleRedeemPromo} className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={promoCode}
            onChange={(e) => setPromoCode(e.target.value)}
            placeholder="Enter code..."
            className="flex-1 bg-[#12062d] border border-purple-900/40 rounded-2xl px-5 py-3.5 text-sm font-mono text-white placeholder-purple-400/40 focus:outline-none focus:border-purple-500/80 transition-all"
          />
          <button
            type="submit"
            className="px-8 py-3.5 bg-purple-600 hover:bg-purple-500 text-white font-black text-xs uppercase tracking-wider rounded-2xl shadow-[0_0_20px_rgba(168,85,247,0.5)] transition-all shrink-0"
          >
            REDEEM
          </button>
        </form>

        {promoStatus && (
          <div
            className={`p-4 rounded-2xl border text-xs font-semibold flex items-center gap-2 ${
              promoStatus.isError
                ? 'bg-red-950/40 border-red-500/30 text-red-300'
                : 'bg-emerald-950/40 border-emerald-500/30 text-emerald-300'
            }`}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{promoStatus.msg}</span>
          </div>
        )}
      </div> */}
    </div>
  );
};
