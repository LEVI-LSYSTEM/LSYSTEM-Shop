// ============================================
// theme.js — Переключение темы LSYSTEM
// Тёмная (по умолчанию) / Светлая (беж из index.css)
// ============================================

const STORAGE_KEY = 'lsystem_theme';
const THEMES = ['dark', 'light'];
const DEFAULT_THEME = 'dark';

/**
 * Применить тему к документу.
 * @param {'dark'|'light'} theme
 */
function apply(theme) {
  if (!THEMES.includes(theme)) theme = DEFAULT_THEME;
  document.documentElement.dataset.theme = theme;
}

/**
 * Текущая тема.
 * @returns {'dark'|'light'}
 */
export function getTheme() {
  return document.documentElement.dataset.theme || DEFAULT_THEME;
}

/**
 * Установить тему и сохранить.
 * @param {'dark'|'light'} theme
 */
export function setTheme(theme) {
  apply(theme);
  try { localStorage.setItem(STORAGE_KEY, theme); } catch (e) {}
}

/**
 * Переключить тему.
 * @returns {'dark'|'light'} новая тема
 */
export function toggleTheme() {
  const next = getTheme() === 'dark' ? 'light' : 'dark';
  setTheme(next);
  return next;
}

/**
 * Инициализировать тему до отрисовки (чтобы не мигало).
 * Вызывается автоматически при импорте.
 */
export function initTheme() {
  let saved = null;
  try { saved = localStorage.getItem(STORAGE_KEY); } catch (e) {}
  apply(saved || DEFAULT_THEME);
}

/**
 * Навесить переключение на элемент (например, текст LSYSTEM в шапке).
 * @param {string|HTMLElement} target — селектор или элемент
 */
export function bindThemeToggle(target) {
  const el = typeof target === 'string' ? document.querySelector(target) : target;
  if (!el) return;

  el.style.cursor = 'pointer';
  el.addEventListener('click', (e) => {
    e.preventDefault();
    toggleTheme();
  });
}

// Автоинициализация — сразу при импорте, до DOMContentLoaded
initTheme();