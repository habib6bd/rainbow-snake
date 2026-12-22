/** Original food / power-up / rock art, drawn with plain canvas paths. All centred on (x, y) with size s = one cell. */
import type { FoodKind, PowerKind } from '../game/types';

type Ctx = CanvasRenderingContext2D;

function circle(ctx: Ctx, x: number, y: number, r: number, fill: string | CanvasGradient) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function shine(ctx: Ctx, x: number, y: number, r: number) {
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * 0.6, -0.6, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fill();
}

/** Little dot eyes + smile so every food has a face. */
function cuteFace(ctx: Ctx, x: number, y: number, s: number) {
  const e = s * 0.06;
  circle(ctx, x - s * 0.1, y, e, '#3b2340');
  circle(ctx, x + s * 0.1, y, e, '#3b2340');
  ctx.beginPath();
  ctx.arc(x, y + s * 0.04, s * 0.07, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.strokeStyle = '#3b2340';
  ctx.lineWidth = s * 0.035;
  ctx.lineCap = 'round';
  ctx.stroke();
}

function apple(ctx: Ctx, x: number, y: number, s: number) {
  ctx.fillStyle = '#ff3b47';
  ctx.beginPath();
  ctx.moveTo(x, y - s * 0.22);
  ctx.bezierCurveTo(x + s * 0.5, y - s * 0.45, x + s * 0.5, y + s * 0.38, x, y + s * 0.38);
  ctx.bezierCurveTo(x - s * 0.5, y + s * 0.38, x - s * 0.5, y - s * 0.45, x, y - s * 0.22);
  ctx.fill();
  ctx.strokeStyle = '#7a4a1e';
  ctx.lineWidth = s * 0.07;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y - s * 0.2);
  ctx.quadraticCurveTo(x + s * 0.02, y - s * 0.36, x + s * 0.08, y - s * 0.42);
  ctx.stroke();
  ctx.fillStyle = '#4cd964';
  ctx.beginPath();
  ctx.ellipse(x + s * 0.18, y - s * 0.34, s * 0.13, s * 0.06, -0.5, 0, Math.PI * 2);
  ctx.fill();
  shine(ctx, x - s * 0.18, y - s * 0.08, s * 0.08);
  cuteFace(ctx, x, y + s * 0.08, s);
}

function banana(ctx: Ctx, x: number, y: number, s: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.5);
  ctx.fillStyle = '#ffe135';
  ctx.strokeStyle = '#d9a400';
  ctx.lineWidth = s * 0.04;
  ctx.beginPath();
  ctx.moveTo(-s * 0.42, -s * 0.05);
  ctx.quadraticCurveTo(0, s * 0.55, s * 0.42, -s * 0.05);
  ctx.quadraticCurveTo(0, s * 0.22, -s * 0.42, -s * 0.05);
  ctx.fill();
  ctx.stroke();
  circle(ctx, s * 0.43, -s * 0.07, s * 0.045, '#6b4a1f');
  circle(ctx, -s * 0.43, -s * 0.07, s * 0.045, '#6b4a1f');
  ctx.restore();
  cuteFace(ctx, x, y + s * 0.1, s * 0.9);
}

function candy(ctx: Ctx, x: number, y: number, s: number) {
  ctx.fillStyle = '#ff7ad9';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x + side * s * 0.18, y);
    ctx.lineTo(x + side * s * 0.48, y - s * 0.2);
    ctx.lineTo(x + side * s * 0.48, y + s * 0.2);
    ctx.closePath();
    ctx.fill();
  }
  circle(ctx, x, y, s * 0.26, '#ff4fa3');
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, s * 0.26, 0, Math.PI * 2);
  ctx.clip();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = s * 0.07;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(x + i * s * 0.16 - s * 0.3, y - s * 0.3);
    ctx.lineTo(x + i * s * 0.16 + s * 0.3, y + s * 0.3);
    ctx.stroke();
  }
  ctx.restore();
  shine(ctx, x - s * 0.1, y - s * 0.12, s * 0.06);
}

function pizza(ctx: Ctx, x: number, y: number, s: number) {
  ctx.fillStyle = '#e8a33d';
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.42);
  ctx.lineTo(x - s * 0.38, y - s * 0.28);
  ctx.quadraticCurveTo(x, y - s * 0.48, x + s * 0.38, y - s * 0.28);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd34d';
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.34);
  ctx.lineTo(x - s * 0.3, y - s * 0.2);
  ctx.quadraticCurveTo(x, y - s * 0.34, x + s * 0.3, y - s * 0.2);
  ctx.closePath();
  ctx.fill();
  circle(ctx, x - s * 0.1, y - s * 0.14, s * 0.07, '#e5383b');
  circle(ctx, x + s * 0.12, y - s * 0.1, s * 0.07, '#e5383b');
  circle(ctx, x + s * 0.01, y + s * 0.14, s * 0.06, '#e5383b');
  circle(ctx, x - s * 0.04, y - s * 0.01, s * 0.03, '#4caf50');
}

