// ============================================
// components.js — Сборка общих компонентов LSYSTEM
// ============================================

import * as Data from './data.js';
import * as Cart from './cart.js';
import * as Fav from './favorites.js';
import * as Auth from './auth.js';
import * as Theme from './theme.js';
import {
  getIcon, toast, copyText, apiFetch,
  openModal, closeModal, bindModal,
  escapeHtml, imageWithFallback, hydrateImageFallbacks
} from './ui.js';

const COMPONENTS_BASE = '/components/';

// ============================================
// ЗАГРУЗКА HTML-ФРАГМЕНТОВ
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
    console.error(`[components.js] ${name}:`, e);
    return false;
  }
}

// ============================================
// ИКОНКИ
// ============================================

function hydrateIcons(root = document) {
  root.querySelectorAll('[data-icon]').forEach((el) => {
    if (el.querySelector('svg')) return;
    el.innerHTML = getIcon(el.getAttribute('data-icon'));
  });
}

// ============================================
// БЕЙДЖИ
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
// АВТОРИЗАЦИЯ UI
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

function updateThemeButton() {
  const btn = document.querySelector('[data-action="theme-toggle"] [data-icon]');
  if (!btn) return;
  const theme = document.documentElement.dataset.theme || 'dark';
  btn.innerHTML = getIcon(theme === 'dark' ? 'moon' : 'sun');
}

// ============================================
// ФУТЕР: ПАРТНЁРЫ
// ============================================

function renderFooterPartners() {
  const container = document.getElementById('footerPartners');
  if (!container) return;

  const partners = Data.getPartners();
  if (!partners.length) return;

  container.innerHTML = partners
    .slice(0, 8)
    .map((p) => `<span class="footer__partner">${escapeHtml(p.name)}</span>`)
    .join('');
}

// ============================================
// МОДАЛКА ПОКУПКИ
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
      <a class="modal__partner" href="${p.url || '#'}" target="_blank" rel="noopener" data-partner-id="${p.id}">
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
// ИЗБРАННОЕ
// ============================================

function formatPrice(n) { return Data.formatPrice(n); }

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
      <div class="cart__item" data-id="${p.id}">
        <div class="cart__item-photo">${imageHtml}</div>
        <div class="cart__item-info">
          <div class="cart__item-title">${escapeHtml(p.title)}</div>
          <div class="cart__item-price">${formatPrice(p.price)}</div>
        </div>
        <div class="cart__item-actions">
          <button class="cart__btn cart__btn--checkout" type="button" data-add-to-cart="${p.id}" style="padding:6px 14px;font-size:12px;">
            ${getIcon('cart')}
            <span>В корзину</span>
          </button>
          <button class="cart__item-remove" type="button" data-remove-fav="${p.id}" aria-label="Убрать из избранного">
            ${getIcon('trash')}
          </button>
        </div>
      </div>
    `;
  }).join('');

  hydrateImageFallbacks(list);

  list.querySelectorAll('[data-add-to-cart]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await Cart.addToCart(btn.dataset.addToCart);
      toast('Товар добавлен в корзину', 'success', 2000);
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
// РЕКВИЗИТЫ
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
// ЗВОНОК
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
// АВТОРИЗАЦИЯ (ФОРМА MAGIC LINK)
// ============================================

function bindAuthForm() {
  const form = document.getElementById('authForm');
  if (!form) return;

  const stepEmail = document.getElementById('authStepEmail');
  const stepSent  = document.getElementById('authStepSent');
  const emailShown = document.getElementById('authEmailShown');
  const changeBtn = document.getElementById('authChangeEmailBtn');
  const resendBtn = document.getElementById('authResendBtn');
  const submitBtn = document.getElementById('authSubmitBtn');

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
    if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Отправляем...'; }
    const res = await Auth.requestLogin(email);
    if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = 'Получить ссылку'; }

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
// ГЛОБАЛЬНЫЕ ОБРАБОТЧИКИ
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
    }
  });
}

function bindCopyEmail() {
  document.querySelectorAll('[data-copy-email]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      const email = el.dataset.copyEmail || el.textContent.trim();
      copyText(email,
        () => toast(`Email скопирован: ${email}`, 'success', 2000),
        () => toast('Не удалось скопировать', 'error'));
    });
  });
}

function bindThemeToggle() {
  const logoImage = document.querySelector('[data-theme-toggle]');
  if (!logoImage) return;
  logoImage.addEventListener('click', (e) => {
    e.preventDefault();
    Theme.toggleTheme();
    updateThemeButton();
  });
}

// ============================================
// ПОДПИСКИ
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
// ОБРАБОТКА ?welcome=1 (ПОСЛЕ MAGIC LINK)
// ============================================

async function handleWelcomeParam() {
  const params = new URLSearchParams(window.location.search);

  if (params.get('welcome') === '1') {
    await Auth.mergeGuestData();
    toast('Добро пожаловать!', 'success', 3000);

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
// ИНИЦИАЛИЗАЦИЯ
// ============================================

async function init() {
  try {
    await Data.load();
  } catch (e) {
    console.error('[components.js] Не удалось загрузить данные:', e);
  }

  await Promise.all([
    injectInto('header-placeholder', 'header'),
    injectInto('modals-placeholder', 'modals'),
    injectInto('footer-placeholder', 'footer')
  ]);

  hydrateIcons();

  ['callModal', 'buyModal', 'requisitesModal', 'authModal', 'favoritesModal']
    .forEach(bindModal);

  renderFooterPartners();
  renderBuyPartners();

  bindDataActions();
  bindCopyEmail();
  bindThemeToggle();
  bindAuthForm();
  bindCallHandlers();
  bindRequisitesHandlers();

  bindStateListeners();

  updateAuthUI();
  updateCartBadge();
  updateFavBadge();
  updateThemeButton();

  await Cart.refreshAfterAuthChange();
  await Fav.refreshAfterAuthChange();

  await handleWelcomeParam();

  updateCartBadge();
  updateFavBadge();

  document.dispatchEvent(new CustomEvent('lsystem:components-ready'));
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}

export {
  updateCartBadge,
  updateFavBadge,
  updateAuthUI,
  renderFavoritesList,
  hydrateIcons
};