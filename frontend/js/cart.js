// ============================================
// cart.js — Корзина LSYSTEM (единый store)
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
import { clamp, apiFetch } from './ui.js';
import * as Auth from './auth.js';
import { localBackend, serverBackend } from './cart-backend.js';

// ============================================
// 1. STORE
// ============================================

const QTY_MIN = 1;
const QTY_MAX = 99;
const EVENT_NAME = 'lsystem:cart-changed';

const store = {
  items: [],       // [{id, qty}]
  mode: 'init',    // 'init' | 'guest' | 'user' | 'merging'
  synced: false,
  error: null,
};

let _readyPromise = null;
let _authListenerBound = false;

function emit() {
  window.dispatchEvent(new CustomEvent(EVENT_NAME));
}

function setItems(items) {
  store.items = items.map((it) => ({
    id: String(it.id),
    qty: clamp(it.qty, QTY_MIN, QTY_MAX),
  }));
  store.synced = true;
  store.error = null;
  emit();
}

// ============================================
// 2. ЖИЗНЕННЫЙ ЦИКЛ
// ============================================

/**
 * Инициализация store. Возвращает промис.
 */
export function ready() {
  if (_readyPromise) return _readyPromise;

  _readyPromise = (async () => {
    try { await Auth.ready(); } catch (e) {}

    if (Auth.isLoggedIn()) {
      store.mode = 'merging';
      emit();

      await mergeGuestToServer();

      store.mode = 'user';

      try {
        const items = await serverBackend.read();
        setItems(items);
      } catch (e) {
        console.warn('[cart.ready] server read failed:', e?.code || e?.message);
        store.synced = false;
        store.error = 'read_failed';
        store.items = [];
        emit();
      }
    } else {
      store.mode = 'guest';
      const items = await localBackend.read();
      setItems(items);
    }

    bindAuthListener();
    bindStorageListener();

    return store;
  })();

  return _readyPromise;
}

/**
 * Слияние гостевой корзины в серверную.
 * ВСЕГДА чистит localStorage в finally.
 */
async function mergeGuestToServer() {
  let guestItems = [];
  try {
    guestItems = await localBackend.read();
  } catch (e) {}

  let guestFavs = [];
  try {
    const raw = localStorage.getItem('lsystem_favorites');
    if (raw) guestFavs = JSON.parse(raw);
    if (!Array.isArray(guestFavs)) guestFavs = [];
  } catch (e) {}

  if (!guestItems.length && !guestFavs.length) {
    // Нечего сливать — просто чистим на всякий случай
    await localBackend.clear();
    localStorage.removeItem('lsystem_favorites');
    return true;
  }

  let ok = false;
  try {
    await apiFetch('/api/auth.php?action=merge-guest', {
      method: 'POST',
      body: { cart: guestItems, favorites: guestFavs },
    });
    ok = true;
  } catch (e) {
    console.warn('[cart.mergeGuestToServer] failed:', e?.code || e?.message);
  } finally {
    // Всегда чистим localStorage — иначе бейдж покажет фантомы
    await localBackend.clear();
    localStorage.removeItem('lsystem_favorites');
  }

  return ok;
}

// ============================================
// 3. МУТАЦИИ
// ============================================

export async function addToCart(id, qty = 1) {
  id = String(id);
  const addQty = clamp(qty, QTY_MIN, QTY_MAX);

  if (store.mode === 'user') {
    try {
      const items = await serverBackend.add(id, addQty);
      setItems(items);
      return true;
    } catch (e) {
      console.warn('[cart.addToCart] server failed:', e?.code || e?.message);
      return false;
    }
  }

  const items = await localBackend.add(id, addQty);
  setItems(items);
  if (store.mode === 'init') store.mode = 'guest';
  return true;
}

export async function setQty(id, qty) {
  id = String(id);
  const n = clamp(qty, 0, QTY_MAX);

  if (store.mode === 'user') {
    try {
      const items = await serverBackend.setQty(id, n);
      setItems(items);
      return true;
    } catch (e) {
      console.warn('[cart.setQty] server failed:', e?.code || e?.message);
      return false;
    }
  }

  const items = await localBackend.setQty(id, n);
  setItems(items);
  if (store.mode === 'init') store.mode = 'guest';
  return true;
}

export async function removeFromCart(id) {
  id = String(id);

  if (store.mode === 'user') {
    try {
      const items = await serverBackend.remove(id);
      setItems(items);
      return true;
    } catch (e) {
      console.warn('[cart.removeFromCart] server failed:', e?.code || e?.message);
      return false;
    }
  }

  const items = await localBackend.remove(id);
  setItems(items);
  return true;
}

export async function clearCart() {
  if (store.mode === 'user') {
    try {
      const items = await serverBackend.clear();
      setItems(items);
      return true;
    } catch (e) {
      console.warn('[cart.clearCart] server failed:', e?.code || e?.message);
      return false;
    }
  }

  await localBackend.clearItems();
  setItems([]);
  return true;
}

export async function increment(id) {
  id = String(id);
  const cur = store.items.find((it) => it.id === id);
  const next = clamp((Number(cur?.qty) || 0) + 1, QTY_MIN, QTY_MAX);
  return setQty(id, next);
}

export async function decrement(id) {
  id = String(id);
  const cur = store.items.find((it) => it.id === id);
  const next = (Number(cur?.qty) || 0) - 1;
  return setQty(id, next);
}

// ============================================
// 4. ЧТЕНИЕ
// ============================================

export async function getCart() {
  await ready();
  return buildRows(store.items);
}

export function getCartSync() {
  return buildRows(store.items);
}

export function getCartCount() {
  return store.items.reduce((s, it) => s + (Number(it.qty) || 0), 0);
}

export function getCartSubtotal() {
  return buildRows(store.items).reduce((s, it) => s + it.sum, 0);
}

export function getCartTotal() {
  return getCartSubtotal();
}

export function getCartOldTotal() {
  return buildRows(store.items).reduce((s, it) => {
    const old = it.product.oldPrice ?? it.product.price ?? 0;
    return s + old * it.qty;
  }, 0);
}

export function getCartItems() {
  return store.items.map((it) => ({
    id: String(it.id),
    qty: clamp(it.qty, QTY_MIN, QTY_MAX),
  }));
}

export function isInCart(id) {
  id = String(id);
  return store.items.some((it) => it.id === id);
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

export function onCartChange(cb) {
  const handler = () => cb(getCartSync());
  window.addEventListener(EVENT_NAME, handler);
  cb(getCartSync());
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
      store.mode = 'merging';
      emit();

      await mergeGuestToServer();
      store.mode = 'user';

      try {
        const items = await serverBackend.read();
        setItems(items);
      } catch (e) {
        console.warn('[cart.authChange] server read failed:', e?.code || e?.message);
        store.synced = false;
        store.items = [];
        emit();
      }
    } else {
      store.mode = 'guest';
      const items = await localBackend.read();
      setItems(items);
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
      localBackend.read().then((items) => setItems(items));
    }
  });
}

// ============================================
// 8. ХЕЛПЕРЫ
// ============================================

function buildRows(raw) {
  return raw
    .map((it) => {
      const product = getProductById(it.id);
      if (!product) return null;
      const qty = clamp(it.qty, QTY_MIN, QTY_MAX);
      return {
        id: String(it.id),
        qty,
        product,
        sum: (Number(product.price) || 0) * qty,
      };
    })
    .filter(Boolean);
}