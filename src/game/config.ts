import type { Shape } from '../geometry/polyhedron';
import type { Generation } from './generator';

export type Size = 'small' | 'medium' | 'large' | 'huge' | 'colossal';
export type MineLevel = 'low' | 'standard' | 'dense' | 'insane';

export interface GameConfig {
  shape: Shape;
  size: Size;
  mines: MineLevel;
  generation: Generation;
  theme: string;
}

// Subdivision frequency per size. Tuned so tile counts stay playable and the
// renderer stays smooth on mobile (colossal ~3.4k triangle tiles / ~1.7k hexes).
export const SIZE_FREQ: Record<Size, number> = {
  small: 4,
  medium: 6,
  large: 8,
  huge: 10,
  colossal: 13,
};

// Fraction of tiles that are mines.
export const MINE_DENSITY: Record<MineLevel, number> = {
  low: 0.12,
  standard: 0.16,
  dense: 0.2,
  insane: 0.25,
};

export const DEFAULT_CONFIG: GameConfig = {
  shape: 'hexagon',
  size: 'medium',
  mines: 'standard',
  generation: 'solvable',
  theme: 'classic',
};

export const SIZES: Size[] = ['small', 'medium', 'large', 'huge', 'colossal'];
export const MINE_LEVELS: MineLevel[] = ['low', 'standard', 'dense', 'insane'];
export const SHAPES: Shape[] = ['triangle', 'hexagon'];

export function mineCountFor(tileCount: number, level: MineLevel): number {
  return Math.max(1, Math.round(tileCount * MINE_DENSITY[level]));
}
