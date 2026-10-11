// ============================================
// auth.js — Авторизация LSYSTEM (magic link)
// ============================================
//
// ОГЛАВЛЕНИЕ
//   1. СОСТОЯНИЕ И СОБЫТИЯ
//   2. ПУБЛИЧНОЕ API — ЧТЕНИЕ
//   3. ПУБЛИЧНОЕ API — ЖИЗНЕННЫЙ ЦИКЛ
//   4. ПУБЛИЧНОЕ API — ВХОД/ВЫХОД
//   5. ПОДПИСКА
//   6. УСТАРЕВШЕЕ
//   7. АВТОЗАПУСК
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

export function getUser() {
  return _currentUser;
}

export function isLoggedIn() {
  return _currentUser !== null;
}

export function getUserEmail() {
  return _currentUser?.email ?? null;
}

export function isLoaded() {
  return _loaded;
}

// ============================================
// 3. ПУБЛИЧНОЕ API — ЖИЗНЕННЫЙ ЦИКЛ
// ============================================

export function ready() {
  return _readyPromise;
}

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
// 5. ПОДПИСКА
// ============================================

export function onAuthChange(cb) {
  const handler = () => cb(_currentUser);
  window.addEventListener(EVENT_NAME, handler);
  return () => window.removeEventListener(EVENT_NAME, handler);
}

// ============================================
// 6. УСТАРЕВШЕЕ
// ============================================

/** @deprecated Используйте refresh() */
export function load() {
  return refresh();
}

// ============================================
// 7. АВТОЗАПУСК
// ============================================

refresh().catch((e) => {
  console.warn('[auth] initial refresh failed:', e?.message);
});