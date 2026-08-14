import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useSoundManager } from '../../lib/soundManager';
import { CurrencyIcon } from '../CurrencyIcon';
import { apiFetch } from '../../lib/apiClient';
import { History, ShieldCheck, Info, ChevronDown } from 'lucide-react';

interface Card {
  suit: string;
  value: string;
  rank: number;
  hidden?: boolean;
}

interface BlackjackProps {
  currentUser: any;
  onRefreshUser: () => void;
}

interface CardViewProps {
  card: Card;
  index: number;
  isDealer?: boolean;
}

const CardView: React.FC<CardViewProps> = ({ card, index }) => (
  <motion.div
    initial={{ y: -50, opacity: 0, rotateY: 180 }}
    animate={{ y: 0, opacity: 1, rotateY: card.hidden ? 180 : 0 }}
    transition={{ delay: index * 0.1, type: 'spring', stiffness: 100 }}
    className="relative w-20 h-28 sm:w-24 sm:h-32"
    style={{ perspective: '1000px' }}
  >
    <div className={`absolute inset-0 w-full h-full transition-all duration-500 rounded-lg sm:rounded-xl border-2 border-white/10 shadow-2xl ${card.hidden ? 'bg-[#141414]' : 'bg-white'} overflow-hidden`}>
      {card.hidden ? (
        <div className="w-full h-full flex items-center justify-center bg-[#141414] relative overflow-hidden">
           {/* Pixelated pattern background */}
           <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'radial-gradient(circle, #fff 1px, transparent 1px)', backgroundSize: '4px 4px' }} />
           <div className="w-12 h-12 rounded-full bg-white/5 border border-white/10 flex items-center justify-center relative z-10">
                <div className="w-6 h-6 rounded-full bg-white/10 flex items-center justify-center">
                   <div className="w-2 h-2 rounded-full bg-white/20" />
                </div>
           </div>
        </div>
      ) : (
        <div className="p-2 h-full flex flex-col justify-between items-center text-black">
          <div className={`self-start text-lg font-black leading-none ${['♥', '♦'].includes(card.suit) ? 'text-red-500' : 'text-black'}`}>
            {card.value}
            <div className="text-xs mt-0.5 opacity-80">{card.suit}</div>
          </div>
          <div className={`text-4xl filter drop-shadow-sm ${['♥', '♦'].includes(card.suit) ? 'text-red-500' : 'text-black'}`}>{card.suit}</div>
          <div className={`self-end rotate-180 text-lg font-black leading-none ${['♥', '♦'].includes(card.suit) ? 'text-red-500' : 'text-black'}`}>
            {card.value}
            <div className="text-xs mt-0.5 opacity-80">{card.suit}</div>
          </div>
        </div>
      )}
    </div>
  </motion.div>
);

import { parseWager } from '../../lib/utils';