function icecream(ctx: Ctx, x: number, y: number, s: number) {
  ctx.fillStyle = '#e0a060';
  ctx.beginPath();
  ctx.moveTo(x - s * 0.22, y);
  ctx.lineTo(x + s * 0.22, y);
  ctx.lineTo(x, y + s * 0.46);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#b97a3c';
  ctx.lineWidth = s * 0.03;
  ctx.beginPath();
  ctx.moveTo(x - s * 0.12, y + s * 0.04);
  ctx.lineTo(x + s * 0.06, y + s * 0.3);
  ctx.moveTo(x + s * 0.12, y + s * 0.04);
  ctx.lineTo(x - s * 0.06, y + s * 0.3);
  ctx.stroke();
  circle(ctx, x - s * 0.12, y - s * 0.06, s * 0.17, '#8fe3ff');
  circle(ctx, x + s * 0.12, y - s * 0.06, s * 0.17, '#ffa6d1');
  circle(ctx, x, y - s * 0.22, s * 0.18, '#fff1a8');
  circle(ctx, x + s * 0.02, y - s * 0.42, s * 0.06, '#ff2e4c');
  shine(ctx, x - s * 0.06, y - s * 0.28, s * 0.05);
  cuteFace(ctx, x, y - s * 0.17, s * 0.8);
}

const FOOD_ART: Record<FoodKind, (ctx: Ctx, x: number, y: number, s: number) => void> = {
  apple,
  banana,
  candy,
  pizza,
  icecream,
};

export function drawFood(ctx: Ctx, kind: FoodKind, x: number, y: number, s: number) {
  FOOD_ART[kind](ctx, x, y, s);
}

function rainbowIcon(ctx: Ctx, x: number, y: number, s: number) {
  const colors = ['#ff3b30', '#ff9500', '#ffcc00', '#34c759', '#007aff', '#af52de'];
  ctx.lineWidth = s * 0.06;
  ctx.lineCap = 'round';
  colors.forEach((c, i) => {
    ctx.beginPath();
    ctx.arc(x, y + s * 0.16, s * (0.36 - i * 0.055), Math.PI, 0);
    ctx.strokeStyle = c;
    ctx.stroke();
  });
  circle(ctx, x - s * 0.3, y + s * 0.18, s * 0.11, '#fff');
  circle(ctx, x + s * 0.3, y + s * 0.18, s * 0.11, '#fff');
}

function turtleIcon(ctx: Ctx, x: number, y: number, s: number) {
  circle(ctx, x + s * 0.32, y, s * 0.12, '#8be27a');
  for (const [dx, dy] of [[-0.22, 0.2], [0.18, 0.2], [-0.22, -0.2], [0.18, -0.2]]) {
    circle(ctx, x + dx * s, y + dy * s, s * 0.08, '#8be27a');
  }
  ctx.fillStyle = '#2e9e4f';
  ctx.beginPath();
  ctx.ellipse(x - s * 0.02, y, s * 0.28, s * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5cd17a';
  for (const [dx, dy] of [[-0.1, -0.06], [0.08, -0.06], [-0.01, 0.08]]) {
    circle(ctx, x + dx * s, y + dy * s, s * 0.07, '#5cd17a');
  }
  circle(ctx, x + s * 0.36, y - s * 0.03, s * 0.03, '#1b3a1b');
}

function magnetIcon(ctx: Ctx, x: number, y: number, s: number) {
  ctx.lineWidth = s * 0.17;
  ctx.lineCap = 'butt';
  ctx.strokeStyle = '#ff3b47';
  ctx.beginPath();
  ctx.arc(x, y - s * 0.02, s * 0.2, Math.PI, 0, true);
  ctx.moveTo(x - s * 0.2, y - s * 0.02);
  ctx.lineTo(x - s * 0.2, y - s * 0.2);
  ctx.moveTo(x + s * 0.2, y - s * 0.02);
  ctx.lineTo(x + s * 0.2, y - s * 0.2);
  ctx.stroke();
  ctx.strokeStyle = '#e8eef5';
  ctx.beginPath();
  ctx.moveTo(x - s * 0.2, y - s * 0.2);
  ctx.lineTo(x - s * 0.2, y - s * 0.34);
  ctx.moveTo(x + s * 0.2, y - s * 0.2);
  ctx.lineTo(x + s * 0.2, y - s * 0.34);
  ctx.stroke();
}

const POWER_ART: Record<PowerKind, (ctx: Ctx, x: number, y: number, s: number) => void> = {
  rainbow: rainbowIcon,
  turtle: turtleIcon,
  magnet: magnetIcon,
};

/** Power-up inside a glowing bubble. */
export function drawPower(ctx: Ctx, kind: PowerKind, x: number, y: number, s: number, t: number) {
  const glow = ctx.createRadialGradient(x, y, s * 0.1, x, y, s * 0.6);
  glow.addColorStop(0, 'rgba(255,255,255,0.95)');
  glow.addColorStop(0.7, `hsla(${(t * 120) % 360},100%,75%,0.7)`);
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  circle(ctx, x, y, s * 0.6, glow);
  POWER_ART[kind](ctx, x, y, s * 0.9);
}

export function drawPowerIcon(ctx: Ctx, kind: PowerKind, x: number, y: number, s: number) {
  POWER_ART[kind](ctx, x, y, s);
}

/** A sleepy, friendly rock. */
export function drawRock(ctx: Ctx, x: number, y: number, s: number, fill: string, dark: string) {
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.ellipse(x, y + s * 0.08, s * 0.46, s * 0.38, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.ellipse(x, y + s * 0.02, s * 0.42, s * 0.34, 0, 0, Math.PI * 2);
  ctx.fill();
  shine(ctx, x - s * 0.18, y - s * 0.12, s * 0.07);
  ctx.strokeStyle = dark;
  ctx.lineWidth = s * 0.05;
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(x + side * s * 0.13, y, s * 0.07, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.stroke();
  }
}
