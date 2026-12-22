import {
  FOODS_ON_BOARD,
  FOOD_KINDS,
  FOOD_POINTS,
  MAGNET_RADIUS,
  POWER_COOLDOWN,
  POWER_DURATION,
  POWER_KINDS,
  POWER_TTL,
  RAINBOW_MULTIPLIER,
  SPEED,
  TURTLE_SLOWDOWN,
  WRAPS,
} from './rules';
import type { Dir, Food, GameEvent, GameState, Mode, Point, PowerKind } from './types';

export const DIRS: Record<Dir, Point> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

const OPPOSITE: Record<Dir, Dir> = { up: 'down', down: 'up', left: 'right', right: 'left' };
const MAX_QUEUE = 3;
/** Biggest frame time we simulate at once, so a hiccup never teleports the snake. */
const MAX_FRAME = 100;

export const same = (a: Point, b: Point) => a.x === b.x && a.y === b.y;
const onAny = (p: Point, list: Point[]) => list.some((q) => same(p, q));

export function createGame(mode: Mode, cols: number, rows: number, rng: () => number = Math.random): GameState {
  const cy = Math.floor(rows / 2);
  const cx = Math.floor(cols / 2) - 1;
  const snake = [
    { x: cx, y: cy },
    { x: cx - 1, y: cy },
    { x: cx - 2, y: cy },
  ];
  const state: GameState = {
    mode,
    cols,
    rows,
    snake,
    prevSnake: snake.map((p) => ({ ...p })),
    dir: 'right',
    queue: [],
    foods: [],
    power: null,
    obstacles: [],
    active: { rainbow: 0, turtle: 0, magnet: 0 },
    score: 0,
    eaten: 0,
    grow: 0,
    acc: 0,
    powerCooldown: POWER_COOLDOWN,
    alive: true,
    started: false,
    rng,
  };
  if (mode === 'challenge') {
    const count = Math.round((cols * rows) / 50);
    for (let i = 0; i < count; i++) addObstacle(state);
  }
  for (let i = 0; i < FOODS_ON_BOARD; i++) spawnFood(state);
  return state;
}

/** Queue a turn. Returns true if it was accepted. Reversing into yourself is ignored. */
export function queueDir(state: GameState, dir: Dir): boolean {
  if (!state.alive) return false;
  state.started = true;
  const last = state.queue.length ? state.queue[state.queue.length - 1] : state.dir;
  if (dir === last || dir === OPPOSITE[last] || state.queue.length >= MAX_QUEUE) return false;
  state.queue.push(dir);
  return true;
}

export function stepInterval(state: GameState): number {
  const rule = SPEED[state.mode];
  const base = Math.max(rule.min, rule.start - rule.perFood * state.eaten);
  return state.active.turtle > 0 ? base * TURTLE_SLOWDOWN : base;
}

/** Where the head goes next, or null if that is outside the board and walls don't wrap. */
export function nextHead(head: Point, dir: Dir, cols: number, rows: number, wrap: boolean): Point | null {
  let x = head.x + DIRS[dir].x;
  let y = head.y + DIRS[dir].y;
  if (wrap) {
    x = (x + cols) % cols;
    y = (y + rows) % rows;
  } else if (x < 0 || y < 0 || x >= cols || y >= rows) {
    return null;
  }
  return { x, y };
}

/** Advance the game by dt milliseconds. Returns what happened. */
export function update(state: GameState, dt: number): GameEvent[] {
  const events: GameEvent[] = [];
  if (!state.alive || !state.started) return events;
  dt = Math.min(dt, MAX_FRAME);

  for (const kind of POWER_KINDS) {
    if (state.active[kind] > 0) {
      state.active[kind] = Math.max(0, state.active[kind] - dt);
      if (state.active[kind] === 0) events.push({ type: 'powerEnd', power: kind });
    }
  }

  if (state.power) {
    state.power.ttl -= dt;
    if (state.power.ttl <= 0) {
      state.power = null;
      state.powerCooldown = POWER_COOLDOWN;
    }
  } else {
    state.powerCooldown -= dt;
    if (state.powerCooldown <= 0) spawnPower(state);
  }

  state.acc += dt;
  let interval = stepInterval(state);
  while (state.acc >= interval && state.alive) {
    state.acc -= interval;
    events.push(...step(state));
    interval = stepInterval(state);
  }
  return events;
}

