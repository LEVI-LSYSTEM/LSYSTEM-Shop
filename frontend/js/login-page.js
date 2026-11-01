// ============================================
// login-page.js — Страница входа LSYSTEM
// ============================================
//
// ОГЛАВЛЕНИЕ
//   1. ИМПОРТЫ
//   2. STATE
//   3. ХЕЛПЕРЫ
//   4. ОТПРАВКА EMAIL
//   5. ЗАПУСК
// ============================================

// ============================================
// 1. ИМПОРТЫ
// ============================================

import * as Auth from './auth.js';
import { getIcon } from './ui.js';

// ============================================
// 2. STATE
// ============================================

const state = {
  initialized: false,
};

// ============================================
// 3. ХЕЛПЕРЫ
// ============================================

function hydrateIcons(root = document) {
  root.querySelectorAll('[data-icon]').forEach((el) => {
    if (el.querySelector('svg')) return;
    el.innerHTML = getIcon(el.getAttribute('data-icon'));
  });
}

function setHint(el, text, kind = '') {
  if (!el) return;
  el.textContent = text || '';
  el.classList.toggle('is-error', kind === 'error');
  el.classList.toggle('is-ok', kind === 'ok');
}

function setLoading(btn, loading) {
  if (!btn) return;
  btn.classList.toggle('is-loading', !!loading);
  btn.disabled = !!loading;
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
}

// ============================================
// 4. ОТПРАВКА EMAIL
// ============================================

async function sendEmailRequest(email) {
  const input  = document.getElementById('loginEmail');
  const submit = document.getElementById('loginEmailSubmit');
  const hint   = document.getElementById('loginEmailHint');
  const sub    = document.getElementById('loginSubtitle');

  const clean = String(email || '').trim().toLowerCase();

  if (!isValidEmail(clean)) {
    setHint(hint, 'Введите корректный email', 'error');
    input?.focus();
    return false;
  }

  setHint(hint, '');
  setLoading(submit, true);

  try {
    const res = await Auth.requestLogin(clean);

    if (!res.ok) {
      const messages = {
        invalid_email:     'Некорректный email',
        too_many_requests: 'Слишком много попыток. Попробуйте через 15 минут',
        empty:             'Введите email',
      };
      setHint(hint, messages[res.error] || 'Не удалось отправить письмо', 'error');
      setLoading(submit, false);
      return false;
    }

    // Успех: блокируем поле, показываем подсказку, меняем подзаголовок
    if (input) {
      input.disabled = true;
      input.setAttribute('aria-disabled', 'true');
    }

    setHint(hint, `Ссылка для входа отправлена на ${clean}. Проверьте почту.`, 'ok');

    if (sub) {
      sub.textContent = 'Проверьте почту — мы отправили ссылку для входа';
    }

    setLoading(submit, false);
    return true;
  } catch (e) {
    console.warn('[login.sendEmail] failed:', e?.code || e?.message);
    setHint(hint, 'Ошибка соединения. Попробуйте ещё раз', 'error');
    setLoading(submit, false);
    return false;
  }
}

// ============================================
// 5. ЗАПУСК
// ============================================

async function init() {
  if (state.initialized) return;
  state.initialized = true;

  hydrateIcons();

  const form = document.getElementById('loginForm');
  if (!form) return;

  // Если уже авторизован — сразу на аккаунт
  try {
    await Auth.ready();
    if (Auth.isLoggedIn()) {
      const params = new URLSearchParams(window.location.search);
      const next = params.get('next') || '/pages/account.html';
      window.location.replace(next);
      return;
    }
  } catch (e) {}

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('loginEmail')?.value || '';
    await sendEmailRequest(email);
  });
}

function bootstrap() {
  if (document.getElementById('header-placeholder')?.children.length) {
    init();
  } else {
    document.addEventListener('lsystem:components-ready', init, { once: true });
    setTimeout(() => { if (!state.initialized) init(); }, 1500);
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}