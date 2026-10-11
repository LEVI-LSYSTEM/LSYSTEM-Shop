// ============================================
// components.js — Сборка общих компонентов LSYSTEM
// ============================================
//
// ОГЛАВЛЕНИЕ
//   1. ИМПОРТЫ
//   2. КОНСТАНТЫ
//   3. ЗАГРУЗКА HTML-ФРАГМЕНТОВ
//   4. ИКОНКИ
//   5. БЕЙДЖИ (cart / favorites)
//   6. АВТОРИЗАЦИЯ UI
//   7. ТЕМА UI
//   8. ФУТЕР: ПАРТНЁРЫ
//   9. МОДАЛКА ПОКУПКИ
//  10. ИЗБРАННОЕ (модалка)
//  11. РЕКВИЗИТЫ
//  12. ЗВОНОК
//  13. АВТОРИЗАЦИЯ (форма magic link)
//  14. ГЛОБАЛЬНЫЕ ОБРАБОТЧИКИ (data-action)
//  15. КОПИРОВАНИЕ EMAIL
//  16. ПОДПИСКИ НА СОСТОЯНИЕ
//  17. HANDLE ?welcome=1 / ?auth_error
//  18. ИНИЦИАЛИЗАЦИЯ
//  19. ЭКСПОРТ
// ============================================

// ============================================
// 1. ИМПОРТЫ
// ============================================

import * as Data from './data.js';
import * as Cart from './cart.js';
import * as Fav from './favorites.js';
import * as Auth from './auth.js';
import * as Theme from './theme.js';
import {
  getIcon,
  toast,
  copyText,
  openModal,
  closeModal,
  bindModal,
  escapeHtml,
  imageWithFallback,
  hydrateImageFallbacks,
} from './ui.js';

// ============================================
// 2. КОНСТАНТЫ
// ============================================

const COMPONENTS_BASE = '/components/';

// ============================================
// 3. ЗАГРУЗКА HTML-ФРАГМЕНТОВ
// ============================================

async function fetchComponent(name) {
  const url = `${COMPONENTS_BASE}${name}.html`;
  const res = await fetch(url, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`Не удалось загрузить ${url}`);
  return res.text();
}

async function injectInto(placeholderId, name) {
  const host = document.getElementById(placeholderId);
  if (!host) return false;
  try {
    host.innerHTML = await fetchComponent(name);
    return true;
  } catch (e) {
    console.error(`[components.injectInto] ${name}:`, e?.message);
    return false;
  }
}

// ============================================
// 4. ИКОНКИ
// ============================================

function hydrateIcons(root = document) {
  root.querySelectorAll('[data-icon]').forEach((el) => {
    if (el.querySelector('svg')) return;
    el.innerHTML = getIcon(el.getAttribute('data-icon'));
  });
}

// ============================================
// 5. БЕЙДЖИ
// ============================================

function updateCartBadge() {
  const count = Cart.getCartCount();
  document.querySelectorAll('[data-cart-count]').forEach((el) => {
    el.textContent = count > 99 ? '99+' : String(count);
    el.classList.toggle('is-empty', count === 0);
  });
}

function updateFavBadge() {
  const count = Fav.getFavoritesCount();
  document.querySelectorAll('[data-fav-count]').forEach((el) => {
    el.textContent = count > 99 ? '99+' : String(count);
    el.classList.toggle('is-empty', count === 0);
  });
}

// ============================================
// 6. АВТОРИЗАЦИЯ UI
// ============================================

function updateAuthUI() {
  const user = Auth.getUser();

  document.querySelectorAll('[data-auth-email]').forEach((el) => {
    el.textContent = user?.email ?? '';
  });

  const accountEmail = document.getElementById('userEmail');
  const accountLogin = document.querySelector('.account-login');
  const accountLogout = document.getElementById('logoutBtn');

  if (accountEmail) accountEmail.textContent = user?.email ?? '';
  if (accountLogin) accountLogin.style.display = user ? 'none' : 'inline-flex';
  if (accountLogout) accountLogout.style.display = user ? 'inline-flex' : 'none';
}

// ============================================
// 7. ТЕМА UI
// ============================================

/**
 * Обновляет иконку на всех элементах [data-theme-icon].
 * Иконка = СЛЕДУЮЩАЯ тема (на что переключимся по клику).
 */
