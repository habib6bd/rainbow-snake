import type { SkinId, ThemeId } from '../game/unlocks';

type Ctx = CanvasRenderingContext2D;

export interface Theme {
  sky: [string, string, string];
  boardA: string;
  boardB: string;
  border: string;
  rock: string;
  rockDark: string;
  /** Animated decorations behind the board. */
  decor: (ctx: Ctx, w: number, h: number, t: number) => void;
}

export interface Skin {
  body: string;
  outline: string;
  spots: string;
  pattern: 'spots' | 'stripes' | 'rainbow';
}

export const SKIN_STYLES: Record<SkinId, Skin> = {
  lime: { body: '#7ed957', outline: '#3f9e3a', spots: '#c4f58a', pattern: 'spots' },
  sunny: { body: '#ffc93c', outline: '#e07b17', spots: '#fff0a6', pattern: 'spots' },
  berry: { body: '#ff6fb5', outline: '#b8307f', spots: '#ffd0ea', pattern: 'spots' },
  ocean: { body: '#4fc3f7', outline: '#1b6fc0', spots: '#c5f0ff', pattern: 'spots' },
  tiger: { body: '#ff9f1c', outline: '#a85400', spots: '#4a2a0a', pattern: 'stripes' },
  rainbow: { body: '#ff5e5e', outline: '#7a3cff', spots: '#ffffff', pattern: 'rainbow' },
};

/** Tiny seeded RNG so the scenery is the same every frame. */
function scatter(n: number, seed: number) {
  const out: { x: number; y: number; r: number; p: number }[] = [];
  for (let i = 0; i < n; i++) {
    seed = (seed * 16807) % 2147483647;
    const a = seed / 2147483647;
    seed = (seed * 16807) % 2147483647;
    const b = seed / 2147483647;
    seed = (seed * 16807) % 2147483647;
    const c = seed / 2147483647;
    out.push({ x: a, y: b, r: c, p: a * 10 });
  }
  return out;
}

const DOTS = scatter(40, 7);

