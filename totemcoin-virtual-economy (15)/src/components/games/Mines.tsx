import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useSoundManager } from '../../lib/soundManager';
import { Bomb, Diamond, CheckCircle2, Info, ChevronDown } from 'lucide-react';
import { CurrencyIcon } from '../CurrencyIcon';
import { apiFetch } from '../../lib/apiClient';

interface MinesProps {
  currentUser: { tc_balance: number };
  onRefreshUser: () => void;
  defaultWager: string;
}

import { parseWager } from '../../lib/utils';

export const Mines: React.FC<MinesProps> = ({ currentUser, onRefreshUser, defaultWager }) => {
  const { playSound } = useSoundManager();
  
  // Game States
  const [gameState, setGameState] = useState<'IDLE' | 'ACTIVE' | 'ENDED'>('IDLE');
  const [loading, setLoading] = useState(false);
  const [wager, setWager] = useState(defaultWager);
  const [mineCount, setMineCount] = useState(3);
  const [revealed, setRevealed] = useState<number[]>([]);
  const [mineLocations, setMineLocations] = useState<number[]>([]);
  const [currentMultiplier, setCurrentMultiplier] = useState(1.0);
  const [lastResult, setLastResult] = useState<'WIN' | 'LOSS' | null>(null);

  const wagerNum = parseWager(wager) || 0;

  const handleStartGame = async () => {
    if (gameState === 'ACTIVE') return;
    if (wagerNum <= 0 || wagerNum > currentUser.tc_balance) return;

    setLoading(true);
    try {
      const res = await apiFetch('/api/games/mines/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ wager_tc: wagerNum, mine_count: mineCount }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setGameState('ACTIVE');
      setRevealed([]);
      setMineLocations([]);
      setCurrentMultiplier(1.0);
      setLastResult(null);
      playSound('button_click');
      onRefreshUser();
    } catch (e: any) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleRevealTile = async (index: number) => {
    if (gameState !== 'ACTIVE' || loading || revealed.includes(index)) return;

    setLoading(true);
    try {
      const res = await apiFetch('/api/games/mines/reveal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tile_index: index }),
      });
      const data = await res.json();
      
      if (data.result === 'LOSS') {
        setGameState('ENDED');
        setLastResult('LOSS');
        setMineLocations(data.mine_locations);
        setRevealed(prev => [...prev, index]);
        playSound('mine_hit');
      } else {
        setRevealed(prev => [...prev, index]);
        setCurrentMultiplier(data.currentMultiplier);
        playSound('tile_safe');
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleCashout = async () => {
    if (gameState !== 'ACTIVE' || revealed.length === 0 || loading) return;

    setLoading(true);
    try {
      const res = await apiFetch('/api/games/mines/cashout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = await res.json();
      
      setGameState('ENDED');
      setLastResult('WIN');
      setMineLocations(data.mine_locations);
      playSound('cashout');
      onRefreshUser();
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const quickMines = [3, 5, 10, 24];

  return (
    <div className="flex flex-col lg:flex-row gap-6 h-full min-h-[500px]">
      {/* Sidebar Controls */}
      <div className="w-full lg:w-72 flex flex-col gap-5">
        
        {/* Wager Input Section */}
        <div className="space-y-2">
          <label className="text-[10px] font-black uppercase tracking-[0.2em] text-white/40 block">Bet Amount</label>
          <div className="relative group">
             <div className="absolute left-4 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
                <CurrencyIcon size={16} />
             </div>
             <input
               type="text"
               value={wager}
               onChange={(e) => setWager(e.target.value)}
               disabled={gameState === 'ACTIVE'}
               className="w-full bg-[#09021a] border border-white/10 rounded-xl py-4 pl-12 pr-4 text-white font-mono font-bold text-sm outline-none focus:border-purple-500/50 transition-all disabled:opacity-50"
             />
          </div>
          <div className="grid grid-cols-4 gap-2">
             {[
               { label: '+10K', action: () => setWager((prev) => ((parseWager(prev) || 0) + 10000).toFixed(2)) },
               { label: '1/2', action: () => setWager((prev) => ((parseWager(prev) || 0) / 2).toFixed(2)) },
               { label: '2x', action: () => setWager((prev) => ((parseWager(prev) || 0) * 2).toFixed(2)) },
               { label: 'MAX', action: () => setWager(currentUser.tc_balance.toFixed(2)) },
             ].map((btn, i) => (
               <button
                 key={i}
                 onClick={btn.action}
                 disabled={gameState === 'ACTIVE'}
                 className={`py-2.5 rounded-lg border border-white/5 text-[10px] font-black uppercase transition-all hover:bg-white/5 disabled:opacity-50 ${btn.label === 'MAX' ? 'text-emerald-400 border-emerald-500/20 bg-emerald-500/5 hover:bg-emerald-500/10' : 'text-white/60'}`}
               >
                 {btn.label}
               </button>
             ))}
          </div>
        </div>

        {/* Mines Count Section */}
        <div className="space-y-2">
          <label className="text-[10px] font-black uppercase tracking-[0.2em] text-white/40 block">Mines Count</label>
          <div className="relative">
            <input
              type="number"
              value={mineCount}
              onChange={(e) => setMineCount(Math.min(24, Math.max(1, parseInt(e.target.value) || 1)))}
              disabled={gameState === 'ACTIVE'}
              className="w-full bg-[#09021a] border border-white/10 rounded-xl px-4 py-3 text-sm font-mono text-white outline-none focus:border-purple-500 transition-all disabled:opacity-50"
            />
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {quickMines.map(m => (
              <button
                key={m}
                onClick={() => setMineCount(m)}
                disabled={gameState === 'ACTIVE'}
                className={`py-2 text-[10px] font-bold rounded-lg border transition-all ${
                  mineCount === m 
                    ? 'bg-purple-500/20 border-purple-500 text-purple-300' 
                    : 'bg-white/5 border-white/5 text-purple-300/40 hover:border-white/10 hover:text-purple-300'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        {/* Mines Count Section */}
        <button
          onClick={gameState === 'ACTIVE' ? handleCashout : handleStartGame}
          disabled={loading || (gameState === 'IDLE' && (wagerNum <= 0 || wagerNum > currentUser.tc_balance))}
          className={`w-full py-4 rounded-2xl text-[11px] font-black uppercase tracking-[0.2em] transition-all shadow-xl ${
            gameState === 'ACTIVE'
              ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-500/20'
              : 'bg-purple-600 hover:bg-purple-500 text-white shadow-purple-500/20'
          } disabled:opacity-50 disabled:grayscale mt-auto flex items-center justify-center gap-2`}
        >
          {loading ? 'Processing...' : gameState === 'ACTIVE' ? (
            <>
              Cashout ({(wagerNum * currentMultiplier).toFixed(2)} <CurrencyIcon size={12} />)
            </>
          ) : 'BET'}
        </button>
      </div>

      {/* Game Board Section */}
      <div className="flex-1 bg-white/[0.02] border border-white/5 rounded-3xl p-6 sm:p-10 flex flex-col items-center justify-center relative overflow-hidden">
        {/* Grid */}
        <div className="grid grid-cols-5 gap-2.5 sm:gap-4 relative z-10">
          {Array.from({ length: 25 }).map((_, i) => {
            const isRevealed = revealed.includes(i);
            const isMine = mineLocations.includes(i);
            const isSafe = isRevealed && !isMine;
            
            return (
              <motion.button
                key={i}
                whileHover={gameState === 'ACTIVE' && !isRevealed ? { scale: 1.05, backgroundColor: 'rgba(255,255,255,0.1)' } : {}}
                whileTap={gameState === 'ACTIVE' && !isRevealed ? { scale: 0.95 } : {}}
                onClick={() => handleRevealTile(i)}
                disabled={gameState !== 'ACTIVE' || isRevealed || loading}
                className={`w-14 h-14 sm:w-20 sm:h-20 rounded-xl sm:rounded-2xl flex items-center justify-center transition-all relative ${
                  isSafe ? 'bg-emerald-500/20 shadow-[inset_0_0_15px_rgba(16,185,129,0.3)] border-emerald-500/50' :
                  isMine ? 'bg-red-500/20 shadow-[inset_0_0_15px_rgba(239,68,68,0.3)] border-red-500/50' :
                  'bg-[#12072b] border border-white/5 shadow-lg'
                }`}
              >
                <AnimatePresence mode="wait">
                  {isSafe && (
                    <motion.div
                      initial={{ scale: 0, rotate: -45 }}
                      animate={{ scale: 1, rotate: 0 }}
                      className="text-emerald-400"
                    >
                      <Diamond className="w-6 h-6 sm:w-8 sm:h-8 fill-current" />
                    </motion.div>
                  )}
                  {isMine && (
                    <motion.div
                      initial={{ scale: 0, rotate: 45 }}
                      animate={{ scale: 1, rotate: 0 }}
                      className="text-red-400"
                    >
                      <Bomb className="w-6 h-6 sm:w-8 sm:h-8 fill-current" />
                    </motion.div>
                  )}
                  {gameState === 'ENDED' && !isRevealed && mineLocations.includes(i) && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 0.3 }}
                      className="text-red-400/50"
                    >
                      <Bomb className="w-5 h-5 sm:w-7 sm:h-7" />
                    </motion.div>
                  )}
                </AnimatePresence>
                
                {!isRevealed && gameState === 'ACTIVE' && (
                  <div className="absolute inset-0 bg-white/[0.02] hover:bg-white/[0.05] transition-colors rounded-2xl" />
                )}
              </motion.button>
            );
          })}
        </div>

        {/* Result Overlay */}
        <AnimatePresence>
          {gameState === 'ENDED' && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="absolute inset-0 z-20 flex items-center justify-center bg-black/40 backdrop-blur-sm pointer-events-none"
            >
              <div className={`px-8 py-6 rounded-3xl border shadow-2xl text-center space-y-2 ${
                lastResult === 'WIN' ? 'bg-emerald-950/90 border-emerald-500/30' : 'bg-red-950/90 border-red-500/30'
              }`}>
                <h3 className="text-2xl font-black text-white uppercase italic">
                  {lastResult === 'WIN' ? 'Victory!' : 'Game Over'}
                </h3>
                <p className="text-sm font-mono text-white/70">
                  {lastResult === 'WIN' 
                    ? `You cashed out at ${currentMultiplier.toFixed(2)}x` 
                    : 'You hit a mine!'}
                </p>
                <button 
                  onClick={() => setGameState('IDLE')}
                  className="pointer-events-auto mt-4 px-6 py-2 bg-white/10 hover:bg-white/20 rounded-xl text-[10px] font-black uppercase tracking-widest text-white transition-all"
                >
                  Play Again
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
