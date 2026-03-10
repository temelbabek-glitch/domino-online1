import React from 'react';
import { motion } from 'motion/react';
import { Tournament } from '../types';

interface TournamentsProps {
  onBack: () => void;
}

const TOURNAMENTS: Tournament[] = [
  {
    id: '1',
    name: 'Qızıl Liqa: Həftəlik',
    prize: '5,000 ₼',
    entryFee: '500 Qızıl',
    participants: '128 / 256',
    type: 'premium',
    image: 'https://picsum.photos/seed/gold/800/400'
  },
  {
    id: '2',
    name: 'Gündəlik Blitz',
    prize: '1,000 Brilyant',
    entryFee: '50 Brilyant',
    participants: '45 / 100',
    type: 'standard',
    image: 'https://picsum.photos/seed/blitz/800/400'
  }
];

export const Tournaments: React.FC<TournamentsProps> = ({ onBack }) => {
  return (
    <div className="min-h-screen flex flex-col bg-bg-light">
      <header className="sticky top-0 z-50 glass-panel px-4 py-4 flex items-center justify-between border-b border-primary/10">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="flex items-center justify-center size-10 rounded-full hover:bg-primary/10 transition-colors">
            <span className="material-symbols-outlined text-primary">arrow_back</span>
          </button>
          <h1 className="text-xl font-bold tracking-tight">Turnirlər</h1>
        </div>
        <div className="flex items-center gap-2 bg-primary/10 px-3 py-1.5 rounded-full">
          <span className="material-symbols-outlined text-primary text-xl fill-1">account_balance_wallet</span>
          <span className="font-bold text-sm">2,450</span>
        </div>
      </header>

      <nav className="flex px-4 mt-4 gap-2">
        <button className="flex-1 py-2.5 rounded-xl text-sm font-bold bg-primary text-white shadow-lg shadow-primary/20">Aktiv</button>
        <button className="flex-1 py-2.5 rounded-xl text-sm font-bold bg-white text-slate-500">Gözləyən</button>
        <button className="flex-1 py-2.5 rounded-xl text-sm font-bold bg-white text-slate-500">Bitmiş</button>
      </nav>

      <main className="flex-1 p-4 space-y-4 overflow-y-auto">
        {TOURNAMENTS.map(t => (
          <motion.div 
            key={t.id}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="glass-panel rounded-2xl overflow-hidden relative group"
          >
            <div className="h-32 w-full relative overflow-hidden">
              <img src={t.image} className="w-full h-full object-cover" alt={t.name} referrerPolicy="no-referrer" />
              <div className="absolute inset-0 bg-black/30"></div>
              {t.type === 'premium' && (
                <div className="absolute top-3 right-3 bg-white/90 backdrop-blur px-2 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider text-primary">
                  Premium
                </div>
              )}
            </div>
            <div className="p-4">
              <div className="flex justify-between items-start mb-2">
                <h2 className="text-lg font-bold">{t.name}</h2>
                <div className="flex items-center gap-1 text-secondary font-bold">
                  <span className="material-symbols-outlined text-lg">emoji_events</span>
                  <span>{t.prize}</span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div className="flex items-center gap-2">
                  <div className="size-8 rounded-lg bg-primary/10 flex items-center justify-center">
                    <span className="material-symbols-outlined text-primary text-xl">group</span>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-500 uppercase font-bold">İştirakçı</p>
                    <p className="text-xs font-bold">{t.participants}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <div className="size-8 rounded-lg bg-secondary/10 flex items-center justify-center">
                    <span className="material-symbols-outlined text-secondary text-xl">payments</span>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-500 uppercase font-bold">Giriş</p>
                    <p className="text-xs font-bold">{t.entryFee}</p>
                  </div>
                </div>
              </div>
              <button className="w-full py-3 rounded-xl bg-primary text-white font-bold shadow-lg shadow-primary/30 active:scale-95 transition-transform flex items-center justify-center gap-2">
                <span className="material-symbols-outlined text-xl">login</span>
                Qoşul
              </button>
            </div>
          </motion.div>
        ))}
      </main>
    </div>
  );
};
