import { describe, expect, it } from 'vitest';
import { createGame, nextHead, queueDir, step, stepInterval, update } from '../src/game/logic';
import { FOOD_POINTS, RAINBOW_MULTIPLIER, SPEED, TURTLE_SLOWDOWN } from '../src/game/rules';
import type { GameState, Mode } from '../src/game/types';

/** Deterministic RNG so tests never flake. */
function seeded(seed = 1) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

/** A game with no food or rocks, so we control everything. */
function bare(mode: Mode = 'normal', cols = 10, rows = 10): GameState {
  const s = createGame(mode, cols, rows, seeded());
  s.foods = [];
  s.obstacles = [];
  s.started = true;
  s.powerCooldown = Infinity;
  return s;
}

describe('movement', () => {
  it('starts as 3 segments facing right and waits for the first input', () => {
    const s = createGame('normal', 10, 10, seeded());
    expect(s.snake).toHaveLength(3);
    expect(s.dir).toBe('right');
    const head = { ...s.snake[0] };
    update(s, 1000);
    expect(s.snake[0]).toEqual(head);
  });

  it('moves one cell per step in the current direction', () => {
    const s = bare();
    const { x, y } = s.snake[0];
    step(s);
    expect(s.snake[0]).toEqual({ x: x + 1, y });
    expect(s.snake).toHaveLength(3);
  });

  it('turns using the queue and ignores reversing', () => {
    const s = bare();
    expect(queueDir(s, 'left')).toBe(false);
    expect(queueDir(s, 'up')).toBe(true);
    const { x, y } = s.snake[0];
    step(s);
    expect(s.dir).toBe('up');
    expect(s.snake[0]).toEqual({ x, y: y - 1 });
  });

  it('keeps quick double turns in order', () => {
    const s = bare();
    queueDir(s, 'up');
    queueDir(s, 'left');
    step(s);
    step(s);
    expect(s.dir).toBe('left');
  });

  it('steps according to elapsed time', () => {
    const s = bare();
    const x = s.snake[0].x;
    const interval = stepInterval(s);
    const frame = 16;
    let t = 0;
    for (; t + frame < interval; t += frame) update(s, frame);
    expect(s.snake[0].x).toBe(x);
    update(s, frame);
    expect(s.snake[0].x).toBe(x + 1);
  });

  it('a long frame (app hiccup) moves at most a little', () => {
    const s = bare('easy');
    const x = s.snake[0].x;
    update(s, 5000);
    expect(s.snake[0].x - x).toBeLessThanOrEqual(1);
  });

  it('wraps around the edges in easy mode', () => {
    expect(nextHead({ x: 9, y: 5 }, 'right', 10, 10, true)).toEqual({ x: 0, y: 5 });
    expect(nextHead({ x: 3, y: 0 }, 'up', 10, 10, true)).toEqual({ x: 3, y: 9 });
    expect(nextHead({ x: 9, y: 5 }, 'right', 10, 10, false)).toBeNull();
  });

  it('records previous positions for smooth interpolation', () => {
    const s = bare();
    const before = s.snake.map((p) => ({ ...p }));
    step(s);
    expect(s.prevSnake).toEqual(before);
  });
});

