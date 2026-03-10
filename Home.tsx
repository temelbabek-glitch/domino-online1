import React from 'react';
import { motion } from 'motion/react';
import { User, Screen } from '../types';

interface HomeProps {
  user: User;
  onNavigate: (screen: Screen) => void;
}

export const Home: React.FC<HomeProps> = ({ user, onNavigate }) => {
  return (
    <div className="mesh-gradient min-h-screen flex flex-col pb-24">
      <header className="flex items-center justify-between p-4 pt-6">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="size-12 rounded-full border-2 border-primary overflow-hidden shadow-lg">
              <img className="w-full h-full object-cover" src={user.avatar} alt="Profile" referrerPolicy="no-referrer" />
            </div>
            <div className="absolute -bottom-1 -right-1 bg-secondary text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full border-2 border-bg-light">
              {user.level}
            </div>
          </div>
          <div>
            <h2 className="text-sm font-medium text-slate-500">Xoş gəlmisiniz!</h2>
            <p className="text-base font-bold leading-tight">{user.name}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 bg-white/50 backdrop-blur-md px-3 py-1.5 rounded-full border border-primary/20 shadow-sm">
          <span className="material-symbols-outlined text-primary text-xl fill-1">diamond</span>
          <span className="font-bold text-sm">{user.diamonds.toLocaleString()}</span>
        </div>
      </header>

      <main className="flex-1 px-4 space-y-6">
        <div className="grid grid-cols-2 gap-4 mt-2">
          <div className="glass-panel rounded-2xl p-4 flex flex-col gap-1 shadow-sm border-l-4 border-l-primary bg-white/40">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Xallarınız</p>
            <p className="text-2xl font-extrabold text-primary">{user.points.toLocaleString()}</p>
          </div>
          <div className="glass-panel rounded-2xl p-4 flex flex-col gap-1 shadow-sm border-l-4 border-l-secondary bg-white/40">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Qalibiyyət</p>
            <p className="text-2xl font-extrabold text-secondary">{user.winRate}%</p>
          </div>
        </div>

        <motion.div 
          whileTap={{ scale: 0.98 }}
          onClick={() => onNavigate('matchmaking')}
          className="relative group cursor-pointer overflow-hidden rounded-3xl shadow-2xl"
        >
          <div className="absolute inset-0 bg-gradient-to-br from-primary via-primary to-secondary opacity-90"></div>
          <div className="absolute -right-8 -top-8 size-40 bg-white/20 rounded-full blur-3xl group-hover:scale-125 transition-transform"></div>
          <div className="relative p-8 flex flex-col items-center text-center gap-4">
            <div className="bg-white/20 p-4 rounded-2xl backdrop-blur-md">
              <span className="material-symbols-outlined text-white text-5xl">rocket_launch</span>
            </div>
            <div>
              <h3 className="text-2xl font-black text-white uppercase tracking-tighter">Sürətli Oyun</h3>
              <p className="text-white/80 text-sm font-medium">Saniyələr içində rəqib tap</p>
            </div>
            <button className="bg-white text-primary px-10 py-3 rounded-full font-bold shadow-xl">
              İndi Başla
            </button>
          </div>
        </motion.div>

        <div>
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-bold">Oyun Rejimləri</h3>
            <button className="text-primary text-sm font-bold">Hamısına bax</button>
          </div>
          <div className="grid grid-cols-1 gap-4">
            <GameModeCard 
              icon="smart_toy" 
              title="Botla Oyna" 
              subtitle="Təcrübə qazan" 
              color="emerald-500"
              onClick={() => onNavigate('matchmaking', 'bot')}
            />
            <GameModeCard 
              icon="emoji_events" 
              title="Turnir" 
              subtitle="Böyük mükafatlar qazan" 
              color="primary"
              onClick={() => onNavigate('tournaments')}
            />
            <GameModeCard 
              icon="public" 
              title="Onlayn" 
              subtitle="Dünya üzrə oyunçular" 
              color="secondary"
              onClick={() => onNavigate('matchmaking')}
            />
            <GameModeCard 
              icon="group" 
              title="Dostlarla Oyna" 
              subtitle="Şəxsi otaq yaradın" 
              color="blue-500"
              onClick={() => onNavigate('friends')}
            />
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-6 bg-gradient-to-r from-slate-900 to-slate-800 text-white relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-20">
            <span className="material-symbols-outlined text-7xl">shopping_bag</span>
          </div>
          <div className="relative z-10">
            <h4 className="text-xl font-black italic">MAĞAZA</h4>
            <p className="text-sm text-slate-300 mb-4">Yeni domino daşları mövcuddur</p>
            <button className="bg-primary hover:bg-primary/80 px-4 py-2 rounded-lg text-xs font-bold uppercase transition-colors">Yoxla</button>
          </div>
        </div>
      </main>
    </div>
  );
};

const GameModeCard: React.FC<{ icon: string; title: string; subtitle: string; color: string; onClick: () => void }> = ({ icon, title, subtitle, color, onClick }) => (
  <motion.div 
    whileTap={{ scale: 0.98 }}
    onClick={onClick}
    className="glass-panel rounded-2xl p-4 flex items-center justify-between group bg-white/60 border-white/40 shadow-lg cursor-pointer"
  >
    <div className="flex items-center gap-4">
      <div className={`size-14 rounded-xl bg-${color}/10 flex items-center justify-center text-${color} group-hover:bg-${color} group-hover:text-white transition-colors shadow-inner`}>
        <span className="material-symbols-outlined text-3xl">{icon}</span>
      </div>
      <div>
        <p className="font-bold text-lg">{title}</p>
        <p className="text-xs text-slate-500">{subtitle}</p>
      </div>
    </div>
    <span className="material-symbols-outlined text-slate-400">chevron_right</span>
  </motion.div>
);
