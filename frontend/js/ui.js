// ============================================
// ui.js — Общие UI-функции LSYSTEM
// ============================================

import { ICONS, getIcon } from './icons.js';

// ============================================
// API-ОБЁРТКА
// ============================================

let _csrf = null;

/**
 * Обёртка над fetch для общения с /api/*.
 * Автоматически:
 *   - ставит credentials: 'include' (cookie)
 *   - добавляет X-CSRF-Token для POST
 *   - парсит JSON
 *   - бросает ApiError на ok:false
 *
 * @param {string} url
 * @param {object} [opts]
 * @param {string} [opts.method]
 * @param {object} [opts.body]
 * @returns {Promise<object>}
 */
export async function apiFetch(url, opts = {}) {
  const method = (opts.method || 'GET').toUpperCase();
  const headers = { 'Accept': 'application/json' };

  const init = {
    method,
    credentials: 'include',
    headers,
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
    throw new ApiError('network_error', 0, 'Сеть недоступна');
  }

  let data;
  try {
    data = await res.json();
  } catch (e) {
    throw new ApiError('invalid_response', res.status, 'Некорректный ответ сервера');
  }

  // Сохраняем CSRF из любого ответа, где он есть
  if (data && typeof data.csrf === 'string') {
    _csrf = data.csrf;
  }

  if (!res.ok || data.ok === false) {
    throw new ApiError(
      data.error || 'http_' + res.status,
      res.status,
      data.error || 'Ошибка запроса'
    );
  }

  return data;
}

/**
 * Установить CSRF-токен вручную (после ?action=me).
 */
export function setCsrf(token) {
  if (typeof token === 'string' && token.length > 0) {
    _csrf = token;
  }
}

export function getCsrf() {
  return _csrf;
}

export class ApiError extends Error {
  constructor(code, status, message) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

// ============================================
// ТОСТЫ
// ============================================

const TOAST_ICONS = {
  success: 'checkCircle',
  error:   'xCircle',
  info:    'info'
};

const MAX_SAME_TOASTS = 2;
const activeToastCounts = new Map();

export function toast(message, type = 'info', duration = 3000) {
  const toastKey = `${type}:${message}`;
  const activeCount = activeToastCounts.get(toastKey) || 0;
  if (activeCount >= MAX_SAME_TOASTS) return;
  activeToastCounts.set(toastKey, activeCount + 1);

  let container = document.getElementById('toastContainer');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toastContainer';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const el = document.createElement('div');
  el.className = `toast toast--${type}`;
  el.innerHTML = `
    <span class="toast__icon">${getIcon(TOAST_ICONS[type] ?? 'info')}</span>
    <span class="toast__text">${message}</span>
  `;

  container.appendChild(el);

  requestAnimationFrame(() => el.classList.add('toast--show'));

  setTimeout(() => {
    el.classList.remove('toast--show');
    setTimeout(() => {
      el.remove();
      const count = activeToastCounts.get(toastKey) || 0;
      if (count <= 1) {
        activeToastCounts.delete(toastKey);
      } else {
        activeToastCounts.set(toastKey, count - 1);
      }
    }, 400);
  }, duration);
}

// ============================================
// МОДАЛКИ
// ============================================

export function openModal(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.add('active');
  document.body.style.overflow = 'hidden';
}

export function closeModal(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.remove('active');
  document.body.style.overflow = '';
}

export function bindModal(id) {
  const el = document.getElementById(id);
  if (!el) return;

  el.addEventListener('click', (e) => {
    if (e.target === el) closeModal(id);
  });

  const closeBtn = el.querySelector('[data-modal-close]');
  if (closeBtn) {
    closeBtn.addEventListener('click', () => closeModal(id));
  }
}

// ============================================
// КОПИРОВАНИЕ
// ============================================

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
      onError?.();
    }
    document.body.removeChild(ta);
  };

  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(text).then(onSuccess).catch(fallback);
  } else {
    fallback();
  }
}

// ============================================
// HTML-ХЕЛПЕРЫ
// ============================================

export function escapeHtml(str) {
  if (str == null) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// ============================================
// ИЗОБРАЖЕНИЯ С ФОЛБЭКОМ
// ============================================

export function imageWithFallback(src, alt, iconKey = 'cassette', opts = {}) {
  const safeAlt = escapeHtml(alt ?? '');
  const className = opts.className ? ` class="${escapeHtml(opts.className)}"` : '';
  const loading = opts.loading ?? 'lazy';

  if (!src) {
    return `<span class="img-fallback" aria-label="${safeAlt}">${getIcon(iconKey)}</span>`;
  }

  return `<img src="${escapeHtml(src)}" alt="${safeAlt}"${className} loading="${loading}" data-fallback-icon="${escapeHtml(iconKey)}">`;
}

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
// ИКОНКИ
// ============================================

export { getIcon, ICONS };