function updateThemeButton() {
  const theme = document.documentElement.dataset.theme || 'dark';
  const nextIcon = theme === 'dark' ? 'sun' : 'moon';
  document.querySelectorAll('[data-theme-icon]').forEach((el) => {
    el.innerHTML = getIcon(nextIcon);
  });
}

// ============================================
// 8. ФУТЕР: ПАРТНЁРЫ
// ============================================

function renderFooterPartners() {
  const container = document.getElementById('footerPartners');
  if (!container) return;

  const partners = Data.getPartners();

  // Если партнёров мало — оставляем CTA-плейсхолдер
  if (partners.length < 3) {
    container.innerHTML = `<span class="footer__partner">Вы можете стать одним из них!</span>`;
    return;
  }

  container.innerHTML = partners
    .slice(0, 8)
    .map((p) => `<span class="footer__partner">${escapeHtml(p.name)}</span>`)
    .join('');
}

// ============================================
// 9. МОДАЛКА ПОКУПКИ
// ============================================

function renderBuyPartners() {
  const container = document.getElementById('modalPartners');
  if (!container) return;

  const partners = Data.getPartners();
  if (!partners.length) {
    container.innerHTML = '<p class="modal__note">Список партнёров временно недоступен</p>';
    return;
  }

  container.innerHTML = partners
    .map((p) => `
      <a class="modal__partner" href="${escapeHtml(p.url || '#')}" target="_blank" rel="noopener" data-partner-id="${escapeHtml(p.id)}">
        <span class="modal__partner-icon">${getIcon(p.iconKey || 'cart')}</span>
        <span class="modal__partner-name">${escapeHtml(p.name)}</span>
      </a>
    `)
    .join('');

  container.querySelectorAll('.modal__partner').forEach((link) => {
    link.addEventListener('click', () => {
      const name = link.querySelector('.modal__partner-name')?.textContent ?? 'партнёра';
      toast(`Переходим на ${name}`, 'info', 2000);
    });
  });
}

export function openBuyModal(productId) {
  const nameEl = document.getElementById('modalProductName');
  if (nameEl) {
    const product = Data.getProductById(productId);
    nameEl.textContent = product ? `«${product.title}»` : '';
  }
  renderBuyPartners();
  openModal('buyModal');
}

// ============================================
// 10. ИЗБРАННОЕ (МОДАЛКА)
// ============================================

async function renderFavoritesList() {
  const list = document.getElementById('favoritesList');
  const empty = document.getElementById('favoritesEmpty');
  const countEl = document.getElementById('favoritesCount');

  if (!list || !empty) return;

  const items = Fav.getFavorites();
  const total = items.length;

  if (countEl) {
    countEl.textContent = total === 1 ? '1 товар' : `${total} товаров`;
  }

  if (!total) {
    empty.style.display = '';
    list.style.display = 'none';
    list.innerHTML = '';
    return;
  }

  empty.style.display = 'none';
  list.style.display = 'flex';

  list.innerHTML = items.map((p) => {
    const img = Data.resolveImage(p.image);
    const imageHtml = imageWithFallback(img, p.title, 'cassette');

    return `
      <div class="cart__item" data-id="${escapeHtml(p.id)}">
        <div class="cart__item-photo">${imageHtml}</div>
        <div class="cart__item-info">
          <div class="cart__item-title">${escapeHtml(p.title)}</div>
          <div class="cart__item-price">${Data.formatPrice(p.price)}</div>
        </div>
        <div class="cart__item-actions">
          <button class="cart__btn cart__btn--checkout" type="button" data-add-to-cart="${escapeHtml(p.id)}" style="padding:6px 14px;font-size:12px;">
            ${getIcon('cart')}
            <span>В корзину</span>
          </button>
          <button class="cart__item-remove" type="button" data-remove-fav="${escapeHtml(p.id)}" aria-label="Убрать из избранного">
            ${getIcon('trash')}
          </button>
        </div>
      </div>
    `;
  }).join('');

  hydrateImageFallbacks(list);

  list.querySelectorAll('[data-add-to-cart]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const ok = await Cart.addToCart(btn.dataset.addToCart);
      toast(ok ? 'Товар добавлен в корзину' : 'Не удалось добавить товар',
        ok ? 'success' : 'error', 2000);
    });
  });

  list.querySelectorAll('[data-remove-fav]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await Fav.removeFavorite(btn.dataset.removeFav);
      toast('Убрано из избранного', 'info', 2000);
    });
  });
}

