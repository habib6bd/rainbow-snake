import type { SkinId, ThemeId } from '../game/unlocks';
import { drawFood } from '../render/art';
import { Face, drawSnake } from '../render/snake';
import { SKIN_STYLES, THEME_STYLES } from '../render/themes';

function makeCanvas(w: number, h: number) {
  const c = document.createElement('canvas');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  c.width = w * dpr;
  c.height = h * dpr;
  const ctx = c.getContext('2d')!;
  ctx.scale(dpr, dpr);
  return { c, ctx };
}

const face = new Face();

/** A little curled-up snake wearing the given skin. */
export function skinPreview(id: SkinId, size = 110): HTMLCanvasElement {
  const { c, ctx } = makeCanvas(size, size);
  const cell = size / 4.2;
  const path = [
    [2.6, 1.2],
    [1.8, 1.2],
    [1.1, 1.5],
    [0.9, 2.3],
    [1.3, 3.0],
    [2.1, 3.2],
    [2.9, 3.0],
  ];
  drawSnake(ctx, {
    points: path.map(([x, y]) => ({ x: x * cell, y: y * cell })),
    breaks: new Set(),
    cell,
    skin: SKIN_STYLES[id],
    face,
    angle: 0,
    look: { x: size, y: cell * 1.2 },
    t: 0.3,
    rainbow: false,
    dizzy: false,
  });
  return c;
}

/** A tiny scene of the world: sky, decorations and a bit of board. */
export function themePreview(id: ThemeId, w = 150, h = 115): HTMLCanvasElement {
  const { c, ctx } = makeCanvas(w, h);
  const th = THEME_STYLES[id];
  const g = ctx.createLinearGradient(0, 0, w * 0.3, h);
  g.addColorStop(0, th.sky[0]);
  g.addColorStop(0.55, th.sky[1]);
  g.addColorStop(1, th.sky[2]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  th.decor(ctx, w, h, 1.2);
  const cell = w / 7;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(cell, h / 2 - cell, cell * 5, cell * 2, 10);
  ctx.fillStyle = th.border;
  ctx.fill();
  ctx.clip();
  for (let y = 0; y < 2; y++) {
    for (let x = 0; x < 5; x++) {
      ctx.fillStyle = (x + y) % 2 ? th.boardB : th.boardA;
      ctx.fillRect(cell + x * cell + 3, h / 2 - cell + y * cell + 3, cell - 1, cell - 1);
    }
  }
  ctx.restore();
  drawFood(ctx, 'apple', cell * 3.5, h / 2, cell * 1.3);
  return c;
}
