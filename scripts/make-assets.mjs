// Draws the app icon and splash screen as SVG and saves PNGs into assets/,
// which `npx capacitor-assets generate --android` then turns into all Android sizes.
import { mkdirSync } from 'node:fs';
import sharp from 'sharp';

const OUT = new URL('../assets/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });

const background = (size) => `
  <defs>
    <radialGradient id="bg" cx="50%" cy="35%" r="75%">
      <stop offset="0" stop-color="#d7ff7a"/>
      <stop offset="0.55" stop-color="#3ccf7a"/>
      <stop offset="1" stop-color="#139a6b"/>
    </radialGradient>
  </defs>
  <rect width="${size}" height="${size}" fill="url(#bg)"/>
  <g opacity="0.35" fill="#fff">
    <circle cx="${size * 0.15}" cy="${size * 0.2}" r="${size * 0.03}"/>
    <circle cx="${size * 0.85}" cy="${size * 0.15}" r="${size * 0.02}"/>
    <circle cx="${size * 0.88}" cy="${size * 0.8}" r="${size * 0.035}"/>
    <circle cx="${size * 0.12}" cy="${size * 0.85}" r="${size * 0.025}"/>
  </g>`;

// The snake: a rainbow body curling under a big happy head. Drawn in a 1024 box, kept inside the
// centre 66% so Android's adaptive-icon masks never cut it.
const snake = `
  <g>
    <path d="M230 800 C 150 690, 250 600, 380 680 S 650 820, 800 690" fill="none" stroke="#5b2a86" stroke-width="118" stroke-linecap="round"/>
    <path d="M230 800 C 150 690, 250 600, 380 680 S 650 820, 800 690" fill="none" stroke="url(#body)" stroke-width="96" stroke-linecap="round"/>
    <circle cx="512" cy="470" r="232" fill="#5b2a86"/>
    <circle cx="512" cy="470" r="218" fill="#7ed957"/>
    <ellipse cx="455" cy="370" rx="70" ry="40" fill="#c4f58a" opacity="0.8"/>
    <ellipse cx="360" cy="545" rx="42" ry="28" fill="#ff8fb3" opacity="0.85"/>
    <ellipse cx="664" cy="545" rx="42" ry="28" fill="#ff8fb3" opacity="0.85"/>
    <circle cx="420" cy="440" r="82" fill="#fff" stroke="#3f9e3a" stroke-width="10"/>
    <circle cx="604" cy="440" r="82" fill="#fff" stroke="#3f9e3a" stroke-width="10"/>
    <circle cx="434" cy="452" r="46" fill="#26132b"/>
    <circle cx="618" cy="452" r="46" fill="#26132b"/>
    <circle cx="418" cy="434" r="17" fill="#fff"/>
    <circle cx="602" cy="434" r="17" fill="#fff"/>
    <path d="M430 572 Q 512 650 594 572" fill="#7a1f3d" stroke="#3b1d3a" stroke-width="16" stroke-linecap="round"/>
    <path d="M512 618 L512 690 M512 690 L486 720 M512 690 L538 720" stroke="#ff3366" stroke-width="18" stroke-linecap="round" fill="none"/>
  </g>`;

const defs = `
  <defs>
    <linearGradient id="body" x1="0" x2="1">
      <stop offset="0" stop-color="#3ec7ff"/>
      <stop offset="0.35" stop-color="#5be37d"/>
      <stop offset="0.7" stop-color="#ffe14d"/>
      <stop offset="1" stop-color="#ff9f1c"/>
    </linearGradient>
  </defs>`;

const svg = (size, body) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${body}</svg>`);

const scaled = (scale, size = 1024) => {
  const off = (size - 1024 * scale) / 2;
  return `<g transform="translate(${off} ${off}) scale(${scale})">${snake}</g>`;
};

await sharp(svg(1024, background(1024) + defs + scaled(0.92))).png().toFile(OUT + 'icon-only.png');
await sharp(svg(1024, defs + scaled(0.68))).png().toFile(OUT + 'icon-foreground.png');
await sharp(svg(1024, background(1024))).png().toFile(OUT + 'icon-background.png');
const splash = svg(2732, background(2732) + defs + scaled(0.9, 2732));
await sharp(splash).png().toFile(OUT + 'splash.png');
await sharp(splash).png().toFile(OUT + 'splash-dark.png');
console.log('assets written to', OUT);
