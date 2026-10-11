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
// КОРЗИНА
// ============================================

function formatPrice(n) { return Data.formatPrice(n); }
function resolveImage(path) { return Data.resolveImage(path); }

async function renderCartList() {
  const list = document.getElementById('cartList');
  const empty = document.getElementById('cartEmpty');
  const footer = document.getElementById('cartFooter');
  const countEl = document.getElementById('cartCount');
  const itemsCount = document.getElementById('cartItemsCount');
  const subtotalEl = document.getElementById('cartSubtotal');
  const totalEl = document.getElementById('cartTotal');
  const discountRow = document.getElementById('cartDiscountRow');
  const discountEl = document.getElementById('cartDiscount');

  if (!list || !empty || !footer) return;

  const cart = await Cart.getCart();
  const totalItems = cart.reduce((s, it) => s + it.qty, 0);

  if (countEl) {
    countEl.textContent = totalItems === 1 ? '1 товар' : `${totalItems} товаров`;
  }

  if (!cart.length) {
    empty.style.display = '';
    list.style.display = 'none';
    footer.style.display = 'none';
    list.innerHTML = '';
    return;
  }

  empty.style.display = 'none';
  list.style.display = 'flex';
  footer.style.display = '';

  list.innerHTML = cart.map((it) => {
    const img = resolveImage(it.product.image);
    const imageHtml = imageWithFallback(img, it.product.title, 'cassette');
    return `
      <div class="cart__item" data-id="${it.id}">
        <div class="cart__item-photo">${imageHtml}</div>
        <div class="cart__item-info">
          <div class="cart__item-title">${escapeHtml(it.product.title)}</div>
          <div class="cart__item-price">${formatPrice(it.product.price)}</div>
        </div>
        <div class="cart__item-actions">
          <div class="cart__qty">
            <button class="cart__qty-btn" type="button" data-qty="dec" data-id="${it.id}" aria-label="Уменьшить">
              ${getIcon('minus')}
            </button>
            <span class="cart__qty-value">${it.qty}</span>
            <button class="cart__qty-btn" type="button" data-qty="inc" data-id="${it.id}" aria-label="Увеличить">
              ${getIcon('plus')}
            </button>
          </div>
          <button class="cart__item-remove" type="button" data-remove="${it.id}" aria-label="Удалить">
            ${getIcon('trash')}
          </button>
        </div>
      </div>
    `;
  }).join('');

  hydrateImageFallbacks(list);

  list.querySelectorAll('[data-qty]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.id;
      if (btn.dataset.qty === 'inc') await Cart.increment(id);
      else await Cart.decrement(id);
    });
  });

  list.querySelectorAll('[data-remove]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await Cart.removeFromCart(btn.dataset.remove);
      toast('Товар удалён из корзины', 'info', 2000);
    });
  });

  const subtotal = Cart.getCartSubtotal();
  const oldTotal = Cart.getCartOldTotal();
  const discount = oldTotal - subtotal;

  if (itemsCount) itemsCount.textContent = totalItems;
  if (subtotalEl) subtotalEl.textContent = formatPrice(subtotal);
  if (totalEl) totalEl.textContent = formatPrice(subtotal);

  if (discountRow && discountEl) {
    if (discount > 0) {
      discountRow.style.display = '';
      discountEl.textContent = `-${formatPrice(discount)}`;
    } else {
      discountRow.style.display = 'none';
    }
  }
}

function bindCartHandlers() {
  const clearBtn = document.getElementById('cartClearBtn');
  const checkoutBtn = document.getElementById('cartCheckoutBtn');
  const emptyBtn = document.getElementById('cartEmptyBtn');

  if (clearBtn) {
    clearBtn.addEventListener('click', async () => {
      if (!Cart.getCartCount()) return;
      if (!confirm('Очистить корзину?')) return;
      await Cart.clearCart();
      toast('Корзина очищена', 'info', 2000);
    });
  }

  if (checkoutBtn) {
    checkoutBtn.addEventListener('click', () => {
      const cart = Cart.getCartItems();
      if (!cart.length) {
        toast('Корзина пуста', 'error');
        return;
      }
      closeModal('cartModal');
      openCheckoutModal();
    });
  }

  if (emptyBtn) {
    emptyBtn.addEventListener('click', () => {
      closeModal('cartModal');
      const catalog = document.getElementById('catalog');
      if (catalog) catalog.scrollIntoView({ behavior: 'smooth' });
      else window.location.href = '/#catalog';
    });
  }
}

// ============================================
// ОФОРМЛЕНИЕ ЗАКАЗА
// ============================================

function openCheckoutModal() {
  // Автозаполнение для залогиненного
  const user = Auth.getUser();
  const form = document.getElementById('checkoutForm');
  if (form && user) {
    const emailInput = form.querySelector('[name="email"]');
    if (emailInput && !emailInput.value) emailInput.value = user.email;
    const nameInput = form.querySelector('[name="name"]');
    if (nameInput && !nameInput.value && user.name) nameInput.value = user.name;
  }

  updateCheckoutTotal();
  updateCheckoutAddressVisibility();
  openModal('checkoutModal');
}

function updateCheckoutTotal() {
  const el = document.getElementById('checkoutTotal');
  if (el) el.textContent = formatPrice(Cart.getCartSubtotal());
}

function updateCheckoutAddressVisibility() {
  const form = document.getElementById('checkoutForm');
  if (!form) return;
  const method = form.querySelector('input[name="delivery"]:checked')?.value || 'ozon';

  form.querySelectorAll('.checkout-fields[data-for]').forEach((block) => {
    const methods = (block.dataset.for || '').split(/\s+/);
    block.style.display = methods.includes(method) ? '' : 'none';
  });
}

