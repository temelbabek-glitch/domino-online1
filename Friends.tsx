import React from 'react';
import { motion } from 'motion/react';

interface FriendsProps {
  onBack: () => void;
}

export const Friends: React.FC<FriendsProps> = ({ onBack }) => {
  return (
    <div className="min-h-screen flex flex-col bg-bg-light">
      <div className="flex items-center p-4 pb-2 justify-between sticky top-0 z-10 glass-panel">
        <button onClick={onBack} className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
          <span className="material-symbols-outlined">arrow_back</span>
        </button>
        <h2 className="text-xl font-bold leading-tight flex-1 text-center">Dostlarla Oyna</h2>
        <div className="flex w-10 items-center justify-end">
          <button className="flex items-center justify-center rounded-full size-10 bg-primary/10 text-primary">
            <span className="material-symbols-outlined">settings</span>
          </button>
        </div>
      </div>

      <div className="flex-1 px-4 py-6 space-y-6">
        <div className="grid grid-cols-2 gap-4">
          <div className="glass-panel p-5 rounded-xl flex flex-col items-center text-center gap-3 border-b-4 border-primary shadow-lg">
            <div className="size-16 rounded-full bg-primary/20 flex items-center justify-center text-primary mb-2">
              <span className="material-symbols-outlined text-4xl">add_box</span>
            </div>
            <div>
              <h3 className="font-bold text-lg">Otaq Yarat</h3>
              <p className="text-xs opacity-70">Öz qaydalarınla oyna</p>
            </div>
            <button className="mt-2 w-full bg-primary text-white py-2 rounded-lg font-bold text-sm shadow-md active:scale-95 transition-transform">
              YARAT
            </button>
          </div>
          <div className="glass-panel p-5 rounded-xl flex flex-col items-center text-center gap-3 border-b-4 border-slate-400 shadow-lg">
            <div className="size-16 rounded-full bg-slate-200 flex items-center justify-center text-slate-600 mb-2">
              <span className="material-symbols-outlined text-4xl">login</span>
            </div>
            <div>
              <h3 className="font-bold text-lg">Otağa Qoşul</h3>
              <p className="text-xs opacity-70">Dostunun yanına get</p>
            </div>
            <button className="mt-2 w-full bg-slate-800 text-white py-2 rounded-lg font-bold text-sm shadow-md active:scale-95 transition-transform">
              QOŞUL
            </button>
          </div>
        </div>

        <div className="glass-panel p-4 rounded-xl">
          <p className="text-sm font-semibold mb-3 opacity-80 uppercase tracking-wider">Otaq kodu daxil et</p>
          <div className="flex gap-2">
            <input 
              className="flex-1 bg-white/50 border border-primary/20 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-primary/50 font-mono text-lg tracking-widest text-center" 
              placeholder="Məs: 73829" 
              type="text"
            />
            <button className="bg-primary/20 text-primary px-6 rounded-lg font-bold">DAXİL OL</button>
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="font-bold text-lg">Onlayn Dostlar</h3>
            <span className="bg-green-500/10 text-green-500 text-xs px-2 py-1 rounded-full font-bold">12 Onlayn</span>
          </div>
          <div className="space-y-3">
            <FriendItem name="Elvin Məmmədov" level="42" rank="Usta" avatar="https://picsum.photos/seed/elvin/100" />
            <FriendItem name="Aysel Hüseynova" level="15" rank="Yeni başlayan" avatar="https://picsum.photos/seed/aysel/100" />
            <FriendItem name="Nicat Quliyev" level="28" rank="Orta" avatar="https://picsum.photos/seed/nicat/100" />
          </div>
        </div>
      </div>
    </div>
  );
};

const FriendItem: React.FC<{ name: string; level: string; rank: string; avatar: string }> = ({ name, level, rank, avatar }) => (
  <div className="flex items-center gap-4 glass-panel p-3 rounded-xl">
    <div className="relative">
      <img alt="Avatar" className="size-12 rounded-full border-2 border-primary/30" src={avatar} referrerPolicy="no-referrer" />
      <div className="absolute bottom-0 right-0 size-3 bg-green-500 border-2 border-white rounded-full"></div>
    </div>
    <div className="flex-1">
      <p className="font-bold text-sm">{name}</p>
      <p className="text-xs opacity-60">Səviyyə {level} • {rank}</p>
    </div>
    <button className="bg-primary text-white px-4 py-2 rounded-lg text-xs font-bold shadow-sm">DƏVƏT ET</button>
  </div>
);
