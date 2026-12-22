import type { FoodKind, Mode, PowerKind } from './types';

export const FOOD_POINTS: Record<FoodKind, number> = {
  apple: 10,
  banana: 10,
  candy: 15,
  icecream: 15,
  pizza: 20,
};

export const FOOD_KINDS = Object.keys(FOOD_POINTS) as FoodKind[];
export const POWER_KINDS: PowerKind[] = ['rainbow', 'turtle', 'magnet'];

/** How long each power-up lasts once eaten (ms). */
export const POWER_DURATION = 8000;
/** How long a power-up waits on the board before vanishing (ms). */
export const POWER_TTL = 10000;
export const POWER_COOLDOWN = 9000;
export const MAGNET_RADIUS = 5;
export const RAINBOW_MULTIPLIER = 2;
export const TURTLE_SLOWDOWN = 1.6;
export const FOODS_ON_BOARD = 2;

interface SpeedRule {
  /** Step interval at the start, in ms. */
  start: number;
  /** Ms removed per food eaten. */
  perFood: number;
  /** Fastest allowed step interval. Kept slow so it stays kid friendly. */
  min: number;
}

export const SPEED: Record<Mode, SpeedRule> = {
  easy: { start: 260, perFood: 3, min: 170 },
  normal: { start: 230, perFood: 3.5, min: 140 },
  challenge: { start: 220, perFood: 3.5, min: 135 },
};

export const WRAPS: Record<Mode, boolean> = {
  easy: true,
  normal: false,
  challenge: false,
};

/** Score needed for one star. */
export const POINTS_PER_STAR = 30;

export function starsForScore(score: number): number {
  return Math.floor(score / POINTS_PER_STAR);
}
