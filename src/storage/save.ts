import { starsForScore } from '../game/rules';
import type { Mode } from '../game/types';
import { SKINS, THEMES, newlyUnlocked, type SkinId, type ThemeId } from '../game/unlocks';

export interface SaveData {
  version: 1;
  best: Record<Mode, number>;
  stars: number;
  skin: SkinId;
  theme: ThemeId;
  muted: boolean;
  arrows: boolean;
}

export const DEFAULT_SAVE: SaveData = {
  version: 1,
  best: { easy: 0, normal: 0, challenge: 0 },
  stars: 0,
  skin: 'lime',
  theme: 'jungle',
  muted: false,
  arrows: true,
};

export interface GameResult {
  save: SaveData;
  starsEarned: number;
  newBest: boolean;
  unlockedSkins: SkinId[];
  unlockedThemes: ThemeId[];
}

/** Pure: fold a finished game into the save data. */
export function recordGame(save: SaveData, mode: Mode, score: number): GameResult {
  const starsEarned = starsForScore(score);
  const stars = save.stars + starsEarned;
  const newBest = score > save.best[mode];
  return {
    save: { ...save, stars, best: { ...save.best, [mode]: Math.max(score, save.best[mode]) } },
    starsEarned,
    newBest,
    unlockedSkins: newlyUnlocked(SKINS, save.stars, stars),
    unlockedThemes: newlyUnlocked(THEMES, save.stars, stars),
  };
}

/** Accept whatever is on disk, falling back to defaults for anything missing or broken. */
export function parseSave(raw: string | null): SaveData {
  if (!raw) return structuredClone(DEFAULT_SAVE);
  try {
    const data = JSON.parse(raw) as Partial<SaveData>;
    const num = (v: unknown) => (typeof v === 'number' && v >= 0 && Number.isFinite(v) ? Math.floor(v) : 0);
    return {
      version: 1,
      best: {
        easy: num(data.best?.easy),
        normal: num(data.best?.normal),
        challenge: num(data.best?.challenge),
      },
      stars: num(data.stars),
      skin: SKINS.some((s) => s.id === data.skin) ? data.skin! : DEFAULT_SAVE.skin,
      theme: THEMES.some((t) => t.id === data.theme) ? data.theme! : DEFAULT_SAVE.theme,
      muted: data.muted === true,
      arrows: data.arrows !== false,
    };
  } catch {
    return structuredClone(DEFAULT_SAVE);
  }
}
