export type Dir = 'up' | 'down' | 'left' | 'right';
export type Mode = 'easy' | 'normal' | 'challenge';
export type FoodKind = 'apple' | 'banana' | 'candy' | 'pizza' | 'icecream';
export type PowerKind = 'rainbow' | 'turtle' | 'magnet';

export interface Point {
  x: number;
  y: number;
}

export interface Food extends Point {
  kind: FoodKind;
  /** Position before the last magnet pull, for smooth rendering. */
  px: number;
  py: number;
}

export interface PowerUp extends Point {
  kind: PowerKind;
  /** Milliseconds until it disappears from the board. */
  ttl: number;
}

/** Things the game reports to the outside world (sound, particles, faces). */
export type GameEvent =
  | { type: 'eat'; food: FoodKind; at: Point; points: number }
  | { type: 'power'; power: PowerKind; at: Point }
  | { type: 'powerEnd'; power: PowerKind }
  | { type: 'die'; at: Point }
  | { type: 'wrap' };

export interface GameState {
  mode: Mode;
  cols: number;
  rows: number;
  /** Head is snake[0]. */
  snake: Point[];
  /** Snake positions before the last step, same length as snake, for interpolation. */
  prevSnake: Point[];
  dir: Dir;
  queue: Dir[];
  foods: Food[];
  power: PowerUp | null;
  obstacles: Point[];
  /** Remaining ms for each active power-up (0 = inactive). */
  active: Record<PowerKind, number>;
  score: number;
  eaten: number;
  /** Segments still to grow. */
  grow: number;
  /** Time accumulated towards the next step. */
  acc: number;
  /** Ms until the next power-up is allowed to spawn. */
  powerCooldown: number;
  alive: boolean;
  started: boolean;
  rng: () => number;
}
