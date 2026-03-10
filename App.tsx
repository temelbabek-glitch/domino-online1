import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { User, Screen } from './types';
import { Login } from './components/Login';
import { Home } from './components/Home';
import { Matchmaking } from './components/Matchmaking';
import { Friends } from './components/Friends';
import { Tournaments } from './components/Tournaments';
import { Game } from './components/Game';

const MOCK_USER: User = {
  id: '1',
  name: 'Anar Məmmədov',
  avatar: 'https://picsum.photos/seed/anar/200',
  level: 15,
  points: 4500,
  winRate: 72,
  diamonds: 1250
};

export default function App() {
  const [screen, setScreen] = useState<Screen>('login');
  const [user, setUser] = useState<User | null>(null);
  const [matchData, setMatchData] = useState<any>(null);
  const [matchType, setMatchType] = useState<'online' | 'bot'>('online');

  const handleLogin = (authenticatedUser: User) => {
    setUser(authenticatedUser);
    setScreen('home');
  };
  const handleNavigate = (s: Screen, type: 'online' | 'bot' = 'online') => {
    setMatchType(type);
    setScreen(s);
  };

  const handleMatchFound = (data: any) => {
    setMatchData(data);
    setScreen('game');
  };

  return (
    <div className="min-h-screen relative overflow-x-hidden">
      <AnimatePresence mode="wait">
        {screen === 'login' && (
          <motion.div key="login" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <Login onLogin={handleLogin} />
          </motion.div>
        )}

        {screen === 'home' && user && (
          <motion.div key="home" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <Home user={user} onNavigate={handleNavigate} />
            <BottomNav currentScreen={screen} onNavigate={handleNavigate} />
          </motion.div>
        )}

        {screen === 'matchmaking' && user && (
          <motion.div key="matchmaking" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <Matchmaking 
              user={user} 
              type={matchType}
              onCancel={() => handleNavigate('home')} 
              onMatchFound={handleMatchFound}
            />
          </motion.div>
        )}

        {screen === 'friends' && (
          <motion.div key="friends" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <Friends onBack={() => handleNavigate('home')} />
            <BottomNav currentScreen={screen} onNavigate={handleNavigate} />
          </motion.div>
        )}

        {screen === 'tournaments' && (
          <motion.div key="tournaments" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <Tournaments onBack={() => handleNavigate('home')} />
            <BottomNav currentScreen={screen} onNavigate={handleNavigate} />
          </motion.div>
        )}

        {screen === 'game' && user && (
          <motion.div key="game" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <Game user={user} matchData={matchData} onBack={() => handleNavigate('home')} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

const BottomNav: React.FC<{ currentScreen: Screen; onNavigate: (s: Screen) => void }> = ({ currentScreen, onNavigate }) => (
  <nav className="fixed bottom-0 left-0 right-0 bg-white/80 backdrop-blur-xl border-t border-slate-200 px-6 pb-6 pt-3 flex justify-between items-center z-50">
    <button 
      onClick={() => onNavigate('home')}
      className={`flex flex-col items-center gap-1 ${currentScreen === 'home' ? 'text-primary' : 'text-slate-400'}`}
    >
      <span className={`material-symbols-outlined ${currentScreen === 'home' ? 'fill-1' : ''}`}>home</span>
      <span className="text-[10px] font-bold">Ana səhifə</span>
    </button>
    <button 
      onClick={() => onNavigate('matchmaking')}
      className={`flex flex-col items-center gap-1 ${currentScreen === 'matchmaking' ? 'text-primary' : 'text-slate-400'}`}
    >
      <span className="material-symbols-outlined">casino</span>
      <span className="text-[10px] font-bold">Oyunlar</span>
    </button>
    <div className="relative -top-8">
      <button className="size-14 rounded-full bg-gradient-to-tr from-primary to-secondary text-white shadow-xl shadow-primary/30 flex items-center justify-center ring-4 ring-bg-light">
        <span className="material-symbols-outlined text-3xl">add</span>
      </button>
    </div>
    <button 
      onClick={() => onNavigate('friends')}
      className={`flex flex-col items-center gap-1 ${currentScreen === 'friends' ? 'text-primary' : 'text-slate-400'}`}
    >
      <span className="material-symbols-outlined">person</span>
      <span className="text-[10px] font-bold">Dostlar</span>
    </button>
    <button 
      onClick={() => onNavigate('tournaments')}
      className={`flex flex-col items-center gap-1 ${currentScreen === 'tournaments' ? 'text-primary' : 'text-slate-400'}`}
    >
      <span className="material-symbols-outlined">emoji_events</span>
      <span className="text-[10px] font-bold">Turnirlər</span>
    </button>
  </nav>
);

