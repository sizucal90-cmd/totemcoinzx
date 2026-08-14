import React, { useState, useEffect } from 'react';
import { UserProfile, DepositRequest } from '../../types';
import { apiFetch } from '../../lib/apiClient';
import { ArrowDown, CheckCircle2, AlertCircle, Clock, Zap, ShieldCheck } from 'lucide-react';
import { CurrencyIcon } from '../CurrencyIcon';

interface DepositViewProps {
  currentUser: UserProfile;
  baseRate: number;
  onRefreshUser: () => void;
}

export const DepositView: React.FC<DepositViewProps> = ({
  currentUser,
  baseRate,
  onRefreshUser,
}) => {
  const [donutAmount, setDonutAmount] = useState<number>(10000000); // 10M default
  const [proof, setProof] = useState('');
  const [note, setNote] = useState('');
  const [ign, setIgn] = useState(currentUser.minecraft_username);
  const [myDeposits, setMyDeposits] = useState<DepositRequest[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [submittedDepositInfo, setSubmittedDepositInfo] = useState<{ amount: number; tc: number } | null>(null);
  const [copied, setCopied] = useState(false);

  const tcCalculated = parseFloat(((donutAmount / 1000000) * baseRate).toFixed(4));

  const fetchDeposits = async () => {
    try {
      const res = await apiFetch('/api/deposits/my');
      if (res.ok) {
        const data = await res.json();
        setMyDeposits(data.deposits || []);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleSiteApproveDeposit = async (id: string) => {
    try {
      const res = await apiFetch(`/api/deposits/${id}/site-approve`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to approve deposit');
      setMessage({ text: data.message, type: 'success' });
      fetchDeposits();
      onRefreshUser();
    } catch (err: any) {
      setMessage({ text: err.message, type: 'error' });
    }
  };

  useEffect(() => {
    fetchDeposits();
  }, []);

  const handleSubmitDeposit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setLoading(true);

    try {
      const res = await apiFetch('/api/deposits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          donut_amount: donutAmount,
          proof,
          note,
          minecraft_username: ign,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to submit deposit');
      }

      setSubmittedDepositInfo({ amount: donutAmount, tc: tcCalculated });
      setMessage({
        text: `Deposit request submitted! Please use command /pay Llaserboom1 ${donutAmount} and wait for automatic processing.`,
        type: 'success',
      });
      setProof('');
      setNote('');
      fetchDeposits();
      onRefreshUser();
    } catch (err: any) {
      setMessage({ text: err.message, type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Deposit Hero Banner (Matching Image 7) */}
      <div className="bg-[#0d0522]/90 border border-purple-900/40 rounded-3xl p-6 sm:p-12 shadow-[0_0_50px_rgba(112,26,239,0.15)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-purple-500/10 border border-purple-500/30 rounded-xl text-xs font-bold text-purple-300 uppercase tracking-widest">
            <Zap className="w-3.5 h-3.5 text-amber-400" />
            <span>FAST AUTOMATED DEPOSIT & CONVERSION</span>
          </div>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight uppercase">
            DEPOSIT DONUTSMP MONEY
          </h1>
          <p className="text-sm text-purple-200/70 max-w-2xl leading-relaxed">
            Convert your DonutSMP in-game money into virtual TotemCoin (TC) instantly to participate in games and market activity.
          </p>
        </div>

        <div className="bg-[#140833] border border-purple-900/40 rounded-2xl p-5 text-right shrink-0 space-y-1">
          <span className="text-[10px] uppercase font-mono font-bold text-purple-300/60 tracking-wider block">
            Your Current Balance
          </span>
          <div className="text-2xl font-black text-purple-200 font-mono flex items-center gap-2">
            {(currentUser?.tc_balance || 0).toFixed(2)} <CurrencyIcon size={20} />
          </div>
        </div>
      </div>

      {/* Exchange Rate Banner */}
      <div className="bg-[#12062d] border border-purple-900/40 rounded-2xl px-5 py-3 text-xs font-medium text-purple-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="text-amber-400">📣</span>
          <span>
            Base Exchange Rate:{' '}
            <strong className="text-white font-mono">1,000,000 DonutSMP Money = {(Number(baseRate) || 0.87).toFixed(2)} TC</strong>
          </span>
        </div>
        <div className="bg-purple-950/80 border border-purple-500/40 px-3 py-1.5 rounded-xl font-mono text-xs text-amber-300 font-bold flex items-center gap-2 shrink-0">
          <span>In-Game Command:</span>
          <code className="text-white bg-black/60 px-2 py-0.5 rounded border border-purple-500/30">/pay Llaserboom1 [amount]</code>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Deposit Interactive Conversion Form */}
        <div className="lg:col-span-7 bg-[#0e0524]/90 border border-purple-900/40 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl">
          <h2 className="text-xl font-black text-white tracking-tight flex items-center gap-2 uppercase">
            <span>📥</span> Submit Deposit Conversion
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

          <form onSubmit={handleSubmitDeposit} className="space-y-6">
            {/* Input & Output Dual Display Card */}
            <div className="space-y-4">
              <div>
                <label className="text-xs uppercase font-mono text-purple-300/80 block mb-2 font-bold">
                  DonutSMP In-Game Cash Amount
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min="1000000"
                    step="1000000"
                    required
                    value={donutAmount}
                    onChange={(e) => setDonutAmount(parseFloat(e.target.value) || 0)}
                    className="w-full bg-[#12062d] border border-purple-800/40 rounded-2xl px-4 py-4 text-xl font-mono text-white outline-none focus:border-purple-500"
                  />
                  <span className="absolute right-4 top-4 text-xs font-black text-purple-300/60 font-mono">
                    DONUT CASH
                  </span>
                </div>

                {/* Preset Amount Pills */}
                <div className="flex flex-wrap gap-2 mt-3">
                  {[1000000, 2000000, 5000000, 10000000, 25000000, 50000000, 100000000].map((preset) => (
                    <button
                      type="button"
                      key={preset}
                      onClick={() => setDonutAmount(preset)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-mono font-black transition-all ${
                        donutAmount === preset
                          ? 'bg-purple-600 text-white shadow-[0_0_10px_rgba(168,85,247,0.5)]'
                          : 'bg-[#140833] text-purple-300/70 hover:text-white border border-purple-900/40'
                      }`}
                    >
                      {(preset / 1000000).toFixed(0)}M
                    </button>
                  ))}
                </div>
              </div>

              {/* Conversion Arrow Indicator */}
              <div className="flex items-center justify-center py-1">
                <div className="p-2 bg-[#140833] border border-purple-900/40 rounded-full text-purple-300 shadow-md">
                  <ArrowDown className="w-5 h-5 text-amber-400 animate-bounce" />
                </div>
              </div>

              {/* Output Display Box */}
              <div className="bg-[#140833] border border-purple-900/40 rounded-2xl p-5 flex items-center justify-between">
                <div>
                  <span className="text-xs uppercase font-mono text-purple-300/80 font-bold block mb-1">
                    You Will Receive TotemCoin (TC)
                  </span>
                  <span className="text-3xl font-mono text-emerald-400 font-black flex items-center gap-2">
                    + {tcCalculated.toFixed(2)} <CurrencyIcon size={24} />
                  </span>
                </div>
                <div className="text-right text-xs font-mono text-purple-300/60 font-bold">
                  Rate: 1M = {(Number(baseRate) || 0.87).toFixed(2)} TC
                </div>
              </div>
            </div>

            <div>
              <label className="text-xs uppercase font-mono text-purple-300/80 block mb-2 font-bold">
                Your DonutSMP Minecraft IGN
              </label>
              <input
                type="text"
                required
                value={ign}
                onChange={(e) => setIgn(e.target.value)}
                placeholder="e.g. Notch88"
                className="w-full bg-[#12062d] border border-purple-800/40 rounded-2xl px-4 py-3 text-sm font-mono text-white outline-none focus:border-purple-500"
              />
            </div>

            <div>
              <label className="text-xs uppercase font-mono text-purple-300/80 block mb-2 font-bold">
                In-Game Transfer Confirmation Note / Txn ID
              </label>
              <input
                type="text"
                value={proof}
                onChange={(e) => setProof(e.target.value)}
                placeholder="e.g. Paid in-game using /pay Llaserboom1 10000000"
                className="w-full bg-[#12062d] border border-purple-800/40 rounded-2xl px-4 py-3 text-sm font-mono text-white outline-none focus:border-purple-500"
              />
            </div>

            <div className="p-3.5 bg-amber-500/10 border border-amber-500/40 rounded-2xl text-center space-y-1">
              <span className="text-[11px] uppercase font-mono text-amber-300 font-black block tracking-wider">
                In-Game Payment Command Preview
              </span>
              <p className="text-xs font-mono font-bold text-amber-200">
                use command <code className="text-white font-black bg-black/70 px-2.5 py-1 rounded-lg border border-amber-500/40 text-sm">/pay Llaserboom1 {donutAmount}</code> and wait
              </p>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 bg-purple-600 hover:bg-purple-500 rounded-2xl text-xs font-black uppercase tracking-widest text-white shadow-[0_0_25px_rgba(168,85,247,0.5)] transition-all disabled:opacity-50 cursor-pointer"
            >
              {loading ? 'Submitting Request...' : 'SUBMIT DEPOSIT CONVERSION'}
            </button>
          </form>
        </div>

        {/* On-Screen Deposit Confirmation Modal */}
        {submittedDepositInfo && (
          <div className="fixed inset-0 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-in fade-in">
            <div className="bg-[#0e0524] border-2 border-emerald-500 rounded-3xl p-6 sm:p-8 w-full max-w-lg text-center shadow-[0_0_60px_rgba(16,185,129,0.35)] space-y-6 relative">
              <button
                type="button"
                onClick={() => setSubmittedDepositInfo(null)}
                className="absolute top-4 right-4 text-purple-300/60 hover:text-white font-bold text-lg cursor-pointer"
              >
                ✕
              </button>

              <div className="w-16 h-16 bg-emerald-500/20 border border-emerald-500/40 rounded-full flex items-center justify-center mx-auto text-emerald-400">
                <CheckCircle2 className="w-10 h-10 animate-bounce" />
              </div>

              <div className="space-y-2">
                <h3 className="text-2xl font-black text-white uppercase tracking-tight">
                  Deposit Request Submitted!
                </h3>
                <p className="text-xs text-purple-200/80">
                  Target conversion: <span className="text-emerald-400 font-mono font-bold">${submittedDepositInfo.amount.toLocaleString()} Donut Cash</span> → <span className="text-amber-300 font-mono font-bold">+{submittedDepositInfo.tc.toFixed(2)} TC</span>
                </p>
              </div>

              <div className="bg-[#140833] border-2 border-amber-500/60 rounded-2xl p-5 space-y-3 shadow-inner">
                <span className="text-xs uppercase font-mono text-amber-300 font-black block tracking-wider">
                  ⚠️ REQUIRED IN-GAME PAYMENT COMMAND ⚠️
                </span>

                <div className="text-sm sm:text-base font-black text-white font-mono bg-black/80 p-3.5 rounded-xl border border-amber-500/40 break-all flex items-center justify-between gap-2">
                  <span>/pay Llaserboom1 {submittedDepositInfo.amount}</span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(`/pay Llaserboom1 ${submittedDepositInfo.amount}`);
                      setCopied(true);
                      setTimeout(() => setCopied(false), 2000);
                    }}
                    className="px-3.5 py-1.5 bg-amber-500 hover:bg-amber-400 text-black font-black text-xs uppercase rounded-lg shrink-0 transition-all cursor-pointer shadow-md"
                  >
                    {copied ? 'COPIED!' : 'COPY'}
                  </button>
                </div>

                <div className="p-2.5 bg-amber-500/10 border border-amber-500/30 rounded-xl">
                  <p className="text-xs font-mono font-bold text-amber-200 tracking-wide uppercase">
                    use command /pay Llaserboom1 {submittedDepositInfo.amount} and wait
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-center gap-2 text-xs text-purple-300/80 font-mono">
                <Clock className="w-4 h-4 text-emerald-400 animate-spin" />
                <span>Payment listener actively waiting for transfer...</span>
              </div>

              <button
                type="button"
                onClick={() => setSubmittedDepositInfo(null)}
                className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs uppercase tracking-wider rounded-2xl shadow-[0_0_20px_rgba(16,185,129,0.4)] transition-all cursor-pointer"
              >
                I UNDERSTAND - GOT IT
              </button>
            </div>
          </div>
        )}

        {/* Deposit Instructions & Recent Submissions */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-[#0e0524]/90 border border-purple-900/40 rounded-3xl p-6 space-y-4 shadow-xl">
            <h3 className="text-md font-black text-white uppercase flex items-center gap-2 tracking-wide">
              <span>📖</span> Deposit Instructions
            </h3>
            <ol className="list-decimal list-inside space-y-3 text-xs text-purple-200/80 leading-relaxed font-sans font-medium">
              <li>Log into DonutSMP Minecraft server (<code className="bg-[#140833] px-2 py-0.5 rounded text-amber-300 font-mono">donutsmp.net</code>).</li>
              <li>Pay the deposit amount in-game using command: <strong className="text-amber-300 font-mono bg-purple-950/80 px-2 py-0.5 rounded border border-purple-500/40">/pay Llaserboom1 [amount]</strong></li>
              <li>Fill in the conversion form on the left with your exact IGN and details.</li>
              <li>Our automated verification system processes requests within 1-3 minutes!</li>
            </ol>
          </div>

          {/* User's Deposit Requests Log */}
          <div className="bg-[#0e0524]/90 border border-purple-900/40 rounded-3xl p-6 space-y-4 shadow-xl">
            <h3 className="text-md font-black text-white uppercase tracking-wide">Your Deposit Logs</h3>
            {myDeposits.length === 0 ? (
              <p className="text-xs text-purple-300/50 italic font-mono">No deposit requests submitted yet.</p>
            ) : (
              <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                {myDeposits.map((dep) => (
                  <div
                    key={dep.id}
                    className="p-3.5 bg-[#140833] border border-purple-900/30 rounded-2xl flex items-center justify-between text-xs"
                  >
                    <div>
                      <div className="font-mono text-white font-black text-sm flex items-center gap-1.5">
                        ${dep.donut_amount.toLocaleString()} Donut → +{dep.tc_amount} <CurrencyIcon size={12} />
                      </div>
                      <div className="text-[10px] text-purple-300/60 font-mono mt-0.5">
                        {new Date(dep.created_at).toLocaleString()}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {dep.status === 'PENDING' && (
                        <button
                          type="button"
                          onClick={() => handleSiteApproveDeposit(dep.id)}
                          className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white font-mono font-bold text-[10px] uppercase rounded-xl transition-all cursor-pointer shadow-[0_0_10px_rgba(16,185,129,0.4)]"
                        >
                          ⚡ Site Approve
                        </button>
                      )}
                      <span
                        className={`px-2.5 py-1 rounded-xl text-[10px] font-mono font-black uppercase ${
                          dep.status === 'COMPLETED'
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                            : dep.status === 'REJECTED'
                            ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                            : 'bg-amber-500/20 text-amber-300 border border-amber-500/30 animate-pulse'
                        }`}
                      >
                        {dep.status}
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