function jungle(ctx: Ctx, w: number, h: number, t: number) {
  // Swaying leaves along the sides.
  for (let i = 0; i < 9; i++) {
    for (const side of [0, 1]) {
      const y = (i / 8) * h;
      const x = side ? w + 10 : -10;
      const sway = Math.sin(t * 1.3 + i) * 0.12;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate((side ? Math.PI - 0.5 : 0.5) + sway);
      ctx.fillStyle = i % 2 ? '#2fa84f' : '#43c463';
      ctx.beginPath();
      ctx.ellipse(w * 0.1, 0, w * 0.13, w * 0.045, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  // Fireflies.
  for (const d of DOTS.slice(0, 18)) {
    const x = d.x * w + Math.sin(t + d.p) * 12;
    const y = d.y * h + Math.cos(t * 0.8 + d.p) * 10;
    ctx.fillStyle = `rgba(255,250,150,${0.35 + 0.35 * Math.sin(t * 3 + d.p)})`;
    ctx.beginPath();
    ctx.arc(x, y, 2 + d.r * 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function candyLand(ctx: Ctx, w: number, h: number, t: number) {
  const colors = ['#ff4fa3', '#ffd23f', '#3ec7ff', '#9b5cff', '#5be37d'];
  // Falling sprinkles.
  DOTS.forEach((d, i) => {
    const x = d.x * w;
    const y = ((d.y * h + t * (20 + d.r * 30)) % (h + 20)) - 10;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(d.p + t);
    ctx.fillStyle = colors[i % colors.length];
    ctx.fillRect(-6, -2, 12, 4);
    ctx.restore();
  });
  // Lollipops in the corners.
  for (const [x, y, c] of [
    [w * 0.08, h * 0.92, '#ff4fa3'],
    [w * 0.92, h * 0.9, '#3ec7ff'],
  ] as const) {
    ctx.fillStyle = '#fff';
    ctx.fillRect(x - 3, y, 6, h * 0.2);
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(x, y, w * 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let a = 0; a < 12; a += 0.2) ctx.lineTo(x + Math.cos(a + t) * a * w * 0.006, y + Math.sin(a + t) * a * w * 0.006);
    ctx.stroke();
  }
}

function underwater(ctx: Ctx, w: number, h: number, t: number) {
  // Light rays.
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  for (let i = 0; i < 4; i++) {
    const x = w * (0.15 + i * 0.25) + Math.sin(t * 0.4 + i) * 20;
    ctx.beginPath();
    ctx.moveTo(x - 20, 0);
    ctx.lineTo(x + 20, 0);
    ctx.lineTo(x + 90, h);
    ctx.lineTo(x - 10, h);
    ctx.fill();
  }
  // Seaweed.
  for (let i = 0; i < 7; i++) {
    const x = (i / 6) * w;
    ctx.strokeStyle = i % 2 ? '#2ec4a0' : '#1f9e7f';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, h + 10);
    for (let k = 1; k <= 6; k++) ctx.lineTo(x + Math.sin(t * 1.5 + k * 0.8 + i) * 10, h - k * h * 0.035);
    ctx.stroke();
  }
  // Rising bubbles.
  for (const d of DOTS) {
    const y = h - ((d.y * h + t * (25 + d.r * 40)) % (h + 30));
    const x = d.x * w + Math.sin(t * 2 + d.p) * 8;
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, 3 + d.r * 7, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function space(ctx: Ctx, w: number, h: number, t: number) {
  for (const d of DOTS) {
    ctx.fillStyle = `rgba(255,255,255,${0.4 + 0.6 * Math.abs(Math.sin(t * 1.5 + d.p))})`;
    ctx.beginPath();
    ctx.arc(d.x * w, d.y * h, 1 + d.r * 2, 0, Math.PI * 2);
    ctx.fill();
  }
  // Ringed planet.
  const px = w * 0.85;
  const py = h * 0.12 + Math.sin(t * 0.5) * 6;
  ctx.fillStyle = '#ff9ad5';
  ctx.beginPath();
  ctx.arc(px, py, w * 0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffe066';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(px, py, w * 0.14, w * 0.035, -0.3, 0, Math.PI * 2);
  ctx.stroke();
  // Moon.
  ctx.fillStyle = '#fff6c2';
  ctx.beginPath();
  ctx.arc(w * 0.12, h * 0.9, w * 0.07, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8dc9a';
  ctx.beginPath();
  ctx.arc(w * 0.1, h * 0.89, w * 0.015, 0, Math.PI * 2);
  ctx.arc(w * 0.15, h * 0.92, w * 0.01, 0, Math.PI * 2);
  ctx.fill();
}

export const THEME_STYLES: Record<ThemeId, Theme> = {
  jungle: {
    sky: ['#b8f36b', '#3ccf7a', '#14936b'],
    boardA: '#d6f5a6',
    boardB: '#c4ed8e',
    border: '#5aa83a',
    rock: '#a7a1b8',
    rockDark: '#6d6782',
    decor: jungle,
  },
  candy: {
    sky: ['#ffd1f0', '#ff9bd2', '#c58cff'],
    boardA: '#fff0fa',
    boardB: '#ffe0f3',
    border: '#ff6fb5',
    rock: '#b58cff',
    rockDark: '#7c52c9',
    decor: candyLand,
  },
  underwater: {
    sky: ['#7ee8fa', '#2fa8e6', '#1a5fb4'],
    boardA: '#c9f3ff',
    boardB: '#b0ebfb',
    border: '#1e88c9',
    rock: '#f08a7e',
    rockDark: '#b2554b',
    decor: underwater,
  },
  space: {
    sky: ['#2b1b5a', '#3d2a8a', '#140c33'],
    boardA: '#3a2d78',
    boardB: '#33276b',
    border: '#9b7bff',
    rock: '#9a8fb0',
    rockDark: '#5d5478',
    decor: space,
  },
};
