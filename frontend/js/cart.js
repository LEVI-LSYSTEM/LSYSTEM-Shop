// ============================================
// cart.js — Корзина LSYSTEM
// Двойной режим:
//   - гость: localStorage (lsystem_cart)
//   - залогиненный: сервер (/api/cart.php)
// ============================================

import { getProductById } from './data.js';
import { apiFetch } from './ui.js';
import * as Auth from './auth.js';

const STORAGE_KEY = 'lsystem_cart';
const EVENT_NAME  = 'lsystem:cart-changed';

// ============================================
// LOCALSTORAGE (ГОСТЬ)
// ============================================

function readLocal() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    return arr.filter((it) => it && it.id != null && it.qty > 0);
  } catch (e) {
    return [];
  }
}

function writeLocal(items) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch (e) {}
  emitChange();
}

// ============================================
// ВНУТРЕННЕЕ СОСТОЯНИЕ
// ============================================

let _serverCache = [];   // [{id, qty}] — последнее с сервера
let _serverSubtotal = 0;

function emitChange() {
  window.dispatchEvent(new CustomEvent(EVENT_NAME));
}

// ============================================
// ПУБЛИЧНОЕ API (асинхронное)
// ============================================

/**
 * Корзина с товарами.
 * @returns {Promise<Array<{ id, qty, product, sum }>>}
 */
export async function getCart() {
  if (Auth.isLoggedIn()) {
    await syncServer();
    return _serverCache
      .map((it) => {
        const product = getProductById(it.id);
        if (!product) return null;
        return {
          id: it.id,
          qty: it.qty,
          product,
          sum: (product.price ?? 0) * it.qty,
        };
      })
      .filter(Boolean);
  }

  // гость
  return readLocal()
    .map((it) => {
      const product = getProductById(it.id);
      if (!product) return null;
      return {
        id: it.id,
        qty: it.qty,
        product,
        sum: (product.price ?? 0) * it.qty,
      };
    })
    .filter(Boolean);
}

/**
 * Синхронизирует серверный кеш.
 */
async function syncServer() {
  try {
    const data = await apiFetch('/api/cart.php?action=list');
    _serverCache = data.items || [];
    _serverSubtotal = data.subtotal || 0;
  } catch (e) {
    console.warn('[cart.js] syncServer:', e.message);
    _serverCache = [];
    _serverSubtotal = 0;
  }
}

/**
 * Кол-во единиц. Синхронно из кеша — используйте после refresh().
 */
export function getCartCount() {
  if (Auth.isLoggedIn()) {
    return _serverCache.reduce((s, it) => s + (it.qty || 0), 0);
  }
  return readLocal().reduce((s, it) => s + (it.qty || 0), 0);
}

/**
 * Сумма. Для залогиненного — с сервера (subtotal), для гостя — считаем сами.
 */
export function getCartSubtotal() {
  if (Auth.isLoggedIn()) return _serverSubtotal;
  return getCartSync().reduce((s, it) => s + (it.product.price ?? 0) * it.qty, 0);
}

export function getCartTotal() {
  return getCartSubtotal();
}

export function getCartOldTotal() {
  return getCartSync().reduce((s, it) => {
    const old = it.product.oldPrice ?? it.product.price ?? 0;
    return s + old * it.qty;
  }, 0);
}

/**
 * Синхронная версия (только для гостя или кеша).
 */
export function getCartSync() {
  if (Auth.isLoggedIn()) {
    return _serverCache
      .map((it) => {
        const product = getProductById(it.id);
        if (!product) return null;
        return {
          id: it.id,
          qty: it.qty,
          product,
          sum: (product.price ?? 0) * it.qty,
        };
      })
      .filter(Boolean);
  }
  return readLocal()
    .map((it) => {
      const product = getProductById(it.id);
      if (!product) return null;
      return {
        id: it.id,
        qty: it.qty,
        product,
        sum: (product.price ?? 0) * it.qty,
      };
    })
    .filter(Boolean);
}

/**
 * Добавить товар. Асинхронная.
 */
