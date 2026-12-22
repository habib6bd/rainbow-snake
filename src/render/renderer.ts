import { DIRS } from '../game/logic';
import type { GameEvent, GameState, Point } from '../game/types';
import type { SkinId, ThemeId } from '../game/unlocks';
import { POWER_DURATION } from '../game/rules';
import { drawFood, drawPower, drawPowerIcon, drawRock } from './art';
import { Particles, star } from './particles';
import { Face, drawSnake } from './snake';
import { SKIN_STYLES, THEME_STYLES } from './themes';

type Ctx = CanvasRenderingContext2D;

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

const REACTIONS: Record<string, string> = {
  apple: 'Crunch!',
  banana: 'Boing!',
  candy: 'Sweet!',
  pizza: 'Yum!',
  icecream: 'Brrr!',
};

export class Renderer {
  readonly ctx: Ctx;
  readonly particles = new Particles();
  readonly face = new Face();
  private w = 0;
  private h = 0;
  private dpr = 1;
  private area: Rect = { x: 0, y: 0, w: 1, h: 1 };
  private cell = 20;
  private bx = 0;
  private by = 0;
  private cols = 1;
  private rows = 1;
  private angle = 0;
  private shake = 0;
  private boardCache: HTMLCanvasElement | null = null;
  private cacheKey = '';
  theme: ThemeId = 'jungle';
  skin: SkinId = 'lime';

