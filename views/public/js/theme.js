import { $$ } from './util.js';
const KEY = 'taceni-theme';
export function initTheme() {
  $$('[data-theme-toggle]').forEach((b) => b.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem(KEY, next); } catch (_) { /* storage unavailable */ }
  }));
}
