import React, { useState, useEffect } from 'react';
import { UserProfile, GameHistoryItem } from '../../types';
import { parseWager } from '../../lib/utils';
import { apiFetch } from '../../lib/apiClient';
import { Gamepad2, Search, Star, Flame, ArrowRight, ArrowLeft, Info } from 'lucide-react';
import { useSoundManager } from '../../lib/soundManager';
import { CurrencyIcon } from '../CurrencyIcon';
import { CoinFlip } from '../games/CoinFlip';
import { Mines } from '../games/Mines';
import { Blackjack } from '../games/Blackjack';
import { Jackpot } from '../games/Jackpot';
import { Crash } from '../games/Crash';
import { DoubleOrNothing } from '../games/DoubleOrNothing';

interface Game {
  id: string;
  title: string;
  category: string;
  trending: boolean;
  rtp: string;
  desc: string;
  icon: string;
  minBet: number;
  maxBet: number;
}

const GAMES: Game[] = [
  { id: 'blackjack', title: 'Blackjack', category: 'CARD', trending: false, rtp: '96%', desc: 'Classic casino table game.', icon: '🃏', minBet: 10, maxBet: 1000 },
  { id: 'mines', title: 'Totem Mines', category: 'ARCADE', trending: true, rtp: '96%', desc: 'Clear the grid, avoid mines.', icon: '⛏️', minBet: 10, maxBet: 500 },
  { id: 'jackpot', title: 'Jackpot', category: 'ARCADE', trending: false, rtp: '96%', desc: 'High stakes, massive pool.', icon: '🎰', minBet: 50, maxBet: 5000 },
  { id: 'crash', title: 'Crash', category: 'ARCADE', trending: true, rtp: '96%', desc: 'Cash out before it crashes.', icon: '🚀', minBet: 10, maxBet: 1000 },
];

interface GamesViewProps {
  currentUser: UserProfile;
  onRefreshUser: () => void;
}

