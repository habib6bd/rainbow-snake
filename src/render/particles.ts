type Ctx = CanvasRenderingContext2D;

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  size: number;
  color: string;
  shape: 'dot' | 'star' | 'confetti' | 'heart';
  spin: number;
  rot: number;
  gravity: number;
}

interface FloatText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  size: number;
}

const MAX_PARTICLES = 500;
const BRIGHT = ['#ff3b30', '#ff9500', '#ffcc00', '#34c759', '#00c7be', '#007aff', '#af52de', '#ff2d92'];

export class Particles {
  private list: Particle[] = [];
  private texts: FloatText[] = [];

  burst(x: number, y: number, count: number, opts: Partial<Particle> & { speed?: number; colors?: string[] } = {}) {
    const colors = opts.colors ?? BRIGHT;
    const speed = opts.speed ?? 180;
    for (let i = 0; i < count && this.list.length < MAX_PARTICLES; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.4 + Math.random() * 0.8);
      const max = (opts.max ?? 0.8) * (0.7 + Math.random() * 0.6);
      this.list.push({
        x,
        y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        life: max,
        max,
        size: (opts.size ?? 6) * (0.6 + Math.random() * 0.8),
        color: colors[Math.floor(Math.random() * colors.length)],
        shape: opts.shape ?? 'dot',
        spin: (Math.random() - 0.5) * 10,
        rot: Math.random() * Math.PI,
        gravity: opts.gravity ?? 200,
      });
    }
  }

  /** Confetti raining from the top of the screen. */
  confetti(w: number, count = 120) {
    for (let i = 0; i < count && this.list.length < MAX_PARTICLES; i++) {
      const max = 2.5 + Math.random() * 1.5;
      this.list.push({
        x: Math.random() * w,
        y: -20 - Math.random() * 200,
        vx: (Math.random() - 0.5) * 80,
        vy: 80 + Math.random() * 120,
        life: max,
        max,
        size: 7 + Math.random() * 6,
        color: BRIGHT[i % BRIGHT.length],
        shape: 'confetti',
        spin: (Math.random() - 0.5) * 12,
        rot: Math.random() * Math.PI,
        gravity: 30,
      });
    }
  }

  text(x: number, y: number, text: string, color = '#fff', size = 26) {
    this.texts.push({ x, y, text, color, life: 1.1, size });
  }

  clear() {
    this.list = [];
    this.texts = [];
  }

  update(dt: number) {
    for (const p of this.list) {
      p.life -= dt;
      p.vy += p.gravity * dt;
      p.vx *= 1 - 1.5 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.spin * dt;
    }
    this.list = this.list.filter((p) => p.life > 0);
    for (const t of this.texts) {
      t.life -= dt;
      t.y -= 50 * dt;
    }
    this.texts = this.texts.filter((t) => t.life > 0);
  }

  draw(ctx: Ctx) {
    for (const p of this.list) {
      ctx.globalAlpha = Math.min(1, (p.life / p.max) * 2);
      ctx.fillStyle = p.color;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      if (p.shape === 'confetti') ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      else if (p.shape === 'star') star(ctx, p.size);
      else if (p.shape === 'heart') heart(ctx, p.size);
      else {
        ctx.beginPath();
        ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const t of this.texts) {
      const pop = t.life > 0.9 ? 1 + (t.life - 0.9) * 3 : 1;
      ctx.globalAlpha = Math.min(1, t.life * 2);
      ctx.font = `900 ${t.size * pop}px "Baloo", "Trebuchet MS", system-ui, sans-serif`;
      ctx.lineWidth = 5;
      ctx.strokeStyle = 'rgba(60,20,80,0.8)';
      ctx.strokeText(t.text, t.x, t.y);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.globalAlpha = 1;
  }
}

export function star(ctx: Ctx, size: number) {
  const r = size / 2;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 ? r * 0.45 : r;
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
  }
  ctx.closePath();
  ctx.fill();
}

function heart(ctx: Ctx, size: number) {
  const s = size / 2;
  ctx.beginPath();
  ctx.moveTo(0, s * 0.8);
  ctx.bezierCurveTo(-s * 1.4, -s * 0.2, -s * 0.5, -s * 1.1, 0, -s * 0.35);
  ctx.bezierCurveTo(s * 0.5, -s * 1.1, s * 1.4, -s * 0.2, 0, s * 0.8);
  ctx.fill();
}
