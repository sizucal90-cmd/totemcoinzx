import React, { useState } from 'react';
import { useSoundManager } from '../../lib/soundManager';

interface CoinFlipProps {
  handlePlayGame: (endpoint: string, payload: any) => Promise<void>;
  loading: boolean;
  choice: 'totem' | 'donut';
  setChoice: (choice: 'totem' | 'donut') => void;
}

export const CoinFlip: React.FC<CoinFlipProps> = ({ handlePlayGame, loading, choice, setChoice }) => {
  const { playSound } = useSoundManager();

  const onFlip = () => {
    playSound('coin_flip');
    handlePlayGame('coinflip', { choice });
  };

  return (
    <div className="flex flex-col items-center justify-center py-6 gap-6">
      <div className="flex gap-4">
        <button
          onClick={() => setChoice('totem')}
          className={`px-6 py-3 rounded-2xl border font-bold text-xs uppercase tracking-widest transition-all cursor-pointer ${
            choice === 'totem'
              ? 'border-purple-500 bg-purple-500/30 text-white shadow-[0_0_15px_rgba(168,85,247,0.4)]'
              : 'border-white/10 bg-white/5 text-purple-200/50'
          }`}
        >
          🛡️ Totem Side
        </button>
        <button
          onClick={() => setChoice('donut')}
          className={`px-6 py-3 rounded-2xl border font-bold text-xs uppercase tracking-widest transition-all cursor-pointer ${
            choice === 'donut'
              ? 'border-indigo-500 bg-indigo-500/30 text-white shadow-[0_0_15px_rgba(99,102,241,0.4)]'
              : 'border-white/10 bg-white/5 text-purple-200/50'
          }`}
        >
          🍩 Donut Side
        </button>
      </div>

      <div className="relative w-32 h-32 flex items-center justify-center">
        <div className="w-28 h-28 rounded-full border-4 border-amber-400 bg-gradient-to-br from-amber-500 via-purple-600 to-indigo-900 shadow-[0_0_35px_rgba(245,158,11,0.6)] flex items-center justify-center text-5xl">
          {choice === 'totem' ? '🛡️' : '🍩'}
        </div>
      </div>

      <button
        onClick={onFlip}
        disabled={loading}
        className="w-full py-4 bg-purple-600 hover:bg-purple-500 rounded-2xl text-xs font-bold uppercase tracking-widest text-white shadow-[0_0_20px_rgba(168,85,247,0.5)] transition-all cursor-pointer disabled:opacity-50"
      >
        {loading ? 'Flipping Coin...' : 'FLIP COIN (2X PAYOUT)'}
      </button>
    </div>
  );
};
