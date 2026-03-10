import express from 'express';
import { createServer as createViteServer } from 'vite';
import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import { createServer } from 'http';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database('domino.db');

// Initialize database
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE,
    password TEXT,
    level INTEGER DEFAULT 1,
    points INTEGER DEFAULT 0,
    win_rate INTEGER DEFAULT 0,
    diamonds INTEGER DEFAULT 1000,
    avatar TEXT
  )
`);

interface Tile {
  id: string;
  left: number;
  right: number;
}

interface Player {
  ws?: WebSocket;
  user: any;
  isBot?: boolean;
}

let waitingPlayers: Player[] = [];

interface GameInstance {
  gameId: string;
  players: Player[];
  board: Tile[];
  boneyard: Tile[];
  turn: string; // User ID
  hands: Record<string, Tile[]>;
  scores: Record<string, number>;
}

const games: Record<string, GameInstance> = {};

function botAction(gameId: string) {
  const game = games[gameId];
  if (!game || String(game.turn) !== 'bot') {
    return;
  }

  console.log(`Bot thinking for game ${gameId}...`);
  setTimeout(() => {
    // Re-check turn inside timeout
    if (!game || String(game.turn) !== 'bot') return;

    const botHand = game.hands['bot'];
    if (!botHand) {
      console.error(`Bot hand not found for game ${gameId}`);
      return;
    }
    
    let playableTile: Tile | null = null;
    let side: 'left' | 'right' = 'right';

    // Find all playable tiles
    const playableTiles: { tile: Tile, side: 'left' | 'right' }[] = [];
    
    for (const tile of botHand) {
      if (game.board.length === 0) {
        // First move: must play highest double in hand
        // (The game logic already ensures the player with the highest double starts)
        if (tile.left === tile.right) {
          playableTiles.push({ tile, side: 'right' });
        }
      } else {
        const leftEnd = game.board[0].left;
        const rightEnd = game.board[game.board.length - 1].right;
        
        if (tile.left === leftEnd || tile.right === leftEnd) {
          playableTiles.push({ tile, side: 'left' });
        }
        if (tile.left === rightEnd || tile.right === rightEnd) {
          playableTiles.push({ tile, side: 'right' });
        }
      }
    }

    if (playableTiles.length > 0) {
      // Choose best tile:
      // 1. If board is empty, play highest double
      // 2. Otherwise, prefer doubles, then highest sum
      playableTiles.sort((a, b) => {
        const aDouble = a.tile.left === a.tile.right;
        const bDouble = b.tile.left === b.tile.right;
        if (aDouble && !bDouble) return -1;
        if (!aDouble && bDouble) return 1;
        return (b.tile.left + b.tile.right) - (a.tile.left + a.tile.right);
      });
      
      const choice = playableTiles[0];
      playableTile = choice.tile;
      side = choice.side;
      
      console.log(`Bot playing tile ${playableTile.id} on side ${side}`);
      handlePlayTile(gameId, 'bot', playableTile.id, side);
    } else if (game.boneyard.length > 0) {
      console.log(`Bot drawing tile...`);
      const drawnTile = game.boneyard.pop()!;
      botHand.push(drawnTile);
      broadcastGameUpdate(gameId);
      // Try again immediately after drawing (or with small delay)
      setTimeout(() => botAction(gameId), 500);
    } else {
      console.log(`Bot passing turn...`);
      const nextPlayer = game.players.find(p => String(p.user.id) !== 'bot');
      game.turn = nextPlayer ? String(nextPlayer.user.id) : game.turn;
      broadcastGameUpdate(gameId);
    }
  }, 1500);
}

function handlePlayTile(gameId: string, userId: string, tileId: string, side: 'left' | 'right') {
  const game = games[gameId];
  if (!game || String(game.turn) !== String(userId)) {
    console.log(`Play tile rejected for ${userId}. Game exists: ${!!game}, Turn: ${game?.turn}`);
    return;
  }

  const playerHand = game.hands[String(userId)];
  if (!playerHand) {
    console.error(`Hand not found for user ${userId}`);
    return;
  }
  const tileIdx = playerHand.findIndex(t => t.id === tileId);
  if (tileIdx === -1) {
    console.log(`Tile ${tileId} not found in ${userId}'s hand`);
    return;
  }

  const tile = playerHand[tileIdx];
  let canPlay = false;
  let finalTile = { ...tile };

  if (game.board.length === 0) {
    // First move: must be a double
    if (tile.left === tile.right) {
      // Enforce highest double rule: if player has a higher double, they must play it
      let maxDoubleInHand = -1;
      playerHand.forEach(t => {
        if (t.left === t.right && t.left > maxDoubleInHand) {
          maxDoubleInHand = t.left;
        }
      });
      
      if (tile.left === maxDoubleInHand) {
        canPlay = true;
      } else {
        console.log(`Player ${userId} tried to play double ${tile.left} but has double ${maxDoubleInHand}`);
        return; // Explicit return to prevent any accidental play
      }
    } else {
      console.log(`Player ${userId} tried to play non-double ${tile.left}-${tile.right} as first move`);
      return;
    }
  } else {
    const leftEnd = game.board[0].left;
    const rightEnd = game.board[game.board.length - 1].right;

    if (side === 'left') {
      if (tile.right === leftEnd) {
        canPlay = true;
      } else if (tile.left === leftEnd) {
        finalTile = { ...tile, left: tile.right, right: tile.left };
        canPlay = true;
      } else {
        console.log(`Invalid move on LEFT: ${tile.left}-${tile.right} does not match ${leftEnd}`);
      }
    } else if (side === 'right') {
      if (tile.left === rightEnd) {
        canPlay = true;
      } else if (tile.right === rightEnd) {
        finalTile = { ...tile, left: tile.right, right: tile.left };
        canPlay = true;
      } else {
        console.log(`Invalid move on RIGHT: ${tile.left}-${tile.right} does not match ${rightEnd}`);
      }
    }
  }

  if (canPlay) {
    playerHand.splice(tileIdx, 1);
    if (side === 'left') {
      game.board.unshift(finalTile);
    } else {
      game.board.push(finalTile);
    }

    // Switch turn
    const nextPlayer = game.players.find(p => String(p.user.id) !== String(userId));
    game.turn = nextPlayer ? String(nextPlayer.user.id) : game.turn;

    // Check for win
    if (playerHand.length === 0) {
      const winnerId = String(userId);
      const loserId = nextPlayer ? String(nextPlayer.user.id) : null;
      const loserHand = loserId ? game.hands[loserId] : [];
      const roundScore = loserHand.reduce((sum, t) => sum + t.left + t.right, 0);
      
      game.scores[winnerId] = (game.scores[winnerId] || 0) + roundScore;

      const isMatchOver = game.scores[winnerId] >= 101;

      game.players.forEach(p => {
        if (!p.isBot) {
          p.ws?.send(JSON.stringify({
            type: 'GAME_OVER',
            winnerId,
            roundScore,
            totalScores: game.scores,
            isMatchOver,
            state: {
              gameId: game.gameId,
              board: game.board,
              turn: game.turn,
              boneyardCount: game.boneyard.length,
              hand: game.hands[String(p.user.id)]
            }
          }));
        }
      });

      if (isMatchOver) {
        // Update DB points for real users
        if (winnerId !== 'bot') {
          db.prepare('UPDATE users SET points = points + ? WHERE id = ?').run(game.scores[winnerId], winnerId);
        }
        delete games[gameId];
      } else {
        // Start next round (simplified: just reset board and hands)
        resetGameForNextRound(gameId);
      }
      return;
    }

    broadcastGameUpdate(gameId);
    if (game.turn === 'bot') botAction(gameId);
  }
}