export const GamesView: React.FC<GamesViewProps> = ({ currentUser, onRefreshUser }) => {
  const { playSound } = useSoundManager();
  const [activeGame, setActiveGame] = useState<string | null>(null);
  
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL GAMES');
  const [favorites, setFavorites] = useState<string[]>([]);
  const [wager, setWager] = useState<string>('2.0');
  const wagerNum = parseWager(wager) || 0;

  const [history, setHistory] = useState<GameHistoryItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [gameResult, setGameResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  // Game specific inputs
  const [coinChoice, setCoinChoice] = useState<'totem' | 'donut'>('totem');
  const [diceTarget, setDiceTarget] = useState<number>(50);
  const [rouletteBet, setRouletteBet] = useState<'red' | 'black' | 'green'>('red');
  const [crashCashout, setCrashCashout] = useState<number>(1.5);
  const [minesCount, setMinesCount] = useState<number>(3);
  const [hlCurrentCard, setHlCurrentCard] = useState<number>(7);
  
  const [showingInstructions, setShowingInstructions] = useState<string | null>(null);
  const [animating, setAnimating] = useState(false);
  const [crashProgress, setCrashProgress] = useState(0); 
  const [displayMultiplier, setDisplayMultiplier] = useState(1.0);
  const [wheelRotation, setWheelRotation] = useState(0);
  const [coinFlipping, setCoinFlipping] = useState(false);
  const [diceRolling, setDiceRolling] = useState(false);
  const [revealedMines, setRevealedMines] = useState<number[]>([]);

  const gameInfo: Record<string, { title: string, text: string }> = {
    coinflip: { title: 'Coin Flip', text: 'Select Totem or Donut. Flip to double your wager (2x payout).' },
    double: { title: 'Double or Nothing', text: 'Set a target number. Roll higher to win. The higher the target, the bigger the multiplier!' },
    jackpot: { title: 'Jackpot', text: 'Bet on Red or Black (2x) or Green (14x). Spin to win.' },
    crash: { title: 'Crash', text: 'Launch the rocket. Cash out before it crashes to multiply your wager.' },
    mines: { title: 'Mines', text: 'Clear the grid without hitting a mine. Each safe tile increases your multiplier.' },
    blackjack: { title: 'Blackjack', text: 'Predict if the next card will be Higher or Lower than the current card.' },
  };

  const handlePlay = (gameId: string) => {
    playSound('button_click');
    setActiveGame(gameId);
  };

  const gamesCatalog = [
    {
      id: 'blackjack',
      title: 'Blackjack',
      category: 'CARD',
      trending: false,
      rtp: '96%',
      desc: 'Play Blackjack in the TotemCoin Minecraft arcade ecosystem.',
    },
    {
      id: 'crash',
      title: 'Crash',
      category: 'ARCADE',
      trending: true,
      rtp: '96%',
      desc: 'Play Crash in the TotemCoin Minecraft arcade ecosystem.',
    },
    {
      id: 'jackpot',
      title: 'Jackpot',
      category: 'ARCADE',
      trending: false,
      rtp: '96%',
      desc: 'Play Jackpot in the TotemCoin Minecraft arcade ecosystem.',
    },
    {
      id: 'mines',
      title: 'Mines',
      category: 'ARCADE',
      trending: true,
      rtp: '96%',
      desc: 'Play Mines in the TotemCoin Minecraft arcade ecosystem.',
    }
  ];

  const categories = [
    'ALL GAMES',
    'TRENDING',
    'POPULAR',
    'CARD',
    'DICE',
    'ARCADE',
    'STRATEGY',
    'SKILL',
    'FAVORITES',
  ];

  const toggleFavorite = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (favorites.includes(id)) {
      setFavorites(favorites.filter((f) => f !== id));
    } else {
      setFavorites([...favorites, id]);
    }
  };

  const fetchHistory = async () => {
    try {
      const res = await apiFetch('/api/user/game-history');
      if (res.ok) {
        const data = await res.json();
        setHistory(data.history || []);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);


  // Wrap Play Game with smooth animated sequences
  const handlePlayGame = async (endpoint: string, payload: any) => {
    setError(null);
    setGameResult(null);

    if (wagerNum <= 0) {
      setError('Please enter a valid wager amount');
      return;
    }

    if (wagerNum > currentUser.tc_balance) {
      setError('Insufficient TC balance');
      return;
    }

    setLoading(true);
    setAnimating(true);

    try {
      // Trigger game-specific preliminary visual animation
      if (endpoint === 'coinflip') {
        setCoinFlipping(true);
      } else if (endpoint === 'dice') {
        setDiceRolling(true);
      } else if (endpoint === 'roulette') {
        // Spin roulette wheel
        const extraTurns = 360 * 5;
        const randomDeg = Math.floor(Math.random() * 360);
        setWheelRotation(prev => prev + extraTurns + randomDeg);
      } else if (endpoint === 'crash') {
        setCrashProgress(0);
        setDisplayMultiplier(1.0);
      }

      const res = await apiFetch(`/api/games/${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          wager_tc: wagerNum,
          ...payload,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Game execution failed');
      }

      // Animate Crash rocket climb
      if (endpoint === 'crash') {
        const targetMult = data.crashPoint || 1.5;
        const duration = 2500; // 2.5s climb
        const startTime = Date.now();

        await new Promise<void>((resolve) => {
          const interval = setInterval(() => {
            const elapsed = Date.now() - startTime;
            const pct = Math.min(100, (elapsed / duration) * 100);
            setCrashProgress(pct);
            const currentMult = 1.0 + (targetMult - 1.0) * (pct / 100);
            setDisplayMultiplier(parseFloat(currentMult.toFixed(2)));

            if (pct >= 100) {
              clearInterval(interval);
              resolve();
            }
          }, 30);
        });
      } else if (endpoint === 'coinflip') {
        await new Promise((r) => setTimeout(r, 1200));
        setCoinFlipping(false);
      } else if (endpoint === 'dice') {
        await new Promise((r) => setTimeout(r, 1000));
        setDiceRolling(false);
      } else if (endpoint === 'roulette') {
        await new Promise((r) => setTimeout(r, 2000));
      }

      setGameResult(data);
      fetchHistory();
      onRefreshUser();
    } catch (err: any) {
      setError(err.message);
      setCoinFlipping(false);
      setDiceRolling(false);
    } finally {
      setLoading(false);
      setAnimating(false);
    }
  };

  const filteredGames = gamesCatalog.filter((g) => {
    const matchesSearch = g.title.toLowerCase().includes(searchQuery.toLowerCase());
    if (!matchesSearch) return false;

    if (categoryFilter === 'ALL GAMES') return true;
    if (categoryFilter === 'TRENDING') return g.trending;
    if (categoryFilter === 'POPULAR') return true;
    if (categoryFilter === 'FAVORITES') return favorites.includes(g.id);
    return g.category === categoryFilter;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Header Hero Banner (Matching Image 3) */}
      <div className="bg-[#0d0522]/90 border border-purple-900/40 rounded-3xl p-6 sm:p-12 shadow-[0_0_50px_rgba(112,26,239,0.15)] space-y-4">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-purple-950/80 border border-purple-500/30 rounded-full">
          <Gamepad2 className="w-3.5 h-3.5 text-purple-400" />
          <span className="text-[11px] font-black tracking-widest text-purple-300 uppercase">
            TOTEMCOIN ARCADE ECOSYSTEM
          </span>
        </div>

        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight uppercase">
          6 SERVER-VALIDATED GAMES
        </h1>

        <p className="text-sm text-purple-200/70 max-w-2xl leading-relaxed">
          Choose your game, select your TC wager, and experience provable play backed by server randomness, configurable RTPs, and instant wallet payouts.
        </p>
      </div>

      {/* Catalog & Search Section */}
      {!activeGame ? (
        <div className="space-y-6">
          {/* Filter Bar & Search Input (Matching Image 3) */}
          <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
            {/* Category Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-2 lg:pb-0 scrollbar-none bg-[#0e0524]/90 p-1.5 rounded-2xl border border-purple-900/40">
              {categories.map((cat) => {
                const isActive = categoryFilter === cat;
                return (
                  <button
                    key={cat}
                    onClick={() => setCategoryFilter(cat)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-black tracking-wider whitespace-nowrap transition-all ${
                      isActive
                        ? 'bg-purple-600 text-white shadow-[0_0_12px_rgba(168,85,247,0.6)]'
                        : 'text-purple-300/70 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>

            {/* Search Input */}
            <div className="relative shrink-0 min-w-[240px]">
              <Search className="w-4 h-4 text-purple-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search game name..."
                className="w-full bg-[#0e0524]/90 border border-purple-900/40 rounded-2xl pl-10 pr-4 py-2.5 text-xs font-semibold text-white placeholder-purple-400/50 focus:outline-none focus:border-purple-500/80 transition-all"
              />
            </div>
          </div>

          {/* Games Cards Grid (Matching Image 3) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredGames.map((game) => (
              <div
                key={game.id}
                onClick={() => {
                  setActiveGame(game.id as any);
                  setGameResult(null);
                  setError(null);
                }}
                className="bg-[#0e0524]/90 border border-purple-900/40 hover:border-purple-600/50 rounded-3xl p-6 flex flex-col justify-between space-y-6 cursor-pointer hover:scale-[1.02] transition-all shadow-xl group"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="px-3 py-1 bg-purple-600/30 text-purple-300 border border-purple-500/30 rounded-xl text-[10px] font-black uppercase tracking-wider">
                        {game.category}
                      </span>
                      {game.trending && (
                        <span className="px-2.5 py-1 bg-amber-500/20 text-amber-400 border border-amber-500/30 rounded-xl text-[10px] font-black uppercase tracking-wider flex items-center gap-1">
                          <Flame className="w-3 h-3" /> TRENDING
                        </span>
                      )}
                    </div>

                    <button
                      onClick={(e) => toggleFavorite(game.id, e)}
                      className="text-purple-400/50 hover:text-amber-400 transition-colors"
                    >
                      <Star
                        className={`w-4 h-4 ${
                          favorites.includes(game.id) ? 'fill-amber-400 text-amber-400' : ''
                        }`}
                      />
                    </button>
                  </div>

                  <div className="space-y-1">
                    <h3 className="text-xl font-black text-white group-hover:text-purple-300 transition-colors">
                      {game.title}
                    </h3>
                    <p className="text-xs text-purple-200/60 leading-relaxed">{game.desc}</p>
                  </div>
                </div>

                <div className="pt-4 border-t border-purple-900/40 flex items-center justify-between text-xs font-mono">
                  <span className="text-purple-300/60 font-semibold">
                    RTP: <strong className="text-white">{game.rtp}</strong>
                  </span>
                  <span className="text-purple-400 font-black group-hover:translate-x-1 transition-transform flex items-center gap-1">
                    PLAY <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        /* Active Game Arena Mode */
        <div className="space-y-6">
          <div className="flex justify-between items-center gap-2">
            <button
              onClick={() => setActiveGame(null)}
              className="flex items-center gap-2 px-4 py-2 bg-[#0e0524] hover:bg-purple-950/60 border border-purple-900/40 rounded-xl text-xs font-extrabold text-purple-300 transition-all"
            >
              <ArrowLeft className="w-4 h-4" /> Back to Arcade Games
            </button>
            {activeGame && (
              <button
                onClick={() => setShowingInstructions(activeGame)}
                className="flex items-center gap-2 px-4 py-2 bg-purple-900/40 hover:bg-purple-800/60 border border-purple-700/50 rounded-xl text-xs font-bold text-white transition-all"
              >
                <Info className="w-4 h-4" /> How to Play
              </button>
            )}
          </div>
          
          {showingInstructions && activeGame && (
            <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-6" onClick={() => setShowingInstructions(null)}>
              <div className="bg-[#0e0524] border border-purple-500/30 rounded-3xl p-8 max-w-sm w-full space-y-4 shadow-2xl" onClick={e => e.stopPropagation()}>
                <h2 className="text-xl font-black text-white">{gameInfo[activeGame]?.title}</h2>
                <p className="text-sm text-purple-200/80">{gameInfo[activeGame]?.text}</p>
                <button onClick={() => setShowingInstructions(null)} className="w-full py-3 bg-purple-600 rounded-xl text-xs font-bold text-white">Got it</button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Active Game Area */}
            <div className={`lg:col-span-8 bg-[#0e0524]/90 border border-purple-900/40 rounded-3xl flex flex-col relative shadow-2xl overflow-hidden ${activeGame === 'blackjack' ? 'p-0 border-none bg-transparent' : 'p-6 gap-6'}`}>
              {/* Wager Controls */}
              {activeGame !== 'mines' && activeGame !== 'crash' && activeGame !== 'blackjack' && (
                <div className="flex flex-wrap items-center justify-between gap-4 bg-[#140833] p-4 rounded-2xl border border-purple-900/40">
                  <div>
                    <span className="text-[10px] uppercase tracking-widest text-purple-300 opacity-70 block font-bold">
                      Wager Amount (TC)
                    </span>
                    <div className="flex items-center gap-2 mt-1">
                      <input
                        type="text"
                        value={wager}
                        onChange={(e) => setWager(e.target.value)}
                        className="bg-[#09021a] border border-purple-800/40 rounded-xl px-3 py-1.5 text-sm font-mono text-white outline-none w-32 focus:border-purple-500"
                      />
                      <div className="flex gap-1">
                        <button
                          onClick={() => setWager((wagerNum / 2).toFixed(2))}
                          className="px-2 py-1 bg-white/10 hover:bg-white/20 rounded-lg text-[10px] font-mono font-bold text-white"
                        >
                          1/2
                        </button>
                        <button
                          onClick={() => setWager((wagerNum * 2).toFixed(2))}
                          className="px-2 py-1 bg-white/10 hover:bg-white/20 rounded-lg text-[10px] font-mono font-bold text-white"
                        >
                          2X
                        </button>
                        <button
                          onClick={() => setWager((currentUser?.tc_balance || 0).toFixed(2))}
                          className="px-2 py-1 bg-purple-500/20 hover:bg-purple-500/30 text-purple-300 border border-purple-500/30 rounded-lg text-[10px] font-mono font-bold"
                        >
                          MAX
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="text-[10px] uppercase tracking-widest text-purple-300 opacity-70 block">
                      Available TC Balance
                    </span>
                    <span className="text-sm font-mono font-bold text-purple-300">
                      {(currentUser?.tc_balance || 0).toFixed(2)} TC
                    </span>
                  </div>
                </div>
              )}

              {error && (
                <div className="p-3 bg-red-500/20 border border-red-500/40 rounded-2xl text-xs font-semibold text-red-200">
                  ⚠️ {error}
                </div>
              )}

              {/* GAME 3: ROULETTE / JACKPOT WITH SPINNING WHEEL */}
              {activeGame === 'roulette' && (
                <div className="flex flex-col items-center justify-center py-6 gap-6">
                  <div className="flex gap-3">
                    <button
                      onClick={() => setRouletteBet('red')}
                      className={`px-5 py-2.5 rounded-2xl border font-bold text-xs uppercase cursor-pointer ${
                        rouletteBet === 'red' ? 'bg-red-600 border-red-400 text-white' : 'bg-white/5 border-white/10 text-purple-200/60'
                      }`}
                    >
                      🔴 RED (2X)
                    </button>
                    <button
                      onClick={() => setRouletteBet('green')}
                      className={`px-5 py-2.5 rounded-2xl border font-bold text-xs uppercase cursor-pointer ${
                        rouletteBet === 'green' ? 'bg-green-600 border-green-400 text-white' : 'bg-white/5 border-white/10 text-purple-200/60'
                      }`}
                    >
                      🟢 GREEN (14X)
                    </button>
                    <button
                      onClick={() => setRouletteBet('black')}
                      className={`px-5 py-2.5 rounded-2xl border font-bold text-xs uppercase cursor-pointer ${
                        rouletteBet === 'black' ? 'bg-gray-800 border-gray-600 text-white' : 'bg-white/5 border-white/10 text-purple-200/60'
                      }`}
                    >
                      ⚫ BLACK (2X)
                    </button>
                  </div>

                  {/* Physical Wheel with Indicator */}
                  <div className="relative flex flex-col items-center justify-center py-2">
                    {/* Top Pointer Needle */}
                    <div className="w-0 h-0 border-l-[10px] border-l-transparent border-r-[10px] border-r-transparent border-t-[18px] border-t-amber-400 z-10 -mb-2 drop-shadow-[0_2px_8px_rgba(245,158,11,0.8)]" />

                    <div
                      style={{ transform: `rotate(${wheelRotation}deg)` }}
                      className="w-48 h-48 rounded-full border-4 border-amber-400 bg-conic-gradient shadow-[0_0_40px_rgba(168,85,247,0.4)] flex items-center justify-center transition-all duration-[2000ms] ease-out relative overflow-hidden"
                    >
                      {/* Wheel Segments SVG backdrop */}
                      <svg viewBox="0 0 100 100" className="w-full h-full">
                        <circle cx="50" cy="50" r="48" fill="#1e1145" stroke="#f59e0b" strokeWidth="2" />
                        {/* Red, Black & Green Slices */}
                        <path d="M50,50 L50,2 A48,48 0 0,1 84,16 Z" fill="#ef4444" />
                        <path d="M50,50 L84,16 A48,48 0 0,1 98,50 Z" fill="#1f2937" />
                        <path d="M50,50 L98,50 A48,48 0 0,1 84,84 Z" fill="#ef4444" />
                        <path d="M50,50 L84,84 A48,48 0 0,1 50,98 Z" fill="#1f2937" />
                        <path d="M50,50 L50,98 A48,48 0 0,1 16,84 Z" fill="#ef4444" />
                        <path d="M50,50 L16,84 A48,48 0 0,1 2,50 Z" fill="#22c55e" /> {/* GREEN */}
                        <path d="M50,50 L2,50 A48,48 0 0,1 16,16 Z" fill="#1f2937" />
                        <path d="M50,50 L16,16 A48,48 0 0,1 50,2 Z" fill="#ef4444" />
                      </svg>
                      <div className="absolute w-14 h-14 rounded-full bg-gradient-to-br from-purple-900 to-black border-2 border-amber-400 flex items-center justify-center font-black text-amber-300 text-xs shadow-inner">
                        JACKPOT
                      </div>
                    </div>
                  </div>

                  {gameResult && (
                    <div className={`text-sm font-bold font-mono ${gameResult.result === 'WIN' ? 'text-green-400' : 'text-red-400'}`}>
                      Landed on <strong className="uppercase">{gameResult.winningColor} (#{gameResult.winningNumber})</strong>!{' '}
                      {gameResult.result === 'WIN' ? (
                        <span className="flex items-center gap-1">
                          🎉 WON +{gameResult.payout} <CurrencyIcon size={12} />
                        </span>
                      ) : '❌ LOST'}
                    </div>
                  )}

                  <button
                    onClick={() => handlePlayGame('roulette', { bet_type: rouletteBet })}
                    disabled={loading}
                    className="w-full py-4 bg-purple-600 hover:bg-purple-500 rounded-2xl text-xs font-bold uppercase tracking-widest text-white shadow-[0_0_20px_rgba(168,85,247,0.5)] transition-all cursor-pointer disabled:opacity-50"
                  >
                    {loading ? 'Spinning Wheel...' : 'SPIN JACKPOT'}
                  </button>
                </div>
              )}

              {/* GAME 5: MINES / PAPER GAME GRID */}
              {activeGame === 'mines' && (
                <Mines 
                  currentUser={currentUser} 
                  onRefreshUser={onRefreshUser} 
                  defaultWager={wager} 
                />
              )}

              {/* GAME 6: BLACKJACK */}
              {activeGame === 'blackjack' && (
                <Blackjack 
                  currentUser={currentUser} 
                  onRefreshUser={onRefreshUser} 
                />
              )}
              {/* GAME 7: JACKPOT */}
              {activeGame === 'jackpot' && (
                <Jackpot handlePlayGame={handlePlayGame} loading={loading} />
              )}
              {/* GAME 8: CRASH */}
              {activeGame === 'crash' && (
                <Crash 
                  currentUser={currentUser} 
                  onRefreshUser={onRefreshUser} 
                  defaultWager={wager} 
                />
              )}
              {/* GAME 9: DOUBLE */}
              {activeGame === 'double' && (
                <DoubleOrNothing handlePlayGame={handlePlayGame} loading={loading} />
              )}

            </div>

            {/* Live History Ledger */}
            <div className="lg:col-span-4 bg-[#0e0524]/90 border border-purple-900/40 rounded-3xl p-5 space-y-4">
              <h3 className="text-xs uppercase tracking-widest text-purple-300 font-bold">
                Your Live Game History
              </h3>
              <div className="space-y-2.5 font-mono text-xs max-h-[420px] overflow-y-auto pr-1">
                {history.length === 0 ? (
                  <p className="text-xs text-purple-300/50 italic">No games played yet.</p>
                ) : (
                  history.map((item) => (
                    <div
                      key={item.id}
                      className="p-3 rounded-2xl bg-[#140833] border border-purple-900/30 flex justify-between items-center"
                    >
                      <div>
                        <div className="font-bold text-white">{item.game}</div>
                        <span className="text-[10px] text-purple-300/60 flex items-center gap-1">
                          Wager: {item.wager_tc} <CurrencyIcon size={10} />
                        </span>
                      </div>
                      <div className="text-right">
                        <span className={`font-bold flex items-center justify-end gap-1 ${item.result === 'WIN' ? 'text-emerald-400' : 'text-red-400'}`}>
                          {item.result === 'WIN' ? (
                            <>
                              +{(Number(item.payout_tc) || 0).toFixed(2)} <CurrencyIcon size={10} />
                            </>
                          ) : (
                            <>
                              0 <CurrencyIcon size={10} />
                            </>
                          )}
                        </span>
                        <span className="text-[9px] text-purple-300/50">
                          {new Date(item.created_at).toLocaleTimeString()}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

