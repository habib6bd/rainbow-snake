import type { Skin } from './themes';

type Ctx = CanvasRenderingContext2D;

/** Face animation timers in seconds. Updated by the renderer every frame. */
export class Face {
  blink = 0;
  nextBlink = 2;
  tongue = 0;
  nextTongue = 3;
  chomp = 0;
  smile = 0;

  update(dt: number) {
    this.blink = Math.max(0, this.blink - dt);
    this.tongue = Math.max(0, this.tongue - dt);
    this.chomp = Math.max(0, this.chomp - dt);
    this.smile = Math.max(0, this.smile - dt);
    this.nextBlink -= dt;
    if (this.nextBlink <= 0) {
      this.blink = 0.16;
      this.nextBlink = 1.5 + Math.random() * 3;
    }
    this.nextTongue -= dt;
    if (this.nextTongue <= 0 && this.chomp === 0) {
      this.tongue = 0.6;
      this.nextTongue = 2.5 + Math.random() * 3;
    }
  }

  eat() {
    this.chomp = 0.35;
    this.smile = 1.2;
    this.tongue = 0;
  }
}

export interface SnakeDraw {
  /** Segment centres in pixels, head first. null = gap (wrap-around). */
  points: { x: number; y: number }[];
  /** Index pairs that should not be joined (wrapped across the board edge). */
  breaks: Set<number>;
  cell: number;
  skin: Skin;
  face: Face;
  /** Heading in radians. */
  angle: number;
  /** Where the eyes look (pixels), usually the nearest food. */
  look: { x: number; y: number } | null;
  t: number;
  rainbow: boolean;
  dizzy: boolean;
}

function segColor(d: SnakeDraw, i: number): string {
  if (d.rainbow || d.skin.pattern === 'rainbow') return `hsl(${(i * 28 - d.t * 200) % 360},95%,62%)`;
  return d.skin.body;
}