function resetGameForNextRound(gameId: string) {
  const game = games[gameId];
  if (!game) return;

  const tiles: Tile[] = [];
  for (let i = 0; i <= 6; i++) {
    for (let j = i; j <= 6; j++) {
      tiles.push({ id: `${i}-${j}`, left: i, right: j });
    }
  }
  for (let i = tiles.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [tiles[i], tiles[j]] = [tiles[j], tiles[i]];
  }

  game.board = [];
  game.boneyard = tiles;
  
  game.players.forEach(p => {
    game.hands[p.user.id.toString()] = game.boneyard.splice(0, 7);
  });

  // Determine first turn by highest double in new hands
  let firstTurn = game.players[0].user.id.toString();
  let maxDouble = -1;
  game.players.forEach(p => {
    game.hands[p.user.id.toString()].forEach(t => {
      if (t.left === t.right && t.left > maxDouble) {
        maxDouble = t.left;
        firstTurn = p.user.id.toString();
      }
    });
  });
  game.turn = firstTurn;

  broadcastGameUpdate(gameId);
  if (game.turn === 'bot') botAction(gameId);
}

function broadcastGameUpdate(gameId: string) {
  const game = games[gameId];
  if (!game) return;
  game.players.forEach(p => {
    if (!p.isBot) {
      p.ws?.send(JSON.stringify({
        type: 'GAME_UPDATE',
        state: {
          gameId: game.gameId,
          board: game.board,
          turn: game.turn,
          boneyardCount: game.boneyard.length,
          hand: game.hands[String(p.user.id)],
          scores: game.scores
        }
      }));
    }
  });
}

