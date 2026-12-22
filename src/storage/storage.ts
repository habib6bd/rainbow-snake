import { Preferences } from '@capacitor/preferences';
import { parseSave, type SaveData } from './save';

const KEY = 'rainbow-snake-save';

/** On Android this is native SharedPreferences; in the browser it falls back to localStorage. */
export async function loadSave(): Promise<SaveData> {
  try {
    const { value } = await Preferences.get({ key: KEY });
    return parseSave(value);
  } catch {
    return parseSave(null);
  }
}

export async function writeSave(save: SaveData): Promise<void> {
  try {
    await Preferences.set({ key: KEY, value: JSON.stringify(save) });
  } catch {
    // Storage full or unavailable: the game keeps working, it just won't remember.
  }
}
