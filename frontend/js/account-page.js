// ============================================
// account-page.js — Страница аккаунта LSYSTEM
// ============================================
//
// ОГЛАВЛЕНИЕ
//   1. ИМПОРТЫ
//   2. STATE / КОНСТАНТЫ
//   3. УТИЛИТЫ
//   4. АКТИВНЫЕ ЗАКАЗЫ
//   5. ПОКУПКИ
//   6. ИНФОРМАЦИЯ ОБ АККАУНТЕ
//   7. ЗАПУСК
// ============================================

// ============================================
// 1. ИМПОРТЫ
// ============================================

import * as Auth from './auth.js';
import * as Data from './data.js';
import {
  getIcon,
  toast,
  escapeHtml,
  apiFetch,
  imageWithFallback,
  hydrateImageFallbacks,
  plural,
} from './ui.js';

// ============================================
// 2. STATE / КОНСТАНТЫ
// ============================================

const state = {
  initialized: false,
  orders: [],
};

const ACTIVE_STATUSES = new Set([
  'сборка',
  'в пути',
  'можно получать',
  'в дороге',
  'доставка',
  'готов к выдаче',
  'готов',
]);

const STATUS_LABELS = {
  'сборка':         'Сборка',
  'в пути':         'В пути',
  'можно получать': 'Можно получать',
  'в дороге':       'В пути',
  'доставка':       'В пути',
  'готов к выдаче': 'Можно получать',
  'готов':          'Можно получать',
  'получен':        'Получен',
  'доставлен':      'Получен',
  'завершён':       'Получен',
  'завершен':       'Получен',
  'отменён':        'Отменён',
  'отменен':        'Отменён',
};

const STATUS_BADGE_CLASS = {
  'Сборка':         'account-order__status-badge--progress',
  'В пути':         'account-order__status-badge--shipping',
  'Можно получать': 'account-order__status-badge--ready',
  'Получен':        'account-order__status-badge--ready',
  'Отменён':        'account-order__status-badge--progress',
};

// ============================================
// 3. УТИЛИТЫ
// ============================================

function hydrateIcons(root = document) {
  root.querySelectorAll('[data-icon]').forEach((el) => {
    if (el.querySelector('svg')) return;
    el.innerHTML = getIcon(el.getAttribute('data-icon'));
  });
}

function normalizeStatus(raw) {
  const s = String(raw || '').trim().toLowerCase();
  return STATUS_LABELS[s] || (raw ? String(raw) : 'Сборка');
}

function isActiveOrder(order) {
  const s = String(order?.status || '').toLowerCase().trim();
  return ACTIVE_STATUSES.has(s);
}

function formatDate(raw) {
  if (!raw) return '—';
  const str = String(raw).trim();
  let d;
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(str)) {
    d = new Date(str.replace(' ', 'T') + 'Z');
  } else {
    d = new Date(str);
  }
  if (isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('ru-RU', {
    day: '2-digit', month: '2-digit', year: 'numeric',
  });
}

function formatPrice(n) {
  return Data.formatPrice(Number(n) || 0);
}

function productFor(item) {
  const id = item?.productId ?? item?.id;
  if (!id) return null;
  return Data.getProductById(id);
}

// ============================================
// 4. АКТИВНЫЕ ЗАКАЗЫ
// ============================================

function renderActiveOrders(orders) {
  const section = document.getElementById('activeOrdersSection');
  const list = document.getElementById('activeOrdersList');
  const badge = document.getElementById('activeOrdersCount');

  if (!section || !list) return;

  const active = orders.filter(isActiveOrder);

  if (!active.length) {
    section.hidden = true;
    return;
  }

  section.hidden = false;
  if (badge) badge.textContent = String(active.length);

  list.innerHTML = active.map((order) => {
    const status = normalizeStatus(order.status);
    const badgeClass = STATUS_BADGE_CLASS[status] || 'account-order__status-badge--progress';
    const total = formatPrice(order.total);
    const date = formatDate(order.createdAt);
    const itemsCount = Number(order.itemsCount) || (Array.isArray(order.items) ? order.items.length : 0);

    return `
      <article class="account-order">
        <div class="account-order__info">
          <span class="account-order__id">№ ${escapeHtml(order.id || '—')}</span>
          <span class="account-order__status">${escapeHtml(status)}</span>
          <div class="account-order__meta">
            <span>${escapeHtml(date)}</span>
            <span>${itemsCount} ${plural(itemsCount, 'позиция', 'позиции', 'позиций')}</span>
          </div>
        </div>
        <span class="account-order__status-badge ${badgeClass}">${escapeHtml(status)}</span>
        <span class="account-order__total">${total}</span>
      </article>
    `;
  }).join('');
}

// ============================================
// 5. ПОКУПКИ
// ============================================

