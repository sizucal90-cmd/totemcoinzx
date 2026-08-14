import React, { useState, useEffect } from 'react';
import { UserProfile, TransactionRecord } from '../../types';
import { apiFetch } from '../../lib/apiClient';
import { CurrencyIcon } from '../CurrencyIcon';

interface TransactionsViewProps {
  currentUser: UserProfile;
}

export const TransactionsView: React.FC<TransactionsViewProps> = ({ currentUser }) => {
  const [txns, setTxns] = useState<TransactionRecord[]>([]);
  const [filter, setFilter] = useState<string>('ALL');

  useEffect(() => {
    apiFetch('/api/user/transactions')
      .then((res) => res.json())
      .then((data) => setTxns(data.transactions || []))
      .catch((e) => console.error(e));
  }, []);

  const filtered = filter === 'ALL' ? txns : txns.filter((t) => t.type === filter);

  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-6 space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-[#12042d]/80 border border-purple-500/30 rounded-2xl p-6">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight">Account Financial Ledger</h1>
          <p className="text-xs text-purple-200/70 mt-1">
            Complete immutable transaction records for deposits, withdrawals, games, and adjustments.
          </p>
        </div>

        {/* Filter Bar */}
        <div className="flex flex-wrap gap-2 text-xs font-mono">
          {['ALL', 'DEPOSIT', 'WITHDRAWAL', 'GAME_WIN', 'GAME_LOSS', 'REDEEM', 'ADMIN_ADJUST'].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-xl border transition-all ${
                filter === f
                  ? 'bg-purple-600 border-purple-400 text-white font-bold'
                  : 'bg-white/5 border-white/10 text-purple-200/70 hover:text-white'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-[#12042d]/80 border border-purple-500/30 rounded-2xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-xs text-purple-300/50 italic">
            No transaction history recorded for this category.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-white/5 border-b border-purple-500/20 text-purple-300/80 uppercase font-mono tracking-wider">
                  <th className="p-4">Txn ID / Date</th>
                  <th className="p-4">Type</th>
                  <th className="p-4">Description</th>
                  <th className="p-4">Amount TC</th>
                  <th className="p-4">Balance After</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-purple-500/10 font-mono">
                {filtered.map((t) => (
                  <tr key={t.id} className="hover:bg-white/5 transition-colors">
                    <td className="p-4">
                      <div className="text-white font-bold">{t.id}</div>
                      <div className="text-[10px] text-purple-300/60">{new Date(t.created_at).toLocaleString()}</div>
                    </td>
                    <td className="p-4">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          t.type === 'DEPOSIT' || t.type === 'GAME_WIN' || t.type === 'REDEEM'
                            ? 'bg-green-500/20 text-green-300 border border-green-500/30'
                            : t.type === 'WITHDRAWAL' || t.type === 'GAME_LOSS'
                            ? 'bg-red-500/20 text-red-300 border border-red-500/30'
                            : 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                        }`}
                      >
                        {t.type}
                      </span>
                    </td>
                    <td className="p-4 text-purple-200/90 max-w-xs">{t.description}</td>
                    <td
                      className={`p-4 font-bold flex items-center gap-1 ${
                        (t.amount_tc || 0) >= 0 ? 'text-green-400' : 'text-red-400'
                      }`}
                    >
                      {(t.amount_tc || 0) >= 0 ? `+${(Number(t.amount_tc) || 0).toFixed(2)}` : (Number(t.amount_tc) || 0).toFixed(2)}
                      <CurrencyIcon size={12} />
                    </td>
                    <td className="p-4 text-purple-300 font-bold">
                      <div className="flex items-center gap-1">
                        {(Number(t.balance_after) || 0).toFixed(2)}
                        <CurrencyIcon size={12} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
