import type { AppData } from '../types';
import { DEFAULT_APP_DATA, STORAGE_KEY } from '../constants/defaults';

export function loadData(): AppData {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) {
      return DEFAULT_APP_DATA;
    }
    const parsed = JSON.parse(stored) as AppData;

    // Migrate existing transactions to include tags field
    const transactions = (parsed.transactions || []).map(t => ({
      ...t,
      tags: t.tags || [],
    }));

    return {
      ...DEFAULT_APP_DATA,
      ...parsed,
      transactions,
      accounts: parsed.accounts || DEFAULT_APP_DATA.accounts,
      tags: parsed.tags || DEFAULT_APP_DATA.tags,
      currencies: parsed.currencies || DEFAULT_APP_DATA.currencies,
      aiProviders: parsed.aiProviders || DEFAULT_APP_DATA.aiProviders,
      settings: { ...DEFAULT_APP_DATA.settings, ...parsed.settings },
    };
  } catch {
    return DEFAULT_APP_DATA;
  }
}

export function saveData(data: AppData): void {
  try {
    const toSave: AppData = {
      ...data,
      lastModified: new Date().toISOString(),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
  } catch (e) {
    console.error('Failed to save data:', e);
  }
}

export function clearData(): void {
  localStorage.removeItem(STORAGE_KEY);
}