export const Blackjack: React.FC<BlackjackProps> = ({ currentUser, onRefreshUser }) => {
  const { playSound } = useSoundManager();
  const [wager, setWager] = useState('100.00');
  const [gameState, setGameState] = useState<'IDLE' | 'PLAYING' | 'DEALER_TURN' | 'ENDED'>('IDLE');
  const [playerHand, setPlayerHand] = useState<Card[]>([]);
  const [dealerHand, setDealerHand] = useState<Card[]>([]);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ msg: string; type: 'WIN' | 'LOSS' | 'PUSH' } | null>(null);

  const calculateScore = (hand: Card[]) => {
    let score = 0;
    let aces = 0;
    hand.forEach(card => {
      if (card.hidden) return;
      if (card.value === 'A') {
        aces += 1;
        score += 11;
      } else if (['K', 'Q', 'J'].includes(card.value)) {
        score += 10;
      } else {
        score += parseInt(card.value);
      }
    });
    while (score > 21 && aces > 0) {
      score -= 10;
      aces -= 1;
    }
    return score;
  };

  const handleDeal = async () => {
    const amount = parseWager(wager);
    if (isNaN(amount) || amount <= 0 || (currentUser && amount > currentUser.tc_balance)) return;

    setLoading(true);
    setResult(null);
    try {
      const res = await apiFetch('/api/games/blackjack/deal', {
        method: 'POST',
        body: JSON.stringify({ wager_tc: amount })
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);

      setGameState('PLAYING');
      setPlayerHand(data.playerHand);
      setDealerHand(data.dealerHand);
      playSound('card_flip');
      onRefreshUser();
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleHit = async () => {
    if (loading || gameState !== 'PLAYING') return;
    setLoading(true);
    try {
      const res = await apiFetch('/api/games/blackjack/hit', { method: 'POST' });
      const data = await res.json();
      setPlayerHand(data.playerHand);
      playSound('card_flip');
      if (data.state === 'ENDED') {
        setDealerHand(data.dealerHand);
        setGameState('ENDED');
        setResult({ msg: data.message, type: data.result });
        onRefreshUser();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleStand = async () => {
    if (loading || gameState !== 'PLAYING') return;
    setLoading(true);
    try {
      const res = await apiFetch('/api/games/blackjack/stand', { method: 'POST' });
      const data = await res.json();
      setDealerHand(data.dealerHand);
      setGameState('ENDED');
      setResult({ msg: data.message, type: data.result });
      playSound('card_flip');
      onRefreshUser();
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const adjustWager = (type: 'half' | 'double' | 'max' | 'add100k') => {
    if (!currentUser) return;
    const current = parseWager(wager) || 0;
    if (type === 'half') setWager((current / 2).toFixed(2));
    if (type === 'double') setWager((current * 2).toFixed(2));
    if (type === 'max') setWager(currentUser.tc_balance.toFixed(2));
    if (type === 'add100k') setWager((current + 100000).toFixed(2));
  };

  return (
    <div className="flex flex-col lg:flex-row min-h-[600px] bg-[#0f0f0f] rounded-3xl overflow-hidden border border-white/5 shadow-2xl">
      {/* Sidebar */}
      <div className="w-full lg:w-[320px] bg-[#1a1a1a] p-6 flex flex-col gap-6 border-r border-white/5">
        <div>
          <label className="text-[10px] font-black uppercase tracking-[0.2em] text-white/40 mb-3 block">Bet Amount</label>
          <div className="relative group">
             <div className="absolute left-4 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
                <CurrencyIcon size={16} />
             </div>
             <input
               type="text"
               value={wager}
               onChange={(e) => setWager(e.target.value)}
               className="w-full bg-[#0d0d0d] border border-white/5 rounded-xl py-4 pl-12 pr-4 text-white font-mono font-bold text-sm outline-none focus:border-purple-500/50 transition-all"
             />
          </div>
          <div className="grid grid-cols-4 gap-2 mt-3">
             {[
               { label: '+100K', action: () => adjustWager('add100k') },
               { label: '1/2', action: () => adjustWager('half') },
               { label: '2x', action: () => adjustWager('double') },
               { label: 'MAX', action: () => adjustWager('max') },
             ].map((btn, i) => (
               <button
                 key={i}
                 onClick={btn.label === 'MAX' && !currentUser ? undefined : btn.action}
                 className={`py-2.5 rounded-lg border border-white/5 text-[10px] font-black uppercase transition-all hover:bg-white/5 ${btn.label === 'MAX' ? 'text-emerald-400 border-emerald-500/20 bg-emerald-500/5 hover:bg-emerald-500/10' : 'text-white/60'}`}
               >
                 {btn.label}
               </button>
             ))}
          </div>
        </div>

        <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5 mt-auto">
          <div className="text-[10px] font-black text-white/30 uppercase tracking-widest mb-1">Potential Win (2x)</div>
          <div className="flex items-center gap-2 text-xl font-mono font-black text-emerald-400">
             {(parseWager(wager) * 2 || 0).toLocaleString()} <CurrencyIcon size={20} />
          </div>
        </div>

        <div className="space-y-3">
          {gameState === 'PLAYING' ? (
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={handleHit}
                disabled={loading}
                className="py-4 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-black uppercase text-xs tracking-widest transition-all shadow-lg shadow-purple-500/20"
              >
                HIT
              </button>
              <button
                onClick={handleStand}
                disabled={loading}
                className="py-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-black uppercase text-xs tracking-widest transition-all shadow-lg shadow-indigo-500/20"
              >
                STAND
              </button>
            </div>
          ) : (
            <button
              onClick={handleDeal}
              disabled={loading || !wager || parseWager(wager) <= 0}
              className="w-full py-5 rounded-xl bg-white/10 hover:bg-white/20 text-white/60 hover:text-white font-black uppercase text-sm tracking-widest transition-all disabled:opacity-50"
            >
              {loading ? 'Processing...' : 'Deal Cards'}
            </button>
          )}
        </div>
      </div>

      {/* Main Table Area */}
      <div className="flex-1 relative p-6 flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between mb-12">
          <div className="flex items-center gap-3">
             <div className="w-8 h-8 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center">
                <div className="w-4 h-4 rounded-sm border-2 border-white/40 rotate-45" />
             </div>
             <span className="text-xs font-black uppercase tracking-[0.3em] text-white/80">Blackjack</span>
          </div>
          <button className="flex items-center gap-2 px-3 py-1.5 rounded-lg hover:bg-white/5 text-[10px] font-black text-white/40 uppercase transition-all">
             <History className="w-3.5 h-3.5" /> Recent
          </button>
        </div>

        {/* Background Ghost Text */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none overflow-hidden">
           <div className="text-[18rem] font-black text-white/[0.02] leading-none tracking-tighter">21</div>
        </div>

        {/* Game Content */}
        <div className="flex-1 flex flex-col justify-center gap-20 relative z-10">
           {/* Dealer Section */}
           <div className="flex flex-col items-center gap-4">
              <div className="text-[10px] font-black text-white/30 uppercase tracking-[0.2em]">Dealer</div>
              <div className="flex items-center justify-center gap-3 min-h-[140px]">
                 {dealerHand.length > 0 ? (
                   dealerHand.map((card, i) => (
                     <CardView key={i} card={card} index={i} isDealer />
                   ))
                 ) : (
                   <div className="flex gap-3">
                      <div className="w-20 h-28 sm:w-24 sm:h-32 rounded-xl border-2 border-white/5 bg-white/[0.01]" />
                      <div className="w-20 h-28 sm:w-24 sm:h-32 rounded-xl border-2 border-white/5 bg-white/[0.01]" />
                   </div>
                 )}
              </div>
              {dealerHand.length > 0 && !dealerHand.some(c => c.hidden) && (
                <div className="px-3 py-1 bg-white/5 rounded-full text-[10px] font-black text-white/60">
                  {calculateScore(dealerHand)}
                </div>
              )}
           </div>

           {/* Player Section */}
           <div className="flex flex-col items-center gap-4">
              <div className="flex items-center justify-center gap-3 min-h-[140px]">
                 {playerHand.length > 0 ? (
                   playerHand.map((card, i) => (
                     <CardView key={i} card={card} index={i} />
                   ))
                 ) : (
                    <div className="flex gap-3">
                      <div className="w-20 h-28 sm:w-24 sm:h-32 rounded-xl border-2 border-white/5 bg-white/[0.01]" />
                      <div className="w-20 h-28 sm:w-24 sm:h-32 rounded-xl border-2 border-white/5 bg-white/[0.01]" />
                   </div>
                 )}
              </div>
              {playerHand.length > 0 && (
                <div className="px-3 py-1 bg-purple-600 rounded-full text-[10px] font-black text-white">
                  {calculateScore(playerHand)}
                </div>
              )}
              <div className="text-[10px] font-black text-white/30 uppercase tracking-[0.2em]">You</div>
           </div>
        </div>

        {/* Results Overlay */}
        <AnimatePresence>
          {result && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="absolute inset-0 flex items-center justify-center z-20 pointer-events-none"
            >
              <div className={`px-12 py-8 rounded-3xl border-2 shadow-2xl backdrop-blur-md text-center flex flex-col items-center gap-4 ${
                result.type === 'WIN' ? 'bg-emerald-500/10 border-emerald-500/30' : 
                result.type === 'PUSH' ? 'bg-amber-500/10 border-amber-500/30' : 
                'bg-red-500/10 border-red-500/30'
              }`}>
                <div className={`text-5xl font-black uppercase tracking-tighter ${
                  result.type === 'WIN' ? 'text-emerald-400' : 
                  result.type === 'PUSH' ? 'text-amber-400' : 
                  'text-red-400'
                }`}>
                  {result.msg}
                </div>
                <button
                  onClick={() => {
                    setResult(null);
                    setGameState('IDLE');
                    setPlayerHand([]);
                    setDealerHand([]);
                  }}
                  className="pointer-events-auto mt-4 px-8 py-3 bg-white text-black font-black uppercase text-xs rounded-xl hover:bg-white/90 transition-all"
                >
                  New Game
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Footer */}
        <div className="mt-auto pt-6 flex items-center gap-4 text-[9px] font-black text-white/20 uppercase tracking-widest">
           <div className="flex items-center gap-1.5 text-emerald-500/40">
              <ShieldCheck className="w-3 h-3" /> Provably Fair
           </div>
           <div className="w-1 h-1 rounded-full bg-white/5" />
           <div>Infinite Deck Shuffling</div>
        </div>
      </div>
    </div>
  );
};
