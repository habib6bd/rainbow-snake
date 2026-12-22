import { describe, expect, it } from 'vitest';
import { POINTS_PER_STAR, starsForScore } from '../src/game/rules';
import { SKINS, THEMES, isUnlocked, newlyUnlocked, nextGoal, unlockedIds } from '../src/game/unlocks';
import { DEFAULT_SAVE, parseSave, recordGame } from '../src/storage/save';

describe('stars', () => {
  it('gives one star per POINTS_PER_STAR points', () => {
    expect(starsForScore(0)).toBe(0);
    expect(starsForScore(POINTS_PER_STAR - 1)).toBe(0);
    expect(starsForScore(POINTS_PER_STAR * 3 + 5)).toBe(3);
  });
});

describe('unlocks', () => {
  it('the first skin and theme are free', () => {
    expect(unlockedIds(SKINS, 0)).toEqual(['lime']);
    expect(unlockedIds(THEMES, 0)).toEqual(['jungle']);
  });

  it('unlocks everything with enough stars', () => {
    expect(unlockedIds(SKINS, 999)).toHaveLength(SKINS.length);
    expect(isUnlocked(THEMES, 'space', 999)).toBe(true);
    expect(isUnlocked(THEMES, 'space', 0)).toBe(false);
  });

  it('reports exactly what was newly unlocked', () => {
    expect(newlyUnlocked(SKINS, 4, 5)).toEqual(['sunny']);
    expect(newlyUnlocked(SKINS, 5, 5)).toEqual([]);
    expect(newlyUnlocked(THEMES, 0, 20)).toEqual(['candy', 'underwater']);
  });

  it('knows the next goal', () => {
    expect(nextGoal(0)).toBe(5);
    expect(nextGoal(9999)).toBeNull();
  });
});

describe('save data', () => {
  it('records a game: stars, best score and unlocks', () => {
    const r = recordGame(DEFAULT_SAVE, 'easy', POINTS_PER_STAR * 6);
    expect(r.starsEarned).toBe(6);
    expect(r.save.stars).toBe(6);
    expect(r.save.best.easy).toBe(POINTS_PER_STAR * 6);
    expect(r.newBest).toBe(true);
    expect(r.unlockedSkins).toEqual(['sunny']);
    expect(DEFAULT_SAVE.stars).toBe(0); // not mutated
  });

  it('does not lower the best score', () => {
    const first = recordGame(DEFAULT_SAVE, 'normal', 100).save;
    const second = recordGame(first, 'normal', 40);
    expect(second.save.best.normal).toBe(100);
    expect(second.newBest).toBe(false);
  });

  it('survives missing or corrupt data', () => {
    expect(parseSave(null)).toEqual(DEFAULT_SAVE);
    expect(parseSave('{not json')).toEqual(DEFAULT_SAVE);
    const p = parseSave(JSON.stringify({ stars: 7, skin: 'nope', best: { easy: -3 } }));
    expect(p.stars).toBe(7);
    expect(p.skin).toBe('lime');
    expect(p.best.easy).toBe(0);
  });
});
