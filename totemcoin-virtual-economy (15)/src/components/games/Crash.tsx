import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useSoundManager } from '../../lib/soundManager';
import { Bomb, Rocket, History, Users, ShieldCheck, TrendingUp, Info } from 'lucide-react';
import { CurrencyIcon } from '../CurrencyIcon';

interface PlayerBet {
  userId: string;
  username: string;
  amount: number;
  autoCashout: number | null;
  cashedOutMultiplier: number | null;
  payout: number | null;
}

interface CrashProps {
  currentUser: any;
  onRefreshUser: () => void;
  defaultWager: string;
}

import { parseWager } from '../../lib/utils';

export const Crash: React.FC<CrashProps> = ({ currentUser, onRefreshUser, defaultWager }) => {
  const { playSound } = useSoundManager();
  const [gameState, setGameState] = useState<'PREPARING' | 'IN_PROGRESS' | 'CRASHED'>('PREPARING');
  const [multiplier, setMultiplier] = useState(1.0);
  const [timer, setTimer] = useState(10.0);
  const [history, setHistory] = useState<number[]>([]);
  const [players, setPlayers] = useState<PlayerBet[]>([]);
  
  const [betAmount, setBetAmount] = useState(defaultWager);
  const [autoCashout, setAutoCashout] = useState('2.00');
  const [isBetting, setIsBetting] = useState(false);
  const [isCashingOut, setIsCashingOut] = useState(false);
  const isBettingRef = useRef(false);
  
  useEffect(() => {
    isBettingRef.current = isBetting;
  }, [isBetting]);

  const [hasBet, setHasBet] = useState(false);
  const [cashedOut, setCashedOut] = useState(false);

  const socketRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    if (!currentUser) return;

    // Determine the protocol (ws or wss)
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const host = window.location.host;
    let socket: WebSocket;

    try {
      socket = new WebSocket(`${protocol}//${host}`);
    } catch (e) {
      console.error('WebSocket creation error:', e);
      return;
    }

    socket.onopen = () => {
      console.log('Crash Socket Connected');
      // Send auth token if available
      const token = localStorage.getItem('totem_token');
      if (token) {
        socket.send(JSON.stringify({ type: 'AUTH', token }));
      }
    };

    socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'CRASH_TICK') {
          const payload = data.payload;
          if (!payload) return;
          
          setGameState(payload.state);
          setMultiplier(payload.multiplier);
          setTimer(payload.timer);
          setHistory(payload.history);
          setPlayers(payload.players || []);

          // Authoritative check if I'm in the game
          if (currentUser) {
            const allPlayers = [...(payload.players || []), ...(payload.pendingPlayers || [])];
            const me = allPlayers.find((p: any) => p.userId === currentUser.id);
            
            if (me) {
              setHasBet(true);
              setIsBetting(false);
              if (me.cashedOutMultiplier) setCashedOut(true);
            } else {
              // Only reset if we are in PREPARING and not betting
              if (payload.state === 'PREPARING' && !isBettingRef.current) {
                setHasBet(false);
                setCashedOut(false);
              }
            }
          }
        }
        
        if (data.type === 'BET_PLACED') {
          setHasBet(true);
          setIsBetting(false);
          playSound('button_click');
          onRefreshUser();
        }

        if (data.type === 'CASHED_OUT') {
          setCashedOut(true);
          setIsCashingOut(false);
          setIsBetting(false);
          playSound('cashout');
          onRefreshUser();
        }

        if (data.type === 'ERROR') {
          if (data.payload === 'Invalid cashout' && cashedOut) {
            // Ignore if we already know we cashed out
            setIsCashingOut(false);
            return;
          }
          console.error('Crash Error:', data.payload);
          setIsBetting(false);
          setIsCashingOut(false);
        }
      } catch (e) {
        console.error('Crash socket parse error:', e);
      }
    };

    socket.onerror = (error) => {
      console.error('Crash WebSocket error:', error);
      setIsBetting(false);
      setIsCashingOut(false);
    };

    socket.onclose = () => {
      console.log('Crash Socket Disconnected');
    };

    socketRef.current = socket;

    return () => {
      if (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING) {
        socket.close();
      }
    };
  }, [currentUser?.id, onRefreshUser, playSound]);

  const handlePlaceBet = () => {
    if (!socketRef.current || socketRef.current.readyState !== WebSocket.OPEN || isBetting || hasBet) return;
    
    const amount = parseWager(betAmount);
    const auto = parseFloat(autoCashout);
    if (isNaN(amount) || amount <= 0 || (currentUser && amount > currentUser.tc_balance)) return;

    setIsBetting(true);
    const token = localStorage.getItem('totem_token');
    try {
      socketRef.current.send(JSON.stringify({
        type: 'PLACE_BET',
        token,
        payload: {
          amount,
          autoCashout: isNaN(auto) || auto <= 1.01 ? null : auto
        }
      }));
    } catch (e) {
      console.error('Failed to send bet:', e);
      setIsBetting(false);
    }
  };

  const handleCashout = () => {
    if (!socketRef.current || socketRef.current.readyState !== WebSocket.OPEN || cashedOut || isCashingOut || !hasBet || gameState !== 'IN_PROGRESS') return;
    
    setIsCashingOut(true);
    const token = localStorage.getItem('totem_token');
    try {
      socketRef.current.send(JSON.stringify({
        type: 'CASHOUT',
        token
      }));
    } catch (e) {
      console.error('Failed to send cashout:', e);
      setIsCashingOut(false);
    }
  };

  const totalBets = players.reduce((sum, p) => sum + p.amount, 0);

  return (
    <div className="flex flex-col gap-6">
      {/* History Bar */}
      <div className="flex items-center gap-3 bg-[#110a26]/80 p-3 rounded-2xl border border-white/5 overflow-x-auto no-scrollbar">
        <History className="w-4 h-4 text-white/40 ml-1" />
        <div className="flex gap-2">
          {history.map((val, i) => (
            <div 
              key={i} 
              className={`px-4 py-1.5 rounded-full text-[11px] font-black border transition-all ${
                val >= 10 ? 'bg-[#a855f7]/20 border-[#a855f7]/40 text-[#a855f7]' :
                val >= 2 ? 'bg-[#10b981]/20 border-[#10b981]/40 text-[#10b981]' :
                'bg-[#f43f5e]/20 border-[#f43f5e]/40 text-[#f43f5e]'
              }`}
            >
              {val.toFixed(2)}x
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Sidebar Controls */}
        <div className="w-full lg:w-[320px] flex flex-col gap-6">
          <div className="bg-[#1a1233]/90 border border-white/5 rounded-[24px] p-6 space-y-6 shadow-2xl">
            {/* Bet Amount */}
            <div className="space-y-3">
              <label className="text-[11px] font-bold uppercase tracking-wider text-white/50 ml-1">Bet Amount</label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2">
                    <CurrencyIcon size={14} />
                  </div>
                  <input
                    type="text"
                    value={betAmount}
                    onChange={(e) => setBetAmount(e.target.value)}
                    disabled={hasBet && gameState !== 'CRASHED'}
                    className="w-full bg-[#0d071f] border border-white/10 rounded-xl pl-10 pr-4 py-4 text-sm font-mono text-white outline-none focus:border-[#a855f7] transition-all disabled:opacity-50"
                  />
                </div>
                <div className="flex gap-1">
                  <button onClick={() => setBetAmount((parseWager(betAmount) + 100000).toString())} className="px-3 py-2 text-[10px] font-bold rounded-lg bg-white/5 border border-white/5 hover:bg-white/10 transition-all text-white/70">+100K</button>
                  <button onClick={() => setBetAmount((parseWager(betAmount) / 2).toFixed(2))} className="px-3 py-2 text-[10px] font-bold rounded-lg bg-white/5 border border-white/5 hover:bg-white/10 transition-all text-white/70">1/2</button>
                  <button onClick={() => setBetAmount((parseWager(betAmount) * 2).toFixed(2))} className="px-3 py-2 text-[10px] font-bold rounded-lg bg-white/5 border border-white/5 hover:bg-white/10 transition-all text-white/70">2x</button>
                </div>
              </div>
            </div>

            {/* Auto Cashout */}
            <div className="space-y-3">
              <label className="text-[11px] font-bold uppercase tracking-wider text-white/50 ml-1">Auto Cashout</label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-white/30 font-mono text-sm">x</span>
                <input
                  type="text"
                  value={autoCashout}
                  onChange={(e) => setAutoCashout(e.target.value)}
                  disabled={hasBet && gameState !== 'CRASHED'}
                  className="w-full bg-[#0d071f] border border-white/10 rounded-xl pl-8 pr-4 py-4 text-sm font-mono text-white outline-none focus:border-[#a855f7] transition-all disabled:opacity-50"
                />
              </div>
            </div>

            {/* Bet Button */}
            {hasBet && !cashedOut && gameState === 'IN_PROGRESS' ? (
              <button
                onClick={handleCashout}
                disabled={isCashingOut}
                className="w-full py-5 bg-[#10b981] hover:bg-[#059669] text-white rounded-xl text-[13px] font-black uppercase tracking-[0.1em] transition-all shadow-lg shadow-emerald-500/20 disabled:opacity-70"
              >
                {isCashingOut ? 'Cashing out...' : `CASHOUT (${(parseWager(betAmount) * multiplier).toFixed(2)})`}
              </button>
            ) : (
              <button
                onClick={handlePlaceBet}
                disabled={isBetting || hasBet}
                className={`w-full py-5 rounded-xl text-[13px] font-black uppercase tracking-[0.1em] transition-all shadow-xl ${
                  hasBet ? 'bg-white/10 text-white/40 cursor-default' : 'bg-[#10b981] hover:bg-[#059669] text-white shadow-emerald-500/20'
                } disabled:opacity-50 disabled:grayscale`}
              >
                {isBetting ? 'Processing...' : hasBet ? 'BET QUEUED' : gameState === 'IN_PROGRESS' ? 'BET FOR NEXT ROUND' : 'PLACE BET'}
              </button>
            )}
          </div>

          {/* Players List */}
          <div className="bg-[#1a1233]/80 border border-white/5 rounded-[24px] flex-1 flex flex-col min-h-[300px] overflow-hidden shadow-2xl">
            <div className="p-5 border-b border-white/5 flex items-center justify-between">
              <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-white/40">
                <Users className="w-4 h-4" /> {players.length} Players
              </div>
              <div className="text-[11px] font-mono text-white/40 flex items-center gap-1.5">
                Total: <CurrencyIcon size={12} /> {totalBets.toLocaleString()}
              </div>
            </div>
            <div className="flex-1 overflow-y-auto no-scrollbar p-3 space-y-2">
              {players.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-[11px] uppercase font-bold text-white/10 gap-2">
                   No players at the table
                </div>
              ) : (
                players.map((p, i) => (
                  <div key={i} className="flex items-center justify-between p-3 rounded-xl bg-white/[0.02] border border-white/5">
                    <span className="text-xs font-medium text-white/60">{p.username}</span>
                    <div className="flex items-center gap-2">
                      {p.cashedOutMultiplier && <span className="text-xs font-black text-[#10b981]">{p.cashedOutMultiplier.toFixed(2)}x</span>}
                      <span className="text-xs font-mono text-white/80 flex items-center gap-1">
                        <CurrencyIcon size={10} /> {p.amount.toLocaleString()}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Game Stage Area */}
        <div className="flex-1 bg-[#1a1233]/80 border border-white/5 rounded-[32px] p-10 flex flex-col items-center justify-center relative overflow-hidden min-h-[600px] shadow-2xl">
          <AnimatePresence mode="wait">
            {gameState === 'PREPARING' && (
              <motion.div 
                key="preparing"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.05 }}
                className="flex flex-col items-center gap-10 text-center"
              >
                <div className="space-y-4">
                   <Rocket className="w-16 h-16 text-white/20 mx-auto" />
                   <h3 className="text-[12px] font-black uppercase tracking-[0.4em] text-white/30">Preparing for Takeoff</h3>
                </div>
                
                <div className="relative">
                  <h2 className="text-9xl font-black text-white font-mono tracking-tighter relative z-10">
                    {timer.toFixed(1)}s
                  </h2>
                  <div className="absolute -bottom-6 left-0 right-0 h-1.5 bg-white/5 rounded-full overflow-hidden">
                    <motion.div 
                      initial={{ width: '100%' }}
                      animate={{ width: '0%' }}
                      transition={{ duration: timer, ease: 'linear' }}
                      className="h-full bg-[#a855f7] shadow-[0_0_20px_#a855f7]"
                    />
                  </div>
                </div>

                {/* Totem of Undying Representation */}
                <div className="mt-8 relative w-20 h-28">
                  <motion.div 
                    animate={{ 
                      y: [0, -8, 0],
                      filter: ["brightness(1)", "brightness(1.2)", "brightness(1)"]
                    }}
                    transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
                    className="relative w-full h-full"
                  >
                    {/* Totem Body (Golden/Yellow) */}
                    <div className="absolute inset-x-4 top-0 bottom-0 bg-[#eab308] rounded-t-full rounded-b-xl border-4 border-[#ca8a04] shadow-[0_0_20px_rgba(234,179,8,0.3)]">
                      {/* Eyes */}
                      <div className="absolute top-6 left-2 w-3 h-3 bg-[#10b981] rounded-full shadow-[0_0_8px_#10b981]" />
                      <div className="absolute top-6 right-2 w-3 h-3 bg-[#10b981] rounded-full shadow-[0_0_8px_#10b981]" />
                      {/* Arms */}
                      <div className="absolute top-10 -left-3 w-4 h-10 bg-[#eab308] border-4 border-[#ca8a04] rounded-full rotate-[15deg]" />
                      <div className="absolute top-10 -right-3 w-4 h-10 bg-[#eab308] border-4 border-[#ca8a04] rounded-full -rotate-[15deg]" />
                    </div>
                  </motion.div>
                </div>
              </motion.div>
            )}

            {gameState === 'IN_PROGRESS' && (
              <motion.div 
                key="running"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex flex-col items-center gap-4"
              >
                <motion.div 
                  animate={{ y: [0, -10, 0], scale: [1, 1.05, 1] }}
                  transition={{ repeat: Infinity, duration: 1.5 }}
                  className="text-8xl mb-4"
                >
                  🚀
                </motion.div>
                <motion.h1 
                  key={multiplier}
                  initial={{ scale: 1.1 }}
                  animate={{ scale: 1 }}
                  className="text-8xl font-black text-white tracking-tighter"
                >
                  {multiplier.toFixed(2)}x
                </motion.h1>
                <div className="flex items-center gap-2 text-[10px] font-bold text-emerald-400 uppercase tracking-widest bg-emerald-400/10 px-3 py-1 rounded-full border border-emerald-400/20">
                  <TrendingUp className="w-3 h-3" /> Rocket Climbing
                </div>
              </motion.div>
            )}

            {gameState === 'CRASHED' && (
              <motion.div 
                key="crashed"
                initial={{ opacity: 0, scale: 0.5 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex flex-col items-center gap-4 text-center"
              >
                <motion.div 
                  animate={{ 
                    scale: [1, 1.2, 1],
                    filter: ["brightness(1) saturate(1)", "brightness(2) saturate(2)", "brightness(1) saturate(1)"]
                  }}
                  transition={{ duration: 0.3 }}
                  className="relative w-16 h-20 mb-2"
                >
                  <div className="absolute inset-0 bg-[#eab308] rounded-t-full rounded-b-xl border-4 border-[#ca8a04] shadow-[0_0_40px_#ca8a04]">
                    <div className="absolute top-4 left-1.5 w-2 h-2 bg-[#10b981] rounded-full shadow-[0_0_10px_#10b981]" />
                    <div className="absolute top-4 right-1.5 w-2 h-2 bg-[#10b981] rounded-full shadow-[0_0_10px_#10b981]" />
                  </div>
                </motion.div>
                <h2 className="text-[11px] font-black uppercase tracking-[0.4em] text-red-400/60">Totem Activated</h2>
                <h1 className="text-8xl font-black text-red-500 tracking-tighter">{multiplier.toFixed(2)}x</h1>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Footer Info */}
          <div className="absolute bottom-8 left-0 right-0 flex justify-between px-10 text-[10px] font-bold text-white/20 uppercase tracking-widest">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500/40" /> Provably Fair
            </div>
            <div className="flex items-center gap-2">
              <Info className="w-3.5 h-3.5" /> Hash: 3a3078b71...
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
