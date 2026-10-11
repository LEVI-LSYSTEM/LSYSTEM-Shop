// ============================================
// cart.js — Корзина LSYSTEM
// Двойной режим: гость (localStorage) / залогиненный (сервер)
// ============================================
//
// ОГЛАВЛЕНИЕ
//   1. КОНСТАНТЫ И СОСТОЯНИЕ
//   2. LOCALSTORAGE
//   3. ВНУТРЕННИЕ УТИЛИТЫ
//   4. ПУБЛИЧНОЕ API — ЧТЕНИЕ
//   5. ПУБЛИЧНОЕ API — МУТАЦИИ
//   6. ПОДПИСКА
//   7. СИНХРОНИЗАЦИЯ ПОСЛЕ AUTH
// ============================================

import { getProductById } from './data.js';
import { apiFetch, clamp } from './ui.js';
import * as Auth from './auth.js';

// ============================================
// 1. КОНСТАНТЫ И СОСТОЯНИЕ
// ============================================

const STORAGE_KEY = 'lsystem_cart';
const EVENT_NAME  = 'lsystem:cart-changed';
const QTY_MIN = 1;
const QTY_MAX = 99;

let _serverCache = [];      // [{id, qty}]
let _serverSubtotal = 0;
let _serverSynced = false;  // true после первого syncServer()

// ============================================
// 2. LOCALSTORAGE
// ============================================

function readLocal() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    return arr
      .filter((it) => it && it.id != null && Number(it.qty) > 0)
      .map((it) => ({ id: String(it.id), qty: clamp(it.qty, QTY_MIN, QTY_MAX) }));
  } catch (e) {
    console.warn('[cart.readLocal] parse failed:', e?.message);
    return [];
  }
}

function writeLocal(items) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch (e) {
    console.warn('[cart.writeLocal] failed:', e?.message);
  }
  emitChange();
}

// ============================================
// 3. ВНУТРЕННИЕ УТИЛИТЫ
// ============================================

function emitChange() {
  window.dispatchEvent(new CustomEvent(EVENT_NAME));
}

/**
 * Построить "богатые" строки корзины из [{id, qty}].
 * @param {Array<{id:string, qty:number}>} raw
 * @returns {Array<{id,qty,product,sum}>}
 */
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

function subtotalOf(rows) {
  return rows.reduce((s, it) => s + it.sum, 0);
}

function oldTotalOf(rows) {
  return rows.reduce((s, it) => {
    const old = it.product.oldPrice ?? it.product.price ?? 0;
    return s + old * it.qty;
  }, 0);
}

function isServerMode() {
  return Auth.isLoggedIn() && _serverSynced;
}

// ============================================
// 4. ПУБЛИЧНОЕ API — ЧТЕНИЕ
// ============================================

/**
 * Корзина с товарами.
 * @returns {Promise<Array<{id,qty,product,sum}>>}
 */
export async function getCart() {
  if (Auth.isLoggedIn()) {
    await syncServer();
    return buildRows(_serverCache);
  }
  return buildRows(readLocal());
}

/**
 * Синхронная версия — использует последний кеш.
 * @returns {Array<{id,qty,product,sum}>}
 */
export function getCartSync() {
  if (isServerMode()) return buildRows(_serverCache);
  return buildRows(readLocal());
}

/**
 * Кол-во единиц. До первой синхронизации залогиненного — считаем по localStorage.
 * @returns {number}
 */
export function getCartCount() {
  if (isServerMode()) {
    return _serverCache.reduce((s, it) => s + (Number(it.qty) || 0), 0);
  }
  return readLocal().reduce((s, it) => s + (Number(it.qty) || 0), 0);
}

/**
 * Подытог.
 * @returns {number}
 */
export function getCartSubtotal() {
  if (isServerMode()) return _serverSubtotal;
  return subtotalOf(buildRows(readLocal()));
}

export function getCartTotal() {
  return getCartSubtotal();
}

export function getCartOldTotal() {
  return oldTotalOf(buildRows(isServerMode() ? _serverCache : readLocal()));
}

/**
 * Состав без данных товара — для отправки на бэкенд.
 * @returns {Array<{id:string, qty:number}>}
 */
export function getCartItems() {
  const source = isServerMode() ? _serverCache : readLocal();
  return source.map((it) => ({
    id: String(it.id),
    qty: clamp(it.qty, QTY_MIN, QTY_MAX),
  }));
}

// ============================================
// 5. ПУБЛИЧНОЕ API — МУТАЦИИ
// ============================================

/**
 * Синхронизировать серверный кеш.
 * @returns {Promise<void>}
 */
async function syncServer() {
  try {
    const data = await apiFetch('/api/cart.php?action=list');
    _serverCache = Array.isArray(data.items) ? data.items : [];
    _serverSubtotal = Number(data.subtotal) || 0;
    _serverSynced = true;
  } catch (e) {
    console.warn('[cart.syncServer] failed:', e?.code || e?.message);
    _serverCache = [];
    _serverSubtotal = 0;
    _serverSynced = false;
  }
}

