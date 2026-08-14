import React, { useState } from 'react';

interface TradeModalProps {
  isOpen: boolean;
  type: 'buy' | 'sell';
  onClose: () => void;
  userBalanceTC: number;
  onExecuteTrade: (amountTC: number, type: 'buy' | 'sell') => void;
}

export const TradeModal: React.FC<TradeModalProps> = ({
  isOpen,
  type,
  onClose,
  userBalanceTC,
  onExecuteTrade,
}) => {
  if (!isOpen) return null;

  const [amountTC, setAmountTC] = useState<string>('100');
  const tcRate = 0.2642; // Donut Cash per TC or USD equivalent
  const numTC = parseFloat(amountTC) || 0;
  const donutCashCost = (numTC * tcRate).toFixed(2);
  const usdCost = (numTC * 0.26).toFixed(2);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (numTC <= 0) return;
    if (type === 'sell' && numTC > userBalanceTC) {
      alert('Insufficient TC Balance!');
      return;
    }
    onExecuteTrade(numTC, type);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 z-50">
      <div className="bg-[#12042d] border border-purple-500/30 rounded-2xl p-6 w-full max-w-md shadow-[0_0_30px_rgba(168,85,247,0.3)]">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <span className={`w-3 h-3 rounded-full ${type === 'buy' ? 'bg-purple-500 shadow-[0_0_10px_#a855f7]' : 'bg-pink-500 shadow-[0_0_10px_#ec4899]'}`}></span>
            {type === 'buy' ? 'Buy TotemCoin (TC)' : 'Sell TotemCoin (TC)'}
          </h2>
          <button onClick={onClose} className="text-white/50 hover:text-white font-bold text-lg">✕</button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs uppercase tracking-widest text-purple-300 opacity-70 block mb-1 font-semibold">
              Amount (TC)
            </label>
            <div className="relative">
              <input
                type="number"
                value={amountTC}
                onChange={(e) => setAmountTC(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm font-mono text-white outline-none focus:border-purple-500/80 transition-colors"
                placeholder="100"
                min="1"
              />
              <span className="absolute right-3 top-3 text-xs font-mono font-bold text-purple-300">
                TC
              </span>
            </div>
            <div className="flex gap-2 mt-2">
              {[25, 50, 100, 500].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setAmountTC(preset.toString())}
                  className="px-2.5 py-1 bg-white/5 hover:bg-white/10 rounded text-[10px] font-mono text-purple-200 border border-white/5"
                >
                  +{preset}
                </button>
              ))}
            </div>
          </div>

          <div className="p-3 bg-white/5 rounded-xl border border-white/10 space-y-2 text-xs font-mono">
            <div className="flex justify-between text-purple-200">
              <span className="opacity-60">Conversion Rate:</span>
              <span className="text-white font-bold">1 TC = {tcRate} DONUT</span>
            </div>
            <div className="flex justify-between text-purple-200">
              <span className="opacity-60">Donut Cash Value:</span>
              <span className="text-purple-300 font-bold">{donutCashCost}M Donut Cash</span>
            </div>
            <div className="flex justify-between text-purple-200">
              <span className="opacity-60">USD Equivalent:</span>
              <span className="text-green-400 font-bold">${usdCost} USD</span>
            </div>
          </div>

          <button
            type="submit"
            className={`w-full py-3 rounded-xl text-xs font-bold text-white uppercase tracking-widest shadow-lg transition-all ${
              type === 'buy'
                ? 'bg-purple-600 hover:bg-purple-500 shadow-[0_0_20px_rgba(168,85,247,0.4)]'
                : 'bg-pink-600 hover:bg-pink-500 shadow-[0_0_20px_rgba(236,72,153,0.4)]'
            }`}
          >
            Confirm {type === 'buy' ? 'Purchase' : 'Sale'}
          </button>
        </form>
      </div>
    </div>
  );
};
