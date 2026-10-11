// ============================================
// favorites.js — Избранное LSYSTEM
// Двойной режим: гость (localStorage) / залогиненный (сервер)
// ============================================

import { getProductById } from './data.js';
import { apiFetch } from './ui.js';
import * as Auth from './auth.js';

const STORAGE_KEY = 'lsystem_favorites';
const EVENT_NAME  = 'lsystem:favorites-changed';

let _serverIds = [];

// ============================================
// LOCALSTORAGE
// ============================================

function readLocal() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : [];
  } catch (e) {
    return [];
  }
}

function writeLocal(ids) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
  } catch (e) {}
  emitChange();
}

function emitChange() {
  window.dispatchEvent(new CustomEvent(EVENT_NAME));
}

// ============================================
// ПУБЛИЧНОЕ API
// ============================================

export function getFavoriteIds() {
  if (Auth.isLoggedIn()) return _serverIds.slice();
  return readLocal();
}

export function getFavorites() {
  return getFavoriteIds()
    .map((id) => getProductById(id))
    .filter(Boolean);
}

export function getFavoritesCount() {
  return getFavoriteIds().length;
}

export function isFavorite(id) {
  id = String(id);
  return getFavoriteIds().some((x) => String(x) === id);
}

/**
 * Синхронизация серверного кеша.
 */
export async function sync() {
  if (!Auth.isLoggedIn()) return;
  try {
    const data = await apiFetch('/api/favorites.php?action=list');
    _serverIds = data.ids || [];
  } catch (e) {
    console.warn('[favorites.js] sync:', e.message);
  }
  emitChange();
}

/**
 * Добавить. Асинхронная.
 */
export async function addFavorite(id) {
  id = String(id);

  if (Auth.isLoggedIn()) {
    try {
      const data = await apiFetch('/api/favorites.php?action=add', {
        method: 'POST',
        body: { id },
      });
      _serverIds = data.ids || [];
      emitChange();
    } catch (e) {
      console.warn('[favorites.js] addFavorite:', e.message);
    }
    return;
  }

  const ids = readLocal();
  if (ids.some((x) => String(x) === id)) return;
  ids.push(id);
  writeLocal(ids);
}

/**
 * Удалить. Асинхронная.
 */
export async function removeFavorite(id) {
  id = String(id);

  if (Auth.isLoggedIn()) {
    try {
      const data = await apiFetch('/api/favorites.php?action=remove', {
        method: 'POST',
        body: { id },
      });
      _serverIds = data.ids || [];
      emitChange();
    } catch (e) {
      console.warn('[favorites.js] removeFavorite:', e.message);
    }
    return;
  }

  writeLocal(readLocal().filter((x) => String(x) !== id));
}

/**
 * Переключить. Асинхронная.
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
      _serverIds = data.ids || [];
      emitChange();
      return !!data.isFavorite;
    } catch (e) {
      console.warn('[favorites.js] toggleFavorite:', e.message);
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

export async function clearFavorites() {
  if (!Auth.isLoggedIn()) {
    writeLocal([]);
    return;
  }
  // у сервера нет action=clear, удаляем по одному
  const ids = _serverIds.slice();
  for (const id of ids) {
    await removeFavorite(id);
  }
}

export function onFavoritesChange(cb) {
  const handler = () => cb(getFavoriteIds());
  window.addEventListener(EVENT_NAME, handler);
  cb(getFavoriteIds());
  return () => window.removeEventListener(EVENT_NAME, handler);
}

/**
 * Синхронизация после входа/выхода.
 */
export async function refreshAfterAuthChange() {
  if (Auth.isLoggedIn()) {
    await sync();
  } else {
    _serverIds = [];
    emitChange();
  }
}