// ============================================
// ui.js — Общие UI-функции LSYSTEM
// ============================================
//
// ОГЛАВЛЕНИЕ
//   1. API-обёртка (apiFetch, setCsrf, getCsrf, ApiError)
//   2. ТОСТЫ (toast)
//   3. МОДАЛКИ (openModal, closeModal, bindModal)
//   4. КОПИРОВАНИЕ (copyText)
//   5. HTML-ХЕЛПЕРЫ (escapeHtml, clamp, plural)
//   6. ИЗОБРАЖЕНИЯ С ФОЛБЭКОМ (imageWithFallback, hydrateImageFallbacks)
//   7. ИКОНКИ (реэкспорт из icons.js)
// ============================================

import { ICONS, getIcon } from './icons.js';

// ============================================
// 1. API-ОБЁРТКА
// ============================================

const DEFAULT_TIMEOUT = 15000;

let _csrf = null;

/**
 * Обёртка над fetch для общения с /api/*.
 * - credentials: 'include' (cookie)
 * - X-CSRF-Token для не-GET
 * - JSON parse
 * - Timeout через AbortController
 * - Бросает ApiError при ok:false или сетевой ошибке
 *
 * @param {string} url
 * @param {{method?:string, body?:object, timeout?:number, signal?:AbortSignal}} [opts]
 * @returns {Promise<object>}
 */
export async function apiFetch(url, opts = {}) {
  const method = (opts.method || 'GET').toUpperCase();
  const headers = { Accept: 'application/json' };
  const timeout = Number.isFinite(opts.timeout) ? opts.timeout : DEFAULT_TIMEOUT;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort('timeout'), timeout);

  // Если снаружи передали signal — линкуем
  if (opts.signal) {
    if (opts.signal.aborted) controller.abort(opts.signal.reason);
    else opts.signal.addEventListener('abort', () => controller.abort(opts.signal.reason), { once: true });
  }

  const init = {
    method,
    credentials: 'include',
    headers,
    signal: controller.signal,
  };

  if (opts.body !== undefined) {
    headers['Content-Type'] = 'application/json';
    init.body = JSON.stringify(opts.body);
  }

  if (method !== 'GET' && _csrf) {
    headers['X-CSRF-Token'] = _csrf;
  }

  let res;
  try {
    res = await fetch(url, init);
  } catch (e) {
    clearTimeout(timer);
    if (e?.name === 'AbortError' || controller.signal.aborted) {
      const reason = controller.signal.reason;
      const isTimeout = reason === 'timeout';
      console.warn('[ui.apiFetch] aborted:', url, isTimeout ? 'timeout' : reason);
      throw new ApiError(isTimeout ? 'timeout' : 'aborted', 0,
        isTimeout ? 'Превышено время ожидания' : 'Запрос отменён');
    }
    console.warn('[ui.apiFetch] network error:', url, e?.message);
    throw new ApiError('network_error', 0, 'Сеть недоступна');
  }

  clearTimeout(timer);

  let data;
  try {
    data = await res.json();
  } catch (e) {
    console.error('[ui.apiFetch] invalid JSON:', url, res.status);
    throw new ApiError('invalid_response', res.status, 'Некорректный ответ сервера');
  }

  if (data && typeof data.csrf === 'string') {
    _csrf = data.csrf;
  }

  if (!res.ok || data.ok === false) {
    const code = data.error || `http_${res.status}`;
    const message = data.message || data.error || 'Ошибка запроса';
    console.warn('[ui.apiFetch] api error:', url, res.status, code);
    throw new ApiError(code, res.status, message);
  }

  return data;
}

export function setCsrf(token) {
  if (typeof token === 'string' && token.length > 0) _csrf = token;
}

export function getCsrf() {
  return _csrf;
}

export class ApiError extends Error {
  constructor(code, status, message) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
  }
}

// ============================================
// 2. ТОСТЫ
// ============================================

const TOAST_ICONS = {
  success: 'checkCircle',
  error: 'xCircle',
  info: 'info',
};

const MAX_SAME_TOASTS = 2;
const activeToastCounts = new Map();

/**
 * Показать тост.
 * @param {string} message
 * @param {'success'|'error'|'info'} [type]
 * @param {number} [duration] мс
 */
export function toast(message, type = 'info', duration = 3000) {
  const toastKey = `${type}:${message}`;
  const active = activeToastCounts.get(toastKey) || 0;
  if (active >= MAX_SAME_TOASTS) return;
  activeToastCounts.set(toastKey, active + 1);

  let container = document.getElementById('toastContainer');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toastContainer';
    container.className = 'toast-container';
    container.setAttribute('role', 'status');
    container.setAttribute('aria-live', 'polite');
    document.body.appendChild(container);
  }

  const el = document.createElement('div');
  el.className = `toast toast--${type}`;
  el.innerHTML = `
    <span class="toast__icon">${getIcon(TOAST_ICONS[type] ?? 'info')}</span>
    <span class="toast__text">${escapeHtml(message)}</span>
  `;

  container.appendChild(el);
  requestAnimationFrame(() => el.classList.add('toast--show'));

  setTimeout(() => {
    el.classList.remove('toast--show');
    setTimeout(() => {
      el.remove();
      const count = activeToastCounts.get(toastKey) || 0;
      if (count <= 1) activeToastCounts.delete(toastKey);
      else activeToastCounts.set(toastKey, count - 1);
    }, 400);
  }, duration);
}

