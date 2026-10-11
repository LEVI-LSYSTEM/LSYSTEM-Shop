// ============================================
// theme.js — Переключение темы LSYSTEM
// ============================================
//
// ОГЛАВЛЕНИЕ
//   1. КОНСТАНТЫ
//   2. ВНУТРЕННИЕ ФУНКЦИИ
//   3. ПУБЛИЧНОЕ API
// ============================================

// ============================================
// 1. КОНСТАНТЫ
// ============================================

const STORAGE_KEY = 'lsystem_theme';
const THEMES = ['dark', 'light'];
const DEFAULT_THEME = 'dark';

// ============================================
// 2. ВНУТРЕННИЕ ФУНКЦИИ
// ============================================

function apply(theme) {
  if (!THEMES.includes(theme)) theme = DEFAULT_THEME;
  document.documentElement.dataset.theme = theme;
}

function readStored() {
  try { return localStorage.getItem(STORAGE_KEY); } catch (e) { return null; }
}

// ============================================
// 3. ПУБЛИЧНОЕ API
// ============================================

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
  try { localStorage.setItem(STORAGE_KEY, theme); } catch (e) {
    console.warn('[theme.setTheme] cannot persist:', e?.message);
  }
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
 * Инициализировать тему из localStorage.
 * ВАЖНО: вызывается явно из components.js ПЕРВЫМ шагом.
 * Inline-скрипт в <head> уже поставил data-theme — здесь синхронизируемся.
 */
export function initTheme() {
  const stored = readStored();
  apply(stored || DEFAULT_THEME);
}