import React, { useState, useEffect } from 'react';
import { NavTab, UserProfile } from '../../types';
import { apiFetch } from '../../lib/apiClient';
import { Sparkles, MessageSquare, Calendar, Users, Gamepad2, Trophy, ArrowRight, Zap, Megaphone, ThumbsUp, Plus, Send, Check } from 'lucide-react';

interface CommunityViewProps {
  currentUser?: UserProfile | null;
  setActiveTab: (tab: NavTab) => void;
}

interface ForumPost {
  id: string;
  user_id: string;
  username: string;
  role: string;
  title: string;
  content: string;
  category: string;
  likes: string[];
  replies_count: number;
  created_at: string;
}

export const CommunityView: React.FC<CommunityViewProps> = ({ currentUser, setActiveTab }) => {
  const [posts, setPosts] = useState<ForumPost[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [showPostForm, setShowPostForm] = useState(false);

  // New Post Form
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState<'GENERAL' | 'STRATEGY' | 'TRADING' | 'SUGGESTIONS'>('GENERAL');
  const [submitting, setSubmitting] = useState(false);

  // Community Poll State
  const [pollVoted, setPollVoted] = useState<number | null>(null);
  const [pollVotes, setPollVotes] = useState({ 0: 142, 1: 89, 2: 215 });

  const fetchPosts = async () => {
    try {
      const res = await apiFetch('/api/community/posts');
      if (res.ok) {
        const data = await res.json();
        setPosts(data.posts || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingPosts(false);
    }
  };

  useEffect(() => {
    fetchPosts();
  }, []);

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;

    setSubmitting(true);
    try {
      const res = await apiFetch('/api/community/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, content, category }),
      });

      if (res.ok) {
        setTitle('');
        setContent('');
        setShowPostForm(false);
        fetchPosts();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSubmitting(false);
    }
  };

  const handleLikePost = async (postId: string) => {
    if (!currentUser) return;
    try {
      const res = await apiFetch(`/api/community/posts/${postId}/like`, { method: 'POST' });
      if (res.ok) {
        fetchPosts();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleVotePoll = (optionIndex: number) => {
    if (pollVoted !== null) return;
    setPollVoted(optionIndex);
    setPollVotes(prev => ({
      ...prev,
      [optionIndex]: (prev[optionIndex as keyof typeof prev] || 0) + 1
    }));
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Community Banner Hero */}
      <div className="bg-[#0d0522]/90 border border-purple-900/40 rounded-3xl p-6 sm:p-12 shadow-[0_0_50px_rgba(112,26,239,0.15)] space-y-6">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-purple-950/80 border border-purple-500/30 rounded-full">
          <Sparkles className="w-3.5 h-3.5 text-purple-400" />
          <span className="text-[11px] font-black tracking-widest text-purple-300 uppercase">
            TOTEMCOIN COMMUNITY HUB
          </span>
        </div>

        <div className="space-y-2">
          <h1 className="text-4xl sm:text-5xl font-black text-white tracking-tight uppercase">
            THE TOTEM HUB
          </h1>
          <p className="text-sm text-purple-200/70 max-w-2xl leading-relaxed">
            Connect with DonutSMP players, participate in live events, create forum posts, vote on server polls, and climb the ranks!
          </p>
        </div>

        <div className="flex flex-wrap gap-4 pt-2">
          <button
            onClick={() => setActiveTab('chat')}
            className="px-6 py-3 bg-purple-600 hover:bg-purple-500 text-white font-black text-xs uppercase tracking-wider rounded-2xl shadow-[0_0_20px_rgba(168,85,247,0.5)] flex items-center gap-2 transition-all"
          >
            <MessageSquare className="w-4 h-4" />
            <span>Open Totem Chat</span>
          </button>

          <button
            onClick={() => setActiveTab('events')}
            className="px-6 py-3 bg-[#140833] hover:bg-[#1f0d4a] text-white font-black text-xs uppercase tracking-wider rounded-2xl border border-purple-800/50 flex items-center gap-2 transition-all"
          >
            <Calendar className="w-4 h-4 text-purple-400" />
            <span>View Events</span>
          </button>
        </div>
      </div>

      {/* 4 Community Quick Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#0e0524]/90 border border-purple-900/40 rounded-2xl p-5 flex items-center justify-between shadow-lg">
          <div className="space-y-1">
            <span className="text-[10px] font-black tracking-widest text-purple-300/60 uppercase">
              ONLINE MEMBERS
            </span>
            <div className="text-2xl font-black text-white">42</div>
            <div className="text-[10px] font-bold text-emerald-400 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Live Active
            </div>
          </div>
          <Users className="w-6 h-6 text-purple-400/60" />
        </div>

        <div className="bg-[#0e0524]/90 border border-purple-900/40 rounded-2xl p-5 flex items-center justify-between shadow-lg">
          <div className="space-y-1">
            <span className="text-[10px] font-black tracking-widest text-purple-300/60 uppercase">
              FORUM DISCUSSIONS
            </span>
            <div className="text-2xl font-black text-white">{posts.length}</div>
            <div className="text-[10px] font-bold text-purple-400">DonutSMP Trading & Tips</div>
          </div>
          <MessageSquare className="w-6 h-6 text-purple-400/60" />
        </div>

        <div className="bg-[#0e0524]/90 border border-purple-900/40 rounded-2xl p-5 flex items-center justify-between shadow-lg">
          <div className="space-y-1">
            <span className="text-[10px] font-black tracking-widest text-purple-300/60 uppercase">
              GAMES PLAYED
            </span>
            <div className="text-2xl font-black text-white">1,420</div>
            <div className="text-[10px] font-bold text-purple-400">Across 6 Arena Games</div>
          </div>
          <Gamepad2 className="w-6 h-6 text-purple-400/60" />
        </div>

        <div className="bg-[#0e0524]/90 border border-purple-900/40 rounded-2xl p-5 flex items-center justify-between shadow-lg">
          <div className="space-y-1">
            <span className="text-[10px] font-black tracking-widest text-purple-300/60 uppercase">
              COMMUNITY POLL
            </span>
            <div className="text-2xl font-black text-white">446 Votes</div>
            <div className="text-[10px] font-bold text-amber-400">Voting Open</div>
          </div>
          <Calendar className="w-6 h-6 text-purple-400/60" />
        </div>
      </div>

      {/* Main Grid: Forum Discussions & Right Column */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (2 Cols wide) - Forum Discussions */}
        <div className="lg:col-span-2 space-y-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-black text-white tracking-wider flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-purple-400" /> FORUM DISCUSSIONS
              </h2>
              {currentUser && (
                <button
                  onClick={() => setShowPostForm(!showPostForm)}
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white font-black text-xs uppercase rounded-xl flex items-center gap-1.5 shadow-[0_0_15px_rgba(168,85,247,0.4)] transition-all"
                >
                  <Plus className="w-4 h-4" />
                  <span>{showPostForm ? 'Close Form' : 'New Post'}</span>
                </button>
              )}
            </div>

            {/* Create Post Form */}
            {showPostForm && (
              <form onSubmit={handleCreatePost} className="bg-[#12042d] border border-purple-500/40 rounded-2xl p-5 space-y-3">
                <h3 className="text-sm font-bold text-white uppercase">Start a Community Discussion</h3>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Post Title..."
                  className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-xs text-white outline-none focus:border-purple-500"
                  required
                />
                <textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Share trading strategy, questions, or ideas..."
                  className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-xs text-white outline-none focus:border-purple-500 h-24"
                  required
                />
                <div className="flex justify-between items-center">
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as any)}
                    className="bg-[#1e0a45] border border-white/10 text-xs text-white rounded-xl p-2 outline-none"
                  >
                    <option value="GENERAL">GENERAL</option>
                    <option value="STRATEGY">STRATEGY</option>
                    <option value="TRADING">TRADING</option>
                    <option value="SUGGESTIONS">SUGGESTIONS</option>
                  </select>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2.5 bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs rounded-xl flex items-center gap-1.5"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>POST</span>
                  </button>
                </div>
              </form>
            )}

            {/* Posts Feed */}
            {loadingPosts ? (
              <div className="text-center py-8 text-purple-300/50 text-xs font-mono">Loading discussions...</div>
            ) : posts.length === 0 ? (
              <div className="p-8 text-center bg-black/20 rounded-2xl border border-white/5 text-purple-300/50 text-xs">
                No forum posts yet. Be the first to start a conversation!
              </div>
            ) : (
              <div className="space-y-3">
                {posts.map((post) => {
                  const isLiked = currentUser ? post.likes?.includes(currentUser.id) : false;
                  return (
                    <div
                      key={post.id}
                      className="bg-[#0e0524]/80 border border-purple-900/40 hover:border-purple-600/40 rounded-2xl p-5 space-y-3 transition-all"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-white text-xs">{post.username}</span>
                          <span
                            className={`px-2 py-0.5 rounded text-[9px] font-mono font-bold ${
                              post.role === 'owner'
                                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                                : post.role === 'admin'
                                ? 'bg-red-500/20 text-red-300 border border-red-500/30'
                                : 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                            }`}
                          >
                            {post.role.toUpperCase()}
                          </span>
                          <span className="px-2 py-0.5 bg-white/5 text-purple-300 rounded text-[9px] font-mono">
                            {post.category}
                          </span>
                        </div>
                        <span className="text-[10px] font-mono text-purple-400/50">
                          {new Date(post.created_at).toLocaleDateString()}
                        </span>
                      </div>

                      <h3 className="text-sm font-bold text-white">{post.title}</h3>
                      <p className="text-xs text-purple-200/80 leading-relaxed break-words">{post.content}</p>

                      <div className="flex items-center gap-4 pt-1">
                        <button
                          onClick={() => handleLikePost(post.id)}
                          className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-mono font-bold transition-all ${
                            isLiked
                              ? 'bg-purple-600 text-white'
                              : 'bg-white/5 hover:bg-white/10 text-purple-300'
                          }`}
                        >
                          <ThumbsUp className="w-3.5 h-3.5" />
                          <span>{post.likes?.length || 0}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right Column (1 Col wide) - Poll & Realtime Activity */}
        <div className="space-y-6">
          {/* Community Poll Widget */}
          <div className="bg-[#0e0524]/90 border border-purple-900/40 rounded-2xl p-6 space-y-4 shadow-xl">
            <div className="flex items-center gap-2">
              <Megaphone className="w-4 h-4 text-purple-400" />
              <h2 className="text-sm font-black text-white uppercase tracking-wider">Weekly Community Poll</h2>
            </div>
            <p className="text-xs text-purple-200/80">
              Which new game feature should we add to TotemCoin platform next?
            </p>

            <div className="space-y-2">
              {[
                '🎰 Slots Mini-game',
                '🎲 High Stakes Dice Roll',
                '🏆 Weekly Clan Wager Leaderboards'
              ].map((opt, idx) => {
                const total = (Object.values(pollVotes) as number[]).reduce((a, b) => a + b, 0);
                const count: number = (pollVotes as Record<number, number>)[idx] || 0;
                const pct = total > 0 ? Math.round((count / total) * 100) : 0;

                return (
                  <button
                    key={idx}
                    onClick={() => handleVotePoll(idx)}
                    className={`w-full p-3 rounded-xl border text-left text-xs font-bold transition-all relative overflow-hidden ${
                      pollVoted === idx
                        ? 'bg-purple-600 text-white border-purple-400'
                        : 'bg-white/5 border-purple-900/30 text-purple-200 hover:border-purple-500/50'
                    }`}
                  >
                    <div
                      className="absolute left-0 top-0 bottom-0 bg-purple-500/20 transition-all"
                      style={{ width: `${pct}%` }}
                    />
                    <div className="relative flex justify-between items-center">
                      <span className="flex items-center gap-1.5">
                        {pollVoted === idx && <Check className="w-3.5 h-3.5 text-amber-300 shrink-0" />}
                        <span>{opt}</span>
                      </span>
                      <span className="font-mono text-[10px] text-purple-300/70">{pct}%</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Real-Time Activity */}
          <div className="bg-[#0e0524]/90 border border-purple-900/40 rounded-2xl p-6 space-y-4">
            <h2 className="text-sm font-black text-white tracking-wider flex items-center gap-2">
              <Zap className="w-4 h-4 text-cyan-400" /> REAL-TIME ACTIVITY
            </h2>
            <div className="space-y-3">
              {[
                { user: 'Llaserboom1', action: 'launched new Double XP Event', time: 'Just now' },
                { user: 'player1', action: 'won 45.00 TC on Crash', time: '2m ago' },
                { user: 'DonutKing', action: 'converted $10,000,000 Donut Cash', time: '5m ago' },
              ].map((act, i) => (
                <div key={i} className="flex items-center justify-between text-xs py-1 border-b border-purple-900/30 last:border-none">
                  <div>
                    <span className="font-bold text-white">{act.user}</span>{' '}
                    <span className="text-purple-300/70">{act.action}</span>
                  </div>
                  <span className="text-[10px] font-mono text-purple-400/50 shrink-0">{act.time}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