// ============================================
// 11. РЕКВИЗИТЫ
// ============================================

function bindRequisitesHandlers() {
  const copyBtn = document.getElementById('copyRequisitesBtn');
  const downloadBtn = document.getElementById('downloadRequisitesBtn');

  const collectText = () => {
    let text = 'РЕКВИЗИТЫ LSYSTEM\n\n';
    document.querySelectorAll('.requisites-item').forEach((item) => {
      const label = item.querySelector('.requisites-label')?.textContent || '';
      const value = item.querySelector('.requisites-value')?.textContent || '';
      text += `${label}: ${value}\n`;
    });
    return text;
  };

  if (copyBtn) {
    copyBtn.addEventListener('click', () => {
      copyText(collectText(),
        () => toast('Реквизиты скопированы', 'success', 2000),
        () => toast('Не удалось скопировать', 'error'));
    });
  }

  if (downloadBtn) {
    downloadBtn.addEventListener('click', () => {
      const text = collectText();
      const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'LSYSTEM_реквизиты.txt';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast('Файл скачан', 'success', 2000);
    });
  }
}

// ============================================
// 12. ЗВОНОК
// ============================================

function bindCallHandlers() {
  const btn = document.getElementById('callCopyBtn');
  if (!btn) return;

  btn.addEventListener('click', () => {
    copyText('+7 800 555-35-35',
      () => toast('Номер скопирован', 'success', 2000),
      () => toast('Не удалось скопировать', 'error'));
  });
}

// ============================================
// 13. АВТОРИЗАЦИЯ (ФОРМА MAGIC LINK)
// ============================================

function bindAuthForm() {
  const form = document.getElementById('authForm');
  if (!form) return;

  const stepEmail  = document.getElementById('authStepEmail');
  const stepSent   = document.getElementById('authStepSent');
  const emailShown = document.getElementById('authEmailShown');
  const changeBtn  = document.getElementById('authChangeEmailBtn');
  const resendBtn  = document.getElementById('authResendBtn');
  const submitBtn  = document.getElementById('authSubmitBtn');

  let _lastEmail = '';

  const showStep = (step) => {
    if (step === 'email') {
      stepEmail.style.display = '';
      stepSent.style.display = 'none';
    } else {
      stepEmail.style.display = 'none';
      stepSent.style.display = '';
    }
  };

  const sendLink = async (email) => {
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Отправляем...';
    }
    const res = await Auth.requestLogin(email);
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Получить ссылку';
    }

    if (res.ok) {
      _lastEmail = email;
      if (emailShown) emailShown.textContent = email;
      showStep('sent');
    } else if (res.error === 'invalid_email') {
      toast('Введите корректный email', 'error');
    } else if (res.error === 'too_many_requests') {
      toast('Слишком много попыток. Попробуйте через 15 минут.', 'error', 4000);
    } else if (res.error === 'empty') {
      toast('Введите email', 'error');
    } else {
      toast('Не удалось отправить письмо', 'error');
    }
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const input = form.querySelector('input[name="email"]');
    const email = (input?.value || '').trim().toLowerCase();
    if (!email) { toast('Введите email', 'error'); return; }
    sendLink(email);
  });

  changeBtn?.addEventListener('click', () => {
    showStep('email');
    const input = form.querySelector('input[name="email"]');
    if (input) input.focus();
  });

  resendBtn?.addEventListener('click', () => {
    if (_lastEmail) sendLink(_lastEmail);
  });
}

// ============================================
// 14. ГЛОБАЛЬНЫЕ ОБРАБОТЧИКИ
// ============================================

function bindDataActions() {
  document.addEventListener('click', async (e) => {
    const trigger = e.target.closest('[data-action]');
    if (!trigger) return;
    const action = trigger.dataset.action;

    switch (action) {
      case 'login':
        e.preventDefault();
        openModal('authModal');
        break;

      case 'logout':
        e.preventDefault();
        await Auth.logout();
        await Cart.refreshAfterAuthChange();
        await Fav.refreshAfterAuthChange();
        toast('Вы вышли из аккаунта', 'info');
        break;

      case 'open-favorites':
        e.preventDefault();
        await renderFavoritesList();
        openModal('favoritesModal');
        break;

      case 'call':
        e.preventDefault();
        openModal('callModal');
        break;

      case 'requisites':
        e.preventDefault();
        openModal('requisitesModal');
        break;

      case 'theme-toggle':
        e.preventDefault();
        Theme.toggleTheme();
        updateThemeButton();
        break;

      default:
        break;
    }
  });
}

