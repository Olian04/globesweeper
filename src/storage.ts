import type { SavedGame } from './game/board';
import { DEFAULT_CONFIG, type GameConfig } from './game/config';

// Simple localStorage persistence for settings, statistics, and the in-progress
// game. All access is guarded so the game still runs where storage is
// unavailable (private mode).
const CONFIG_KEY = 'globesweeper.config';
const STATS_KEY = 'globesweeper.stats';
const GAME_KEY = 'globesweeper.game';

export interface Stats {
  games: number;
  wins: number;
  bestTimeMs: number | null;
  currentStreak: number;
  bestStreak: number;
}

export const EMPTY_STATS: Stats = {
  games: 0,
  wins: 0,
  bestTimeMs: null,
  currentStreak: 0,
  bestStreak: 0,
};

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return { ...fallback, ...JSON.parse(raw) } as T;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* ignore */
  }
}

export function loadConfig(): GameConfig {
  return read(CONFIG_KEY, DEFAULT_CONFIG);
}

export function saveConfig(config: GameConfig): void {
  write(CONFIG_KEY, config);
}

export function loadStats(): Stats {
  return read(STATS_KEY, EMPTY_STATS);
}

export function saveStats(stats: Stats): void {
  write(STATS_KEY, stats);
}

export function loadGame(): SavedGame | null {
  try {
    const raw = localStorage.getItem(GAME_KEY);
    return raw ? (JSON.parse(raw) as SavedGame) : null;
  } catch {
    return null;
  }
}

export function saveGame(game: SavedGame): void {
  write(GAME_KEY, game);
}

export function clearGame(): void {
  try {
    localStorage.removeItem(GAME_KEY);
  } catch {
    /* ignore */
  }
}

/** Records a finished game and returns the updated stats. */
export function recordResult(stats: Stats, won: boolean, timeMs: number): Stats {
  const next: Stats = {
    games: stats.games + 1,
    wins: stats.wins + (won ? 1 : 0),
    bestTimeMs: stats.bestTimeMs,
    currentStreak: won ? stats.currentStreak + 1 : 0,
    bestStreak: stats.bestStreak,
  };
  if (won && (stats.bestTimeMs === null || timeMs < stats.bestTimeMs)) {
    next.bestTimeMs = timeMs;
  }
  next.bestStreak = Math.max(stats.bestStreak, next.currentStreak);
  return next;
}
