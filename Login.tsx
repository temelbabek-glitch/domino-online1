import React, { useState } from 'react';
import { motion } from 'motion/react';
import { User } from '../types';

interface LoginProps {
  onLogin: (user: User) => void;
}

export const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [isRegister, setIsRegister] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async () => {
    const trimmedUsername = username.trim();
    const trimmedPassword = password.trim();

    if (!trimmedUsername || !trimmedPassword) {
      setError('Zəhmət olmasa bütün xanaları doldurun');
      return;
    }

    setLoading(true);
    setError('');

    const endpoint = isRegister ? '/api/register' : '/api/login';
    
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: trimmedUsername, password: trimmedPassword }),
      });

      const data = await response.json();

      if (data.success) {
        // Map DB fields to our User type
        const user: User = {
          id: data.user.id.toString(),
          name: data.user.username,
          avatar: data.user.avatar,
          level: data.user.level,
          points: data.user.points,
          winRate: data.user.win_rate,
          diamonds: data.user.diamonds,
        };
        onLogin(user);
      } else {
        setError(data.message || 'Xəta baş verdi');
      }
    } catch (err) {
      setError('Serverlə əlaqə kəsildi');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full flex flex-col items-center justify-center p-4 overflow-hidden vibrant-gradient">
      <div className="absolute top-[-10%] left-[-10%] w-72 h-72 bg-white/20 rounded-full blur-3xl"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-96 h-96 bg-primary/30 rounded-full blur-3xl"></div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md glass-panel rounded-3xl p-8 neo-shadow z-10"
      >
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-white/20 rounded-2xl mb-4 border border-white/30">
            <span className="material-symbols-outlined text-white text-5xl">casino</span>
          </div>
          <h1 className="text-white text-5xl font-extrabold tracking-widest drop-shadow-md">DOMİNO</h1>
          <p className="text-white/80 mt-2 font-medium">
            {isRegister ? 'Yeni hesab yaradın' : 'Xoş gəlmisiniz!'}
          </p>
        </div>

        <div className="space-y-5">
          {error && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-red-500/20 border border-red-500/50 text-white text-sm p-3 rounded-xl text-center"
            >
              {error}
            </motion.div>
          )}

          <div className="flex flex-col gap-2">
            <label className="text-white text-sm font-semibold ml-1">İstifadəçi adı</label>
            <div className="relative">
              <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-white/60">person</span>
              <input 
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full bg-white/10 border border-white/20 rounded-xl py-4 pl-12 pr-4 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all" 
                placeholder="İstifadəçi adınızı daxil edin" 
                type="text"
              />
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-white text-sm font-semibold ml-1">Şifrə</label>
            <div className="relative">
              <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-white/60">lock</span>
              <input 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-white/10 border border-white/20 rounded-xl py-4 pl-12 pr-12 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all" 
                placeholder="Şifrənizi daxil edin" 
                type={showPassword ? 'text' : 'password'}
              />
              <button 
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-white/60 hover:text-white transition-colors"
              >
                <span className="material-symbols-outlined">
                  {showPassword ? 'visibility_off' : 'visibility'}
                </span>
              </button>
            </div>
          </div>

          <div className="pt-4 space-y-4">
            <button 
              onClick={handleSubmit}
              disabled={loading}
              className="w-full bg-primary hover:bg-primary/90 text-white font-bold py-4 rounded-xl shadow-lg shadow-primary/30 transition-all active:scale-[0.98] disabled:opacity-50"
            >
              {loading ? 'Gözləyin...' : (isRegister ? 'Qeydiyyatdan keç' : 'Giriş et')}
            </button>
            
            <div className="flex gap-4">
              <button 
                onClick={() => { setIsRegister(!isRegister); setError(''); }}
                className="flex-1 bg-white/10 hover:bg-white/20 border border-white/20 text-white font-bold py-3 rounded-xl transition-all"
              >
                {isRegister ? 'Girişə qayıt' : 'Qeydiyyat'}
              </button>
              <button 
                onClick={() => onLogin({ id: 'guest', name: 'Qonaq', avatar: 'https://picsum.photos/seed/guest/200', level: 1, points: 0, winRate: 0, diamonds: 500 })}
                className="flex-1 bg-white/10 hover:bg-white/20 border border-white/20 text-white font-bold py-3 rounded-xl transition-all"
              >
                Sürətli oyun
              </button>
            </div>
          </div>
        </div>

        <div className="mt-8 text-center">
          <a className="text-white/60 text-sm hover:text-white transition-colors" href="#">Şifrəni unutmusunuz?</a>
        </div>
      </motion.div>

      <div className="mt-8 flex items-center gap-2 glass-panel px-4 py-2 rounded-full border border-white/20">
        <span className="material-symbols-outlined text-white text-sm">language</span>
        <span className="text-white text-sm font-medium">Azərbaycan dili</span>
      </div>
    </div>
  );
};

