import type { Dir } from '../game/types';

const SWIPE_MIN = 22; // px before a drag counts as a swipe

/**
 * Swipes anywhere on screen, keyboard arrows/WASD, and on-screen arrow buttons.
 * A swipe fires as soon as the finger has moved far enough, and can keep steering without lifting.
 */
export function setupInput(onDir: (d: Dir) => void, onPause: () => void) {
  let sx = 0;
  let sy = 0;
  let tracking = false;

  window.addEventListener(
    'pointerdown',
    (e) => {
      if ((e.target as HTMLElement).closest('button, .screen')) return;
      tracking = true;
      sx = e.clientX;
      sy = e.clientY;
    },
    { passive: true },
  );
  window.addEventListener(
    'pointermove',
    (e) => {
      if (!tracking) return;
      const dx = e.clientX - sx;
      const dy = e.clientY - sy;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_MIN) return;
      onDir(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up');
      sx = e.clientX;
      sy = e.clientY;
    },
    { passive: true },
  );
  const end = () => (tracking = false);
  window.addEventListener('pointerup', end);
  window.addEventListener('pointercancel', end);

  const KEYS: Record<string, Dir> = {
    ArrowUp: 'up',
    ArrowDown: 'down',
    ArrowLeft: 'left',
    ArrowRight: 'right',
    w: 'up',
    s: 'down',
    a: 'left',
    d: 'right',
  };
  window.addEventListener('keydown', (e) => {
    const dir = KEYS[e.key] ?? KEYS[e.key.toLowerCase()];
    if (dir) {
      e.preventDefault();
      onDir(dir);
    } else if (e.key === ' ' || e.key === 'Escape' || e.key === 'p') {
      e.preventDefault();
      onPause();
    }
  });

  document.querySelectorAll<HTMLButtonElement>('[data-dir]').forEach((btn) => {
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      onDir(btn.dataset.dir as Dir);
      btn.classList.add('pressed');
    });
    const up = () => btn.classList.remove('pressed');
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointerleave', up);
  });
}
