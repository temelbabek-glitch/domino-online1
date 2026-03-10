import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { User, Tile, GameState } from '../types';

interface GameProps {
  user: User;
  matchData: any;
  onBack: () => void;
}

export const Game: React.FC<GameProps> = ({ user, matchData, onBack }) => {
  const [gameState, setGameState] = useState<GameState>({
    gameId: matchData.gameId,
    players: [user, matchData.opponent],
    turn: matchData.turn,
    board: [],
    hand: matchData.hand,
    boneyardCount: matchData.boneyardCount,
    status: 'playing'
  });

  const [socket, setSocket] = useState<WebSocket | null>(null);
  const [selectedTile, setSelectedTile] = useState<Tile | null>(null);
  const [playableSides, setPlayableSides] = useState<{ left: boolean; right: boolean }>({ left: false, right: false });
  const [gameOver, setGameOver] = useState<any>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Sound effects
  const playSound = (type: 'place' | 'draw' | 'turn' | 'win') => {
    const sounds = {
      place: 'https://assets.mixkit.co/active_storage/sfx/2571/2571-preview.mp3',
      draw: 'https://assets.mixkit.co/active_storage/sfx/2019/2019-preview.mp3',
      turn: 'https://assets.mixkit.co/active_storage/sfx/2017/2017-preview.mp3',
      win: 'https://assets.mixkit.co/active_storage/sfx/1435/1435-preview.mp3'
    };
    const audio = new Audio(sounds[type]);
    audio.volume = 0.5;
    audio.play().catch(() => {}); // Ignore autoplay blocks
  };

  useEffect(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${protocol}//${window.location.host}`);

    ws.onopen = () => {
      ws.send(JSON.stringify({ type: 'RECONNECT_GAME', gameId: matchData.gameId, userId: user.id }));
    };

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.type === 'GAME_UPDATE') {
        if (data.state.turn === user.id && gameState.turn !== user.id) {
          playSound('turn');
        }
        setGameState(data.state);
        setSelectedTile(null);
        setPlayableSides({ left: false, right: false });
      } else if (data.type === 'GAME_OVER') {
        setGameOver({ 
          winnerId: data.winnerId, 
          roundScore: data.roundScore,
          totalScores: data.totalScores,
          isMatchOver: data.isMatchOver
        });
        setGameState(data.state);
        playSound('win');
        
        if (!data.isMatchOver) {
          setTimeout(() => {
            setGameOver(null);
          }, 4000);
        }
      }
    };

    setSocket(ws);
    return () => ws.close();
  }, [matchData.gameId, user.id]);

  const checkPlayable = (tile: Tile) => {
    if (String(gameState.turn) !== String(user.id)) return { left: false, right: false };
    
    if (gameState.board.length === 0) {
      // First move must be a double
      const isDouble = tile.left === tile.right;
      if (!isDouble) return { left: false, right: false };

      // Enforce highest double rule
      const doubles = gameState.hand.filter(t => t.left === t.right);
      const maxDouble = doubles.length > 0 ? Math.max(...doubles.map(t => t.left)) : -1;
      const isHighest = tile.left === maxDouble;
      
      return { left: isHighest, right: isHighest };
    }

    const leftEnd = gameState.board[0].left;
    const rightEnd = gameState.board[gameState.board.length - 1].right;

    return {
      left: tile.left === leftEnd || tile.right === leftEnd,
      right: tile.left === rightEnd || tile.right === rightEnd
    };
  };

  const handleTileClick = (tile: Tile) => {
    if (String(gameState.turn) !== String(user.id)) return;
    
    const playable = checkPlayable(tile);
    if (!playable.left && !playable.right) {
      let msg = 'Bu daş bura uyğun deyil!';
      if (gameState.board.length === 0) {
        const isDouble = tile.left === tile.right;
        if (!isDouble) {
          msg = 'İlk gediş mütləq qoşa olmalıdır!';
        } else {
          msg = 'Əlinizdəki ən böyük qoşa daşı qoymalısınız!';
        }
      }
      setErrorMsg(msg);
      setTimeout(() => setErrorMsg(null), 2000);
      return;
    }

    if (playable.left && playable.right && gameState.board.length > 0) {
      setSelectedTile(tile);
      setPlayableSides(playable);
    } else {
      const side = playable.left ? 'left' : 'right';
      sendMove(tile, side);
    }
  };

  const sendMove = (tile: Tile, side: 'left' | 'right') => {
    playSound('place');
    if (socket && socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify({
        type: 'PLAY_TILE',
        gameId: gameState.gameId,
        userId: user.id,
        tileId: tile.id,
        side
      }));
    }
    setSelectedTile(null);
    setPlayableSides({ left: false, right: false });
  };

  const drawTile = () => {
    if (String(gameState.turn) !== String(user.id) || gameState.boneyardCount === 0) return;
    playSound('draw');
    if (socket && socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify({
        type: 'DRAW_TILE',
        gameId: gameState.gameId,
        userId: user.id
      }));
    }
  };

  const passTurn = () => {
    if (String(gameState.turn) !== String(user.id)) return;
    if (socket && socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify({
        type: 'PASS_TURN',
        gameId: gameState.gameId,
        userId: user.id
      }));
    }
  };

  const hasPlayableTile = gameState.hand.some(tile => {
    const playable = checkPlayable(tile);
    return playable.left || playable.right;
  });

  const canPass = gameState.boneyardCount === 0 && !hasPlayableTile;

  return (
    <div className="min-h-screen bg-[#0f172a] flex flex-col overflow-hidden relative select-none">
      {/* Opponent Info */}
      <div className="p-3 flex items-center justify-between bg-white/5 backdrop-blur-md border-b border-white/10 z-20">
        <div className="flex items-center gap-2">
          <div className="relative">
            <img src={matchData.opponent.avatar} className="w-10 h-10 rounded-full border-2 border-slate-500" referrerPolicy="no-referrer" />
            {String(gameState.turn) === String(matchData.opponent.id) && (
              <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-green-500 rounded-full border-2 border-[#0f172a] animate-pulse"></div>
            )}
          </div>
          <div>
            <h3 className="text-white font-bold text-xs">{matchData.opponent.username || matchData.opponent.name}</h3>
            <p className={`text-[9px] font-bold uppercase tracking-widest ${String(gameState.turn) === String(matchData.opponent.id) ? 'text-primary' : 'text-slate-500'}`}>
              {String(gameState.turn) === String(matchData.opponent.id) ? 'Düşünür...' : 'Gözləyir'}
            </p>
          </div>
        </div>
        
        <div className="flex flex-col items-center">
          <div className="text-primary font-black text-lg tracking-widest">
            {gameState.scores?.[user.id] || 0} : {gameState.scores?.[matchData.opponent.id] || 0}
          </div>
          <div className="text-[9px] text-slate-500 uppercase font-bold">Hesab (101-ə qədər)</div>
        </div>

        <button onClick={onBack} className="text-slate-400 hover:text-white transition-colors p-1">
          <span className="material-symbols-outlined text-xl">logout</span>
        </button>
      </div>

      {/* Game Board */}
      <div className="flex-1 relative flex items-center justify-center p-4 overflow-hidden">
        <div className="absolute inset-0 opacity-5 pointer-events-none">
          <div className="w-full h-full" style={{ backgroundImage: 'radial-gradient(circle, #334155 1px, transparent 1px)', backgroundSize: '30px 30px' }}></div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-1 max-w-full max-h-full overflow-y-auto p-2 scrollbar-hide">
          <AnimatePresence mode="popLayout">
            {gameState.board.length === 0 ? (
              <motion.div 
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-slate-500 text-[10px] font-bold uppercase tracking-widest border-2 border-dashed border-slate-800 p-6 rounded-2xl text-center bg-slate-900/50"
              >
                Oyunun başlaması üçün<br/>
                <span className="text-primary">Böyük Qoşa</span> daşı qoyun
              </motion.div>
            ) : (
              gameState.board.map((tile, idx) => (
                <motion.div
                  key={`${tile.id}-${idx}`}
                  layout
                  initial={{ scale: 0, rotate: -45, y: 20 }}
                  animate={{ scale: 1, rotate: 0, y: 0 }}
                  transition={{ type: "spring", stiffness: 300, damping: 20 }}
                  className={`bg-white rounded-md border border-slate-300 flex items-center justify-between p-1 shadow-lg shrink-0 ${tile.left === tile.right ? 'w-7 h-14 flex-col' : 'w-14 h-7 flex-row mx-1'}`}
                >
                  <TileDots count={tile.left} size="size-0.5" />
                  <div className={`${tile.left === tile.right ? 'w-full h-[1px]' : 'w-[1px] h-full'} bg-slate-200`}></div>
                  <TileDots count={tile.right} size="size-0.5" />
                </motion.div>
              ))
            )}
          </AnimatePresence>
        </div>

        {/* Side Selection Overlay */}
        <AnimatePresence>
          {selectedTile && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/80 backdrop-blur-md z-40 flex items-center justify-center gap-12"
            >
              <button 
                onClick={() => sendMove(selectedTile, 'left')}
                className="group flex flex-col items-center gap-3"
              >
                <motion.div 
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  className="w-16 h-16 rounded-full bg-primary/20 border-2 border-primary flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-white transition-all shadow-lg shadow-primary/20"
                >
                  <span className="material-symbols-outlined text-3xl">arrow_back</span>
                </motion.div>
                <span className="text-white font-bold text-xs uppercase tracking-wider">Sola</span>
              </button>

              <div className="flex flex-col items-center gap-4">
                <motion.div 
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  className="w-12 h-24 bg-white rounded-lg p-1.5 flex flex-col items-center justify-between shadow-2xl border-2 border-primary"
                >
                  <TileDots count={selectedTile.left} />
                  <div className="w-full h-0.5 bg-slate-200"></div>
                  <TileDots count={selectedTile.right} />
                </motion.div>
                <button onClick={() => setSelectedTile(null)} className="text-slate-400 text-[10px] uppercase font-bold tracking-widest hover:text-white transition-colors">Ləğv et</button>
              </div>

              <button 
                onClick={() => sendMove(selectedTile, 'right')}
                className="group flex flex-col items-center gap-3"
              >
                <motion.div 
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  className="w-16 h-16 rounded-full bg-primary/20 border-2 border-primary flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-white transition-all shadow-lg shadow-primary/20"
                >
                  <span className="material-symbols-outlined text-3xl">arrow_forward</span>
                </motion.div>
                <span className="text-white font-bold text-xs uppercase tracking-wider">Sağa</span>
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Player Hand Area */}
      <div className="p-4 bg-slate-900/80 backdrop-blur-xl border-t border-white/5 z-20">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full overflow-hidden border border-primary/50">
              <img src={user.avatar} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
            </div>
            <div>
              <span className="text-white font-bold text-[11px] block leading-none">{user.username || user.name}</span>
              <span className={`text-[9px] font-bold uppercase tracking-widest ${String(gameState.turn) === String(user.id) ? 'text-primary' : 'text-slate-500'}`}>
                {String(gameState.turn) === String(user.id) 
                  ? (gameState.board.length === 0 ? 'Sizin növbənizdir (Ən böyük qoşanı qoyun)' : 'Sizin növbəniz') 
                  : 'Rəqib gözlənilir'}
              </span>
            </div>
          </div>
          
          <button 
            onClick={gameState.boneyardCount > 0 ? drawTile : passTurn}
            disabled={String(gameState.turn) !== String(user.id) || (gameState.boneyardCount === 0 && !canPass)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl border transition-all ${String(gameState.turn) === String(user.id) && (gameState.boneyardCount > 0 || canPass) ? 'bg-primary border-primary text-white shadow-lg shadow-primary/20 active:scale-95' : 'bg-white/5 border-white/10 text-slate-600 opacity-50'}`}
          >
            <span className="material-symbols-outlined text-lg">{gameState.boneyardCount > 0 ? 'layers' : 'skip_next'}</span>
            <div className="text-left">
              <div className="text-[8px] font-bold uppercase leading-none">{gameState.boneyardCount > 0 ? 'Bazar' : 'Pas'}</div>
              <div className="text-sm font-black leading-none">{gameState.boneyardCount > 0 ? gameState.boneyardCount : ''}</div>
            </div>
          </button>
        </div>

        {/* Hand Tiles - Wrapped, no horizontal scroll */}
        <div className="flex flex-wrap items-center justify-center gap-1.5 max-w-full">
          <AnimatePresence>
            {gameState.hand.map((tile) => {
              const playable = checkPlayable(tile);
              const isPlayable = playable.left || playable.right;
              
              return (
                <motion.button
                  key={tile.id}
                  layout
                  whileHover={isPlayable && gameState.turn === user.id ? { y: -5, scale: 1.05, zIndex: 30 } : {}}
                  whileTap={isPlayable && gameState.turn === user.id ? { scale: 0.95 } : {}}
                  onClick={() => handleTileClick(tile)}
                  disabled={gameState.turn !== user.id}
                  className={`relative w-9 h-18 bg-white rounded-lg border-2 flex flex-col items-center justify-between p-1 shadow-xl shrink-0 transition-all duration-300 ${gameState.turn === user.id && isPlayable ? 'border-primary shadow-primary/30 cursor-pointer' : 'opacity-40 grayscale border-transparent cursor-default'}`}
                >
                  <TileDots count={tile.left} size="size-1" />
                  <div className="w-full h-[1px] bg-slate-200"></div>
                  <TileDots count={tile.right} size="size-1" />
                  
                  {isPlayable && gameState.turn === user.id && (
                    <div className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-primary rounded-full flex items-center justify-center shadow-sm">
                      <div className="w-1 h-1 bg-white rounded-full animate-pulse"></div>
                    </div>
                  )}
                </motion.button>
              );
            })}
          </AnimatePresence>
        </div>
      </div>

        {/* Turn Indicator Overlay - Moved to not block tiles */}
        <AnimatePresence>
          {errorMsg && (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              className="fixed bottom-32 left-1/2 -translate-x-1/2 bg-red-500 text-white px-6 py-2 rounded-full font-bold text-xs shadow-xl z-50"
            >
              {errorMsg}
            </motion.div>
          )}
          {gameState.turn === user.id && !selectedTile && !gameOver && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              className="fixed top-20 left-1/2 -translate-x-1/2 bg-primary/90 backdrop-blur-md text-white px-4 py-1.5 rounded-full font-black text-[10px] uppercase tracking-[0.2em] shadow-2xl shadow-primary/40 z-50 pointer-events-none flex items-center gap-2 border border-white/20"
            >
              <span className="material-symbols-outlined text-xs animate-bounce">expand_more</span>
              Sizin növbənizdir
            </motion.div>
          )}
        </AnimatePresence>

        {/* Game Over Overlay */}
        <AnimatePresence>
          {gameOver && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="fixed inset-0 bg-black/90 backdrop-blur-xl z-[100] flex flex-col items-center justify-center p-6 text-center"
            >
              <motion.div
                initial={{ scale: 0.5, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                className="bg-slate-800 border-2 border-primary/30 p-10 rounded-[40px] shadow-2xl shadow-primary/20 max-w-sm w-full"
              >
                <div className="w-24 h-24 bg-primary/20 rounded-full flex items-center justify-center mx-auto mb-6 border-4 border-primary">
                  <span className="material-symbols-outlined text-5xl text-primary">
                    {gameOver.winnerId === user.id ? 'emoji_events' : 'sentiment_very_dissatisfied'}
                  </span>
                </div>
                
                <h2 className="text-3xl font-black text-white mb-2 italic">
                  {gameOver.winnerId === user.id ? 'QALİB GƏLDİNİZ!' : 'MƏĞLUB OLDUNUZ'}
                </h2>
                
                <p className="text-slate-400 mb-8 font-medium">
                  {gameOver.winnerId === user.id 
                    ? `Təbriklər! Rəqibin əlindəki daşlardan ${gameOver.roundScore} xal qazandınız.`
                    : `Təəssüf! Rəqib qalib gəldi və ${gameOver.roundScore} xal topladı.`}
                </p>

                <div className="mb-8 p-4 bg-white/5 rounded-2xl border border-white/10">
                  <p className="text-[10px] text-slate-500 uppercase font-bold mb-2 tracking-widest">Ümumi Hesab</p>
                  <div className="flex justify-center items-center gap-6">
                    <div className="text-center">
                      <p className="text-[10px] text-slate-400 mb-1">Siz</p>
                      <p className="text-2xl font-black text-white">{gameOver.totalScores[user.id]}</p>
                    </div>
                    <div className="w-[1px] h-8 bg-white/10"></div>
                    <div className="text-center">
                      <p className="text-[10px] text-slate-400 mb-1">Rəqib</p>
                      <p className="text-2xl font-black text-white">{gameOver.totalScores[matchData.opponent.id]}</p>
                    </div>
                  </div>
                </div>

                {gameOver.isMatchOver ? (
                  <div className="space-y-4">
                    <div className="p-3 bg-emerald-500/20 border border-emerald-500/50 rounded-xl text-emerald-400 text-xs font-bold">
                      {gameOver.winnerId === user.id ? 'Matçı qazandınız! (101 xal keçildi)' : 'Matçı uduzdunuz. (Rəqib 101 xalı keçdi)'}
                    </div>
                    <button 
                      onClick={onBack}
                      className="w-full bg-primary hover:bg-primary-dark text-white font-black py-4 rounded-2xl transition-all shadow-lg shadow-primary/30 uppercase tracking-widest text-sm"
                    >
                      Ana səhifəyə qayıt
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <p className="text-primary text-xs font-bold animate-pulse">Növbəti raund başlayır...</p>
                    <div className="w-full h-1 bg-white/10 rounded-full overflow-hidden">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: '100%' }}
                        transition={{ duration: 3 }}
                        className="h-full bg-primary"
                      />
                    </div>
                  </div>
                )}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  };

const TileDots: React.FC<{ count: number; size?: string }> = ({ count, size = "size-1.5" }) => {
  const getDots = () => {
    switch (count) {
      case 0: return [];
      case 1: return [4];
      case 2: return [0, 8];
      case 3: return [0, 4, 8];
      case 4: return [0, 2, 6, 8];
      case 5: return [0, 2, 4, 6, 8];
      case 6: return [0, 2, 3, 5, 6, 8];
      default: return [];
    }
  };

  const dots = getDots();

  return (
    <div className="grid grid-cols-3 gap-1 w-full aspect-square p-1">
      {[0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => (
        <div key={i} className={`${size} rounded-full ${dots.includes(i) ? 'bg-slate-900' : 'bg-transparent'}`}></div>
      ))}
    </div>
  );
};