export async function addToCart(id, qty = 1) {
  id = String(id);

  if (Auth.isLoggedIn()) {
    try {
      const data = await apiFetch('/api/cart.php?action=add', {
        method: 'POST',
        body: { id, qty },
      });
      _serverCache = data.items || [];
      _serverSubtotal = data.subtotal || 0;
      emitChange();
      return true;
    } catch (e) {
      console.warn('[cart.js] addToCart server:', e.message);
      return false;
    }
  }

  // гость
  const items = readLocal();
  const found = items.find((it) => String(it.id) === id);
  if (found) found.qty += qty;
  else items.push({ id, qty });
  writeLocal(items);
  return true;
}

/**
 * Установить точное количество. Асинхронная.
 */
export async function setQty(id, qty) {
  id = String(id);

  if (Auth.isLoggedIn()) {
    try {
      const data = await apiFetch('/api/cart.php?action=setQty', {
        method: 'POST',
        body: { id, qty },
      });
      _serverCache = data.items || [];
      _serverSubtotal = data.subtotal || 0;
      emitChange();
    } catch (e) {
      console.warn('[cart.js] setQty:', e.message);
    }
    return;
  }

  const items = readLocal();
  const found = items.find((it) => String(it.id) === id);
  if (!found) return;
  if (qty <= 0) {
    const filtered = items.filter((it) => String(it.id) !== id);
    writeLocal(filtered);
    return;
  }
  found.qty = qty;
  writeLocal(items);
}

export async function increment(id) {
  id = String(id);
  if (Auth.isLoggedIn()) {
    const cur = _serverCache.find((it) => String(it.id) === id);
    const next = (cur?.qty || 0) + 1;
    return setQty(id, next);
  }
  const items = readLocal();
  const found = items.find((it) => String(it.id) === id);
  if (found) {
    found.qty += 1;
    writeLocal(items);
  }
}

export async function decrement(id) {
  id = String(id);
  if (Auth.isLoggedIn()) {
    const cur = _serverCache.find((it) => String(it.id) === id);
    const next = (cur?.qty || 0) - 1;
    return setQty(id, next); // setQty обработает qty<=0 как remove
  }
  const items = readLocal();
  const found = items.find((it) => String(it.id) === id);
  if (!found) return;
  found.qty -= 1;
  if (found.qty <= 0) {
    writeLocal(items.filter((it) => String(it.id) !== id));
    return;
  }
  writeLocal(items);
}

export async function removeFromCart(id) {
  id = String(id);

  if (Auth.isLoggedIn()) {
    try {
      const data = await apiFetch('/api/cart.php?action=remove', {
        method: 'POST',
        body: { id },
      });
      _serverCache = data.items || [];
      _serverSubtotal = data.subtotal || 0;
      emitChange();
    } catch (e) {
      console.warn('[cart.js] removeFromCart:', e.message);
    }
    return;
  }

  writeLocal(readLocal().filter((it) => String(it.id) !== id));
}

export async function clearCart() {
  if (Auth.isLoggedIn()) {
    try {
      const data = await apiFetch('/api/cart.php?action=clear', { method: 'POST' });
      _serverCache = data.items || [];
      _serverSubtotal = 0;
      emitChange();
    } catch (e) {
      console.warn('[cart.js] clearCart:', e.message);
    }
    return;
  }
  writeLocal([]);
}

export function isInCart(id) {
  id = String(id);
  if (Auth.isLoggedIn()) {
    return _serverCache.some((it) => String(it.id) === id);
  }
  return readLocal().some((it) => String(it.id) === id);
}

export function onCartChange(cb) {
  const handler = () => cb(getCartSync());
  window.addEventListener(EVENT_NAME, handler);
  cb(getCartSync());
  return () => window.removeEventListener(EVENT_NAME, handler);
}

/**
 * Для отправки заказа — состав без данных товара.
 */
export function getCartItems() {
  if (Auth.isLoggedIn()) {
    return _serverCache.map((it) => ({ id: String(it.id), qty: Number(it.qty) }));
  }
  return readLocal().map((it) => ({ id: String(it.id), qty: Number(it.qty) }));
}

/**
 * Синхронизация после входа/выхода.
 */
export async function refreshAfterAuthChange() {
  if (Auth.isLoggedIn()) {
    await syncServer();
  }
  emitChange();
}