// ============================================
// 3. МОДАЛКИ
// ============================================

const _openModalIds = new Set();
let _escBound = false;
let _lastFocusBeforeModal = null;

function _ensureEscHandler() {
  if (_escBound) return;
  _escBound = true;
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (!_openModalIds.size) return;
    const lastId = Array.from(_openModalIds).pop();
    closeModal(lastId);
  });
}

/**
 * Открыть модалку.
 * @param {string} id
 */
export function openModal(id) {
  const el = document.getElementById(id);
  if (!el) {
    console.warn('[ui.openModal] not found:', id);
    return;
  }
  if (_openModalIds.size === 0) {
    _lastFocusBeforeModal = document.activeElement;
  }
  _openModalIds.add(id);
  el.classList.add('active');
  el.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  _ensureEscHandler();

  // Focus-trap: фокусируем первый интерактивный элемент
  requestAnimationFrame(() => {
    const focusable = el.querySelector(
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    );
    if (focusable) focusable.focus({ preventScroll: true });
  });
}

/**
 * Закрыть модалку.
 * @param {string} id
 */
export function closeModal(id) {
  const el = document.getElementById(id);
  if (!el) return;
  _openModalIds.delete(id);
  el.classList.remove('active');
  el.setAttribute('aria-hidden', 'true');

  if (_openModalIds.size === 0) {
    document.body.style.overflow = '';
    if (_lastFocusBeforeModal && typeof _lastFocusBeforeModal.focus === 'function') {
      try { _lastFocusBeforeModal.focus({ preventScroll: true }); } catch (e) {}
    }
    _lastFocusBeforeModal = null;
  }
}

/**
 * Привязать обработчики закрытия (клик по фону, [data-modal-close]).
 * @param {string} id
 */
export function bindModal(id) {
  const el = document.getElementById(id);
  if (!el) return;

  el.addEventListener('click', (e) => {
    if (e.target === el) closeModal(id);
  });

  el.querySelectorAll('[data-modal-close]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      closeModal(id);
    });
  });
}

// ============================================
// 4. КОПИРОВАНИЕ
// ============================================

/**
 * Скопировать текст в буфер с fallback.
 * @param {string} text
 * @param {() => void} [onSuccess]
 * @param {() => void} [onError]
 */
export function copyText(text, onSuccess, onError) {
  const fallback = () => {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      onSuccess?.();
    } catch (e) {
      console.warn('[ui.copyText] fallback failed:', e?.message);
      onError?.();
    }
    document.body.removeChild(ta);
  };

  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(text)
      .then(() => onSuccess?.())
      .catch((e) => {
        console.warn('[ui.copyText] clipboard failed:', e?.message);
        fallback();
      });
  } else {
    fallback();
  }
}

// ============================================
// 5. HTML-ХЕЛПЕРЫ
// ============================================

/**
 * Экранировать HTML-спецсимволы.
 * @param {*} str
 * @returns {string}
 */
export function escapeHtml(str) {
  if (str == null) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Ограничить число диапазоном.
 * @param {number} value
 * @param {number} min
 * @param {number} max
 * @returns {number}
 */
export function clamp(value, min, max) {
  const n = Number(value);
  if (!Number.isFinite(n)) return min;
  return Math.min(max, Math.max(min, n));
}

/**
 * Склонение русских существительных.
 * @param {number} n
 * @param {string} one
 * @param {string} few
 * @param {string} many
 * @returns {string}
 */
export function plural(n, one, few, many) {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return few;
  return many;
}

// ============================================
// 6. ИЗОБРАЖЕНИЯ С ФОЛБЭКОМ
// ============================================

/**
 * HTML для изображения с fallback-иконкой.
 * @param {string|null} src
 * @param {string} alt
 * @param {string} [iconKey]
 * @param {{className?:string, loading?:'lazy'|'eager'}} [opts]
 * @returns {string}
 */
export function imageWithFallback(src, alt, iconKey = 'cassette', opts = {}) {
  const safeAlt = escapeHtml(alt ?? '');
  const className = opts.className ? ` class="${escapeHtml(opts.className)}"` : '';
  const loading = opts.loading ?? 'lazy';

  if (!src) {
    return `<span class="img-fallback" aria-label="${safeAlt}">${getIcon(iconKey)}</span>`;
  }

  return `<img src="${escapeHtml(src)}" alt="${safeAlt}"${className} loading="${loading}" data-fallback-icon="${escapeHtml(iconKey)}">`;
}

/**
 * Подменить битые картинки на SVG-fallback.
 * @param {ParentNode} [root]
 */
export function hydrateImageFallbacks(root = document) {
  root.querySelectorAll('img[data-fallback-icon]').forEach((img) => {
    if (img.dataset.fallbackBound === '1') return;
    img.dataset.fallbackBound = '1';

    const replaceWithSvg = () => {
      const iconKey = img.dataset.fallbackIcon || 'cassette';
      const alt = img.alt || '';
      const span = document.createElement('span');
      span.className = 'img-fallback';
      if (alt) span.setAttribute('aria-label', alt);
      span.innerHTML = getIcon(iconKey);
      img.replaceWith(span);
    };

    if (img.complete && img.naturalWidth === 0) {
      replaceWithSvg();
      return;
    }

    img.addEventListener('error', replaceWithSvg, { once: true });
  });
}

// ============================================
// 7. ИКОНКИ (РЕЭКСПОРТ)
// ============================================

export { getIcon, ICONS };