function renderPurchases(orders) {
  const section = document.getElementById('purchasesSection');
  const list = document.getElementById('purchasesList');
  const badge = document.getElementById('purchasesCount');

  if (!section || !list) return;

  // Собираем все позиции из всех заказов, исключая активные
  const finished = orders.filter((o) => !isActiveOrder(o));
  const items = [];

  finished.forEach((order) => {
    (order.items || []).forEach((item) => {
      items.push({
        ...item,
        orderId: order.id,
        orderStatus: order.status,
      });
    });
  });

  if (!items.length) {
    section.hidden = true;
    return;
  }

  section.hidden = false;
  if (badge) badge.textContent = String(items.length);

  list.innerHTML = items.map((item) => {
    const product = productFor(item);
    const title = product?.title || item.title || 'Товар';
    const image = Data.resolveImage(product?.image || item.image);
    const imageHtml = imageWithFallback(image, title, 'cassette');
    const qty = Number(item.qty) || 1;
    const href = product?.id
      ? `/pages/card.html?id=${encodeURIComponent(product.id)}`
      : '#';

    return `
      <article class="purchase-card">
        <a class="purchase-card__photo" href="${href}" aria-label="${escapeHtml(title)}">
          ${imageHtml}
        </a>
        <div class="purchase-card__name">${escapeHtml(title)}</div>
        <div class="purchase-card__qty">${qty} ${plural(qty, 'шт.', 'шт.', 'шт.')}</div>
        <a class="purchase-card__help" href="/pages/helper.html">
          ${getIcon('help')}
          <span>Нужна помощь?</span>
        </a>
      </article>
    `;
  }).join('');

  hydrateImageFallbacks(list);
}

// ============================================
// 6. ИНФОРМАЦИЯ ОБ АККАУНТЕ
// ============================================

function renderAccountInfo(user) {
  const emailEl = document.getElementById('accountInfoEmail');
  const headerEmailEl = document.getElementById('accountHeaderEmail');
  const phoneRow = document.getElementById('accountInfoPhoneRow');
  const phoneEl = document.getElementById('accountInfoPhone');
  const addressRow = document.getElementById('accountInfoAddressRow');
  const addressEl = document.getElementById('accountInfoAddress');

  const email = user?.email || '—';
  if (emailEl) emailEl.textContent = email;
  if (headerEmailEl) headerEmailEl.textContent = user?.email || '';

  // Телефон (опционально)
  const phone = user?.phone || '';
  if (phoneRow && phoneEl) {
    if (phone) {
      phoneRow.hidden = false;
      phoneEl.textContent = phone;
    } else {
      phoneRow.hidden = true;
    }
  }

  // Адрес доставки (опционально)
  const address = user?.address || user?.deliveryAddress || '';
  if (addressRow && addressEl) {
    if (address) {
      addressRow.hidden = false;
      addressEl.textContent = address;
    } else {
      addressRow.hidden = true;
    }
  }
}

// ============================================
// 7. ЗАПУСК
// ============================================

async function loadOrders() {
  try {
    const data = await apiFetch('/api/orders.php?action=list');
    state.orders = Array.isArray(data.orders) ? data.orders : [];
  } catch (e) {
    console.warn('[account.loadOrders] failed:', e?.code || e?.message);
    state.orders = [];
  }
}

function renderAll() {
  const empty = document.getElementById('accountEmpty');
  const activeSection = document.getElementById('activeOrdersSection');
  const purchasesSection = document.getElementById('purchasesSection');

  const hasActive = state.orders.some(isActiveOrder);
  const hasAny = state.orders.length > 0;
  const hasPurchases = state.orders.some((o) => !isActiveOrder(o)) &&
    state.orders.some((o) => (o.items || []).length > 0);

  renderActiveOrders(state.orders);
  renderPurchases(state.orders);

  // Пустое состояние — только если совсем нет заказов
  if (empty) {
    const showEmpty = !hasAny;
    empty.hidden = !showEmpty;
    if (showEmpty) {
      if (activeSection) activeSection.hidden = true;
      if (purchasesSection) purchasesSection.hidden = true;
    }
  }
}

async function init() {
  if (state.initialized) return;
  state.initialized = true;

  hydrateIcons();

  // Ждём готовности auth
  try { await Auth.ready(); } catch (e) {}

  // Если не авторизован — на страницу входа
  if (!Auth.isLoggedIn()) {
    const next = encodeURIComponent('/pages/account.html');
    window.location.replace(`/pages/login.html?next=${next}`);
    return;
  }

  // Данные витрины
  try { await Data.load(); } catch (e) {}

  // Заказы
  await loadOrders();

  // Информация об аккаунте
  renderAccountInfo(Auth.getUser());

  // Рендер заказов / покупок
  renderAll();

  // Кнопка выхода
  const logoutBtn = document.getElementById('accountLogoutBtn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
      logoutBtn.disabled = true;
      try {
        await Auth.logout();
        toast('Вы вышли из аккаунта', 'info', 2000);
        setTimeout(() => {
          window.location.href = '/index.html';
        }, 400);
      } catch (e) {
        toast('Не удалось выйти', 'error');
        logoutBtn.disabled = false;
      }
    });
  }

  // Обновление при изменении авторизации
  Auth.onAuthChange(() => {
    if (!Auth.isLoggedIn()) {
      window.location.replace('/pages/login.html?next=' + encodeURIComponent('/pages/account.html'));
    }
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