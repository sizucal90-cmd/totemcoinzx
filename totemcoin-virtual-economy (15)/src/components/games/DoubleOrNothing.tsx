import React, { useState } from 'react';
import { useSoundManager } from '../../lib/soundManager';

interface DoubleOrNothingProps {
  handlePlayGame: (endpoint: string, payload: any) => Promise<void>;
  loading: boolean;
}

export const DoubleOrNothing: React.FC<DoubleOrNothingProps> = ({ handlePlayGame, loading }) => {
  const { playSound } = useSoundManager();
  const [target, setTarget] = useState(50);

  const onRoll = () => {
    playSound('dice_roll');
    handlePlayGame('double', { target });
  };

  return (
    <div className="flex flex-col items-center justify-center py-6 gap-6">
      <div className="text-6xl">⚡</div>
      <div className="w-full max-w-xs space-y-2">
        <label className="text-xs text-purple-300 font-bold uppercase">Target: {target}</label>
        <input 
          type="range" min="1" max="99" value={target} 
          onChange={(e) => setTarget(parseInt(e.target.value))}
          className="w-full accent-purple-500"
        />
      </div>
      <button 
        onClick={onRoll}
        disabled={loading}
        className="w-full py-4 bg-purple-600 rounded-2xl text-xs font-bold uppercase text-white hover:bg-purple-500 transition-all"
      >
        Roll ({(100 / target).toFixed(2)}x)
      </button>
    </div>
  );
};