  constructor(private canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) throw new Error('Canvas 2D not supported');
    this.ctx = ctx;
  }

  resize(w: number, h: number, area: Rect) {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    this.w = w;
    this.h = h;
    this.area = area;
    this.canvas.width = Math.round(w * this.dpr);
    this.canvas.height = Math.round(h * this.dpr);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.fit(this.cols, this.rows);
  }

  /** Pick a grid that fills the play area with big, finger-friendly cells. */
  static gridFor(area: Rect): { cols: number; rows: number } {
    const cols = area.w < 500 ? 12 : 14;
    const rows = Math.max(11, Math.min(24, Math.floor((cols * area.h) / area.w)));
    return { cols, rows };
  }

  fit(cols: number, rows: number) {
    this.cols = cols;
    this.rows = rows;
    const pad = 6;
    this.cell = Math.floor(Math.min((this.area.w - pad * 2) / cols, (this.area.h - pad * 2) / rows));
    this.bx = Math.round(this.area.x + (this.area.w - this.cell * cols) / 2);
    this.by = Math.round(this.area.y + (this.area.h - this.cell * rows) / 2);
    this.cacheKey = '';
  }

  /** Pixel centre of a cell. */
  px(p: { x: number; y: number }) {
    return { x: this.bx + (p.x + 0.5) * this.cell, y: this.by + (p.y + 0.5) * this.cell };
  }

  onEvent(e: GameEvent) {
    if (e.type === 'eat') {
      const p = this.px(e.at);
      this.face.eat();
      this.particles.burst(p.x, p.y, 22, { shape: e.food === 'candy' ? 'star' : 'dot', size: this.cell * 0.3 });
      this.particles.burst(p.x, p.y, 4, { shape: 'heart', size: this.cell * 0.4, colors: ['#ff4f8b'], gravity: -60 });
      this.particles.text(p.x, p.y - this.cell * 0.6, REACTIONS[e.food], '#fff', this.cell * 0.75);
      this.particles.text(p.x, p.y + this.cell * 0.3, `+${e.points}`, '#ffe14d', this.cell * 0.6);
    } else if (e.type === 'power') {
      const p = this.px(e.at);
      this.face.eat();
      this.particles.burst(p.x, p.y, 50, { shape: 'star', size: this.cell * 0.4, speed: 300 });
    } else if (e.type === 'die') {
      this.shake = 0.35;
      const p = this.px(e.at);
      this.particles.burst(p.x, p.y, 30, { shape: 'star', size: this.cell * 0.35, colors: ['#fff35c', '#ffffff'] });
    }
  }

  celebrate() {
    this.particles.confetti(this.w);
  }

  private drawBackground(t: number) {
    const ctx = this.ctx;
    const th = THEME_STYLES[this.theme];
    const g = ctx.createLinearGradient(0, 0, this.w * 0.3, this.h);
    g.addColorStop(0, th.sky[0]);
    g.addColorStop(0.55, th.sky[1]);
    g.addColorStop(1, th.sky[2]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, this.w, this.h);
    th.decor(ctx, this.w, this.h, t);
  }

  private drawBoard(ctx: Ctx) {
    const key = `${this.theme}|${this.cell}|${this.cols}|${this.rows}|${this.dpr}`;
    const bw = this.cell * this.cols;
    const bh = this.cell * this.rows;
    const m = 8;
    if (key !== this.cacheKey || !this.boardCache) {
      const c = this.boardCache ?? document.createElement('canvas');
      c.width = Math.ceil((bw + m * 2) * this.dpr);
      c.height = Math.ceil((bh + m * 2) * this.dpr);
      const b = c.getContext('2d')!;
      b.scale(this.dpr, this.dpr);
      const th = THEME_STYLES[this.theme];
      b.fillStyle = th.border;
      roundRect(b, 0, 0, bw + m * 2, bh + m * 2, 22);
      b.fill();
      b.save();
      roundRect(b, m, m, bw, bh, 16);
      b.clip();
      for (let y = 0; y < this.rows; y++) {
        for (let x = 0; x < this.cols; x++) {
          b.fillStyle = (x + y) % 2 ? th.boardB : th.boardA;
          b.fillRect(m + x * this.cell, m + y * this.cell, this.cell, this.cell);
        }
      }
      b.restore();
      this.boardCache = c;
      this.cacheKey = key;
    }
    ctx.drawImage(this.boardCache, this.bx - m, this.by - m, bw + m * 2, bh + m * 2);
  }

  /** Interpolated snake points in cell units, handling wrap-around. */
  private snakePoints(s: GameState, alpha: number) {
    const pts: Point[] = [];
    for (let i = 0; i < s.snake.length; i++) {
      const cur = s.snake[i];
      const prev = s.prevSnake[i] ?? cur;
      let dx = cur.x - prev.x;
      let dy = cur.y - prev.y;
      if (Math.abs(dx) > 1) dx = -Math.sign(dx);
      if (Math.abs(dy) > 1) dy = -Math.sign(dy);
      pts.push({
        x: wrapRange(prev.x + dx * alpha, s.cols),
        y: wrapRange(prev.y + dy * alpha, s.rows),
      });
    }
    const breaks = new Set<number>();
    for (let i = 0; i < pts.length - 1; i++) {
      if (Math.abs(pts[i].x - pts[i + 1].x) > 1.5 || Math.abs(pts[i].y - pts[i + 1].y) > 1.5) breaks.add(i);
    }
    return { pts, breaks };
  }

  draw(s: GameState | null, alpha: number, t: number, dt: number) {
    const ctx = this.ctx;
    this.face.update(dt);
    this.particles.update(dt);
    this.shake = Math.max(0, this.shake - dt);

    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.drawBackground(t);
    if (this.shake > 0) {
      const k = this.shake * 18;
      ctx.translate((Math.random() - 0.5) * k, (Math.random() - 0.5) * k);
    }

    if (s) {
      this.drawBoard(ctx);
      ctx.save();
      ctx.beginPath();
      ctx.rect(this.bx, this.by, this.cell * this.cols, this.cell * this.rows);
      ctx.clip();
      this.drawItems(s, alpha, t);
      this.drawTheSnake(s, alpha, t, dt);
      ctx.restore();
      this.drawPowerTimers(s);
      if (!s.started) this.drawSwipeHint(t);
    }
    this.particles.draw(ctx);
  }

  private drawItems(s: GameState, alpha: number, t: number) {
    const ctx = this.ctx;
    const th = THEME_STYLES[this.theme];
    for (const o of s.obstacles) {
      const p = this.px(o);
      drawRock(ctx, p.x, p.y, this.cell, th.rock, th.rockDark);
    }
    for (const f of s.foods) {
      const p = this.px({ x: f.px + (f.x - f.px) * alpha, y: f.py + (f.y - f.py) * alpha });
      const bob = 1 + 0.08 * Math.sin(t * 5 + f.x + f.y);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.scale(bob, 2 - bob);
      ctx.fillStyle = 'rgba(0,0,0,0.12)';
      ctx.beginPath();
      ctx.ellipse(0, this.cell * 0.38, this.cell * 0.3, this.cell * 0.08, 0, 0, Math.PI * 2);
      ctx.fill();
      drawFood(ctx, f.kind, 0, 0, this.cell * 1.05);
      ctx.restore();
    }
    if (s.power) {
      const p = this.px(s.power);
      const blink = s.power.ttl < 2500 && Math.sin(t * 20) > 0;
      if (!blink) {
        const pulse = 1 + 0.1 * Math.sin(t * 6);
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.scale(pulse, pulse);
        drawPower(ctx, s.power.kind, 0, 0, this.cell * 1.1, t);
        ctx.restore();
      }
    }
  }

  private drawTheSnake(s: GameState, alpha: number, t: number, dt: number) {
    const { pts, breaks } = this.snakePoints(s, alpha);
    const head = pts[0];
    // Heading eases toward the movement direction.
    const prev = s.prevSnake[0];
    let dx = s.snake[0].x - prev.x;
    let dy = s.snake[0].y - prev.y;
    if (Math.abs(dx) > 1) dx = -Math.sign(dx);
    if (Math.abs(dy) > 1) dy = -Math.sign(dy);
    if (dx === 0 && dy === 0) ({ x: dx, y: dy } = DIRS[s.dir]);
    const target = Math.atan2(dy, dx);
    let diff = target - this.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    this.angle += diff * Math.min(1, dt * 18);

    let look: { x: number; y: number } | null = null;
    let best = Infinity;
    for (const f of s.foods) {
      const d = Math.abs(f.x - head.x) + Math.abs(f.y - head.y);
      if (d < best) {
        best = d;
        look = this.px(f);
      }
    }

    const pix = pts.map((p) => this.px(p));
    const rainbow = s.active.rainbow > 0;
    if (rainbow && Math.random() < 0.5) {
      const tail = pix[pix.length - 1];
      this.particles.burst(tail.x, tail.y, 1, { shape: 'star', size: this.cell * 0.3, speed: 40, gravity: -20 });
    }
    const ctx = this.ctx;
    if (s.active.magnet > 0) {
      const hp = pix[0];
      ctx.strokeStyle = 'rgba(255,80,100,0.5)';
      ctx.lineWidth = 3;
      for (let k = 0; k < 3; k++) {
        const r = (((t * 1.5 + k / 3) % 1) * 5 + 0.5) * this.cell;
        ctx.globalAlpha = 1 - r / (5.5 * this.cell);
        ctx.beginPath();
        ctx.arc(hp.x, hp.y, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    drawSnake(ctx, {
      points: pix,
      breaks,
      cell: this.cell,
      skin: SKIN_STYLES[this.skin],
      face: this.face,
      angle: this.angle,
      look,
      t,
      rainbow,
      dizzy: !s.alive,
    });
    if (s.active.turtle > 0) {
      const hp = pix[0];
      drawPowerIcon(ctx, 'turtle', hp.x, hp.y - this.cell * 0.95 + Math.sin(t * 4) * 3, this.cell * 0.7);
    }
    if (!s.alive) {
      const hp = pix[0];
      ctx.fillStyle = '#ffe14d';
      for (let k = 0; k < 4; k++) {
        const a = t * 4 + (k * Math.PI) / 2;
        ctx.save();
        ctx.translate(hp.x + Math.cos(a) * this.cell * 0.8, hp.y - this.cell * 0.4 + Math.sin(a) * this.cell * 0.3);
        star(ctx, this.cell * 0.4);
        ctx.restore();
      }
    }
  }

  /** Small badges above the board showing active power-ups and how long they last. */
  private drawPowerTimers(s: GameState) {
    const ctx = this.ctx;
    const kinds = (['rainbow', 'turtle', 'magnet'] as const).filter((k) => s.active[k] > 0);
    const r = Math.max(15, this.cell * 0.5);
    // Centred on the bottom border of the board, so they never hide food.
    let x = this.bx + (this.cols * this.cell) / 2 - (kinds.length - 1) * r * 1.15;
    const y = this.by + this.rows * this.cell + 2;
    for (const kind of kinds) {
      const left = s.active[kind];
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ff4fa3';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(x, y, r - 2, -Math.PI / 2, -Math.PI / 2 + (left / POWER_DURATION) * Math.PI * 2);
      ctx.stroke();
      drawPowerIcon(ctx, kind, x, y, r * 1.4);
      x += r * 2.3;
    }
  }

  /** A glowing finger dot sliding sideways: "swipe to go!" without words. */
  private drawSwipeHint(t: number) {
    const ctx = this.ctx;
    const cx = this.bx + (this.cols * this.cell) / 2;
    const cy = this.by + (this.rows * this.cell) * 0.72;
    const span = this.cell * 2.5;
    const k = (t * 0.8) % 1;
    const x = cx - span + k * span * 2;
    for (let i = 0; i < 8; i++) {
      ctx.globalAlpha = (1 - i / 8) * 0.4 * (1 - k);
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(x - i * this.cell * 0.25, cy, this.cell * 0.35 * (1 - i / 10), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1 - k * 0.6;
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = 'rgba(80,30,100,0.6)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, cy, this.cell * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

function wrapRange(v: number, size: number) {
  return ((((v + 0.5) % size) + size) % size) - 0.5;
}

export function roundRect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
