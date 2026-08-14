import React from 'react';

interface GamesPreviewProps {
  onSelectGame: (gameName: string) => void;
}

export const GamesPreview: React.FC<GamesPreviewProps> = ({ onSelectGame }) => {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 min-h-[140px]">
      {/* Coinflip Card */}
      <div
        onClick={() => onSelectGame('coinflip')}
        className="bg-purple-900/20 border border-purple-500/20 hover:border-purple-500/50 rounded-2xl p-4 flex flex-col items-center justify-center gap-2 group cursor-pointer hover:bg-purple-500/10 transition-all shadow-md"
      >
        <div className="w-12 h-12 bg-purple-500/20 rounded-xl flex items-center justify-center text-purple-400 group-hover:scale-110 group-hover:shadow-[0_0_15px_rgba(168,85,247,0.5)] transition-all">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10"></circle>
            <path d="M12 6v12M6 12h12"></path>
          </svg>
        </div>
        <span className="text-xs font-bold uppercase tracking-widest text-white">Coinflip</span>
        <span className="text-[10px] opacity-50 text-purple-200">2x Payout</span>
      </div>

      {/* Dice Card */}
      <div
        onClick={() => onSelectGame('dice')}
        className="bg-purple-900/20 border border-purple-500/20 hover:border-purple-500/50 rounded-2xl p-4 flex flex-col items-center justify-center gap-2 group cursor-pointer hover:bg-purple-500/10 transition-all shadow-md"
      >
        <div className="w-12 h-12 bg-indigo-500/20 rounded-xl flex items-center justify-center text-indigo-400 group-hover:scale-110 group-hover:shadow-[0_0_15px_rgba(99,102,241,0.5)] transition-all">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
            <path d="M16 8h.01M8 8h.01M8 16h.01M16 16h.01M12 12h.01"></path>
          </svg>
        </div>
        <span className="text-xs font-bold uppercase tracking-widest text-white">Dice</span>
        <span className="text-[10px] opacity-50 text-purple-200">Provably Fair</span>
      </div>

      {/* Crash Card */}
      <div
        onClick={() => onSelectGame('crash')}
        className="bg-purple-900/20 border border-purple-500/20 hover:border-purple-500/50 rounded-2xl p-4 flex flex-col items-center justify-center gap-2 group cursor-pointer hover:bg-purple-500/10 transition-all shadow-md"
      >
        <div className="w-12 h-12 bg-pink-500/20 rounded-xl flex items-center justify-center text-pink-400 group-hover:scale-110 group-hover:shadow-[0_0_15px_rgba(236,72,153,0.5)] transition-all">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M23 6l-9.5 9.5-5-5L1 18"></path>
          </svg>
        </div>
        <span className="text-xs font-bold uppercase tracking-widest text-white">Crash</span>
        <span className="text-[10px] opacity-50 text-purple-200">High Risk</span>
      </div>

      {/* Wheel / Explore Card */}
      <div
        onClick={() => onSelectGame('wheel')}
        className="bg-white/5 border border-white/10 hover:border-purple-500/30 rounded-2xl flex items-center justify-center p-4 cursor-pointer hover:bg-white/10 transition-all shadow-md group"
      >
        <span className="text-[10px] font-bold opacity-60 group-hover:opacity-100 text-center uppercase tracking-widest leading-loose text-purple-200">
          Explore all<br />6 virtual games →
        </span>
      </div>
    </div>
  );
};