describe('collision', () => {
  it('hitting a wall ends the game in normal mode', () => {
    const s = bare('normal');
    s.snake = [{ x: 9, y: 5 }, { x: 8, y: 5 }, { x: 7, y: 5 }];
    const events = step(s);
    expect(s.alive).toBe(false);
    expect(events.some((e) => e.type === 'die')).toBe(true);
  });

  it('walls never end the game in easy mode', () => {
    const s = bare('easy');
    s.snake = [{ x: 9, y: 5 }, { x: 8, y: 5 }, { x: 7, y: 5 }];
    for (let i = 0; i < 25; i++) step(s);
    expect(s.alive).toBe(true);
  });

  it('running into yourself ends the game', () => {
    const s = bare();
    s.snake = [
      { x: 5, y: 5 },
      { x: 4, y: 5 },
      { x: 4, y: 6 },
      { x: 5, y: 6 },
      { x: 6, y: 6 },
    ];
    queueDir(s, 'down');
    step(s);
    expect(s.alive).toBe(false);
  });

  it('moving into the cell the tail is leaving is allowed', () => {
    const s = bare();
    s.snake = [
      { x: 5, y: 5 },
      { x: 4, y: 5 },
      { x: 4, y: 6 },
      { x: 5, y: 6 },
    ];
    queueDir(s, 'down');
    step(s);
    expect(s.alive).toBe(true);
  });

  it('rocks end the game in challenge mode', () => {
    const s = bare('challenge');
    const { x, y } = s.snake[0];
    s.obstacles = [{ x: x + 1, y }];
    step(s);
    expect(s.alive).toBe(false);
  });

  it('challenge mode starts with rocks, other modes do not', () => {
    expect(createGame('challenge', 14, 20, seeded()).obstacles.length).toBeGreaterThan(0);
    expect(createGame('normal', 14, 20, seeded()).obstacles).toHaveLength(0);
    expect(createGame('easy', 14, 20, seeded()).obstacles).toHaveLength(0);
  });

  it('food and rocks never spawn on the snake', () => {
    for (let seed = 1; seed < 30; seed++) {
      const s = createGame('challenge', 8, 8, seeded(seed));
      const body = new Set(s.snake.map((p) => `${p.x},${p.y}`));
      for (const p of [...s.foods, ...s.obstacles]) expect(body.has(`${p.x},${p.y}`)).toBe(false);
    }
  });
});

describe('scoring', () => {
  it('eating food scores points, grows the snake and spawns new food', () => {
    const s = bare();
    const { x, y } = s.snake[0];
    s.foods = [{ x: x + 1, y, px: x + 1, py: y, kind: 'pizza' }];
    const events = step(s);
    expect(s.score).toBe(FOOD_POINTS.pizza);
    expect(events).toContainEqual(expect.objectContaining({ type: 'eat', food: 'pizza' }));
    expect(s.foods).toHaveLength(1);
    step(s);
    expect(s.snake).toHaveLength(4);
  });

  it('rainbow mode multiplies points', () => {
    const s = bare();
    const { x, y } = s.snake[0];
    s.active.rainbow = 5000;
    s.foods = [{ x: x + 1, y, px: x + 1, py: y, kind: 'apple' }];
    step(s);
    expect(s.score).toBe(FOOD_POINTS.apple * RAINBOW_MULTIPLIER);
  });

  it('picking up a power-up activates it', () => {
    const s = bare();
    const { x, y } = s.snake[0];
    s.power = { x: x + 1, y, kind: 'turtle', ttl: 5000 };
    const normal = stepInterval(s);
    step(s);
    expect(s.active.turtle).toBeGreaterThan(0);
    expect(stepInterval(s)).toBeCloseTo(normal * TURTLE_SLOWDOWN);
    expect(s.power).toBeNull();
  });

  it('power-ups wear off', () => {
    const s = bare();
    s.active.magnet = 150;
    s.snake = [{ x: 2, y: 2 }, { x: 1, y: 2 }, { x: 0, y: 2 }];
    const events = update(s, 90).concat(update(s, 90));
    expect(s.active.magnet).toBe(0);
    expect(events).toContainEqual({ type: 'powerEnd', power: 'magnet' });
  });

  it('magnet pulls nearby food toward the head', () => {
    const s = bare();
    s.snake = [{ x: 2, y: 2 }, { x: 1, y: 2 }, { x: 0, y: 2 }];
    s.active.magnet = 5000;
    s.foods = [{ x: 3, y: 6, px: 3, py: 6, kind: 'banana' }];
    step(s); // head now at 3,2 ; food pulled up one cell
    expect(s.foods[0]).toMatchObject({ x: 3, y: 5 });
  });

  it('speed increases slowly but never past the kid-friendly limit', () => {
    const s = bare('normal');
    const start = stepInterval(s);
    s.eaten = 5;
    expect(stepInterval(s)).toBeLessThan(start);
    s.eaten = 1000;
    expect(stepInterval(s)).toBe(SPEED.normal.min);
    expect(SPEED.easy.min).toBeGreaterThan(SPEED.normal.min);
  });
});
