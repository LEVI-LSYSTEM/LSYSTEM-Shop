// ============================================
// favorites-backend.js — абстракция хранилищ избранного
// ============================================
//
// ОГЛАВЛЕНИЕ
//   1. LOCAL BACKEND
//   2. SERVER BACKEND
// ============================================

import { apiFetch } from './ui.js';

// ============================================
// 1. LOCAL BACKEND
// ============================================

const STORAGE_KEY = 'lsystem_favorites';

export const localBackend = {
  key: STORAGE_KEY,

  async read() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const arr = JSON.parse(raw);
      if (!Array.isArray(arr)) return [];
      return arr.map(String);
    } catch (e) {
      console.warn('[favorites.localBackend.read] parse failed:', e?.message);
      return [];
    }
  },

  async write(ids) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(ids.map(String)));
    } catch (e) {
      console.warn('[favorites.localBackend.write] failed:', e?.message);
    }
  },

  async clear() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (e) {
      console.warn('[favorites.localBackend.clear] failed:', e?.message);
    }
  },

  async add(id) {
    const ids = await this.read();
    if (!ids.includes(id)) ids.push(id);
    await this.write(ids);
    return ids;
  },

  async remove(id) {
    const ids = (await this.read()).filter((x) => x !== id);
    await this.write(ids);
    return ids;
  },

  async toggle(id) {
    const ids = await this.read();
    const has = ids.includes(id);
    const next = has ? ids.filter((x) => x !== id) : [...ids, id];
    await this.write(next);
    return { ids: next, isFavorite: !has };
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
    const data = await apiFetch('/api/favorites.php?action=list');
    return Array.isArray(data.ids) ? data.ids.map(String) : [];
  },

  async add(id) {
    const data = await apiFetch('/api/favorites.php?action=add', {
      method: 'POST',
      body: { id },
    });
    return Array.isArray(data.ids) ? data.ids.map(String) : [];
  },

  async remove(id) {
    const data = await apiFetch('/api/favorites.php?action=remove', {
      method: 'POST',
      body: { id },
    });
    return Array.isArray(data.ids) ? data.ids.map(String) : [];
  },

  async toggle(id) {
    const data = await apiFetch('/api/favorites.php?action=toggle', {
      method: 'POST',
      body: { id },
    });
    return {
      ids: Array.isArray(data.ids) ? data.ids.map(String) : [],
      isFavorite: !!data.isFavorite,
    };
  },

  async clear() {
    const data = await apiFetch('/api/favorites.php?action=clear', { method: 'POST' });
    return Array.isArray(data.ids) ? data.ids.map(String) : [];
  },
};