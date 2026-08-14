import React, { useState, useEffect, useRef } from 'react';
import { UserProfile, ChatMessage } from '../../types';
import { apiFetch } from '../../lib/apiClient';
import { MessageSquare, Trash2, Send, Terminal, ShieldAlert, Reply, X, Gift } from 'lucide-react';
import { CurrencyIcon } from '../CurrencyIcon';
import { parseWager } from '../../lib/utils';

interface ChatViewProps {
  currentUser: UserProfile;
}

export const ChatView: React.FC<ChatViewProps> = ({ currentUser }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);
  const [systemReply, setSystemReply] = useState<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Tipping states
  const [tipUsername, setTipUsername] = useState('');
  const [tipAmount, setTipAmount] = useState('');
  const [isTipping, setIsTipping] = useState(false);
  const [tipMessage, setTipMessage] = useState<{type: 'error' | 'success', text: string} | null>(null);

  const isStaff = ['owner', 'admin', 'moderator'].includes(currentUser.role);

  const handleTipSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tipUsername.trim() || !tipAmount.trim()) return;

    setIsTipping(true);
    setTipMessage(null);
    try {
      const res = await apiFetch('/api/economy/tip', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetUsername: tipUsername.trim(),
          amount: parseWager(tipAmount)
        })
      });
      const data = await res.json();
      if (!res.ok) {
        setTipMessage({ type: 'error', text: data.error || 'Failed to tip' });
      } else {
        setTipMessage({ type: 'success', text: `Tipped ${tipUsername}!` });
        setTipAmount('');
        setTipUsername('');
        setTimeout(() => setTipMessage(null), 3000);
      }
    } catch (e) {
      setTipMessage({ type: 'error', text: 'Network error' });
    } finally {
      setIsTipping(false);
    }
  };

  const fetchMessages = async () => {
    try {
      const res = await apiFetch('/api/chat');
      if (res.ok) {
        const data = await res.json();
        setMessages(data.messages || []);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchMessages();
    const interval = setInterval(fetchMessages, 4000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    setSystemReply(null);
    const msgToSend = inputText.trim();
    const currentReplyId = replyTo?.id;
    
    setInputText('');
    setReplyTo(null);

    try {
      const res = await apiFetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          text: msgToSend,
          reply_to: currentReplyId
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setSystemReply(data.error || 'Failed to send message.');
      } else if (data.system_reply) {
        setSystemReply(data.system_reply);
      }
      fetchMessages();
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteMessage = async (msgId: string) => {
    try {
      const res = await apiFetch(`/api/admin/chat/${msgId}`, { method: 'DELETE' });
      if (res.ok) {
        fetchMessages();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleQuickCommand = (cmd: string) => {
    setInputText(cmd);
  };

  return (
    <div className="max-w-5xl mx-auto p-4 sm:p-6 space-y-6">
      {/* Header Banner */}
      <div className="bg-[#12042d]/80 border border-purple-500/30 rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 shadow-[0_0_30px_rgba(112,26,239,0.15)]">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
            <h1 className="text-2xl font-black text-white tracking-tight uppercase flex items-center gap-2">
              DonutSMP Global Chat <MessageSquare className="w-5 h-5 text-purple-400" />
            </h1>
          </div>
          <p className="text-xs text-purple-200/70 mt-1">
            Real-time chat for DonutSMP traders and gamblers. Type commands like <code className="bg-black/50 px-1.5 py-0.5 text-purple-300 rounded font-mono">/balance</code> or <code className="bg-black/50 px-1.5 py-0.5 text-purple-300 rounded font-mono">/market</code>.
          </p>
        </div>

        {/* Quick Command Pills */}
        <div className="flex flex-wrap items-center gap-2">
          {['/balance', '/market', '/help'].map((cmd) => (
            <button
              key={cmd}
              type="button"
              onClick={() => handleQuickCommand(cmd)}
              className="px-3 py-1.5 bg-purple-950/80 hover:bg-purple-800/80 text-purple-300 border border-purple-500/30 rounded-xl text-xs font-mono font-bold transition-all flex items-center gap-1"
            >
              <Terminal className="w-3 h-3 text-purple-400" /> {cmd}
            </button>
          ))}
        </div>
      </div>

      {/* Chat & Tipping Container */}
      <div className="flex flex-col lg:flex-row gap-6 h-fit lg:h-[560px]">
        {/* Tipping Section */}
        <div className="w-full lg:w-72 bg-[#12042d]/90 border border-purple-500/30 rounded-3xl p-6 shadow-2xl shrink-0 flex flex-col">
          <div className="flex items-center gap-2 mb-6">
            <Gift className="w-5 h-5 text-emerald-400" />
            <h2 className="text-sm font-black text-white uppercase tracking-wider">Send a Tip</h2>
          </div>
          
          <form onSubmit={handleTipSubmit} className="flex flex-col gap-4 flex-1">
            <div className="space-y-1.5">
              <label className="text-[10px] font-black text-purple-300/70 uppercase tracking-widest">Username</label>
              <input 
                type="text"
                value={tipUsername}
                onChange={(e) => setTipUsername(e.target.value)}
                placeholder="Target username"
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white placeholder-purple-300/40 outline-none focus:border-purple-500/80 transition-all font-sans"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-black text-purple-300/70 uppercase tracking-widest">Amount (TC)</label>
              <div className="relative">
                <div className="absolute left-3 top-1/2 -translate-y-1/2">
                  <CurrencyIcon size={14} />
                </div>
                <input 
                  type="text"
                  value={tipAmount}
                  onChange={(e) => setTipAmount(e.target.value)}
                  placeholder="e.g. 100k or 2.5m"
                  className="w-full bg-white/5 border border-white/10 rounded-xl pl-9 pr-4 py-2.5 text-xs text-white placeholder-purple-300/40 outline-none focus:border-purple-500/80 transition-all font-mono"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={isTipping}
              className="mt-2 w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs rounded-xl shadow-[0_0_20px_rgba(16,185,129,0.3)] transition-all flex items-center justify-center gap-2 uppercase tracking-widest disabled:opacity-50"
            >
              {isTipping ? 'Sending...' : 'Send Tip'}
            </button>

            {tipMessage && (
              <div className={`mt-2 p-3 rounded-xl text-xs font-bold text-center animate-in fade-in ${tipMessage.type === 'error' ? 'bg-red-500/20 text-red-300 border border-red-500/30' : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'}`}>
                {tipMessage.text}
              </div>
            )}
          </form>
          
          <div className="mt-auto pt-6 text-[10px] text-purple-300/40 leading-relaxed">
            Tips are sent instantly and are non-refundable. They will appear in the global chat.
          </div>
        </div>

        {/* Main Chat Box */}
        <div className="flex-1 bg-[#12042d]/90 border border-purple-500/30 rounded-3xl p-6 flex flex-col shadow-2xl h-[500px] lg:h-full">
        {/* Message Log */}
        <div className="flex-1 overflow-y-auto space-y-3 pr-2 mb-4 font-sans text-xs">
          {messages.length === 0 ? (
            <div className="h-full flex items-center justify-center text-purple-300/40 text-xs font-mono">
              No chat messages yet. Be the first to say hi! 👋
            </div>
          ) : (
            messages.map((m) => {
              const name = m.username || m.user || 'Anonymous';
              return (
                <div key={m.id} className="p-3 bg-white/5 hover:bg-white/[0.07] border border-white/5 rounded-2xl space-y-1 transition-all group relative">
                  {/* Reply Context */}
                  {m.reply_text && (
                    <div className="mb-2 pl-3 border-l-2 border-purple-500/40 bg-purple-500/5 py-1 rounded-r-lg">
                      <div className="text-[10px] font-black text-purple-400 uppercase tracking-tighter">
                        Replying to {m.reply_user}:
                      </div>
                      <div className="text-[10px] text-purple-200/60 truncate italic max-w-md">
                        "{m.reply_text}"
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-white text-xs">{name}</span>
                      {m.badge && (
                        <span
                          className={`px-2 py-0.5 rounded-lg text-[9px] font-mono font-black border ${
                            m.badge === 'OWNER'
                              ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 shadow-[0_0_10px_rgba(245,158,11,0.3)]'
                              : m.badge === 'ADMIN'
                              ? 'bg-red-500/20 text-red-300 border-red-500/40'
                              : 'bg-purple-500/20 text-purple-300 border-purple-500/30'
                          }`}
                        >
                          {m.badge}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-purple-300/40 font-mono">
                        {new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>

                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => setReplyTo(m)}
                          title="Reply"
                          className="p-1 text-purple-400 hover:text-purple-300 hover:bg-purple-500/20 rounded-lg transition-all"
                        >
                          <Reply className="w-3.5 h-3.5" />
                        </button>
                        {isStaff && (
                          <button
                            onClick={() => handleDeleteMessage(m.id)}
                            title="Delete Message"
                            className="p-1 text-red-400 hover:text-red-300 hover:bg-red-500/20 rounded-lg transition-all"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  <p className="text-purple-100/90 leading-relaxed text-xs break-words">{m.text}</p>
                </div>
              );
            })
          )}
          <div ref={chatEndRef} />
        </div>

        {/* System Bot Reply Banner */}
        {systemReply && (
          <div className="mb-3 p-3 bg-purple-950/80 border border-purple-500/50 rounded-2xl text-xs font-mono text-purple-200 flex items-start gap-2 shadow-lg">
            <ShieldAlert className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
            <div>
              <strong className="text-purple-300">System Bot:</strong> {systemReply}
            </div>
          </div>
        )}

        {/* Reply Indicator */}
        {replyTo && (
          <div className="mb-2 px-4 py-2 bg-purple-900/40 border border-purple-500/30 rounded-2xl flex items-center justify-between animate-in slide-in-from-bottom-2">
            <div className="flex items-center gap-2 overflow-hidden">
              <Reply className="w-3 h-3 text-purple-400 shrink-0" />
              <div className="text-[10px] truncate">
                <span className="font-bold text-purple-200">Replying to {replyTo.username || replyTo.user}:</span>
                <span className="text-purple-300/60 ml-2 italic">"{replyTo.text}"</span>
              </div>
            </div>
            <button 
              onClick={() => setReplyTo(null)}
              className="p-1 hover:bg-white/10 rounded-full text-purple-300 transition-all"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        )}

        {/* Input */}
        <form onSubmit={handleSendMessage} className="flex gap-2">
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={replyTo ? "Write your reply..." : "Type a message or command (e.g. /balance)..."}
            className="flex-1 bg-white/5 border border-white/10 rounded-2xl px-4 py-3.5 text-xs text-white placeholder-purple-300/40 outline-none focus:border-purple-500/80 transition-all font-sans"
          />
          <button
            type="submit"
            className="px-6 py-3.5 bg-purple-600 hover:bg-purple-500 text-white font-black text-xs rounded-2xl shadow-[0_0_20px_rgba(168,85,247,0.5)] transition-all flex items-center gap-2 shrink-0"
          >
            <Send className="w-3.5 h-3.5" />
            <span>SEND</span>
          </button>
        </form>
      </div>
      </div>
    </div>
  );
};

