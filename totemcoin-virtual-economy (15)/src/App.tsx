import React, { useState, useEffect } from 'react';
import { NavTab, UserProfile, MarketItem, OrderBookEntry } from './types';
import { apiFetch } from './lib/apiClient';
import { INITIAL_MARKET_ITEMS, INITIAL_ORDER_BOOK } from './data/mockData';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { HomeView } from './components/views/HomeView';
import { MarketView } from './components/views/MarketView';
import { DepositView } from './components/views/DepositView';
import { WithdrawView } from './components/views/WithdrawView';
import { RedeemView } from './components/views/RedeemView';
import { RewardsView } from './components/views/RewardsView';
import { GamesView } from './components/views/GamesView';
import { ChatView } from './components/views/ChatView';
import { CommunityView } from './components/views/CommunityView';
import { EventsView } from './components/views/EventsView';
import { LeaderboardView } from './components/views/LeaderboardView';
import { TransactionsView } from './components/views/TransactionsView';
import { ProfileView } from './components/views/ProfileView';
import { AdminView } from './components/views/AdminView';
import { OwnerView } from './components/views/OwnerView';
import { AuthModal } from './components/auth/AuthModal';
import { AnnouncementBanner } from './components/AnnouncementBanner';

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(() => {
    try {
      const saved = localStorage.getItem('totem_current_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [baseRate, setBaseRate] = useState<number>(0.87);

  // Auth Modal
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register'>('login');

  // Audio Toggles
  const [sfxEnabled, setSfxEnabled] = useState(true);
  const [musicEnabled, setMusicEnabled] = useState(false);

  // Market static state
  const [marketItems] = useState<MarketItem[]>(INITIAL_MARKET_ITEMS);
  const [orderBook] = useState<OrderBookEntry[]>(INITIAL_ORDER_BOOK);

  // Fetch Current Auth User
  const fetchCurrentUser = React.useCallback(async () => {
    try {
      const token = localStorage.getItem('totem_token');
      if (!token) {
        setCurrentUser(prev => {
          if (prev !== null) {
            localStorage.removeItem('totem_current_user');
          }
          return null;
        });
        return;
      }
      const res = await apiFetch('/api/auth/me');
      if (res.ok) {
        const data = await res.json();
        if (data.user) {
          setCurrentUser(data.user);
          localStorage.setItem('totem_current_user', JSON.stringify(data.user));
        } else {
          setCurrentUser(null);
          localStorage.removeItem('totem_token');
          localStorage.removeItem('totem_current_user');
        }
      } else if (res.status === 401 || res.status === 403) {
        setCurrentUser(null);
        localStorage.removeItem('totem_token');
        localStorage.removeItem('totem_current_user');
      }
    } catch (e) {
      console.error('Failed to load auth state', e);
    }
  }, []);

  // Fetch Current Exchange Rate
  const fetchRate = async () => {
    try {
      const res = await apiFetch('/api/economy/rate');
      if (res.ok) {
        const data = await res.json();
        setBaseRate(data.base_rate || data.rate || 0.87);
      }
    } catch (e) {
      console.error('Failed to fetch exchange rate', e);
    }
  };

  useEffect(() => {
    fetchCurrentUser();
    fetchRate();
    
    const interval = setInterval(() => {
      fetchCurrentUser();
      fetchRate();
    }, 10000);

    return () => clearInterval(interval);
  }, []);

  const handleLogout = async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch (e) {
      console.error('Logout error:', e);
    }
    localStorage.removeItem('totem_token');
    localStorage.removeItem('totem_current_user');
    setCurrentUser(null);
    setActiveTab('home');
  };

  const handleAuthSuccess = (user: UserProfile, token?: string) => {
    if (token) {
      localStorage.setItem('totem_token', token);
    }
    setCurrentUser(user);
    setAuthModalOpen(false);
  };

  return (
    <div
      className="w-full h-screen flex flex-col lg:flex-row overflow-hidden bg-[#09011a] text-purple-100 font-sans"
      style={{ backgroundImage: 'radial-gradient(circle at 50% 50%, #1a0b3c 0%, #09011a 100%)' }}
    >
      {/* Sleek Left Sidebar */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        currentUser={currentUser}
      />

      {/* Main Content Pane */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        {/* Top Header holding Balance and Account usual like old */}
        <Header
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          currentUser={currentUser}
          baseRate={baseRate}
          onOpenAuth={(mode) => {
            setAuthModalMode(mode);
            setAuthModalOpen(true);
          }}
          onLogout={handleLogout}
        />

        {/* Top Center Announcement Banner */}
        <AnnouncementBanner />

        {/* View Switcher */}
        <div className="flex-1 overflow-y-auto">
        {activeTab === 'home' && (
          <HomeView
            currentUser={currentUser}
            baseRate={baseRate}
            setActiveTab={setActiveTab}
            onOpenAuth={(mode) => {
              setAuthModalMode(mode);
              setAuthModalOpen(true);
            }}
          />
        )}

        {activeTab === 'market' && (
          <MarketView
            items={marketItems}
            orderBook={orderBook}
            baseRate={baseRate}
            setActiveTab={setActiveTab}
          />
        )}

        {activeTab === 'deposit' && currentUser && (
          <DepositView
            currentUser={currentUser}
            baseRate={baseRate}
            onOpenAuth={(mode) => {
              setAuthModalMode(mode);
              setAuthModalOpen(true);
            }}
            onRefreshUser={fetchCurrentUser}
          />
        )}

        {activeTab === 'withdraw' && currentUser && (
          <WithdrawView
            currentUser={currentUser}
            baseRate={baseRate}
            onOpenAuth={(mode) => {
              setAuthModalMode(mode);
              setAuthModalOpen(true);
            }}
            onRefreshUser={fetchCurrentUser}
          />
        )}

        {/* {activeTab === 'redeem' && (
          <RedeemView
            currentUser={currentUser}
            onOpenAuth={(mode) => {
              setAuthModalMode(mode);
              setAuthModalOpen(true);
            }}
            onRefreshUser={fetchCurrentUser}
          />
        )} */}

        {activeTab === 'rewards' && currentUser && (
          <RewardsView
            currentUser={currentUser}
            onOpenAuth={(mode) => {
              setAuthModalMode(mode);
              setAuthModalOpen(true);
            }}
            onRefreshUser={fetchCurrentUser}
          />
        )}

        {(activeTab === 'deposit' || activeTab === 'withdraw' || activeTab === 'rewards') && !currentUser && (
          <div className="max-w-md mx-auto my-12 p-8 bg-[#12042d]/90 border border-purple-500/30 rounded-2xl text-center space-y-4">
            <h2 className="text-xl font-bold text-white">Login Required</h2>
            <p className="text-xs text-purple-200/70">
              Please sign in to access your financial dashboard and claim rewards.
            </p>
            <button
              onClick={() => {
                setAuthModalMode('login');
                setAuthModalOpen(true);
              }}
              className="px-6 py-3 bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs uppercase rounded-xl"
            >
              LOGIN TO CONTINUE
            </button>
          </div>
        )}

        {activeTab === 'games' && currentUser && (
          <GamesView
            currentUser={currentUser}
            onRefreshUser={fetchCurrentUser}
          />
        )}

        {activeTab === 'games' && !currentUser && (
          <div className="max-w-md mx-auto my-12 p-8 bg-[#12042d]/90 border border-purple-500/30 rounded-2xl text-center space-y-4">
            <h2 className="text-xl font-bold text-white">Login Required</h2>
            <p className="text-xs text-purple-200/70">
              Please sign in to play virtual games and wager TotemCoin.
            </p>
            <button
              onClick={() => {
                setAuthModalMode('login');
                setAuthModalOpen(true);
              }}
              className="px-6 py-3 bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs uppercase rounded-xl"
            >
              LOGIN TO PLAY
            </button>
          </div>
        )}

        {activeTab === 'chat' && currentUser && (
          <ChatView currentUser={currentUser} />
        )}

        {activeTab === 'chat' && !currentUser && (
          <div className="max-w-md mx-auto my-12 p-8 bg-[#12042d]/90 border border-purple-500/30 rounded-2xl text-center space-y-4">
            <h2 className="text-xl font-bold text-white">Login Required</h2>
            <p className="text-xs text-purple-200/70">
              Please sign in to participate in DonutSMP Global Chat.
            </p>
            <button
              onClick={() => {
                setAuthModalMode('login');
                setAuthModalOpen(true);
              }}
              className="px-6 py-3 bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs uppercase rounded-xl"
            >
              LOGIN TO CHAT
            </button>
          </div>
        )}

        {activeTab === 'community' && (
          <CommunityView currentUser={currentUser} setActiveTab={setActiveTab} />
        )}

        {activeTab === 'events' && (
          <EventsView currentUser={currentUser} setActiveTab={setActiveTab} />
        )}

        {activeTab === 'leaderboard' && <LeaderboardView />}

        {activeTab === 'transactions' && currentUser && (
          <TransactionsView currentUser={currentUser} />
        )}

        {activeTab === 'profile' && currentUser && (
          <ProfileView currentUser={currentUser} baseRate={baseRate} onRefreshUser={fetchCurrentUser} />
        )}

        {activeTab === 'admin' && currentUser && (
          <AdminView currentUser={currentUser} onRefreshUser={fetchCurrentUser} />
        )}

        {activeTab === 'owner' && currentUser && (
          <OwnerView currentUser={currentUser} />
        )}
        </div>
      </div>

      {/* Auth Modal */}
      <AuthModal
        isOpen={authModalOpen}
        initialMode={authModalMode}
        onClose={() => setAuthModalOpen(false)}
        onAuthSuccess={handleAuthSuccess}
      />
    </div>
  );
}
