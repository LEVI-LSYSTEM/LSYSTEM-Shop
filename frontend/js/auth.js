// ============================================
// auth.js — Авторизация LSYSTEM (magic link)
// ============================================
//
// ОГЛАВЛЕНИЕ
//   1. СОСТОЯНИЕ И СОБЫТИЯ
//   2. ПУБЛИЧНОЕ API — ЧТЕНИЕ
//   3. ПУБЛИЧНОЕ API — ЖИЗНЕННЫЙ ЦИКЛ (refresh, ready)
//   4. ПУБЛИЧНОЕ API — ВХОД/ВЫХОД
//   5. MERGE GUEST DATA
//   6. ПОДПИСКА
//   7. УСТАРЕВШЕЕ
//   8. АВТОЗАПУСК
// ============================================

import { apiFetch, setCsrf } from './ui.js';

// ============================================
// 1. СОСТОЯНИЕ И СОБЫТИЯ
// ============================================

const EVENT_NAME = 'lsystem:auth-changed';

let _currentUser = null;
let _loaded = false;
let _refreshPromise = null;
let _readyResolve;
const _readyPromise = new Promise((res) => { _readyResolve = res; });

function emit() {
  window.dispatchEvent(new CustomEvent(EVENT_NAME));
}

// ============================================
// 2. ПУБЛИЧНОЕ API — ЧТЕНИЕ
// ============================================

/**
 * Текущий пользователь (синхронно из кеша).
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
 * Загружен ли пользователь хоть раз.
 */
export function isLoaded() {
  return _loaded;
}

// ============================================
// 3. ПУБЛИЧНОЕ API — ЖИЗНЕННЫЙ ЦИКЛ
// ============================================

/**
 * Дождаться первой загрузки пользователя.
 * @returns {Promise<{id:number,email:string,name:string,isAdmin:boolean}|null>}
 */
export function ready() {
  return _readyPromise;
}

/**
 * Загрузить текущего пользователя с сервера.
 * Повторные вызовы не дублируют запрос, пока первый не завершён.
 * @returns {Promise<{id:number,email:string,name:string,isAdmin:boolean}|null>}
 */
export async function refresh() {
  if (_refreshPromise) return _refreshPromise;

  _refreshPromise = (async () => {
    try {
      const data = await apiFetch('/api/auth.php?action=me');
      if (data.csrf) setCsrf(data.csrf);
      _currentUser = data.user ?? null;
    } catch (e) {
      console.warn('[auth.refresh] failed:', e?.code || e?.message);
      _currentUser = null;
    }

    const firstLoad = !_loaded;
    _loaded = true;
    emit();
    if (firstLoad) _readyResolve(_currentUser);
    return _currentUser;
  })();

  try {
    return await _refreshPromise;
  } finally {
    _refreshPromise = null;
  }
}

// ============================================
// 4. ПУБЛИЧНОЕ API — ВХОД/ВЫХОД
// ============================================

/**
 * Запросить magic link.
 * @param {string} email
 * @returns {Promise<{ok:boolean, ttl?:number, error?:string}>}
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
    if (e.code === 'too_many_requests') return { ok: false, error: 'too_many_requests' };
    if (e.code === 'invalid_email') return { ok: false, error: 'invalid_email' };
    console.warn('[auth.requestLogin] failed:', e?.code || e?.message);
    return { ok: false, error: e.code || 'unknown' };
  }
}

/**
 * Выход. localStorage НЕ трогаем — товары гостя сохраняются.
 */
export async function logout() {
  try {
    await apiFetch('/api/auth.php?action=logout', { method: 'POST' });
  } catch (e) {
    console.warn('[auth.logout] failed:', e?.code || e?.message);
  }
  _currentUser = null;
  emit();
}

// ============================================
// 5. MERGE GUEST DATA
// ============================================

/**
 * Слить localStorage-корзину и избранное с серверными.
 * Вызывается после успешного входа (?welcome=1).
 * Гарантирует, что пользователь загружен перед merge.
 * @returns {Promise<boolean>} был ли реальный merge
 */
export async function mergeGuestData() {
  if (!_currentUser) {
    console.warn('[auth.mergeGuestData] no user, refreshing first');
    await refresh();
  }
  if (!_currentUser) {
    console.warn('[auth.mergeGuestData] still no user — abort');
    return false;
  }

  let cart = [];
  let favs = [];

  try {
    const raw = localStorage.getItem('lsystem_cart');
    if (raw) cart = JSON.parse(raw);
    if (!Array.isArray(cart)) cart = [];
  } catch (e) {
    console.warn('[auth.mergeGuestData] cart parse failed:', e?.message);
    cart = [];
  }

  try {
    const raw = localStorage.getItem('lsystem_favorites');
    if (raw) favs = JSON.parse(raw);
    if (!Array.isArray(favs)) favs = [];
  } catch (e) {
    console.warn('[auth.mergeGuestData] favorites parse failed:', e?.message);
    favs = [];
  }

  if (!cart.length && !favs.length) return false;

  try {
    await apiFetch('/api/auth.php?action=merge-guest', {
      method: 'POST',
      body: { cart, favorites: favs },
    });
    localStorage.removeItem('lsystem_cart');
    localStorage.removeItem('lsystem_favorites');
    return true;
  } catch (e) {
    console.warn('[auth.mergeGuestData] api failed:', e?.code || e?.message);
    return false;
  }
}

// ============================================
// 6. ПОДПИСКА
// ============================================

/**
 * Подписка на изменения авторизации.
 * @param {(user: object|null) => void} cb
 * @returns {() => void} unsubscribe
 */
export function onAuthChange(cb) {
  const handler = () => cb(_currentUser);
  window.addEventListener(EVENT_NAME, handler);
  return () => window.removeEventListener(EVENT_NAME, handler);
}

// ============================================
// 7. УСТАРЕВШЕЕ
// ============================================

/** @deprecated Используйте refresh() */
export function load() {
  return refresh();
}

// ============================================
// 8. АВТОЗАПУСК
// ============================================

// Загружаем пользователя один раз при импорте.
// Никто не должен блокироваться на этом — use ready().
refresh().catch((e) => {
  console.warn('[auth] initial refresh failed:', e?.message);
});