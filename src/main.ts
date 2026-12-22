import { Sound } from './audio/audio';
import { DIRS, createGame, nextHead, queueDir, same, stepInterval, update } from './game/logic';
import type { Dir, GameEvent, GameState, Mode } from './game/types';
import { SKINS, THEMES, isUnlocked, type SkinId, type ThemeId } from './game/unlocks';
import { setupInput } from './input/input';
import { hideSplash, setupPlatform } from './platform';
import { Renderer } from './render/renderer';
import { THEME_STYLES } from './render/themes';
import { loadSave, writeSave } from './storage/storage';
import { recordGame, type SaveData } from './storage/save';
import { skinPreview, themePreview } from './ui/previews';

type Screen = 'home' | 'closet' | 'playing' | 'paused' | 'over';

const $ = <T extends HTMLElement = HTMLElement>(sel: string) => document.querySelector<T>(sel)!;
const $$ = <T extends HTMLElement = HTMLElement>(sel: string) => [...document.querySelectorAll<T>(sel)];
const show = (el: HTMLElement, on: boolean) => el.classList.toggle('hidden', !on);
const icon = (id: string) => `<svg><use href="#${id}"/></svg>`;

async function main() {
  let save: SaveData = await loadSave();
  const sound = new Sound();
  sound.setMuted(save.muted);
  const renderer = new Renderer($<HTMLCanvasElement>('#game'));
  renderer.skin = save.skin;
  renderer.theme = save.theme;

  let screen: Screen = 'home';
  let mode: Mode = 'easy';
  let game: GameState | null = null;
  let demo: GameState = newDemo();
  let deadFor = 0;
  let shownScore = -1;

  function playArea() {
    const r = $('#play-area').getBoundingClientRect();
    return { x: r.left, y: r.top, w: r.width, h: r.height };
  }

  function layout() {
    renderer.resize(window.innerWidth, window.innerHeight, playArea());
    const s = game ?? demo;
    renderer.fit(s.cols, s.rows);
  }

  function newDemo() {
    const { cols, rows } = Renderer.gridFor(playArea());
    const d = createGame('easy', cols, rows);
    d.started = true;
    d.powerCooldown = Infinity;
    return d;
  }

  function setScreen(s: Screen) {
    screen = s;
    show($('#home'), s === 'home');
    show($('#closet'), s === 'closet');
    show($('#paused'), s === 'paused');
    show($('#over'), s === 'over');
    const inGame = s === 'playing' || s === 'paused' || s === 'over';
    show($('#hud'), inGame);
    show($('#pad'), (s === 'playing' || s === 'paused') && save.arrows);
  }

  function persist() {
    void writeSave(save);
  }

  // ---------- Game flow ----------

  function startGame(m: Mode) {
    sound.unlock();
    sound.pop();
    sound.startMusic();
    mode = m;
    setScreen('playing');
    layout();
    const { cols, rows } = Renderer.gridFor(playArea());
    game = createGame(m, cols, rows);
    renderer.fit(cols, rows);
    renderer.particles.clear();
    deadFor = 0;
    shownScore = -1;
    $('#best').textContent = String(save.best[m]);
  }

  function pause() {
    if (screen === 'playing' && game?.alive) {
      setScreen('paused');
      sound.stopMusic();
    }
  }

  function resume() {
    if (screen !== 'paused') return;
    sound.unlock();
    sound.pop();
    sound.startMusic();
    setScreen('playing');
  }

  function goHome() {
    sound.stopMusic();
    game = null;
    setScreen('home');
    layout();
    demo = newDemo();
    renderer.fit(demo.cols, demo.rows);
    refreshHome();
  }

  function finishGame(g: GameState) {
    sound.stopMusic();
    const before = save.stars;
    const r = recordGame(save, mode, g.score);
    save = r.save;
    persist();
    $('#final-score').textContent = String(g.score);
    $('#best').textContent = String(save.best[mode]);
    show($('.new-best'), r.newBest && g.score > 0);

    const earned = $('#earned');
    earned.innerHTML = '';
    const shownStars = Math.min(r.starsEarned, 12);
    for (let i = 0; i < shownStars; i++) {
      const span = document.createElement('span');
      span.innerHTML = icon('i-star');
      (span.firstElementChild as SVGElement).style.animationDelay = `${0.3 + i * 0.12}s`;
      earned.appendChild(span);
    }
    if (r.starsEarned > shownStars) earned.insertAdjacentHTML('beforeend', `<div class="pill">+${r.starsEarned}</div>`);

    const un = $('#unlocked');
    un.innerHTML = '';
    r.unlockedSkins.forEach((id) => un.appendChild(skinPreview(id, 72)));
    r.unlockedThemes.forEach((id) => un.appendChild(themePreview(id, 72, 72)));
    show(un, un.children.length > 0);

    setScreen('over');
    if (r.newBest || un.children.length || save.stars > before) {
      renderer.celebrate();
      sound.cheer();
    }
  }

  function handle(e: GameEvent) {
    renderer.onEvent(e);
    if (e.type === 'eat') sound.eat(e.food);
    else if (e.type === 'power') sound.power(e.power);
    else if (e.type === 'die') sound.die();
  }

  // ---------- Home attract-mode snake ----------

  function steerDemo(s: GameState) {
    if (s.queue.length) return;
    const head = s.snake[0];
    const target = s.foods[0];
    const body = s.snake.slice(0, -1);
    let best: Dir | null = null;
    let bestScore = Infinity;
    for (const d of Object.keys(DIRS) as Dir[]) {
      const n = nextHead(head, d, s.cols, s.rows, true);
      if (!n || body.some((p) => same(p, n))) continue;
      const dx = target ? Math.abs(n.x - target.x) : 0;
      const dy = target ? Math.abs(n.y - target.y) : 0;
      const score = Math.min(dx, s.cols - dx) + Math.min(dy, s.rows - dy) + Math.random() * 0.5;
      if (score < bestScore) {
        bestScore = score;
        best = d;
      }
    }
    if (best && best !== s.dir) queueDir(s, best);
  }

  // ---------- UI wiring ----------

  function refreshSoundButtons() {
    $$('.sound-btn use').forEach((u) => u.setAttribute('href', save.muted ? '#i-mute' : '#i-sound'));
    $$('.sound-btn').forEach((b) => b.classList.toggle('off', save.muted));
  }

  function refreshHome() {
    $$('.star-count').forEach((el) => (el.textContent = String(save.stars)));
    $$<HTMLButtonElement>('.mode').forEach((b) => {
      const m = b.dataset.mode as Mode;
      b.querySelector('.mode-best')!.innerHTML = save.best[m] ? `${icon('i-crown')}${save.best[m]}` : '';
    });
    $('#pad-btn').classList.toggle('off', !save.arrows);
    document.body.style.background = THEME_STYLES[save.theme].sky[1];
  }

  function buildCloset() {
    const fill = <T extends string>(
      grid: HTMLElement,
      list: { id: T; stars: number }[],
      selected: T,
      preview: (id: T) => HTMLCanvasElement,
      pick: (id: T) => void,
    ) => {
      grid.innerHTML = '';
      for (const item of list) {
        const b = document.createElement('button');
        b.className = 'item' + (item.id === selected ? ' selected' : '');
        b.appendChild(preview(item.id));
        const open = isUnlocked(list, item.id, save.stars);
        if (!open) b.insertAdjacentHTML('beforeend', `<div class="lock">${icon('i-lock')}<span>${icon('i-star')}${item.stars}</span></div>`);
        b.addEventListener('click', () => {
          sound.unlock();
          if (!open) {
            b.animate([{ transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }], 250);
            return;
          }
          sound.pop();
          pick(item.id);
          persist();
          buildCloset();
        });
        grid.appendChild(b);
      }
    };
    fill<SkinId>($('#skin-grid'), SKINS, save.skin, (id) => skinPreview(id), (id) => {
      save.skin = id;
      renderer.skin = id;
    });
    fill<ThemeId>($('#theme-grid'), THEMES, save.theme, (id) => themePreview(id), (id) => {
      save.theme = id;
      renderer.theme = id;
      refreshHome();
    });
    $$('.star-count').forEach((el) => (el.textContent = String(save.stars)));
  }

  // Bouncy rainbow logo, one span per letter.
  const colors = ['#ff4f6d', '#ff9f1c', '#ffe14d', '#5be37d', '#3ec7ff', '#9b5cff', '#ff6fb5'];
  $('.logo').innerHTML = ['Rainbow', 'Snake']
    .map((w, wi) =>
      [...w]
        .map((ch, i) => `<span style="color:${colors[(i + wi * 3) % colors.length]};animation-delay:${(i + wi * 7) * 0.08}s">${ch}</span>`)
        .join(''),
    )
    .join('<br>');

  $$<HTMLButtonElement>('.mode').forEach((b) => b.addEventListener('click', () => startGame(b.dataset.mode as Mode)));
  $('#pause-btn').addEventListener('click', pause);
  $('#resume-btn').addEventListener('click', resume);
  $('#pause-home').addEventListener('click', () => {
    sound.pop();
    goHome();
  });
  $('#over-home').addEventListener('click', () => {
    sound.pop();
    goHome();
  });
  $('#again-btn').addEventListener('click', () => startGame(mode));
  $('#closet-btn').addEventListener('click', () => {
    sound.unlock();
    sound.pop();
    buildCloset();
    setScreen('closet');
  });
  $('#closet-back').addEventListener('click', () => {
    sound.pop();
    goHome();
  });
  $('#pad-btn').addEventListener('click', () => {
    sound.unlock();
    sound.pop();
    save.arrows = !save.arrows;
    persist();
    refreshHome();
  });
  $$('.sound-btn').forEach((b) =>
    b.addEventListener('click', () => {
      sound.unlock();
      save.muted = !save.muted;
      sound.setMuted(save.muted);
      if (!save.muted) sound.pop();
      persist();
      refreshSoundButtons();
    }),
  );

  setupInput(
    (d) => {
      if (screen === 'playing' && game) {
        sound.unlock();
        queueDir(game, d);
      }
    },
    () => (screen === 'paused' ? resume() : pause()),
  );

  setupPlatform({
    onBackground: () => {
      pause();
      sound.suspend();
    },
    onForeground: () => sound.resume(),
    onBack: () => {
      if (screen === 'playing') pause();
      else if (screen === 'paused' || screen === 'closet' || screen === 'over') goHome();
      else return false;
      return true;
    },
  });

  window.addEventListener('resize', () => {
    layout();
    if (!game) {
      demo = newDemo();
      renderer.fit(demo.cols, demo.rows);
    }
  });

  // ---------- Main loop ----------

  let last = performance.now();
  let t = 0;
  let first = true;
  function frame(now: number) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    t += dt;

    let state: GameState | null = null;
    if (game) {
      state = game;
      if (screen === 'playing') {
        update(game, dt * 1000).forEach(handle);
        if (!game.alive) {
          deadFor += dt;
          if (deadFor > 1.4) finishGame(game);
        }
      }
      if (game.score !== shownScore) {
        shownScore = game.score;
        $('#score').textContent = String(game.score);
      }
    } else {
      state = demo;
      steerDemo(demo);
      update(demo, dt * 1000);
      if (!demo.alive) demo = newDemo();
    }

    const alpha = state.alive ? Math.min(1, state.acc / stepInterval(state)) : 1;
    renderer.draw(state, alpha, t, dt);

    if (first) {
      first = false;
      hideSplash();
    }
    requestAnimationFrame(frame);
  }

  setScreen('home');
  layout();
  refreshHome();
  refreshSoundButtons();
  requestAnimationFrame(frame);

  // Debug hook for automated browser checks only (no effect on gameplay).
  if (import.meta.env.DEV) (window as unknown as Record<string, unknown>).__snake = { get game() { return game; }, get screen() { return screen; } };
}

void main();
