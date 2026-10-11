// ============================================
// favorites.js — Избранное LSYSTEM (единый store)
// ============================================
//
// ОГЛАВЛЕНИЕ
//   1. STORE
//   2. ЖИЗНЕННЫЙ ЦИКЛ
//   3. МУТАЦИИ
//   4. ЧТЕНИЕ
//   5. ПОДПИСКА
//   6. AUTH-ПЕРЕКЛЮЧЕНИЕ
//   7. CROSS-TAB
//   8. ХЕЛПЕРЫ
// ============================================

import { getProductById } from './data.js';
import * as Auth from './auth.js';
import { localBackend, serverBackend } from './favorites-backend.js';

// ============================================
// 1. STORE
// ============================================

const EVENT_NAME = 'lsystem:favorites-changed';

const store = {
  ids: [],          // string[]
  mode: 'init',     // 'init' | 'guest' | 'user' | 'merging'
  synced: false,
  error: null,
};

let _readyPromise = null;
let _authListenerBound = false;

function emit() {
  window.dispatchEvent(new CustomEvent(EVENT_NAME));
}

function setIds(ids) {
  store.ids = ids.map(String);
  store.synced = true;
  store.error = null;
  emit();
}

// ============================================
// 2. ЖИЗНЕННЫЙ ЦИКЛ
// ============================================

export function ready() {
  if (_readyPromise) return _readyPromise;

  _readyPromise = (async () => {
    try { await Auth.ready(); } catch (e) {}

    if (Auth.isLoggedIn()) {
      store.mode = 'merging';
      emit();

      // Favorites merge делает cart.js::mergeGuestToServer (единая точка).
      // Здесь просто ждём готовности cart и переключаемся.
      try {
        const Cart = await import('./cart.js');
        await Cart.ready();
      } catch (e) {}

      store.mode = 'user';

      try {
        const ids = await serverBackend.read();
        setIds(ids);
      } catch (e) {
        console.warn('[favorites.ready] server read failed:', e?.code || e?.message);
        store.synced = false;
        store.error = 'read_failed';
        store.ids = [];
        emit();
      }
    } else {
      store.mode = 'guest';
      const ids = await localBackend.read();
      setIds(ids);
    }

    bindAuthListener();
    bindStorageListener();

    return store;
  })();

  return _readyPromise;
}

// ============================================
// 3. МУТАЦИИ
// ============================================

export async function addFavorite(id) {
  id = String(id);

  if (store.mode === 'user') {
    try {
      const ids = await serverBackend.add(id);
      setIds(ids);
      return true;
    } catch (e) {
      console.warn('[favorites.addFavorite] server failed:', e?.code || e?.message);
      return false;
    }
  }

  const ids = await localBackend.add(id);
  setIds(ids);
  if (store.mode === 'init') store.mode = 'guest';
  return true;
}

export async function removeFavorite(id) {
  id = String(id);

  if (store.mode === 'user') {
    try {
      const ids = await serverBackend.remove(id);
      setIds(ids);
      return true;
    } catch (e) {
      console.warn('[favorites.removeFavorite] server failed:', e?.code || e?.message);
      return false;
    }
  }

  const ids = await localBackend.remove(id);
  setIds(ids);
  return true;
}

export async function toggleFavorite(id) {
  id = String(id);

  if (store.mode === 'user') {
    try {
      const res = await serverBackend.toggle(id);
      setIds(res.ids);
      return res.isFavorite;
    } catch (e) {
      console.warn('[favorites.toggleFavorite] server failed:', e?.code || e?.message);
      return isFavorite(id);
    }
  }

  const res = await localBackend.toggle(id);
  setIds(res.ids);
  if (store.mode === 'init') store.mode = 'guest';
  return res.isFavorite;
}

export async function clearFavorites() {
  if (store.mode === 'user') {
    try {
      const ids = await serverBackend.clear();
      setIds(ids);
      return true;
    } catch (e) {
      console.warn('[favorites.clearFavorites] server failed:', e?.code || e?.message);
      return false;
    }
  }

  await localBackend.clearItems();
  setIds([]);
  return true;
}

// ============================================
// 4. ЧТЕНИЕ
// ============================================

export function getFavoriteIds() {
  return store.ids.slice();
}

export function getFavorites() {
  return store.ids
    .map((id) => getProductById(id))
    .filter(Boolean);
}

export function getFavoritesCount() {
  return store.ids.length;
}

export function isFavorite(id) {
  const sid = String(id);
  return store.ids.some((x) => String(x) === sid);
}

export function getMode() {
  return store.mode;
}

export function isSynced() {
  return store.synced;
}

// ============================================
// 5. ПОДПИСКА
// ============================================

export function onFavoritesChange(cb) {
  const handler = () => cb(getFavoriteIds());
  window.addEventListener(EVENT_NAME, handler);
  cb(getFavoriteIds());
  return () => window.removeEventListener(EVENT_NAME, handler);
}

// ============================================
// 6. AUTH-ПЕРЕКЛЮЧЕНИЕ
// ============================================

function bindAuthListener() {
  if (_authListenerBound) return;
  _authListenerBound = true;

  Auth.onAuthChange(async () => {
    if (Auth.isLoggedIn()) {
      // Сначала ждём, чтобы cart завершил merge (localStorage чистится)
      try {
        const Cart = await import('./cart.js');
        await Cart.ready();
      } catch (e) {}

      store.mode = 'user';

      try {
        const ids = await serverBackend.read();
        setIds(ids);
      } catch (e) {
        console.warn('[favorites.authChange] server read failed:', e?.code || e?.message);
        store.synced = false;
        store.ids = [];
        emit();
      }
    } else {
      store.mode = 'guest';
      const ids = await localBackend.read();
      setIds(ids);
    }
  });
}

/**
 * Публичный no-op для обратной совместимости.
 * Реальная пересинхронизация — через Auth.onAuthChange.
 */
export async function refreshAfterAuthChange() {
  return Promise.resolve();
}

// ============================================
// 7. CROSS-TAB
// ============================================

function bindStorageListener() {
  window.addEventListener('storage', (e) => {
    if (e.key === localBackend.key && store.mode !== 'user') {
      localBackend.read().then((ids) => setIds(ids));
    }
  });
}

// ============================================
// 8. УСТАРЕВШЕЕ / СОВМЕСТИМОСТЬ
// ============================================

/** @deprecated Используйте ready() */
export async function sync() {
  return ready();
}