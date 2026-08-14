import React, { useState, useEffect } from 'react';
import { UserProfile, WithdrawalRequest } from '../../types';
import { apiFetch } from '../../lib/apiClient';
import { ArrowDown, CheckCircle2, AlertCircle, Clock, Zap, ShieldCheck } from 'lucide-react';
import { CurrencyIcon } from '../CurrencyIcon';

interface WithdrawViewProps {
  currentUser: UserProfile;
  baseRate: number;
  onRefreshUser: () => void;
}

export const WithdrawView: React.FC<WithdrawViewProps> = ({
  currentUser,
  baseRate,
  onRefreshUser,
}) => {
  const [tcAmount, setTcAmount] = useState<number>(5.0);
  const [donutUsername, setDonutUsername] = useState(currentUser.minecraft_username);
  const [note, setNote] = useState('');
  const [myWithdrawals, setMyWithdrawals] = useState<WithdrawalRequest[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const donutCalculated = Math.round((tcAmount / baseRate) * 1000000);

  const fetchWithdrawals = async () => {
    try {
      const res = await apiFetch('/api/withdrawals/my');
      if (res.ok) {
        const data = await res.json();
        setMyWithdrawals(data.withdrawals || []);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleSiteApproveWithdrawal = async (id: string) => {
    try {
      const res = await apiFetch(`/api/withdrawals/${id}/site-approve`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to approve withdrawal');
      setMessage({ text: data.message, type: 'success' });
      fetchWithdrawals();
      onRefreshUser();
    } catch (err: any) {
      setMessage({ text: err.message, type: 'error' });
    }
  };

  useEffect(() => {
    fetchWithdrawals();
  }, []);

  const handleSubmitWithdrawal = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);

    if (tcAmount > currentUser.tc_balance) {
      setMessage({ text: 'Insufficient TC balance for withdrawal', type: 'error' });
      return;
    }

    setLoading(true);

    try {
      const res = await apiFetch('/api/withdrawals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tc_amount: tcAmount,
          donut_username: donutUsername,
          note,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to submit withdrawal request');
      }

      setMessage({ text: data.message, type: 'success' });
      setNote('');
      fetchWithdrawals();
      onRefreshUser();
    } catch (err: any) {
      setMessage({ text: err.message, type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Withdraw Hero Banner (Matching Image 8) */}
      <div className="bg-[#0d0522]/90 border border-purple-900/40 rounded-3xl p-6 sm:p-12 shadow-[0_0_50px_rgba(112,26,239,0.15)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-purple-500/10 border border-purple-500/30 rounded-xl text-xs font-bold text-purple-300 uppercase tracking-widest">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>INSTANT IN-GAME DONUTSMP PAYOUTS</span>
          </div>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight uppercase">
            WITHDRAW TOTEMCOIN (TC)
          </h1>
          <p className="text-sm text-purple-200/70 max-w-2xl leading-relaxed">
            Convert your virtual TotemCoin balance back into DonutSMP in-game money paid directly to your Minecraft username.
          </p>
        </div>

        <div className="bg-[#140833] border border-purple-900/40 rounded-2xl p-5 text-right shrink-0 space-y-1">
          <span className="text-[10px] uppercase font-mono font-bold text-purple-300/60 tracking-wider block">
            Available TC Balance
          </span>
          <div className="text-2xl font-black text-purple-200 font-mono flex items-center gap-2">
            {(currentUser?.tc_balance || 0).toFixed(2)} <CurrencyIcon size={20} />
          </div>
        </div>
      </div>

      {/* Exchange Rate Banner */}
      <div className="bg-[#12062d] border border-purple-900/40 rounded-2xl px-5 py-3 text-xs font-medium text-purple-200 flex items-center gap-3">
        <span className="text-amber-400">📣</span>
        <span>
          Payout Rate:{' '}
          <strong className="text-white font-mono">1,000,000 DonutSMP Money = {(Number(baseRate) || 0.87).toFixed(2)} TC</strong>.
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Withdrawal Interactive Form */}
        <div className="lg:col-span-7 bg-[#0e0524]/90 border border-purple-900/40 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl">
          <h2 className="text-xl font-black text-white tracking-tight flex items-center gap-2 uppercase">
            <span>📤</span> Request In-Game Payout
          </h2>

          {message && (
            <div
              className={`p-4 rounded-2xl text-xs font-bold border ${
                message.type === 'success'
                  ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300'
                  : 'bg-rose-500/10 border-rose-500/40 text-rose-300'
              }`}
            >
              {message.type === 'success' ? '✅ ' : '⚠️ '} {message.text}
            </div>
          )}

          <form onSubmit={handleSubmitWithdrawal} className="space-y-6">
            <div className="space-y-4">
              <div>
                <label className="text-xs uppercase font-mono text-purple-300/80 block mb-2 font-bold">
                  TotemCoin (TC) Amount to Withdraw
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min="0.1"
                    step="0.1"
                    max={currentUser.tc_balance}
                    required
                    value={tcAmount}
                    onChange={(e) => setTcAmount(parseFloat(e.target.value) || 0)}
                    className="w-full bg-[#12062d] border border-purple-800/40 rounded-2xl px-4 py-4 text-xl font-mono text-white outline-none focus:border-purple-500"
                  />
                  <span className="absolute right-4 top-4 text-xs font-black text-purple-300/60 font-mono">
                    TC
                  </span>
                </div>

                {/* Preset Amount Pills */}
                <div className="flex flex-wrap gap-2 mt-3">
                  {[1, 5, 10, 25, 50, currentUser.tc_balance].map((preset, idx) => (
                    <button
                      type="button"
                      key={idx}
                      onClick={() => setTcAmount(parseFloat(preset.toFixed(2)))}
                      className={`px-3 py-1.5 rounded-xl text-xs font-mono font-black transition-all ${
                        tcAmount === preset
                          ? 'bg-purple-600 text-white shadow-[0_0_10px_rgba(168,85,247,0.5)]'
                          : 'bg-[#140833] text-purple-300/70 hover:text-white border border-purple-900/40'
                      }`}
                    >
                      {idx === 5 ? 'MAX' : (
                        <span className="flex items-center gap-1">
                          {preset} <CurrencyIcon size={10} />
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              {/* Arrow Indicator */}
              <div className="flex items-center justify-center py-1">
                <div className="p-2 bg-[#140833] border border-purple-900/40 rounded-full text-purple-300 shadow-md">
                  <ArrowDown className="w-5 h-5 text-emerald-400 animate-bounce" />
                </div>
              </div>

              {/* Calculated Donut Cash Output */}
              <div className="bg-[#140833] border border-purple-900/40 rounded-2xl p-5 flex items-center justify-between">
                <div>
                  <span className="text-xs uppercase font-mono text-purple-300/80 font-bold block mb-1">
                    You Receive In-Game (Donut Cash)
                  </span>
                  <span className="text-3xl font-mono text-amber-400 font-black">
                    ${donutCalculated.toLocaleString()} Donut
                  </span>
                </div>
                <div className="text-right text-xs font-mono text-purple-300/60 font-bold">
                  Rate: 1M = {(Number(baseRate) || 0.87).toFixed(2)} TC
                </div>
              </div>
            </div>

            <div>
              <label className="text-xs uppercase font-mono text-purple-300/80 block mb-2 font-bold">
                Recipient DonutSMP Minecraft IGN
              </label>
              <input
                type="text"
                required
                value={donutUsername}
                onChange={(e) => setDonutUsername(e.target.value)}
                placeholder="Minecraft Username to receive pay in-game"
                className="w-full bg-[#12062d] border border-purple-800/40 rounded-2xl px-4 py-3 text-sm font-mono text-white outline-none focus:border-purple-500"
              />
            </div>

            <div>
              <label className="text-xs uppercase font-mono text-purple-300/80 block mb-2 font-bold">
                Note to Staff / Location Note (Optional)
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g. Please pay when online at Spawn"
                className="w-full bg-[#12062d] border border-purple-800/40 rounded-2xl px-4 py-3 text-sm font-mono text-white outline-none focus:border-purple-500"
              />
            </div>

            <button
              type="submit"
              disabled={loading || currentUser.tc_balance < tcAmount}
              className="w-full py-4 bg-purple-600 hover:bg-purple-500 rounded-2xl text-xs font-black uppercase tracking-widest text-white shadow-[0_0_25px_rgba(168,85,247,0.5)] transition-all disabled:opacity-50"
            >
              {loading ? 'Processing Request...' : 'CONFIRM WITHDRAWAL REQUEST'}
            </button>
          </form>
        </div>

        {/* Instructions & Withdrawal Logs */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-[#0e0524]/90 border border-purple-900/40 rounded-3xl p-6 space-y-4 shadow-xl">
            <h3 className="text-md font-black text-white uppercase tracking-wide flex items-center gap-2">
              <span>🛡️</span> Payout Security
            </h3>
            <p className="text-xs text-purple-200/80 leading-relaxed font-sans font-medium">
              Upon submitting a withdrawal request, the TC amount is held in escrow. Staff will issue{' '}
              <strong className="text-white font-mono">/pay {donutUsername} [amount]</strong> in DonutSMP and complete your request.
            </p>
          </div>

          <div className="bg-[#0e0524]/90 border border-purple-900/40 rounded-3xl p-6 space-y-4 shadow-xl">
            <h3 className="text-md font-black text-white uppercase tracking-wide">Your Withdrawal Logs</h3>
            {myWithdrawals.length === 0 ? (
              <p className="text-xs text-purple-300/50 italic font-mono">No withdrawal requests submitted yet.</p>
            ) : (
              <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                {myWithdrawals.map((wd) => (
                  <div
                    key={wd.id}
                    className="p-3.5 bg-[#140833] border border-purple-900/30 rounded-2xl flex items-center justify-between text-xs"
                  >
                    <div>
                      <div className="font-mono text-white font-black text-sm flex items-center gap-1.5">
                        -{wd.tc_amount} <CurrencyIcon size={12} /> → ${wd.donut_amount.toLocaleString()} Donut
                      </div>
                      <div className="text-[10px] text-purple-300/60 font-mono mt-0.5">
                        {new Date(wd.created_at).toLocaleString()}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {wd.status === 'PENDING' && (
                        <button
                          type="button"
                          onClick={() => handleSiteApproveWithdrawal(wd.id)}
                          className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white font-mono font-bold text-[10px] uppercase rounded-xl transition-all cursor-pointer shadow-[0_0_10px_rgba(16,185,129,0.4)]"
                        >
                          ⚡ Site Approve
                        </button>
                      )}
                      <span
                        className={`px-2.5 py-1 rounded-xl text-[10px] font-mono font-black uppercase ${
                          wd.status === 'COMPLETED'
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                            : wd.status === 'REJECTED'
                            ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                            : 'bg-amber-500/20 text-amber-300 border border-amber-500/30 animate-pulse'
                        }`}
                      >
                        {wd.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