function startNewGame(p1: Player, p2: Player) {
  const gameId = Math.random().toString(36).substring(7);
  const tiles: Tile[] = [];
  for (let i = 0; i <= 6; i++) {
    for (let j = i; j <= 6; j++) {
      tiles.push({ id: `${i}-${j}`, left: i, right: j });
    }
  }
  for (let i = tiles.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [tiles[i], tiles[j]] = [tiles[j], tiles[i]];
  }

  const hand1 = tiles.splice(0, 7);
  const hand2 = tiles.splice(0, 7);
  const boneyard = tiles;

  // Determine first player by highest double
  const getHighestDouble = (hand: Tile[]) => {
    let highest = -1;
    hand.forEach(t => {
      if (t.left === t.right && t.left > highest) {
        highest = t.left;
      }
    });
    return highest;
  };

  const d1 = getHighestDouble(hand1);
  const d2 = getHighestDouble(hand2);
  
  let firstTurn = p1.user.id.toString();
  if (d2 > d1) {
    firstTurn = p2.user.id.toString();
  } else if (d1 === -1 && d2 === -1) {
    firstTurn = Math.random() > 0.5 ? p1.user.id.toString() : p2.user.id.toString();
  }

  console.log(`Starting game ${gameId}. First turn: ${firstTurn}. P1: ${p1.user.id}, P2: ${p2.user.id}`);

  const game: GameInstance = {
    gameId,
    players: [p1, p2],
    board: [],
    boneyard,
    turn: firstTurn,
    hands: {
      [p1.user.id.toString()]: hand1,
      [p2.user.id.toString()]: hand2
    },
    scores: {
      [p1.user.id.toString()]: 0,
      [p2.user.id.toString()]: 0
    }
  };

  games[gameId] = game;

  const sendMatch = (player: Player, opponent: any, hand: Tile[]) => {
    player.ws?.send(JSON.stringify({
      type: 'MATCH_FOUND',
      gameId,
      opponent,
      hand,
      boneyardCount: boneyard.length,
      turn: firstTurn
    }));
  };

  sendMatch(p1, p2.user, hand1);
  if (!p2.isBot) sendMatch(p2, p1.user, hand2);
  
  if (firstTurn === 'bot') botAction(gameId);
}

