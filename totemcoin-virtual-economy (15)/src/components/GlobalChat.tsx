import React, { useState, useRef, useEffect } from 'react';
import { ChatMessage } from '../types';
import { Reply, X } from 'lucide-react';

interface GlobalChatProps {
  messages: ChatMessage[];
  onSendMessage: (text: string, replyTo?: string) => void;
  compact?: boolean;
}

export const GlobalChat: React.FC<GlobalChatProps> = ({
  messages,
  onSendMessage,
  compact = true,
}) => {
  const [input, setInput] = useState('');
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    onSendMessage(input.trim(), replyTo?.id);
    setInput('');
    setReplyTo(null);
  };

  return (
    <div className={`p-4 bg-black/30 border border-white/5 rounded-2xl flex flex-col ${compact ? 'flex-1 overflow-hidden' : 'h-full'}`}>
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-[11px] uppercase tracking-[0.2em] text-purple-500 font-bold flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse"></span>
          Global Chat
        </h2>
        <span className="text-[9px] font-mono opacity-50 text-purple-300">#donut-smp</span>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto pr-1 text-sm">
        {messages.map((msg) => {
          const userName = msg.username || msg.user || 'Anonymous';
          const avatarBg = msg.avatarBg || 'bg-purple-900/50';
          const avatarBorder = msg.avatarBorder || 'border-purple-500/30';
          const userColor = msg.userColor || 'text-purple-200';
          const formattedTime = msg.timestamp
            ? new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            : '';

          return (
            <div key={msg.id} className="flex gap-2.5 items-start group hover:bg-white/[0.03] p-1.5 rounded-lg transition-colors">
              <div className={`w-7 h-7 rounded-lg ${avatarBg} flex-shrink-0 border ${avatarBorder} flex items-center justify-center font-mono font-bold text-[10px] uppercase text-purple-200`}>
                {userName.substring(0, 2)}
              </div>
              <div className="flex-1 min-w-0">
                {/* Reply Context */}
                {msg.reply_text && (
                  <div className="mb-1 pl-2 border-l-2 border-purple-500/30 text-[9px] text-purple-400 italic flex items-center gap-1">
                    <Reply className="w-2 h-2" />
                    <span className="font-bold">{msg.reply_user}:</span>
                    <span className="truncate max-w-[150px]">"{msg.reply_text}"</span>
                  </div>
                )}
                
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className={`text-xs font-black ${userColor}`}>{userName}</span>
                  {msg.badge && (
                    <span
                      className={`text-[8px] font-mono font-bold px-1 py-0.2 rounded border ${
                        msg.badge === 'OWNER'
                          ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                          : msg.badge === 'ADMIN'
                          ? 'bg-red-500/20 text-red-300 border-red-500/40'
                          : 'bg-purple-500/20 text-purple-300 border-purple-500/30'
                      }`}
                    >
                      {msg.badge}
                    </span>
                  )}
                  <div className="ml-auto flex items-center gap-2">
                    <button
                      onClick={() => setReplyTo(msg)}
                      className="opacity-0 group-hover:opacity-100 p-1 text-purple-400 hover:text-purple-300 transition-all"
                    >
                      <Reply className="w-3 h-3" />
                    </button>
                    <span className="text-[9px] font-mono text-purple-300/40">{formattedTime}</span>
                  </div>
                </div>
                <p className="text-purple-100/90 text-xs leading-relaxed break-words mt-0.5 font-sans">
                  {msg.text}
                </p>
              </div>
            </div>
          );
        })}
        <div ref={chatEndRef} />
      </div>

      {/* Reply Indicator */}
      {replyTo && (
        <div className="mt-2 p-2 bg-purple-900/20 border border-purple-500/20 rounded-lg flex items-center justify-between animate-in slide-in-from-bottom-1">
          <div className="text-[10px] text-purple-300 flex items-center gap-2 overflow-hidden">
            <Reply className="w-2.5 h-2.5 shrink-0" />
            <span className="truncate">Replying to <span className="font-bold">{replyTo.username || replyTo.user}</span></span>
          </div>
          <button onClick={() => setReplyTo(null)}>
            <X className="w-3 h-3 text-purple-400 hover:text-purple-200" />
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-2 flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={replyTo ? "Write reply..." : "Type a message..."}
          className="flex-1 bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-xs text-white placeholder-purple-300/40 outline-none focus:border-purple-500/50 transition-colors"
        />
        <button
          type="submit"
          className="p-2 bg-purple-600 hover:bg-purple-500 text-white rounded-lg transition-all shadow-[0_0_10px_rgba(168,85,247,0.4)]"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"></path>
          </svg>
        </button>
      </form>
    </div>
  );
};
