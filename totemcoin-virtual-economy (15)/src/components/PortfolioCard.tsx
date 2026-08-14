import React from 'react';

interface PortfolioCardProps {
  userBalanceTC: number;
  onOpenDeposit: () => void;
  onOpenConvert: () => void;
}

export const PortfolioCard: React.FC<PortfolioCardProps> = ({
  userBalanceTC,
  onOpenDeposit,
  onOpenConvert,
}) => {
  const usdRate = 0.26;
  const totalUSD = ((userBalanceTC || 0) * usdRate).toFixed(2);

  return (
    <div className="p-5 bg-white/5 border border-white/10 rounded-2xl backdrop-blur-sm relative overflow-hidden shrink-0 shadow-lg">
      <div className="absolute top-0 right-0 p-2 opacity-20 pointer-events-none">
        <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1">
          <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"></path>
        </svg>
      </div>

      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xs uppercase tracking-widest text-purple-400 font-bold">
          User Portfolio
        </h2>
        <span className="text-[10px] bg-purple-500/20 text-purple-300 px-2 py-0.5 rounded border border-purple-500/30 font-mono">
          Tier 2 VIP
        </span>
      </div>

      <div className="space-y-4">
        <div className="flex justify-between items-end">
          <div>
            <p className="text-[10px] opacity-60 uppercase tracking-wider font-medium">Total Value</p>
            <p className="text-2xl font-bold font-mono text-white">${totalUSD}</p>
          </div>
          <div className="text-green-400 text-xs font-medium font-mono bg-green-500/10 px-2 py-1 rounded border border-green-500/20">
            +12.4%
          </div>
        </div>

        <div className="h-[1px] bg-white/10"></div>

        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="opacity-70 text-purple-200">DonutSMP Cash:</div>
          <div className="text-right font-mono font-bold text-white">15.2M</div>
          
          <div className="opacity-70 text-purple-200">Active Wagers:</div>
          <div className="text-right font-mono font-bold text-purple-300">120 TC</div>

          <div className="opacity-70 text-purple-200">TC Holdings:</div>
          <div className="text-right font-mono font-bold text-purple-300">{(userBalanceTC || 0).toFixed(2)} TC</div>
        </div>

        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            onClick={onOpenDeposit}
            className="w-full py-1.5 bg-purple-600 hover:bg-purple-500 rounded-lg text-[11px] font-bold text-white transition-all shadow-[0_0_10px_rgba(168,85,247,0.3)]"
          >
            + Deposit
          </button>
          <button
            onClick={onOpenConvert}
            className="w-full py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-[11px] font-bold text-purple-200 transition-all"
          >
            ⚡ Convert
          </button>
        </div>
      </div>
    </div>
  );
};
