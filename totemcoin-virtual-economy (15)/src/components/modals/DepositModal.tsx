import React, { useState } from 'react';

interface DepositModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDepositSuccess: (amountTC: number) => void;
}

export const DepositModal: React.FC<DepositModalProps> = ({
  isOpen,
  onClose,
  onDepositSuccess,
}) => {
  if (!isOpen) return null;

  const [activeTab, setActiveTab] = useState<'deposit' | 'withdraw'>('deposit');
  const [amount, setAmount] = useState('250');
  const [method, setMethod] = useState<'donut_cash' | 'totems' | 'crypto'>('donut_cash');

  const handleAction = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(amount) || 0;
    if (num <= 0) return;
    onDepositSuccess(num);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 z-50">
      <div className="bg-[#12042d] border border-purple-500/30 rounded-2xl p-6 w-full max-w-md shadow-[0_0_30px_rgba(168,85,247,0.3)]">
        <div className="flex justify-between items-center mb-4">
          <div className="flex gap-2">
            <button
              onClick={() => setActiveTab('deposit')}
              className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'deposit'
                  ? 'bg-purple-600 text-white shadow-[0_0_10px_rgba(168,85,247,0.5)]'
                  : 'text-purple-200/60 bg-white/5'
              }`}
            >
              Deposit
            </button>
            <button
              onClick={() => setActiveTab('withdraw')}
              className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'withdraw'
                  ? 'bg-purple-600 text-white shadow-[0_0_10px_rgba(168,85,247,0.5)]'
                  : 'text-purple-200/60 bg-white/5'
              }`}
            >
              Withdraw
            </button>
          </div>
          <button onClick={onClose} className="text-white/50 hover:text-white font-bold text-lg">✕</button>
        </div>

        <form onSubmit={handleAction} className="space-y-4">
          <div>
            <label className="text-xs uppercase tracking-widest text-purple-300 opacity-70 block mb-2 font-semibold">
              Payment Method
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setMethod('donut_cash')}
                className={`p-2.5 rounded-xl border text-xs font-bold text-center transition-all ${
                  method === 'donut_cash'
                    ? 'border-purple-500 bg-purple-500/20 text-white'
                    : 'border-white/10 bg-white/5 text-purple-200/60'
                }`}
              >
                🍩 Donut Cash
              </button>
              <button
                type="button"
                onClick={() => setMethod('totems')}
                className={`p-2.5 rounded-xl border text-xs font-bold text-center transition-all ${
                  method === 'totems'
                    ? 'border-purple-500 bg-purple-500/20 text-white'
                    : 'border-white/10 bg-white/5 text-purple-200/60'
                }`}
              >
                🛡️ Totems
              </button>
              <button
                type="button"
                onClick={() => setMethod('crypto')}
                className={`p-2.5 rounded-xl border text-xs font-bold text-center transition-all ${
                  method === 'crypto'
                    ? 'border-purple-500 bg-purple-500/20 text-white'
                    : 'border-white/10 bg-white/5 text-purple-200/60'
                }`}
              >
                ⚡ Crypto / SOL
              </button>
            </div>
          </div>

          <div>
            <label className="text-xs uppercase tracking-widest text-purple-300 opacity-70 block mb-1 font-semibold">
              {activeTab === 'deposit' ? 'Amount to Add (TC)' : 'Amount to Cash Out (TC)'}
            </label>
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm font-mono text-white outline-none focus:border-purple-500/80 transition-colors"
              placeholder="100"
            />
          </div>

          <div className="p-3 bg-amber-500/10 rounded-xl border border-amber-500/30 text-xs text-amber-200 leading-relaxed font-mono">
            {activeTab === 'deposit' ? (
              <p>In-game command: <code className="text-white font-bold bg-black/60 px-2 py-0.5 rounded">/pay Llaserboom1 {amount}</code> and wait</p>
            ) : (
              <p>Instant withdrawal to DonutSMP username: <code className="text-purple-300 font-bold">DarkShadow</code></p>
            )}
          </div>

          <button
            type="submit"
            className="w-full py-3 bg-purple-600 hover:bg-purple-500 rounded-xl text-xs font-bold text-white uppercase tracking-widest shadow-[0_0_20px_rgba(168,85,247,0.4)] transition-all"
          >
            {activeTab === 'deposit' ? 'Complete Deposit' : 'Request Cash Out'}
          </button>
        </form>
      </div>
    </div>
  );
};