async function startServer() {
  const app = express();
  const server = createServer(app);
  const wss = new WebSocketServer({ server });

  app.use(express.json());

  // WebSocket Logic
  wss.on('connection', (ws) => {
    console.log('New WebSocket connection');

    ws.on('message', (message) => {
      try {
        const data = JSON.parse(message.toString());
        
        if (data.type === 'JOIN_MATCHMAKING') {
          const player = { ws, user: data.user };
          waitingPlayers.push(player);
          console.log(`Player ${data.user.username} joined matchmaking. Queue size: ${waitingPlayers.length}`);

          if (waitingPlayers.length >= 2) {
            const p1 = waitingPlayers.shift()!;
            const p2 = waitingPlayers.shift()!;
            startNewGame(p1, p2);
          }
        }

        if (data.type === 'JOIN_BOT_GAME') {
          const p1 = { ws, user: data.user };
          const p2 = { 
            user: { id: 'bot', username: 'Domino Bot', avatar: 'https://api.dicebear.com/7.x/bottts/svg?seed=domino' },
            isBot: true 
          };
          console.log(`Starting bot game for user ${data.user.username}`);
          startNewGame(p1, p2);
        }

        if (data.type === 'RECONNECT_GAME') {
          const { gameId, userId } = data;
          const game = games[gameId];
          if (game) {
            const player = game.players.find(p => String(p.user.id) === String(userId));
            if (player) {
              player.ws = ws;
              console.log(`User ${userId} reconnected to game ${gameId}`);
              broadcastGameUpdate(gameId);
              // Trigger bot if it's bot's turn
              if (String(game.turn) === 'bot') {
                botAction(gameId);
              }
            }
          }
        }

        if (data.type === 'PLAY_TILE') {
          handlePlayTile(data.gameId, data.userId, data.tileId, data.side);
        }

        if (data.type === 'DRAW_TILE') {
          const { gameId, userId } = data;
          const game = games[gameId];
          if (!game || String(game.turn) !== String(userId) || game.boneyard.length === 0) return;

          const drawnTile = game.boneyard.pop()!;
          game.hands[String(userId)].push(drawnTile);
          broadcastGameUpdate(gameId);
        }

        if (data.type === 'PASS_TURN') {
          const { gameId, userId } = data;
          const game = games[gameId];
          if (!game || String(game.turn) !== String(userId)) return;

          const nextPlayer = game.players.find(p => String(p.user.id) !== String(userId));
          game.turn = nextPlayer ? String(nextPlayer.user.id) : game.turn;
          broadcastGameUpdate(gameId);
          if (game.turn === 'bot') botAction(gameId);
        }

        if (data.type === 'CANCEL_MATCHMAKING') {
          waitingPlayers = waitingPlayers.filter(p => p.ws !== ws);
          console.log('Player cancelled matchmaking');
        }
      } catch (e) {
        console.error('WS Message error:', e);
      }
    });

    ws.on('close', () => {
      waitingPlayers = waitingPlayers.filter(p => p.ws !== ws);
      console.log('WebSocket connection closed');
    });
  });

  // API Routes
  app.post('/api/register', (req, res) => {
    let { username, password } = req.body;
    username = username?.trim();
    password = password?.trim();

    if (!username || !password) {
      return res.status(400).json({ success: false, message: 'İstifadəçi adı və şifrə tələb olunur' });
    }

    try {
      const avatar = `https://picsum.photos/seed/${username}/200`;
      const stmt = db.prepare('INSERT INTO users (username, password, avatar) VALUES (?, ?, ?)');
      const info = stmt.run(username, password, avatar);
      
      const user = db.prepare('SELECT * FROM users WHERE id = ?').get(info.lastInsertRowid);
      console.log(`New user registered: ${username}`);
      res.json({ success: true, user });
    } catch (error: any) {
      console.error(`Registration error for ${username}:`, error.message);
      if (error.message.includes('UNIQUE constraint failed')) {
        res.status(400).json({ success: false, message: 'Bu istifadəçi adı artıq götürülüb' });
      } else {
        res.status(500).json({ success: false, message: `Server xətası: ${error.message}` });
      }
    }
  });

  app.post('/api/login', (req, res) => {
    let { username, password } = req.body;
    username = username?.trim();
    password = password?.trim();

    if (!username || !password) {
      return res.status(400).json({ success: false, message: 'İstifadəçi adı və şifrə tələb olunur' });
    }

    const user = db.prepare('SELECT * FROM users WHERE username = ? AND password = ?').get(username, password);
    
    if (user) {
      console.log(`User logged in: ${username}`);
      res.json({ success: true, user });
    } else {
      console.log(`Failed login attempt for: ${username}`);
      res.status(401).json({ success: false, message: 'İstifadəçi adı və ya şifrə yanlışdır' });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static('dist'));
    app.get('*', (req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  const PORT = 3000;
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
