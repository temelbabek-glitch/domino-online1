import React from 'react';

export interface User {
  id: string;
  name: string;
  avatar: string;
  level: number;
  points: number;
  winRate: number;
  diamonds: number;
}

export interface Tile {
  id: string;
  left: number;
  right: number;
}

export interface GameState {
  gameId: string;
  players: User[];
  turn: string; // User ID
  board: Tile[];
  hand: Tile[];
  boneyardCount: number;
  status: 'playing' | 'finished';
  winner?: string;
}

export type Screen = 'login' | 'home' | 'matchmaking' | 'friends' | 'tournaments' | 'game';

export interface Tournament {
  id: string;
  name: string;
  prize: string;
  entryFee: string;
  participants: string;
  type: 'premium' | 'standard';
  image: string;
}
