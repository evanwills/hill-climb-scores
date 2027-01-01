export type ThemePreference = 'system' | 'light' | 'dark';

const STORAGE_KEY = 'hcr-theme';

export function getThemePreference(): ThemePreference {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'light' || saved === 'dark' || saved === 'system') {
      return saved;
    }
  } catch {
    // Ignore storage access failures in private contexts
  }
  return 'system';
}

export function applyThemePreference(pref: ThemePreference): void {
  const root = document.documentElement;
  if (pref === 'system') {
    delete root.dataset.theme;
  } else {
    root.dataset.theme = pref;
  }
  try {
    localStorage.setItem(STORAGE_KEY, pref);
  } catch {
    // Ignore storage write errors
  }
}