/** Move the snake one cell. */
export function step(state: GameState): GameEvent[] {
  const events: GameEvent[] = [];
  if (state.queue.length) state.dir = state.queue.shift()!;

  const head = state.snake[0];
  const wrap = WRAPS[state.mode];
  const next = nextHead(head, state.dir, state.cols, state.rows, wrap);
  if (!next) return die(state, head);
  if (wrap && Math.abs(next.x - head.x) + Math.abs(next.y - head.y) > 1) events.push({ type: 'wrap' });

  // The tail moves out of the way this step unless we are growing.
  const body = state.grow > 0 ? state.snake : state.snake.slice(0, -1);
  if (onAny(next, body) || onAny(next, state.obstacles)) return die(state, head);

  // Segment i moves from old[i] to its new spot; a freshly grown tail stays where the old tail was.
  const old = state.snake;
  state.snake = [next, ...old];
  if (state.grow > 0) {
    state.grow--;
    state.prevSnake = old.map((p) => ({ ...p })).concat([{ ...old[old.length - 1] }]);
  } else {
    state.snake.pop();
    state.prevSnake = old.map((p) => ({ ...p }));
  }

  for (const f of state.foods) {
    f.px = f.x;
    f.py = f.y;
  }
  if (state.active.magnet > 0) pullFoods(state);

  const eatenIdx = state.foods.findIndex((f) => same(f, next));
  if (eatenIdx >= 0) {
    const food = state.foods[eatenIdx];
    const points = FOOD_POINTS[food.kind] * (state.active.rainbow > 0 ? RAINBOW_MULTIPLIER : 1);
    state.score += points;
    state.eaten++;
    state.grow++;
    state.foods.splice(eatenIdx, 1);
    events.push({ type: 'eat', food: food.kind, at: { x: food.x, y: food.y }, points });
    if (state.mode === 'challenge' && state.eaten % 5 === 0) addObstacle(state);
    spawnFood(state);
  }

  if (state.power && same(state.power, next)) {
    const kind = state.power.kind;
    state.active[kind] = POWER_DURATION;
    events.push({ type: 'power', power: kind, at: next });
    state.power = null;
    state.powerCooldown = POWER_COOLDOWN;
  }
  return events;
}

function die(state: GameState, at: Point): GameEvent[] {
  state.alive = false;
  state.prevSnake = state.snake.map((p) => ({ ...p }));
  return [{ type: 'die', at }];
}

/** Magnet: food near the head slides one cell toward it each step. */
function pullFoods(state: GameState) {
  const head = state.snake[0];
  for (const f of state.foods) {
    const dx = head.x - f.x;
    const dy = head.y - f.y;
    if (Math.abs(dx) + Math.abs(dy) > MAGNET_RADIUS) continue;
    const move = Math.abs(dx) >= Math.abs(dy) ? { x: Math.sign(dx), y: 0 } : { x: 0, y: Math.sign(dy) };
    const target = { x: f.x + move.x, y: f.y + move.y };
    const blocked =
      onAny(target, state.snake.slice(1)) ||
      onAny(target, state.obstacles) ||
      state.foods.some((o) => o !== f && same(o, target));
    if (!blocked) {
      f.x = target.x;
      f.y = target.y;
    }
  }
}

function freeCells(state: GameState, minDistFromHead = 0): Point[] {
  const taken = new Set<string>();
  const mark = (p: Point) => taken.add(`${p.x},${p.y}`);
  state.snake.forEach(mark);
  state.obstacles.forEach(mark);
  state.foods.forEach(mark);
  if (state.power) mark(state.power);
  const head = state.snake[0];
  const cells: Point[] = [];
  for (let y = 0; y < state.rows; y++) {
    for (let x = 0; x < state.cols; x++) {
      if (taken.has(`${x},${y}`)) continue;
      if (Math.abs(x - head.x) + Math.abs(y - head.y) < minDistFromHead) continue;
      cells.push({ x, y });
    }
  }
  return cells;
}

function pick<T>(list: T[], rng: () => number): T | undefined {
  return list.length ? list[Math.floor(rng() * list.length)] : undefined;
}

export function spawnFood(state: GameState): Food | null {
  const cell = pick(freeCells(state, 2), state.rng);
  if (!cell) return null;
  const food: Food = { ...cell, px: cell.x, py: cell.y, kind: pick(FOOD_KINDS, state.rng)! };
  state.foods.push(food);
  return food;
}

function spawnPower(state: GameState) {
  const cell = pick(freeCells(state, 3), state.rng);
  if (!cell) return;
  const kind: PowerKind = pick(POWER_KINDS, state.rng)!;
  state.power = { ...cell, kind, ttl: POWER_TTL };
}

/** Add a rock, never on the snake's starting row or right in front of the head. */
function addObstacle(state: GameState) {
  const head = state.snake[0];
  const cells = freeCells(state, 4).filter(
    (c) => Math.abs(c.y - head.y) > 1 && c.x > 0 && c.y > 0 && c.x < state.cols - 1 && c.y < state.rows - 1,
  );
  const cell = pick(cells, state.rng);
  if (cell) state.obstacles.push(cell);
}

export function isPowerActive(state: GameState, kind: PowerKind) {
  return state.active[kind] > 0;
}
