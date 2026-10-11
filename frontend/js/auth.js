// ============================================
// auth.js — Авторизация LSYSTEM (magic link)
// ============================================

import { apiFetch, setCsrf } from './ui.js';

const EVENT_NAME = 'lsystem:auth-changed';

let _currentUser = null;
let _loaded = false;

// ============================================
// ПУБЛИЧНОЕ API
// ============================================

/**
 * Текущий пользователь (синхронно из кеша).
 * После первого `refresh()` содержит актуальные данные.
 * @returns {{ id:number, email:string, name:string, isAdmin:boolean } | null}
 */
export function getUser() {
  return _currentUser;
}

export function isLoggedIn() {
  return _currentUser !== null;
}

export function getUserEmail() {
  return _currentUser?.email ?? null;
}

/**
 * Загрузить текущего пользователя с сервера.
 * Вызывается на старте и после входа/выхода.
 */
export async function refresh() {
  try {
    const data = await apiFetch('/api/auth.php?action=me');
    if (data.csrf) setCsrf(data.csrf);
    _currentUser = data.user ?? null;
  } catch (e) {
    console.warn('[auth.js] refresh:', e.message);
    _currentUser = null;
  }
  _loaded = true;
  emit();
  return _currentUser;
}

/**
 * Запросить magic link на email.
 * @param {string} email
 * @returns {Promise<{ ok:boolean, ttl?:number, error?:string }>}
 */
export async function requestLogin(email) {
  const clean = String(email ?? '').trim().toLowerCase();
  if (!clean) return { ok: false, error: 'empty' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
    return { ok: false, error: 'invalid_email' };
  }

  try {
    const data = await apiFetch('/api/auth.php?action=request', {
      method: 'POST',
      body: { email: clean },
    });
    return { ok: true, ttl: data.ttl };
  } catch (e) {
    if (e.code === 'too_many_requests') {
      return { ok: false, error: 'too_many_requests' };
    }
    if (e.code === 'invalid_email') {
      return { ok: false, error: 'invalid_email' };
    }
    return { ok: false, error: e.code || 'unknown' };
  }
}

/**
 * Слить localStorage-корзину и избранное с серверными.
 * Вызывается после успешного входа (welcome=1).
 */
export async function mergeGuestData() {
  if (!_currentUser) return;

  let cart = [];
  let favs = [];

  try {
    const raw = localStorage.getItem('lsystem_cart');
    if (raw) cart = JSON.parse(raw);
    if (!Array.isArray(cart)) cart = [];
  } catch (e) {}

  try {
    const raw = localStorage.getItem('lsystem_favorites');
    if (raw) favs = JSON.parse(raw);
    if (!Array.isArray(favs)) favs = [];
  } catch (e) {}

  if (!cart.length && !favs.length) return;

  try {
    await apiFetch('/api/auth.php?action=merge-guest', {
      method: 'POST',
      body: { cart, favorites: favs },
    });
    // Чистим локальные — они уже на сервере
    localStorage.removeItem('lsystem_cart');
    localStorage.removeItem('lsystem_favorites');
  } catch (e) {
    console.warn('[auth.js] mergeGuestData:', e.message);
  }
}

/**
 * Выход. localStorage не трогаем.
 */
export async function logout() {
  try {
    await apiFetch('/api/auth.php?action=logout', { method: 'POST' });
  } catch (e) {
    console.warn('[auth.js] logout:', e.message);
  }
  _currentUser = null;
  emit();
}

/**
 * Подписка на изменения авторизации.
 */
export function onAuthChange(cb) {
  const handler = () => cb(_currentUser);
  window.addEventListener(EVENT_NAME, handler);
  return () => window.removeEventListener(EVENT_NAME, handler);
}

function emit() {
  window.dispatchEvent(new CustomEvent(EVENT_NAME));
}

// ============================================
// УСТАРЕВШЕЕ (обратная совместимость)
// ============================================

/** @deprecated Используйте refresh() */
export function load() {
  return refresh();
}

// ============================================
// АВТОЗАПУСК
// ============================================

// Загружаем пользователя один раз при импорте
refresh();