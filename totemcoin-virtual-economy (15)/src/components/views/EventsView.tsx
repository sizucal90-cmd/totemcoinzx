import React, { useState, useEffect } from 'react';
import { NavTab, UserProfile } from '../../types';
import { apiFetch } from '../../lib/apiClient';
import { Zap, Plus, Trophy, Users, Clock, Flame, Gift, CheckCircle2, Trash2, X, ShieldAlert } from 'lucide-react';

interface EventsViewProps {
  currentUser: UserProfile | null;
  setActiveTab: (tab: NavTab) => void;
}

interface EventItem {
  id: string;
  title: string;
  description: string;
  reward_tc: number;
  category: string;
  badge?: string;
  start_time: string;
  end_time: string;
  is_active: boolean;
  participants: string[];
  claimed_users: string[];
  created_by: string;
}

export const EventsView: React.FC<EventsViewProps> = ({ currentUser, setActiveTab }) => {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [claimingId, setClaimingId] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Form State for Admin Create Event
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [rewardTc, setRewardTc] = useState('15');
  const [category, setCategory] = useState<'DOUBLE_XP' | 'TOURNAMENT' | 'GIVEAWAY' | 'DROP_PARTY'>('GIVEAWAY');
  const [durationDays, setDurationDays] = useState('7');
  const [submitting, setSubmitting] = useState(false);

  const isAdminOrOwner = currentUser && (currentUser.role === 'admin' || currentUser.role === 'owner');

  const fetchEvents = async () => {
    try {
      const res = await apiFetch('/api/events');
      if (res.ok) {
        const data = await res.json();
        setEvents(data.events || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  const handleClaimReward = async (eventId: string) => {
    if (!currentUser) {
      setMsg({ text: 'Please log in to claim event rewards!', type: 'error' });
      return;
    }
    setClaimingId(eventId);
    setMsg(null);

    try {
      const res = await apiFetch(`/api/events/${eventId}/claim`, { method: 'POST' });
      const data = await res.json();

      if (!res.ok) {
        setMsg({ text: data.error || 'Failed to claim event reward.', type: 'error' });
      } else {
        setMsg({ text: data.message || 'Claimed reward successfully!', type: 'success' });
        fetchEvents();
      }
    } catch (e) {
      setMsg({ text: 'Error claiming reward.', type: 'error' });
    } finally {
      setClaimingId(null);
    }
  };

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) {
      setMsg({ text: 'Title and description are required.', type: 'error' });
      return;
    }

    setSubmitting(true);
    setMsg(null);

    try {
      const res = await apiFetch('/api/admin/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          description,
          reward_tc: parseFloat(rewardTc) || 10,
          category,
          duration_days: parseInt(durationDays) || 7,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setMsg({ text: data.error || 'Failed to create event', type: 'error' });
      } else {
        setMsg({ text: 'Event launched successfully!', type: 'success' });
        setShowCreateModal(false);
        setTitle('');
        setDescription('');
        fetchEvents();
      }
    } catch (e) {
      setMsg({ text: 'Network error launching event', type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteEvent = async (id: string) => {
    if (!confirm('Are you sure you want to delete this event?')) return;
    try {
      const res = await apiFetch(`/api/admin/events/${id}`, { method: 'DELETE' });
      if (res.ok) {
        fetchEvents();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleToggleEvent = async (id: string) => {
    try {
      const res = await apiFetch(`/api/admin/events/${id}/toggle`, { method: 'POST' });
      if (res.ok) {
        fetchEvents();
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Hero Banner */}
      <div className="bg-[#0d0522]/90 border border-purple-900/40 rounded-3xl p-6 sm:p-10 shadow-[0_0_50px_rgba(112,26,239,0.15)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 relative overflow-hidden">
        <div className="space-y-3 max-w-2xl z-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-purple-950/80 border border-purple-500/30 rounded-full">
            <Flame className="w-3.5 h-3.5 text-amber-400" />
            <span className="text-[11px] font-black tracking-widest text-amber-300 uppercase">
              COMMUNITY TOURNAMENTS & TC REWARDS
            </span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight uppercase flex items-center gap-2">
            TOTEM EVENTS & REWARDS <span className="text-purple-400">✨</span>
          </h1>
          <p className="text-xs sm:text-sm text-purple-200/70 leading-relaxed">
            Participate in active DonutSMP events, double XP surges, and community giveaways to claim free TotemCoin rewards!
          </p>
        </div>

        {isAdminOrOwner && (
          <button
            onClick={() => setShowCreateModal(true)}
            className="px-6 py-3.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-black text-xs uppercase tracking-wider rounded-2xl shadow-[0_0_25px_rgba(168,85,247,0.5)] flex items-center gap-2 shrink-0 transition-all z-10 hover:scale-105"
          >
            <Plus className="w-4 h-4" />
            <span>CREATE EVENT</span>
          </button>
        )}
      </div>

      {/* Global Message Banner */}
      {msg && (
        <div
          className={`p-4 rounded-2xl border text-xs font-mono flex items-center justify-between ${
            msg.type === 'success'
              ? 'bg-emerald-950/80 text-emerald-300 border-emerald-500/40'
              : 'bg-red-950/80 text-red-300 border-red-500/40'
          }`}
        >
          <span>{msg.text}</span>
          <button onClick={() => setMsg(null)} className="text-white/60 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Events Grid */}
      {loading ? (
        <div className="text-center py-12 text-purple-300/50 font-mono text-sm animate-pulse">
          Loading active DonutSMP events...
        </div>
      ) : events.length === 0 ? (
        <div className="text-center py-12 text-purple-300/50 font-mono text-sm bg-black/20 rounded-3xl border border-white/5 p-8">
          No active events right now. Check back soon!
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {events.map((evt) => {
            const isClaimed = currentUser ? evt.claimed_users?.includes(currentUser.id) : false;
            const isParticipant = currentUser ? evt.participants?.includes(currentUser.id) : false;

            return (
              <div
                key={evt.id}
                className="bg-[#0e0524]/90 border border-purple-900/40 hover:border-purple-600/50 rounded-3xl p-6 space-y-5 shadow-xl transition-all flex flex-col justify-between group"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="px-3 py-1 bg-purple-600/30 text-purple-300 border border-purple-500/30 rounded-xl text-[10px] font-black uppercase tracking-wider">
                      {evt.category}
                    </span>
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-3 py-1 rounded-xl text-[10px] font-black uppercase tracking-wider border ${
                          evt.is_active
                            ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                            : 'bg-red-500/20 text-red-400 border-red-500/30'
                        }`}
                      >
                        {evt.is_active ? 'ACTIVE' : 'ENDED'}
                      </span>

                      {isAdminOrOwner && (
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => handleToggleEvent(evt.id)}
                            className="p-1.5 text-xs text-purple-300 hover:text-white bg-purple-950/60 rounded-lg border border-purple-800/40"
                            title="Toggle Active Status"
                          >
                            {evt.is_active ? 'Disable' : 'Enable'}
                          </button>
                          <button
                            onClick={() => handleDeleteEvent(evt.id)}
                            className="p-1.5 text-red-400 hover:text-red-300 bg-red-950/60 rounded-lg border border-red-800/40"
                            title="Delete Event"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <h2 className="text-xl font-black text-white tracking-tight flex items-center gap-2">
                      <Trophy className="w-5 h-5 text-amber-400 shrink-0" />
                      <span>{evt.title}</span>
                    </h2>
                    <p className="text-xs text-purple-200/70 leading-relaxed">{evt.description}</p>
                  </div>

                  {/* Reward Details Box */}
                  <div className="bg-[#140833] border border-purple-900/40 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold text-purple-400/60 uppercase block">Event Reward</span>
                      <span className="font-black text-amber-300 flex items-center gap-1.5 text-sm">
                        <Gift className="w-4 h-4 text-amber-400" /> +{evt.reward_tc} TC Bonus
                      </span>
                    </div>

                    <div className="flex items-center gap-4 text-[11px] font-mono text-purple-300/70 shrink-0">
                      <span className="flex items-center gap-1">
                        <Users className="w-3.5 h-3.5 text-purple-400" /> {evt.participants?.length || 0} Joined
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-purple-400" /> Active
                      </span>
                    </div>
                  </div>
                </div>

                {/* Claim Button */}
                <button
                  onClick={() => handleClaimReward(evt.id)}
                  disabled={!evt.is_active || isClaimed || claimingId === evt.id}
                  className={`w-full py-3.5 rounded-2xl font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all mt-4 ${
                    isClaimed
                      ? 'bg-emerald-950/60 text-emerald-400 border border-emerald-500/40 cursor-default'
                      : !evt.is_active
                      ? 'bg-gray-800/50 text-gray-400 cursor-not-allowed'
                      : 'bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white shadow-[0_0_20px_rgba(168,85,247,0.5)]'
                  }`}
                >
                  {isClaimed ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      <span>REWARD CLAIMED ✓</span>
                    </>
                  ) : claimingId === evt.id ? (
                    <span>CLAIMING REWARD...</span>
                  ) : (
                    <>
                      <Zap className="w-4 h-4" />
                      <span>CLAIM +{evt.reward_tc} TC REWARD</span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Admin Create Event Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-[#12042d] border border-purple-500/40 rounded-3xl p-6 sm:p-8 max-w-lg w-full space-y-6 shadow-2xl relative">
            <button
              onClick={() => setShowCreateModal(false)}
              className="absolute top-6 right-6 text-purple-300 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <div>
              <h2 className="text-2xl font-black text-white uppercase tracking-tight flex items-center gap-2">
                <Plus className="w-6 h-6 text-purple-400" /> Create Event & Rewards
              </h2>
              <p className="text-xs text-purple-300/70 mt-1">
                Launch a new event for DonutSMP players with free TC claim rewards.
              </p>
            </div>

            <form onSubmit={handleCreateEvent} className="space-y-4 text-xs">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-purple-300 uppercase">Event Title</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. 🔥 DonutSMP Weekend Drop Party"
                  className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-white outline-none focus:border-purple-500"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-purple-300 uppercase">Description</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe event details, rules, and bonuses..."
                  className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-white outline-none focus:border-purple-500 h-24"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-purple-300 uppercase">TC Reward per Player</label>
                  <input
                    type="number"
                    step="0.1"
                    value={rewardTc}
                    onChange={(e) => setRewardTc(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-white outline-none focus:border-purple-500 font-mono"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-purple-300 uppercase">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as any)}
                    className="w-full bg-[#1e0a45] border border-white/10 rounded-xl p-3 text-white outline-none focus:border-purple-500 font-sans"
                  >
                    <option value="GIVEAWAY">GIVEAWAY</option>
                    <option value="DOUBLE_XP">DOUBLE_XP</option>
                    <option value="TOURNAMENT">TOURNAMENT</option>
                    <option value="DROP_PARTY">DROP_PARTY</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-purple-300 uppercase">Duration (Days)</label>
                <input
                  type="number"
                  value={durationDays}
                  onChange={(e) => setDurationDays(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-white outline-none focus:border-purple-500 font-mono"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-4 bg-purple-600 hover:bg-purple-500 text-white font-black text-xs uppercase rounded-2xl shadow-[0_0_20px_rgba(168,85,247,0.5)] transition-all"
              >
                {submitting ? 'LAUNCHING EVENT...' : '🚀 LAUNCH EVENT NOW'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
