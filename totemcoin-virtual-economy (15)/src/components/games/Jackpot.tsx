import React from 'react';
import { useSoundManager } from '../../lib/soundManager';

interface JackpotProps {
  handlePlayGame: (endpoint: string, payload: any) => Promise<void>;
  loading: boolean;
}

export const Jackpot: React.FC<JackpotProps> = ({ handlePlayGame, loading }) => {
  const { playSound } = useSoundManager();

  const onSpin = (bet: 'red' | 'black' | 'green') => {
    playSound('wheel_spin');
    handlePlayGame('jackpot', { bet });
  };

  return (
    <div className="flex flex-col items-center justify-center py-6 gap-6">
      <div className="w-48 h-48 rounded-full border-8 border-purple-900 bg-gradient-to-tr from-purple-800 to-indigo-900 shadow-[0_0_50px_rgba(139,92,246,0.5)] flex items-center justify-center text-4xl">
        🎰
      </div>
      <div className="flex gap-4">
        <button onClick={() => onSpin('red')} className="px-6 py-3 rounded-2xl bg-red-600 font-bold text-white uppercase text-xs">Red (2x)</button>
        <button onClick={() => onSpin('black')} className="px-6 py-3 rounded-2xl bg-neutral-800 font-bold text-white uppercase text-xs">Black (2x)</button>
        <button onClick={() => onSpin('green')} className="px-6 py-3 rounded-2xl bg-emerald-600 font-bold text-white uppercase text-xs">Green (14x)</button>
      </div>
    </div>
  );
};
