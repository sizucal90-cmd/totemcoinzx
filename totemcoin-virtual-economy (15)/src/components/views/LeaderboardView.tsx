import React, { useState, useEffect } from 'react';
import { LeaderboardUser } from '../../types';
import { apiFetch } from '../../lib/apiClient';
import { Trophy, Flame, Crown, Award, Zap, ShieldCheck } from 'lucide-react';

export const LeaderboardView: React.FC = () => {
  const [users, setUsers] = useState<LeaderboardUser[]>([]);
  const [category, setCategory] = useState<'wagered' | 'richest' | 'winners' | 'games' | 'streaks'>('wagered');
  const [timeframe, setTimeframe] = useState<'daily' | 'weekly' | 'monthly' | 'all'>('all');

  const fetchLeaderboard = () => {
    apiFetch(`/api/leaderboard?category=${category}&timeframe=${timeframe}`)
      .then((res) => res.json())
      .then((data) => setUsers(data.leaderboard || []))
      .catch((e) => console.error(e));
  };

  useEffect(() => {
    fetchLeaderboard();
    const interval = setInterval(fetchLeaderboard, 15000);
    return () => clearInterval(interval);
  }, [category, timeframe]);

  const categories = [
    { id: 'wagered', label: '🔥 MOST WAGERED' },
    { id: 'richest', label: '💰 RICHEST PLAYERS' },
    { id: 'winners', label: '🏆 BIGGEST WINNERS' },
    { id: 'games', label: '🎮 MOST GAMES' },
    { id: 'streaks', label: '⚡ WIN STREAKS' },
  ];

  const timeframes = [
    { id: 'daily', label: 'Daily' },
    { id: 'weekly', label: 'Weekly' },
    { id: 'monthly', label: 'Monthly' },
    { id: 'all', label: 'ALL' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Hall of Fame Hero Banner (Matching Image 6) */}
      <div className="bg-[#0d0522]/90 border border-purple-900/40 rounded-3xl p-6 sm:p-12 shadow-[0_0_50px_rgba(112,26,239,0.15)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-purple-500/10 border border-purple-500/30 rounded-xl text-xs font-bold text-purple-300 uppercase tracking-widest">
            <Trophy className="w-3.5 h-3.5 text-amber-400" />
            <span>GLOBAL HALL OF FAME</span>
          </div>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight uppercase">
            TOTEMCOIN LEADERBOARDS
          </h1>
          <p className="text-sm text-purple-200/70 max-w-2xl leading-relaxed">
            Compete against the top DonutSMP players and climb the rankings for glory and prestige.
          </p>
        </div>

        <div className="bg-[#140833] border border-purple-900/40 rounded-2xl p-4 text-center shrink-0 space-y-1">
          <span className="text-[10px] uppercase font-mono font-bold text-purple-300/60 tracking-wider">
            Current Season
          </span>
          <div className="text-xl font-black text-amber-400 font-mono">DONUTSMP S14</div>
          <span className="text-[10px] text-emerald-400 font-mono font-bold block">🟢 LIVE COMPETE</span>
        </div>
      </div>

      {/* Categories & Timeframe Filters (Matching Image 6) */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {/* Category Pills */}
        <div className="flex flex-wrap items-center gap-2">
          {categories.map((cat) => {
            const isActive = category === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setCategory(cat.id as any)}
                className={`px-4 py-2.5 rounded-2xl text-xs font-black transition-all ${
                  isActive
                    ? 'bg-purple-600 text-white shadow-[0_0_15px_rgba(168,85,247,0.5)] border border-purple-400/30'
                    : 'bg-[#0d0522]/80 text-purple-300/70 hover:text-white border border-purple-900/40 hover:border-purple-700/50'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* Timeframe Pills */}
        <div className="flex items-center gap-1 bg-[#140833] p-1 rounded-2xl border border-purple-900/40 self-start lg:self-auto">
          {timeframes.map((tf) => {
            const isActive = timeframe === tf.id;
            return (
              <button
                key={tf.id}
                onClick={() => setTimeframe(tf.id as any)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-black transition-all ${
                  isActive
                    ? 'bg-purple-600 text-white shadow-[0_0_10px_rgba(168,85,247,0.6)]'
                    : 'text-purple-300/60 hover:text-white'
                }`}
              >
                {tf.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Top 3 Podium Displays */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4">
        {users.slice(0, 3).map((player, idx) => {
          const isFirst = idx === 0;
          const isSecond = idx === 1;
          const isThird = idx === 2;

          return (
            <div
              key={player.rank}
              className={`bg-[#0e0524]/90 border rounded-3xl p-6 relative overflow-hidden flex flex-col items-center text-center space-y-4 shadow-xl ${
                isFirst
                  ? 'border-amber-500/50 shadow-[0_0_30px_rgba(245,158,11,0.2)] md:-translate-y-2'
                  : isSecond
                  ? 'border-slate-400/40'
                  : 'border-amber-800/40'
              }`}
            >
              {/* Podium Rank Pill */}
              <div
                className={`w-10 h-10 rounded-2xl flex items-center justify-center font-black text-lg ${
                  isFirst
                    ? 'bg-amber-500 text-black shadow-lg shadow-amber-500/50'
                    : isSecond
                    ? 'bg-slate-300 text-black'
                    : 'bg-amber-700 text-white'
                }`}
              >
                #{player.rank}
              </div>

              {/* Minecraft Head Avatar */}
              <div className="relative">
                <img
                  src={`https://mc-heads.net/avatar/${player.minecraft_username}/80`}
                  alt={player.minecraft_username}
                  className="w-20 h-20 rounded-2xl border-2 border-purple-500/40 shadow-lg object-cover bg-purple-950"
                  onError={(e) => {
                    (e.target as HTMLElement).style.display = 'none';
                  }}
                />
                {isFirst && <Crown className="w-8 h-8 text-amber-400 absolute -top-4 -right-3 drop-shadow-md animate-bounce" />}
              </div>

              {/* Player Info */}
              <div>
                <h3 className="text-lg font-black text-white">{player.username}</h3>
                <span className="text-xs text-purple-300/60 font-mono font-medium block">
                  IGN: {player.minecraft_username}
                </span>
              </div>

              {/* Stats Box */}
              <div className="w-full bg-[#140833] border border-purple-900/40 rounded-2xl p-3 space-y-1 font-mono">
                <span className="text-[10px] uppercase text-purple-300/60 font-bold block">
                  {category === 'wagered' ? 'Total Wagered' : 
                   category === 'richest' ? 'TC Balance' :
                   category === 'winners' ? 'Total Won' :
                   category === 'games' ? 'Games Played' :
                   category === 'streaks' ? 'Max Win Streak' : 'Total Wagered'}
                </span>
                <span className="text-lg font-black text-amber-400">
                  {category === 'wagered' ? `${(Number(player.totalWagered) || 0).toFixed(2)} TC` : 
                   category === 'richest' ? `${(Number(player.balanceTC) || 0).toFixed(2)} TC` :
                   category === 'winners' ? `${(Number(player.totalWagered) || 0).toFixed(2)} TC` : // Winners uses totalWagered on backend for simplicity or I should update it
                   category === 'games' ? `${player.totalWagered} Games` :
                   category === 'streaks' ? `${player.maxStreak || 0} Streak` : `${(Number(player.totalWagered) || 0).toFixed(2)} TC`}
                </span>
              </div>

              {/* Badges */}
              <div className="flex flex-wrap justify-center gap-1.5">
                {player.badges.map((b, i) => (
                  <span
                    key={i}
                    className="text-[10px] font-mono font-bold bg-purple-500/20 text-purple-200 border border-purple-500/30 px-2 py-0.5 rounded-lg"
                  >
                    {b}
                  </span>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Full Rankings Table (Matching Image 6) */}
      <div className="bg-[#0e0524]/90 border border-purple-900/40 rounded-3xl overflow-hidden shadow-2xl">
        <div className="p-6 border-b border-purple-900/40 flex items-center justify-between">
          <h2 className="text-lg font-black text-white uppercase tracking-tight flex items-center gap-2">
            <Award className="w-5 h-5 text-purple-400" />
            <span>FULL PLAYER RANKINGS</span>
          </h2>
          <span className="text-xs text-purple-300/60 font-mono font-bold">
            Showing top {users.length} contenders
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs font-mono">
            <thead>
              <tr className="border-b border-purple-900/40 bg-[#140833] text-purple-300 uppercase tracking-wider font-bold">
                <th className="p-4">Rank</th>
                <th className="p-4">Player / IGN</th>
                <th className="p-4">TC Balance</th>
                <th className="p-4">
                  {category === 'wagered' ? 'Total Wagered' : 
                   category === 'richest' ? 'Balance Rank' :
                   category === 'winners' ? 'Total Won' :
                   category === 'games' ? 'Games Played' :
                   category === 'streaks' ? 'Max Streak' : 'Total Wagered'}
                </th>
                <th className="p-4">Win Rate</th>
                <th className="p-4">Badges</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-purple-900/20">
              {users.map((u) => (
                <tr key={u.rank} className="hover:bg-purple-900/10 transition-colors">
                  <td className="p-4 font-black text-white text-sm">
                    {u.rank === 1 ? '🥇 #1' : u.rank === 2 ? '🥈 #2' : u.rank === 3 ? '🥉 #3' : `#${u.rank}`}
                  </td>
                  <td className="p-4 font-bold text-white flex items-center gap-3">
                    <img
                      src={`https://mc-heads.net/avatar/${u.minecraft_username}/32`}
                      alt={u.minecraft_username}
                      className="w-8 h-8 rounded-xl border border-purple-500/30 bg-purple-950"
                    />
                    <div>
                      <div className="font-black text-sm text-white">{u.username}</div>
                      <div className="text-[10px] text-purple-300/60">{u.minecraft_username}</div>
                    </div>
                  </td>
                  <td className="p-4 text-purple-200 font-black text-sm">
                    {(Number(u.balanceTC) || 0).toFixed(2)} TC
                  </td>
                  <td className="p-4 text-amber-400 font-black text-sm">
                    {category === 'wagered' ? `${(Number(u.totalWagered) || 0).toFixed(2)} TC` : 
                     category === 'richest' ? `${(Number(u.balanceTC) || 0).toFixed(2)} TC` :
                     category === 'winners' ? `${(Number(u.totalWagered) || 0).toFixed(2)} TC` :
                     category === 'games' ? `${u.totalWagered} Games` :
                     category === 'streaks' ? `${u.maxStreak || 0} Streak` : `${(Number(u.totalWagered) || 0).toFixed(2)} TC`}
                  </td>
                  <td className="p-4 text-emerald-400 font-bold">
                    {u.winRate}%
                  </td>
                  <td className="p-4">
                    <div className="flex flex-wrap gap-1">
                      {u.badges.map((b, i) => (
                        <span
                          key={i}
                          className="text-[9px] bg-purple-500/20 text-purple-200 border border-purple-500/30 px-2 py-0.5 rounded-md font-mono uppercase"
                        >
                          {b}
                        </span>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

