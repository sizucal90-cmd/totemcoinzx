import React, { useState } from 'react';
import { UserProfile } from '../../types';
import { apiFetch } from '../../lib/apiClient';

interface RedeemViewProps {
  currentUser: UserProfile;
  onRefreshUser: () => void;
}

export const RedeemView: React.FC<RedeemViewProps> = ({ currentUser, onRefreshUser }) => {
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ message: string; reward?: number; error?: string } | null>(null);

  const handleRedeem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;

    setLoading(true);
    setResult(null);

    try {
      const res = await apiFetch('/api/redeem', {
        method: 'POST',
        body: JSON.stringify({ code }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to redeem code');
      }

      setResult({ message: data.message || data.error, error: data.error });
      setCode('');
      onRefreshUser();
    } catch (err: any) {
      setResult({ message: err.message, error: err.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto p-4 sm:p-6 space-y-8">
      <div className="bg-gradient-to-r from-purple-900/80 to-indigo-950/80 border border-purple-500/40 rounded-2xl p-8 text-center space-y-4 shadow-[0_0_30px_rgba(168,85,247,0.3)]">
        <div className="w-16 h-16 bg-purple-600/30 border border-purple-400/40 rounded-2xl flex items-center justify-center text-3xl mx-auto shadow-[0_0_20px_rgba(168,85,247,0.4)]">
          🎟️
        </div>
        <h1 className="text-3xl font-extrabold text-white tracking-tight">Redeem Promo Code</h1>
        <p className="text-sm text-purple-200/70 max-w-md mx-auto">
          Enter official TotemCoin gift codes, DonutSMP event vouchers, or promotional codes to receive instant TC balance credits!
        </p>

        {result && (
          <div
            className={`p-4 rounded-xl text-xs font-semibold border max-w-md mx-auto ${
              result.error
                ? 'bg-red-500/20 border-red-500/40 text-red-200'
                : 'bg-green-500/20 border-green-500/40 text-green-200'
            }`}
          >
            {result.error ? '⚠️ ' : '🎉 '} {result.message}
          </div>
        )}

        <form onSubmit={handleRedeem} className="max-w-md mx-auto space-y-4 pt-2">
          <div>
            <input
              type="text"
              required
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="e.g. TOTEM-WELCOME-100"
              className="w-full bg-white/5 border border-white/20 rounded-xl px-5 py-3.5 text-center font-mono text-lg tracking-widest uppercase text-white outline-none focus:border-purple-500 transition-colors"
            />
          </div>

          <button
            type="submit"
            disabled={loading || !code.trim()}
            className="w-full py-4 bg-purple-600 hover:bg-purple-500 rounded-xl text-xs font-bold uppercase tracking-widest text-white shadow-[0_0_20px_rgba(168,85,247,0.5)] transition-all disabled:opacity-50"
          >
            {loading ? 'Redeeming Code...' : 'REDEEM CODE NOW'}
          </button>
        </form>

        <div className="pt-4 text-xs font-mono text-purple-300/60">
          Try initial welcome code: <strong className="text-purple-200">TOTEM-WELCOME-100</strong>
        </div>
      </div>
    </div>
  );
};