function bindCheckoutHandlers() {
  const form = document.getElementById('checkoutForm');
  if (!form) return;

  form.addEventListener('change', (e) => {
    if (e.target.name === 'delivery') updateCheckoutAddressVisibility();
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    await submitCheckout(form);
  });
}

async function submitCheckout(form) {
  const btn = document.getElementById('checkoutSubmitBtn');
  if (btn) { btn.disabled = true; btn.textContent = 'Отправляем...'; }

  const fd = new FormData(form);

  const name  = String(fd.get('name') || '').trim();
  const phone = String(fd.get('phone') || '').trim();
  const email = String(fd.get('email') || '').trim().toLowerCase();
  const comment = String(fd.get('comment') || '').trim();
  const method = String(fd.get('delivery') || '').trim();

  if (!name || !phone || !email) {
    toast('Заполните имя, телефон и email', 'error');
    resetCheckoutBtn(btn);
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    toast('Введите корректный email', 'error');
    resetCheckoutBtn(btn);
    return;
  }

  const delivery = { method };
  if (method === 'ozon') {
    delivery.city = String(fd.get('city') || '').trim();
    delivery.pvz  = String(fd.get('pvz') || '').trim();
    if (!delivery.city || !delivery.pvz) {
      toast('Укажите город и адрес ПВЗ Ozon', 'error');
      resetCheckoutBtn(btn); return;
    }
  } else if (method === 'yandex') {
    delivery.city = String(fd.get('city') || '').trim();
    const addr = String(fd.get('yandexAddress') || '').trim();
    if (!delivery.city || !addr) {
      toast('Укажите город и адрес или ПВЗ', 'error');
      resetCheckoutBtn(btn); return;
    }
    delivery.address = addr;
  } else if (method === 'post') {
    delivery.postalCode = String(fd.get('postalCode') || '').trim();
    delivery.city       = String(fd.get('postCity') || '').trim();
    delivery.address    = String(fd.get('postAddress') || '').trim();
    if (!delivery.postalCode || !delivery.city || !delivery.address) {
      toast('Заполните индекс, город и адрес', 'error');
      resetCheckoutBtn(btn); return;
    }
  } else if (method === 'pickup') {
    // нет полей
  }

  const items = Cart.getCartItems();
  if (!items.length) {
    toast('Корзина пуста', 'error');
    resetCheckoutBtn(btn); return;
  }

  try {
    const data = await apiFetch('/api/orders.php?action=create', {
      method: 'POST',
      body: {
        customer: { name, phone, email },
        delivery,
        items,
        comment,
      },
    });

    // Успех: очищаем локальную корзину (на сервере cart тоже очищен, если был залогинен)
    if (!Auth.isLoggedIn()) {
      localStorage.removeItem('lsystem_cart');
      window.dispatchEvent(new CustomEvent('lsystem:cart-changed'));
    }
    await Cart.refreshAfterAuthChange();

    closeModal('checkoutModal');
    toast(`Заказ ${data.order.id} принят! Проверьте почту.`, 'success', 5000);

    document.dispatchEvent(new CustomEvent('lsystem:order-created', { detail: data.order }));

    form.reset();
  } catch (e) {
    if (e.code === 'too_many_requests') {
      toast('Слишком много заказов. Попробуйте через час.', 'error');
    } else if (e.code === 'invalid_phone') {
      toast('Введите корректный телефон', 'error');
    } else if (e.code === 'invalid_email') {
      toast('Введите корректный email', 'error');
    } else {
      toast('Не удалось оформить заказ: ' + (e.code || 'ошибка'), 'error', 4000);
    }
  } finally {
    resetCheckoutBtn(btn);
  }
}

function resetCheckoutBtn(btn) {
  if (!btn) return;
  btn.disabled = false;
  btn.textContent = 'Оформить заказ';
}

// ============================================
// ИЗБРАННОЕ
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
    const img = resolveImage(p.image);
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

      case 'open-cart':
        e.preventDefault();
        await renderCartList();
        openModal('cartModal');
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
  });
}

// ============================================
// ПОДПИСКИ
// ============================================

function bindStateListeners() {
  Cart.onCartChange(() => {
    updateCartBadge();
    const cartModal = document.getElementById('cartModal');
    if (cartModal?.classList.contains('active')) {
      renderCartList();
    }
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
    // Сливаем localStorage в серверные данные
    await Auth.mergeGuestData();
    toast('Добро пожаловать!', 'success', 3000);

    // Чистим URL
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

  ['callModal', 'buyModal', 'requisitesModal', 'authModal', 'cartModal', 'favoritesModal', 'checkoutModal']
    .forEach(bindModal);

  renderFooterPartners();
  renderBuyPartners();

  bindDataActions();
  bindCopyEmail();
  bindThemeToggle();
  bindAuthForm();
  bindCallHandlers();
  bindRequisitesHandlers();
  bindCartHandlers();
  bindCheckoutHandlers();

  bindStateListeners();

  // После инициализации обновляем UI (auth уже загружен в auth.js)
  updateAuthUI();
  updateCartBadge();
  updateFavBadge();

  // Подтягиваем корзину и избранное с сервера, если залогинен
  await Cart.refreshAfterAuthChange();
  await Fav.refreshAfterAuthChange();

  // Обрабатываем welcome=1 и auth_error
  await handleWelcomeParam();

  // Ещё раз обновляем бейджи после merge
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
  renderCartList,
  renderFavoritesList,
  hydrateIcons
};