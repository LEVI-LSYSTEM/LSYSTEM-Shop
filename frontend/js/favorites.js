// ============================================
// favorites.js — Избранное LSYSTEM
// Двойной режим: гость (localStorage) / залогиненный (сервер)
// ============================================
//
// ОГЛАВЛЕНИЕ
//   1. КОНСТАНТЫ И СОСТОЯНИЕ
//   2. LOCALSTORAGE
//   3. ПУБЛИЧНОЕ API — ЧТЕНИЕ
//   4. ПУБЛИЧНОЕ API — МУТАЦИИ
//   5. ПОДПИСКА
//   6. СИНХРОНИЗАЦИЯ ПОСЛЕ AUTH
// ============================================

import { getProductById } from './data.js';
import { apiFetch } from './ui.js';
import * as Auth from './auth.js';

// ============================================
// 1. КОНСТАНТЫ И СОСТОЯНИЕ
// ============================================

const STORAGE_KEY = 'lsystem_favorites';
const EVENT_NAME  = 'lsystem:favorites-changed';

let _serverIds = [];
let _serverSynced = false;

// ============================================
// 2. LOCALSTORAGE
// ============================================

function readLocal() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr.map(String) : [];
  } catch (e) {
    console.warn('[favorites.readLocal] parse failed:', e?.message);
    return [];
  }
}

function writeLocal(ids) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(ids.map(String)));
  } catch (e) {
    console.warn('[favorites.writeLocal] failed:', e?.message);
  }
  emitChange();
}

function emitChange() {
  window.dispatchEvent(new CustomEvent(EVENT_NAME));
}

function isServerMode() {
  return Auth.isLoggedIn() && _serverSynced;
}

// ============================================
// 3. ПУБЛИЧНОЕ API — ЧТЕНИЕ
// ============================================

/**
 * ID избранных товаров.
 * @returns {string[]}
 */
export function getFavoriteIds() {
  if (isServerMode()) return _serverIds.slice();
  return readLocal();
}

/**
 * Полные карточки избранных товаров.
 * @returns {object[]}
 */
export function getFavorites() {
  return getFavoriteIds()
    .map((id) => getProductById(id))
    .filter(Boolean);
}

export function getFavoritesCount() {
  return getFavoriteIds().length;
}

/**
 * @param {string|number} id
 * @returns {boolean}
 */
export function isFavorite(id) {
  const sid = String(id);
  return getFavoriteIds().some((x) => String(x) === sid);
}

// ============================================
// 4. ПУБЛИЧНОЕ API — МУТАЦИИ
// ============================================

/**
 * Синхронизировать серверный кеш.
 * @returns {Promise<void>}
 */
export async function sync() {
  if (!Auth.isLoggedIn()) return;
  try {
    const data = await apiFetch('/api/favorites.php?action=list');
    _serverIds = Array.isArray(data.ids) ? data.ids.map(String) : [];
    _serverSynced = true;
  } catch (e) {
    console.warn('[favorites.sync] failed:', e?.code || e?.message);
    _serverIds = [];
    _serverSynced = false;
  }
  emitChange();
}

/**
 * @param {string|number} id
 * @returns {Promise<boolean>}
 */
export async function addFavorite(id) {
  id = String(id);

  if (Auth.isLoggedIn()) {
    try {
      const data = await apiFetch('/api/favorites.php?action=add', {
        method: 'POST',
        body: { id },
      });
      _serverIds = Array.isArray(data.ids) ? data.ids.map(String) : [];
      _serverSynced = true;
      emitChange();
      return true;
    } catch (e) {
      console.warn('[favorites.addFavorite] failed:', e?.code || e?.message);
      return false;
    }
  }

  const ids = readLocal();
  if (ids.some((x) => String(x) === id)) return true;
  ids.push(id);
  writeLocal(ids);
  return true;
}

/**
 * @param {string|number} id
 * @returns {Promise<boolean>}
 */
export async function removeFavorite(id) {
  id = String(id);

  if (Auth.isLoggedIn()) {
    try {
      const data = await apiFetch('/api/favorites.php?action=remove', {
        method: 'POST',
        body: { id },
      });
      _serverIds = Array.isArray(data.ids) ? data.ids.map(String) : [];
      _serverSynced = true;
      emitChange();
      return true;
    } catch (e) {
      console.warn('[favorites.removeFavorite] failed:', e?.code || e?.message);
      return false;
    }
  }

  writeLocal(readLocal().filter((x) => String(x) !== id));
  return true;
}

/**
 * Переключить. Асинхронная.
 * @param {string|number} id
 * @returns {Promise<boolean>} новое состояние (true = в избранном)
 */
export async function toggleFavorite(id) {
  id = String(id);

  if (Auth.isLoggedIn()) {
    try {
      const data = await apiFetch('/api/favorites.php?action=toggle', {
        method: 'POST',
        body: { id },
      });
      _serverIds = Array.isArray(data.ids) ? data.ids.map(String) : [];
      _serverSynced = true;
      emitChange();
      return !!data.isFavorite;
    } catch (e) {
      console.warn('[favorites.toggleFavorite] failed:', e?.code || e?.message);
      return isFavorite(id);
    }
  }

  if (isFavorite(id)) {
    await removeFavorite(id);
    return false;
  }
  await addFavorite(id);
  return true;
}

/**
 * Очистить избранное. Для серверного режима — batch (action=clear).
 * @returns {Promise<boolean>}
 */
export async function clearFavorites() {
  if (!Auth.isLoggedIn()) {
    writeLocal([]);
    return true;
  }

  try {
    const data = await apiFetch('/api/favorites.php?action=clear', { method: 'POST' });
    _serverIds = Array.isArray(data.ids) ? data.ids.map(String) : [];
    _serverSynced = true;
    emitChange();
    return true;
  } catch (e) {
    // Fallback: удаляем по одному, если бэкенд не поддерживает action=clear
    console.warn('[favorites.clearFavorites] batch failed, fallback to loop:', e?.code || e?.message);
    const ids = _serverIds.slice();
    for (const id of ids) {
      await removeFavorite(id);
    }
    return true;
  }
}

// ============================================
// 5. ПОДПИСКА
// ============================================

/**
 * @param {(ids: string[]) => void} cb
 * @returns {() => void} unsubscribe
 */
export function onFavoritesChange(cb) {
  const handler = () => cb(getFavoriteIds());
  window.addEventListener(EVENT_NAME, handler);
  cb(getFavoriteIds());
  return () => window.removeEventListener(EVENT_NAME, handler);
}

// ============================================
// 6. СИНХРОНИЗАЦИЯ ПОСЛЕ AUTH
// ============================================

/**
 * Синхронизировать состояние после входа/выхода.
 * @returns {Promise<void>}
 */
export async function refreshAfterAuthChange() {
  if (Auth.isLoggedIn()) {
    await sync();
  } else {
    _serverIds = [];
    _serverSynced = false;
    emitChange();
  }
}