// ============================================
// 15. КОПИРОВАНИЕ EMAIL
// ============================================

function bindCopyEmail() {
  document.querySelectorAll('[data-copy-email]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      const email = el.dataset.copyEmail
        || (el.textContent || '').trim().split(/\s+/)[0]; // на всякий случай
      copyText(email,
        () => toast(`Email скопирован: ${email}`, 'success', 2000),
        () => toast('Не удалось скопировать', 'error'));
    });
  });
}

// ============================================
// 16. ПОДПИСКИ НА СОСТОЯНИЕ
// ============================================

function bindStateListeners() {
  Cart.onCartChange(() => {
    updateCartBadge();
  });

  Fav.onFavoritesChange(() => {
    updateFavBadge();
    const favModal = document.getElementById('favoritesModal');
    if (favModal?.classList.contains('active')) {
      renderFavoritesList();
    }
    document.dispatchEvent(new CustomEvent('lsystem:favorites-changed-ui'));
  });

  Auth.onAuthChange(async () => {
    updateAuthUI();
    await Cart.refreshAfterAuthChange();
    await Fav.refreshAfterAuthChange();
  });
}

// ============================================
// 17. HANDLE ?welcome=1 / ?auth_error
// ============================================

async function handleWelcomeParam() {
  const params = new URLSearchParams(window.location.search);

  if (params.get('welcome') === '1') {
    // Убеждаемся, что пользователь загружен
    await Auth.refresh();
    // Сливаем гостевые данные
    const merged = await Auth.mergeGuestData();
    // Пересинхронизация после merge
    await Cart.refreshAfterAuthChange();
    await Fav.refreshAfterAuthChange();
    updateCartBadge();
    updateFavBadge();
    updateAuthUI();

    if (merged) toast('Добро пожаловать!', 'success', 3000);

    const url = new URL(window.location.href);
    url.searchParams.delete('welcome');
    window.history.replaceState({}, '', url.pathname + url.search);
  }

  const authError = params.get('auth_error');
  if (authError) {
    toast(decodeURIComponent(authError), 'error', 5000);
    const url = new URL(window.location.href);
    url.searchParams.delete('auth_error');
    window.history.replaceState({}, '', url.pathname + url.search);
  }
}

// ============================================
// 18. ИНИЦИАЛИЗАЦИЯ
// ============================================

async function init() {
  // 1. Тема — до всего остального (anti-FOUC уже отработал inline-скриптом)
  Theme.initTheme();

  // 2. Ждём готовности auth (устраняет race)
  try { await Auth.ready(); } catch (e) { /* ready никогда не reject */ }

  // 3. Данные
  try {
    await Data.load();
  } catch (e) {
    console.error('[components.init] Data.load failed:', e?.message);
  }

  // 4. Инжект HTML-фрагментов
  await Promise.all([
    injectInto('header-placeholder', 'header'),
    injectInto('modals-placeholder', 'modals'),
    injectInto('footer-placeholder', 'footer'),
  ]);

  hydrateIcons();

  // 5. Модалки
  ['callModal', 'buyModal', 'requisitesModal', 'authModal', 'favoritesModal', 'checkoutModal']
    .forEach(bindModal);

  // 6. Данные в компонентах
  renderFooterPartners();
  renderBuyPartners();

  // 7. Обработчики
  bindDataActions();
  bindCopyEmail();
  bindAuthForm();
  bindCallHandlers();
  bindRequisitesHandlers();

  // 8. Подписки
  bindStateListeners();

  // 9. Первичный UI
  updateAuthUI();
  updateThemeButton();

  // 10. Синхронизация Cart/Fav с сервером
  await Cart.refreshAfterAuthChange();
  await Fav.refreshAfterAuthChange();

  // 11. Обработка ?welcome / ?auth_error — ПОСЛЕ sync, чтобы merge не затирался
  await handleWelcomeParam();

  // 12. Финальные бейджи
  updateCartBadge();
  updateFavBadge();

  // 13. Сигнал страницам
  document.dispatchEvent(new CustomEvent('lsystem:components-ready'));
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}

// ============================================
// 19. ЭКСПОРТ
// ============================================

export {
  updateCartBadge,
  updateFavBadge,
  updateAuthUI,
  updateThemeButton,
  renderFavoritesList,
  hydrateIcons,
};