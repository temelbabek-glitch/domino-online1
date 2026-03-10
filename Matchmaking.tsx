import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { User } from '../types';

interface MatchmakingProps {
  user: User;
  type: 'online' | 'bot';
  onCancel: () => void;
  onMatchFound: (data: any) => void;
}

export const Matchmaking: React.FC<MatchmakingProps> = ({ user, type, onCancel, onMatchFound }) => {
  const [dots, setDots] = useState('');
  const [socket, setSocket] = useState<WebSocket | null>(null);

  useEffect(() => {
    const interval = setInterval(() => {
      setDots(prev => prev.length >= 3 ? '' : prev + '.');
    }, 500);

    // Connect to WebSocket
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${protocol}//${window.location.host}`);

    ws.onopen = () => {
      console.log('Connected to matchmaking server');
      const messageType = type === 'bot' ? 'JOIN_BOT_GAME' : 'JOIN_MATCHMAKING';
      ws.send(JSON.stringify({ type: messageType, user }));
    };

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.type === 'MATCH_FOUND') {
        console.log('Match found!', data);
        onMatchFound(data);
      }
    };

    ws.onclose = () => {
      console.log('Disconnected from matchmaking server');
    };

    setSocket(ws);
    
    return () => {
      clearInterval(interval);
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'CANCEL_MATCHMAKING' }));
        ws.close();
      }
    };
  }, [user, onMatchFound]);

  const handleCancel = () => {
    if (socket && socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify({ type: 'CANCEL_MATCHMAKING' }));
      socket.close();
    }
    onCancel();
  };

  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-x-hidden bg-bg-light">
      <div className="flex items-center p-4 justify-between bg-transparent">
        <button onClick={handleCancel} className="text-slate-900 flex size-12 shrink-0 items-center justify-center rounded-full hover:bg-primary/10 transition-colors">
          <span className="material-symbols-outlined">arrow_back</span>
        </button>
        <h2 className="text-slate-900 text-lg font-bold leading-tight tracking-tight flex-1 text-center pr-12">
          {type === 'bot' ? 'Botla Oyun' : 'Onlayn Oyun'}
        </h2>
      </div>

      <div className="flex flex-col items-center justify-center flex-1 px-6">
        <div className="relative flex items-center justify-center w-64 h-64 mb-8">
          <div className="absolute inset-0 rounded-full border-2 border-primary/20 scale-100"></div>
          <div className="absolute inset-0 rounded-full border border-primary/10 scale-125"></div>
          
          <div className="relative z-10 w-32 h-32 rounded-full overflow-hidden border-4 border-primary shadow-2xl shadow-primary/30">
            <img alt="Profile" className="w-full h-full object-cover" src={user.avatar} referrerPolicy="no-referrer" />
          </div>

          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-full h-full rounded-full border-t-4 border-primary/60 animate-spin"></div>
          </div>

          {type === 'bot' && (
            <motion.div 
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="absolute -bottom-4 -left-4 w-20 h-20 glass-panel rounded-2xl flex items-center justify-center shadow-xl border-2 border-emerald-500 bg-emerald-50"
            >
              <span className="material-symbols-outlined text-emerald-600 text-4xl">smart_toy</span>
            </motion.div>
          )}

          <motion.div 
            animate={{ y: [0, -10, 0], rotate: [12, 15, 12] }}
            transition={{ repeat: Infinity, duration: 2 }}
            className="absolute -top-4 -right-4 w-16 h-16 glass-panel rounded-xl flex items-center justify-center shadow-lg"
          >
            <span className="material-symbols-outlined text-primary text-3xl">casino</span>
          </motion.div>
        </div>

        <h4 className="text-primary text-xl font-bold leading-normal tracking-wide text-center mb-2">
          {type === 'bot' ? 'Bot hazırlanır' : 'Rəqib axtarılır'}{dots}
        </h4>
        <p className="text-slate-500 text-sm text-center mb-8">
          {type === 'bot' ? 'Sizin üçün ağıllı rəqib hazırlanır' : 'Səviyyənizə uyğun rəqib tapılır, zəhmət olmasa gözləyin'}
        </p>

        <div className="w-full max-w-sm glass-panel rounded-2xl p-6 mb-8 text-center bg-white/5">
          <p className="text-slate-500 text-xs uppercase tracking-widest font-bold mb-2">Seçilmiş Mərc</p>
          <div className="flex items-center justify-center gap-2">
            <span className="material-symbols-outlined text-primary">payments</span>
            <h2 className="text-slate-900 tracking-tight text-3xl font-black">10.00 ₼</h2>
          </div>
        </div>

        <div className="flex items-center gap-4 mb-12">
          <div className="flex -space-x-3">
            <div className="w-8 h-8 rounded-full border-2 border-slate-200 bg-slate-700 flex items-center justify-center text-[10px] font-bold text-white">AZ</div>
            <div className="w-8 h-8 rounded-full border-2 border-slate-200 bg-primary flex items-center justify-center text-[10px] font-bold text-white">TR</div>
            <div className="w-8 h-8 rounded-full border-2 border-slate-200 bg-slate-600 flex items-center justify-center text-[10px] font-bold text-white">RU</div>
          </div>
          <p className="text-slate-400 text-xs font-medium"><span className="text-primary font-bold">1,240+</span> oyunçu hazırda onlayndır</p>
        </div>
      </div>

      <div className="p-6 pb-12 w-full max-w-sm mx-auto">
        <button 
          onClick={handleCancel}
          className="w-full py-4 px-6 bg-slate-200 text-slate-900 rounded-xl font-bold tracking-wide hover:bg-red-500/20 hover:text-red-500 transition-all flex items-center justify-center gap-2 group"
        >
          <span className="material-symbols-outlined text-xl group-hover:animate-pulse">close</span>
          Ləğv et
        </button>
        <p className="mt-4 text-center text-[10px] text-slate-500 uppercase tracking-tighter">Oyun avtomatik başlayacaq</p>
      </div>

      <div className="fixed top-0 right-0 -z-10 w-64 h-64 bg-primary/5 rounded-full blur-[100px]"></div>
      <div className="fixed bottom-0 left-0 -z-10 w-80 h-80 bg-primary/10 rounded-full blur-[120px]"></div>
    </div>
  );
};
