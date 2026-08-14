import React, { useState } from 'react';

interface ConvertViewProps {
  userBalanceTC: number;
  onUpdateBalance: (newBalance: number) => void;
}

export const ConvertView: React.FC<ConvertViewProps> = ({
  userBalanceTC,
  onUpdateBalance,
}) => {
  const [fromCurrency, setFromCurrency] = useState<'TC' | 'DONUT_CASH' | 'ENCHAN_TOTEM'>('TC');
  const [toCurrency, setToCurrency] = useState<'DONUT_CASH' | 'TC' | 'ENCHAN_TOTEM'>('DONUT_CASH');
  const [fromAmount, setFromAmount] = useState<string>('100');
  const [convertedLog, setConvertedLog] = useState<{ id: string; desc: string; time: string }[]>([
    { id: '1', desc: 'Converted 50 TC -> 189.25M Donut Cash', time: '10m ago' },
    { id: '2', desc: 'Converted 2 Enchanted Totems -> 90 TC', time: '1h ago' },
  ]);

  const numFrom = parseFloat(fromAmount) || 0;

  // Rate Matrix
  // 1 TC = 3.78M Donut Cash = 0.022 Totems
  const calculateOutput = () => {
    if (fromCurrency === 'TC' && toCurrency === 'DONUT_CASH') return (numFrom * 3.785).toFixed(2) + 'M Donut Cash';
    if (fromCurrency === 'TC' && toCurrency === 'ENCHAN_TOTEM') return (numFrom / 45.0).toFixed(2) + ' Totems';
    if (fromCurrency === 'DONUT_CASH' && toCurrency === 'TC') return (numFrom / 3.785).toFixed(2) + ' TC';
    if (fromCurrency === 'ENCHAN_TOTEM' && toCurrency === 'TC') return (numFrom * 45.0).toFixed(2) + ' TC';
    return numFrom.toString();
  };

  const handleConvert = (e: React.FormEvent) => {
    e.preventDefault();
    if (numFrom <= 0) return;

    if (fromCurrency === 'TC' && numFrom > userBalanceTC) {
      alert('Insufficient TC balance for conversion!');
      return;
    }

    if (fromCurrency === 'TC') {
      onUpdateBalance(userBalanceTC - numFrom);
    } else if (toCurrency === 'TC') {
      const addedTC = parseFloat(calculateOutput());
      onUpdateBalance(userBalanceTC + addedTC);
    }

    const desc = `Converted ${numFrom} ${fromCurrency} -> ${calculateOutput()}`;
    setConvertedLog([{ id: Date.now().toString(), desc, time: 'Just now' }, ...convertedLog]);
    alert(`Success! ${desc}`);
  };

  return (
    <main className="flex-1 p-4 sm:p-6 overflow-y-auto space-y-6">
      <div className="bg-[#12042d]/80 border border-purple-500/20 p-4 rounded-2xl backdrop-blur-md">
        <h1 className="text-xl font-bold text-white tracking-tight">Instant DonutSMP Currency & Item Converter</h1>
        <p className="text-xs text-purple-200/60">Zero slippage exchange between TC, Donut Cash, and Enchanted Totems</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Converter Card (2 cols) */}
        <div className="lg:col-span-2 bg-[#12042d]/90 border border-purple-500/30 rounded-2xl p-6 shadow-2xl space-y-6">
          <form onSubmit={handleConvert} className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* FROM */}
              <div className="p-4 bg-white/5 border border-white/10 rounded-2xl space-y-2">
                <span className="text-[10px] uppercase tracking-widest text-purple-300 font-semibold opacity-60">You Pay</span>
                <div className="flex gap-2">
                  <input
                    type="number"
                    value={fromAmount}
                    onChange={(e) => setFromAmount(e.target.value)}
                    className="flex-1 bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-sm font-mono text-white outline-none focus:border-purple-500"
                  />
                  <select
                    value={fromCurrency}
                    onChange={(e) => setFromCurrency(e.target.value as any)}
                    className="bg-purple-900/60 border border-purple-500/40 rounded-xl px-3 py-2 text-xs font-bold text-white outline-none"
                  >
                    <option value="TC">TotemCoin (TC)</option>
                    <option value="DONUT_CASH">Donut Cash (M)</option>
                    <option value="ENCHAN_TOTEM">Totem of Undying</option>
                  </select>
                </div>
              </div>

              {/* TO */}
              <div className="p-4 bg-white/5 border border-white/10 rounded-2xl space-y-2">
                <span className="text-[10px] uppercase tracking-widest text-purple-300 font-semibold opacity-60">You Receive (Est.)</span>
                <div className="flex gap-2">
                  <div className="flex-1 bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-sm font-mono text-purple-300 font-bold flex items-center">
                    {calculateOutput()}
                  </div>
                  <select
                    value={toCurrency}
                    onChange={(e) => setToCurrency(e.target.value as any)}
                    className="bg-purple-900/60 border border-purple-500/40 rounded-xl px-3 py-2 text-xs font-bold text-white outline-none"
                  >
                    <option value="DONUT_CASH">Donut Cash (M)</option>
                    <option value="TC">TotemCoin (TC)</option>
                    <option value="ENCHAN_TOTEM">Totem of Undying</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="p-3 bg-purple-500/10 border border-purple-500/30 rounded-xl text-xs font-mono text-purple-200 space-y-1">
              <div className="flex justify-between">
                <span>Exchange Fee:</span>
                <span className="text-green-400 font-bold">0% (DonutSMP Verified)</span>
              </div>
              <div className="flex justify-between">
                <span>Bot Delivery Speed:</span>
                <span className="text-purple-300 font-bold">&lt; 15 seconds in-game</span>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-4 bg-purple-600 hover:bg-purple-500 rounded-xl text-xs font-bold uppercase tracking-widest text-white shadow-[0_0_20px_rgba(168,85,247,0.5)] transition-all"
            >
              SWAP NOW
            </button>
          </form>
        </div>

        {/* Conversion Log (1 col) */}
        <div className="bg-[#12042d]/80 border border-white/10 rounded-2xl p-5 flex flex-col gap-3">
          <h2 className="text-xs uppercase tracking-widest text-purple-400 font-bold">
            Recent Conversions
          </h2>
          <div className="space-y-2 text-xs font-mono">
            {convertedLog.map((log) => (
              <div key={log.id} className="p-3 bg-white/5 border border-white/5 rounded-xl">
                <p className="text-purple-100 font-semibold">{log.desc}</p>
                <span className="text-[10px] text-purple-300/40 block mt-1">{log.time}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
};