export function drawSnake(ctx: Ctx, d: SnakeDraw) {
  const { points, cell } = d;
  const n = points.length;
  const radius = (i: number) => cell * (0.42 - 0.14 * (i / Math.max(1, n - 1)));

  // Build samples: every segment plus midpoints, so the body looks like one smooth tube.
  const samples: { x: number; y: number; r: number; i: number }[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const p = points[i];
    samples.push({ x: p.x, y: p.y, r: radius(i), i });
    if (i > 0 && !d.breaks.has(i - 1)) {
      const q = points[i - 1];
      for (const f of [0.33, 0.66]) {
        samples.push({ x: p.x + (q.x - p.x) * f, y: p.y + (q.y - p.y) * f, r: radius(i - f), i: i - f });
      }
    }
  }

  // Wiggle: a gentle sideways wave so it feels alive.
  const outline = d.rainbow || d.skin.pattern === 'rainbow' ? '#5b2a86' : d.skin.outline;
  for (const s of samples) {
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r + cell * 0.06, 0, Math.PI * 2);
    ctx.fillStyle = outline;
    ctx.fill();
  }
  for (const s of samples) {
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fillStyle = segColor(d, s.i);
    ctx.fill();
  }
  // Pattern on whole segments only.
  for (let i = 1; i < n; i++) {
    const p = points[i];
    const r = radius(i);
    ctx.fillStyle = d.skin.spots;
    if (d.skin.pattern === 'stripes' && !d.rainbow) {
      const q = points[i - 1];
      const a = Math.atan2(q.y - p.y, q.x - p.x) + Math.PI / 2;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(a);
      ctx.fillRect(-r * 0.8, -r * 0.14, r * 1.6, r * 0.28);
      ctx.restore();
    } else {
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.arc(p.x - r * 0.25, p.y - r * 0.25, r * 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
  drawHead(ctx, d);
}

function drawHead(ctx: Ctx, d: SnakeDraw) {
  const head = d.points[0];
  const r = d.cell * 0.55;
  const { face } = d;
  ctx.save();
  ctx.translate(head.x, head.y);
  ctx.rotate(d.angle);

  // Tongue (behind the head).
  if (face.tongue > 0 && !d.dizzy) {
    const out = Math.sin((1 - face.tongue / 0.6) * Math.PI);
    const wig = Math.sin(d.t * 40) * r * 0.08;
    const len = r * (0.4 + 0.6 * out);
    ctx.strokeStyle = '#ff3366';
    ctx.lineWidth = r * 0.14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(r * 0.7, 0);
    ctx.lineTo(r * 0.7 + len, wig);
    ctx.lineTo(r * 0.7 + len + r * 0.2, wig - r * 0.15);
    ctx.moveTo(r * 0.7 + len, wig);
    ctx.lineTo(r * 0.7 + len + r * 0.2, wig + r * 0.15);
    ctx.stroke();
  }

  // Head shape: slightly wider than tall.
  const color = segColor(d, 0);
  const outline = d.rainbow || d.skin.pattern === 'rainbow' ? '#5b2a86' : d.skin.outline;
  ctx.fillStyle = outline;
  ctx.beginPath();
  ctx.ellipse(r * 0.05, 0, r * 1.02 + d.cell * 0.06, r * 0.92 + d.cell * 0.06, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(r * 0.05, 0, r * 1.02, r * 0.92, 0, 0, Math.PI * 2);
  ctx.fill();

  // Blush.
  ctx.fillStyle = 'rgba(255,90,140,0.45)';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(r * 0.45, side * r * 0.6, r * 0.18, r * 0.12, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Mouth.
  ctx.strokeStyle = '#3b1d3a';
  ctx.lineCap = 'round';
  ctx.lineWidth = r * 0.1;
  if (face.chomp > 0) {
    const open = Math.abs(Math.sin((face.chomp / 0.35) * Math.PI * 2));
    ctx.fillStyle = '#7a1f3d';
    ctx.beginPath();
    ctx.ellipse(r * 0.72, 0, r * 0.22, r * (0.1 + 0.32 * open), 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (d.dizzy) {
    ctx.beginPath();
    ctx.ellipse(r * 0.7, 0, r * 0.1, r * 0.16, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    const big = face.smile > 0 ? 0.45 : 0.3;
    ctx.beginPath();
    ctx.arc(r * 0.45, 0, r * big, -0.9, 0.9);
    ctx.stroke();
  }

  // Eyes: big and shiny, looking at food.
  let lx = 1;
  let ly = 0;
  if (d.look) {
    const dx = d.look.x - head.x;
    const dy = d.look.y - head.y;
    const c = Math.cos(-d.angle);
    const s = Math.sin(-d.angle);
    lx = dx * c - dy * s;
    ly = dx * s + dy * c;
    const len = Math.hypot(lx, ly) || 1;
    lx /= len;
    ly /= len;
  }
  for (const side of [-1, 1]) {
    const ex = r * 0.05;
    const ey = side * r * 0.42;
    const er = r * 0.38;
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = outline;
    ctx.lineWidth = r * 0.06;
    ctx.beginPath();
    ctx.arc(ex, ey, er, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (d.dizzy) {
      ctx.strokeStyle = '#3b1d3a';
      ctx.lineWidth = r * 0.07;
      ctx.beginPath();
      for (let a = 0; a < 12; a += 0.4) {
        const rr = (a / 12) * er * 0.8;
        ctx.lineTo(ex + Math.cos(a + d.t * 8 * side) * rr, ey + Math.sin(a + d.t * 8 * side) * rr);
      }
      ctx.stroke();
      continue;
    }
    if (face.blink > 0) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(ex, ey, er + r * 0.03, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#3b1d3a';
      ctx.lineWidth = r * 0.08;
      ctx.beginPath();
      ctx.arc(ex, ey - er * 0.2, er * 0.7, 0.2 * Math.PI, 0.8 * Math.PI);
      ctx.stroke();
      continue;
    }
    const pr = er * 0.55;
    const px = ex + lx * er * 0.35;
    const py = ey + ly * er * 0.35;
    ctx.fillStyle = '#26132b';
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(px - pr * 0.35, py - pr * 0.35, pr * 0.38, 0, Math.PI * 2);
    ctx.arc(px + pr * 0.3, py + pr * 0.35, pr * 0.16, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