/**
 * Добавить товар.
 * @param {string|number} id
 * @param {number} [qty=1]
 * @returns {Promise<boolean>} успех
 */
export async function addToCart(id, qty = 1) {
  id = String(id);
  const addQty = clamp(qty, QTY_MIN, QTY_MAX);

  if (Auth.isLoggedIn()) {
    try {
      const data = await apiFetch('/api/cart.php?action=add', {
        method: 'POST',
        body: { id, qty: addQty },
      });
      _serverCache = Array.isArray(data.items) ? data.items : [];
      _serverSubtotal = Number(data.subtotal) || 0;
      _serverSynced = true;
      emitChange();
      return true;
    } catch (e) {
      console.warn('[cart.addToCart] server failed:', e?.code || e?.message);
      return false;
    }
  }

  const items = readLocal();
  const found = items.find((it) => String(it.id) === id);
  if (found) found.qty = clamp(found.qty + addQty, QTY_MIN, QTY_MAX);
  else items.push({ id, qty: addQty });
  writeLocal(items);
  return true;
}

/**
 * Установить точное количество. qty <= 0 → удаление.
 * @param {string|number} id
 * @param {number} qty
 * @returns {Promise<boolean>}
 */
export async function setQty(id, qty) {
  id = String(id);
  const n = clamp(qty, 0, QTY_MAX);

  if (Auth.isLoggedIn()) {
    try {
      const data = await apiFetch('/api/cart.php?action=setQty', {
        method: 'POST',
        body: { id, qty: n },
      });
      _serverCache = Array.isArray(data.items) ? data.items : [];
      _serverSubtotal = Number(data.subtotal) || 0;
      _serverSynced = true;
      emitChange();
      return true;
    } catch (e) {
      console.warn('[cart.setQty] server failed:', e?.code || e?.message);
      return false;
    }
  }

  const items = readLocal();
  const found = items.find((it) => String(it.id) === id);
  if (!found) return false;

  if (n <= 0) {
    writeLocal(items.filter((it) => String(it.id) !== id));
    return true;
  }
  found.qty = n;
  writeLocal(items);
  return true;
}

export async function increment(id) {
  id = String(id);
  const source = isServerMode() ? _serverCache : readLocal();
  const cur = source.find((it) => String(it.id) === id);
  const next = clamp((Number(cur?.qty) || 0) + 1, QTY_MIN, QTY_MAX);
  return setQty(id, next);
}

export async function decrement(id) {
  id = String(id);
  const source = isServerMode() ? _serverCache : readLocal();
  const cur = source.find((it) => String(it.id) === id);
  const next = (Number(cur?.qty) || 0) - 1;
  return setQty(id, next);
}

export async function removeFromCart(id) {
  id = String(id);

  if (Auth.isLoggedIn()) {
    try {
      const data = await apiFetch('/api/cart.php?action=remove', {
        method: 'POST',
        body: { id },
      });
      _serverCache = Array.isArray(data.items) ? data.items : [];
      _serverSubtotal = Number(data.subtotal) || 0;
      _serverSynced = true;
      emitChange();
      return true;
    } catch (e) {
      console.warn('[cart.removeFromCart] server failed:', e?.code || e?.message);
      return false;
    }
  }

  writeLocal(readLocal().filter((it) => String(it.id) !== id));
  return true;
}

export async function clearCart() {
  if (Auth.isLoggedIn()) {
    try {
      const data = await apiFetch('/api/cart.php?action=clear', { method: 'POST' });
      _serverCache = Array.isArray(data.items) ? data.items : [];
      _serverSubtotal = 0;
      _serverSynced = true;
      emitChange();
      return true;
    } catch (e) {
      console.warn('[cart.clearCart] server failed:', e?.code || e?.message);
      return false;
    }
  }
  writeLocal([]);
  return true;
}

export function isInCart(id) {
  id = String(id);
  const source = isServerMode() ? _serverCache : readLocal();
  return source.some((it) => String(it.id) === id);
}

// ============================================
// 6. ПОДПИСКА
// ============================================

/**
 * Подписка на изменения корзины.
 * @param {(rows: Array) => void} cb
 * @returns {() => void} unsubscribe
 */
export function onCartChange(cb) {
  const handler = () => cb(getCartSync());
  window.addEventListener(EVENT_NAME, handler);
  cb(getCartSync());
  return () => window.removeEventListener(EVENT_NAME, handler);
}

// ============================================
// 7. СИНХРОНИЗАЦИЯ ПОСЛЕ AUTH
// ============================================

/**
 * Синхронизировать состояние после входа/выхода.
 * @returns {Promise<void>}
 */
export async function refreshAfterAuthChange() {
  if (Auth.isLoggedIn()) {
    await syncServer();
  } else {
    _serverCache = [];
    _serverSubtotal = 0;
    _serverSynced = false;
  }
  emitChange();
}