export type SkinId = 'lime' | 'sunny' | 'berry' | 'ocean' | 'tiger' | 'rainbow';
export type ThemeId = 'jungle' | 'candy' | 'underwater' | 'space';

export interface Unlockable<T extends string> {
  id: T;
  /** Total stars needed to unlock. */
  stars: number;
}

export const SKINS: Unlockable<SkinId>[] = [
  { id: 'lime', stars: 0 },
  { id: 'sunny', stars: 5 },
  { id: 'berry', stars: 12 },
  { id: 'ocean', stars: 20 },
  { id: 'tiger', stars: 35 },
  { id: 'rainbow', stars: 50 },
];

export const THEMES: Unlockable<ThemeId>[] = [
  { id: 'jungle', stars: 0 },
  { id: 'candy', stars: 8 },
  { id: 'underwater', stars: 18 },
  { id: 'space', stars: 30 },
];

export function isUnlocked<T extends string>(list: Unlockable<T>[], id: T, totalStars: number): boolean {
  const item = list.find((i) => i.id === id);
  return !!item && totalStars >= item.stars;
}

export function unlockedIds<T extends string>(list: Unlockable<T>[], totalStars: number): T[] {
  return list.filter((i) => totalStars >= i.stars).map((i) => i.id);
}

/** Items that became unlocked when going from `before` to `after` stars. */
export function newlyUnlocked<T extends string>(list: Unlockable<T>[], before: number, after: number): T[] {
  return list.filter((i) => i.stars > before && i.stars <= after).map((i) => i.id);
}

/** Next thing to aim for, so the game-over screen can show progress. */
export function nextGoal(totalStars: number): number | null {
  const costs = [...SKINS, ...THEMES].map((i) => i.stars).filter((s) => s > totalStars);
  return costs.length ? Math.min(...costs) : null;
}
