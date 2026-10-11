// ============================================
// cart-backend.js — абстракция хранилищ корзины
// ============================================
//
// ОГЛАВЛЕНИЕ
//   1. LOCAL BACKEND
//   2. SERVER BACKEND
// ============================================

import { apiFetch, clamp } from './ui.js';

const QTY_MIN = 1;
const QTY_MAX = 99;

// ============================================
// 1. LOCAL BACKEND
// ============================================

const STORAGE_KEY = 'lsystem_cart';

export const localBackend = {
  key: STORAGE_KEY,

  async read() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const arr = JSON.parse(raw);
      if (!Array.isArray(arr)) return [];
      return arr
        .filter((it) => it && it.id != null && Number(it.qty) > 0)
        .map((it) => ({ id: String(it.id), qty: clamp(it.qty, QTY_MIN, QTY_MAX) }));
    } catch (e) {
      console.warn('[localBackend.read] parse failed:', e?.message);
      return [];
    }
  },

  async write(items) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch (e) {
      console.warn('[localBackend.write] failed:', e?.message);
    }
  },

  async clear() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (e) {
      console.warn('[localBackend.clear] failed:', e?.message);
    }
  },

  async add(id, qty) {
    const items = await this.read();
    const found = items.find((it) => it.id === id);
    if (found) found.qty = clamp(found.qty + qty, QTY_MIN, QTY_MAX);
    else items.push({ id, qty: clamp(qty, QTY_MIN, QTY_MAX) });
    await this.write(items);
    return items;
  },

  async setQty(id, qty) {
    const n = clamp(qty, 0, QTY_MAX);
    let items = await this.read();
    if (n <= 0) {
      items = items.filter((it) => it.id !== id);
    } else {
      const found = items.find((it) => it.id === id);
      if (found) found.qty = n;
      else items.push({ id, qty: n });
    }
    await this.write(items);
    return items;
  },

  async remove(id) {
    const items = (await this.read()).filter((it) => it.id !== id);
    await this.write(items);
    return items;
  },

  async clearItems() {
    await this.clear();
    return [];
  },
};

// ============================================
// 2. SERVER BACKEND
// ============================================

export const serverBackend = {
  key: 'server',

  async read() {
    const data = await apiFetch('/api/cart.php?action=list');
    return Array.isArray(data.items) ? data.items : [];
  },

  async add(id, qty) {
    const data = await apiFetch('/api/cart.php?action=add', {
      method: 'POST',
      body: { id, qty },
    });
    return Array.isArray(data.items) ? data.items : [];
  },

  async setQty(id, qty) {
    const data = await apiFetch('/api/cart.php?action=setQty', {
      method: 'POST',
      body: { id, qty },
    });
    return Array.isArray(data.items) ? data.items : [];
  },

  async remove(id) {
    const data = await apiFetch('/api/cart.php?action=remove', {
      method: 'POST',
      body: { id },
    });
    return Array.isArray(data.items) ? data.items : [];
  },

  async clear() {
    const data = await apiFetch('/api/cart.php?action=clear', { method: 'POST' });
    return Array.isArray(data.items) ? data.items : [];
  },
};