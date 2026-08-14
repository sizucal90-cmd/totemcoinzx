import React, { useState, useEffect } from 'react';
import { Megaphone, Sparkles, AlertTriangle, Zap, X, ChevronLeft, ChevronRight, Info } from 'lucide-react';
import { apiFetch } from '../lib/apiClient';

export interface AnnouncementItem {
  id: string;
  title: string;
  message: string;
  type: 'Information' | 'Update' | 'Warning' | 'Event';
  is_active: boolean;
  created_at: string;
}

export const AnnouncementBanner: React.FC = () => {
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [dismissedIds, setDismissedIds] = useState<string[]>(() => {
    try {
      const stored = sessionStorage.getItem('totem_dismissed_announcements');
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  const fetchAnnouncements = async () => {
    try {
      const res = await apiFetch('/api/announcements');
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.announcements)) {
          setAnnouncements(data.announcements);
        }
      }
    } catch (e) {
      console.error('Failed to fetch announcements', e);
    }
  };

  useEffect(() => {
    fetchAnnouncements();
    const interval = setInterval(fetchAnnouncements, 20000);
    return () => clearInterval(interval);
  }, []);

  const visibleAnnouncements = announcements.filter(a => !dismissedIds.includes(a.id));

  if (visibleAnnouncements.length === 0) {
    return null;
  }

  // Handle index out of bounds
  const activeIndex = currentIndex % visibleAnnouncements.length;
  const currentAnnouncement = visibleAnnouncements[activeIndex];

  const handleDismiss = (id: string) => {
    const updated = [...dismissedIds, id];
    setDismissedIds(updated);
    try {
      sessionStorage.setItem('totem_dismissed_announcements', JSON.stringify(updated));
    } catch (e) {
      console.error(e);
    }
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % visibleAnnouncements.length);
  };

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev - 1 + visibleAnnouncements.length) % visibleAnnouncements.length);
  };

  const getTypeStyle = (type: AnnouncementItem['type']) => {
    switch (type) {
      case 'Event':
        return {
          badgeBg: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
          glow: 'shadow-[0_0_30px_rgba(245,158,11,0.35)] border-amber-500/40',
          icon: <Sparkles className="w-4 h-4 text-amber-400 shrink-0 animate-pulse" />,
          dotColor: 'bg-amber-400',
        };
      case 'Warning':
        return {
          badgeBg: 'bg-red-500/20 text-red-300 border-red-500/40',
          glow: 'shadow-[0_0_30px_rgba(239,68,68,0.35)] border-red-500/40',
          icon: <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 animate-bounce" />,
          dotColor: 'bg-red-500',
        };
      case 'Update':
        return {
          badgeBg: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
          glow: 'shadow-[0_0_30px_rgba(16,185,129,0.35)] border-emerald-500/40',
          icon: <Zap className="w-4 h-4 text-emerald-400 shrink-0 animate-pulse" />,
          dotColor: 'bg-emerald-400',
        };
      case 'Information':
      default:
        return {
          badgeBg: 'bg-purple-500/20 text-purple-300 border-purple-500/40',
          glow: 'shadow-[0_0_30px_rgba(168,85,247,0.35)] border-purple-500/40',
          icon: <Megaphone className="w-4 h-4 text-purple-400 shrink-0" />,
          dotColor: 'bg-purple-400',
        };
    }
  };

  const style = getTypeStyle(currentAnnouncement.type);

  return (
    <div className="fixed top-3 left-1/2 -translate-x-1/2 z-[100] w-[95%] max-w-3xl pointer-events-auto transition-all duration-300 animate-in fade-in slide-in-from-top-4">
      <div className={`relative bg-[#0d0422]/95 backdrop-blur-md border rounded-2xl p-3.5 ${style.glow} flex items-center justify-between gap-3 text-white overflow-hidden`}>
        {/* Animated Top Accent Bar */}
        <div className={`absolute top-0 left-0 right-0 h-1 ${style.dotColor} opacity-80 animate-pulse`} />

        {/* Left Icon & Pulsing Indicator */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="relative flex items-center justify-center p-2 rounded-xl bg-white/5 border border-white/10 shrink-0">
            <span className={`absolute -top-1 -right-1 flex h-2.5 w-2.5`}>
              <span className={`animate-ping absolute inline-flex h-full w-full rounded-full ${style.dotColor} opacity-75`} />
              <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${style.dotColor}`} />
            </span>
            {style.icon}
          </div>

          {/* Announcement Content */}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap mb-0.5">
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border ${style.badgeBg}`}>
                {currentAnnouncement.type}
              </span>
              <h4 className="font-extrabold text-xs text-white truncate tracking-wide">
                {currentAnnouncement.title}
              </h4>
            </div>
            <p className="text-xs text-purple-200/90 leading-tight line-clamp-2 font-medium">
              {currentAnnouncement.message}
            </p>
          </div>
        </div>

        {/* Right Controls: Pagination & Dismiss */}
        <div className="flex items-center gap-1.5 shrink-0 pl-2 border-l border-white/10">
          {visibleAnnouncements.length > 1 && (
            <div className="flex items-center gap-1 bg-black/40 rounded-xl px-1.5 py-1 border border-white/10 text-[10px] font-mono text-purple-300">
              <button
                onClick={handlePrev}
                className="p-1 hover:text-white transition-colors cursor-pointer"
                title="Previous Announcement"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <span className="px-1 text-[10px] font-bold">
                {activeIndex + 1}/{visibleAnnouncements.length}
              </span>
              <button
                onClick={handleNext}
                className="p-1 hover:text-white transition-colors cursor-pointer"
                title="Next Announcement"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <button
            onClick={() => handleDismiss(currentAnnouncement.id)}
            className="p-1.5 hover:bg-white/10 text-purple-300 hover:text-white rounded-xl transition-all cursor-pointer"
            title="Dismiss Announcement"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
