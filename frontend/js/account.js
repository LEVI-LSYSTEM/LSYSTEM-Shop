// ============================================
// account.js — Личный кабинет LSYSTEM
// ============================================
//
// ОГЛАВЛЕНИЕ
//   1. ИМПОРТЫ
//   2. КОНСТАНТЫ И STATE
//   3. УТИЛИТЫ ЗАКАЗОВ
//   4. СТАТУС-ЦЕПОЧКА
//   5. РЕНДЕР ЗАКАЗОВ
//   6. МОДАЛКА ПОДРОБНОСТЕЙ
//   7. РЕКОМЕНДАЦИИ
//   8. ЗАПУСК
// ============================================

// ============================================
// 1. ИМПОРТЫ
// ============================================

import * as Auth from './auth.js';
import * as Data from './data.js';
import {
  getIcon,
  escapeHtml,
  apiFetch,
  imageWithFallback,
  hydrateImageFallbacks,
} from './ui.js';

// ============================================
// 2. КОНСТАНТЫ И STATE
// ============================================

const STATUS_STEPS = [
  { key: 'Сборка',         label: 'Сборка',         icon: 'package' },
  { key: 'В пути',         label: 'В пути',         icon: 'truck' },
  { key: 'Можно получать', label: 'Можно получать', icon: 'checkCircle' },
  { key: 'Получен',        label: 'Получен',        icon: 'checkCircle' },
];

const COMPLETED_STATUSES = new Set([
  'получен', 'доставлен', 'завершён', 'завершен', 'отменён', 'отменен',
]);

// Нормализация статуса с бэкенда — убираем регистр/ё/пробелы
const STATUS_ALIASES = {
  'сборка': 'Сборка',
  'собирается': 'Сборка',
  'в пути': 'В пути',
  'в дороге': 'В пути',
  'доставка': 'В пути',
  'можно получать': 'Можно получать',
  'готов к выдаче': 'Можно получать',
  'готов': 'Можно получать',
  'получен': 'Получен',
  'доставлен': 'Получен',
  'завершён': 'Получен',
  'завершен': 'Получен',
  'отменён': 'Отменён',
  'отменен': 'Отменён',
};

const state = {
  orders: [],
  activeTab: 'active',
  aborters: [],
};

function makeAborter() {
  const ac = new AbortController();
  state.aborters.push(ac);
  return ac.signal;
}

function abortAll() {
  state.aborters.forEach((ac) => {
    try { ac.abort(); } catch (e) {}
  });
  state.aborters = [];
}

// ============================================
// 3. УТИЛИТЫ ЗАКАЗОВ
// ============================================

function productFor(item) {
  // Единый контракт: item.productId. Fallback на item.id для обратной совместимости.
  const id = item?.productId ?? item?.id;
  if (!id) return null;
  return Data.getProductById(id);
}

function normalizeStatus(raw) {
  const s = String(raw || '').trim().toLowerCase();
  return STATUS_ALIASES[s] || (raw ? String(raw) : 'Сборка');
}

function statusOf(order) {
  return normalizeStatus(order?.status);
}

function completed(order) {
  return COMPLETED_STATUSES.has(statusOf(order).toLowerCase());
}

function statusIndex(status) {
  const idx = STATUS_STEPS.findIndex((step) => step.key === status);
  return idx >= 0 ? idx : 0;
}

function isCancelled(status) {
  return /отмен/i.test(String(status || ''));
}

// ============================================
// 4. СТАТУС-ЦЕПОЧКА
// ============================================

function statusChain(rawStatus) {
  const status = normalizeStatus(rawStatus);
  const current = statusIndex(status);
  const cancelled = isCancelled(status);

  const html = STATUS_STEPS.map((step, index) => {
    const cls = cancelled
      ? 'cancelled'
      : index < current
        ? 'done'
        : index === current
          ? 'active'
          : '';

    const iconKey = cancelled && index === current ? 'xCircle' : step.icon;

    const arrow = index < STATUS_STEPS.length - 1
      ? `<span class="chain-arrow">${getIcon('arrowRight')}</span>`
      : '';

    return `
      <div class="chain-step ${cls}">
        <span class="step-icon">${getIcon(iconKey)}</span>
        <span class="step-label">${escapeHtml(step.label)}</span>
      </div>
      ${arrow}
    `;
  }).join('');

  return `<div class="order-status-chain" aria-label="Статус: ${escapeHtml(status)}">${html}</div>`;
}

// ============================================
// 5. РЕНДЕР ЗАКАЗОВ
// ============================================

function renderOrderCards() {
  const list = document.getElementById('ordersList');
  if (!list) return;

  const filtered = state.orders.filter((order) =>
    state.activeTab === 'completed' ? completed(order) : !completed(order)
  );

  const cards = filtered.flatMap((order) => {
    const items = Array.isArray(order.items) && order.items.length ? order.items : [{}];
    return items.map((item) => {
      const product = productFor(item);
      const title = product?.title || item.title || `Заказ ${order.id}`;
      const image = Data.resolveImage(product?.image || item.image);
      const imageHtml = imageWithFallback(image, title, 'cassette');
      const productId = product?.id ?? item?.productId ?? item?.id;
      const href = productId
        ? `/pages/card.html?id=${encodeURIComponent(productId)}`
        : '#';

      return `<article class="order-card order-product-card" data-order-id="${escapeHtml(order.id)}">
        <a class="order-product-card__photo" href="${href}" aria-label="Открыть ${escapeHtml(title)}">${imageHtml}</a>
        <div class="order-card__info">
          <div class="order-card__name">${escapeHtml(title)}</div>
          <div class="order-card__meta">Заказ №${escapeHtml(order.id)} · ${Number(item.qty) || 1} шт.</div>
        </div>
        ${statusChain(order.status)}
        <button type="button" class="order-details-btn" data-order-details="${escapeHtml(order.id)}">Подробности</button>
      </article>`;
    });
  });

  const emptyMsg = state.activeTab === 'completed'
    ? 'Завершённых заказов пока нет'
    : 'У вас пока нет заказов';

  list.innerHTML = cards.join('') || `
    <div class="empty-state">
      <span class="icon">${getIcon('package')}</span>
      ${escapeHtml(emptyMsg)}
    </div>
  `;

  hydrateImageFallbacks(list);

  // Один делегированный обработчик — без двойного срабатывания
  list.addEventListener('click', onOrderListClick);
}

function onOrderListClick(e) {
  if (e.target.closest('a')) return;
  const card = e.target.closest('.order-product-card');
  if (!card) return;
  const id = card.dataset.orderId;
  if (id) openOrderDetails(id);
}

async function renderOrders() {
  if (!Auth.isLoggedIn()) {
    state.orders = [];
  } else {
    try {
      const data = await apiFetch('/api/orders.php?action=list');
      state.orders = Array.isArray(data.orders) ? data.orders : [];
    } catch (e) {
      console.warn('[account.renderOrders] failed:', e?.code || e?.message);
      state.orders = [];
    }
  }

  const active = state.orders.filter((order) => !completed(order)).length;
  const done = state.orders.filter(completed).length;

  const ordersCountEl = document.getElementById('ordersCount');
  const activeCountEl = document.getElementById('activeCount');
  const completedCountEl = document.getElementById('completedCount');

  if (ordersCountEl) ordersCountEl.textContent = String(state.orders.length);
  if (activeCountEl) activeCountEl.textContent = active ? `(${active})` : '';
  if (completedCountEl) completedCountEl.textContent = done ? `(${done})` : '';

  renderOrderCards();
}

// ============================================
// 6. МОДАЛКА ПОДРОБНОСТЕЙ
// ============================================

function openOrderDetails(orderId) {
  const order = state.orders.find((entry) => String(entry.id) === String(orderId));
  if (!order) return;

  const date = new Date(order.createdAt);
  const trackCode = String(order.id || 'XXXX')
    .replace(/^ord_/, '')
    .slice(-12)
    .toUpperCase();

  const setText = (id, value) => {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
  };

  setText('trackOrderId', order.id || '—');
  setText('trackDate', Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString('ru-RU'));
  setText('trackStatus', statusOf(order));
  setText('trackTotal', Data.formatPrice(Number(order.total) || 0));
  setText('trackItems', String(order.items?.length || 0));
  setText('trackCode', trackCode);

  const itemsEl = document.getElementById('trackOrderItems');
  if (itemsEl) {
    itemsEl.innerHTML = (order.items || []).map((item) => {
      const product = productFor(item);
      const title = product?.title || item.title || 'Товар';
      return `<div class="track-modal__item"><span>${escapeHtml(title)}</span><b>${Number(item.qty) || 1} шт.</b></div>`;
    }).join('');
  }

  const overlay = document.getElementById('trackModalOverlay');
  if (overlay) overlay.classList.add('open');
}

function closeOrderDetails() {
  const overlay = document.getElementById('trackModalOverlay');
  if (overlay) overlay.classList.remove('open');
}

// ============================================
// 7. РЕКОМЕНДАЦИИ
// ============================================

function renderProducts() {
  const track = document.getElementById('accountProductsTrack');
  if (!track) return;

  track.innerHTML = Data.getProducts().slice(0, 12).map((product) => `
    <a class="account-product" href="/pages/card.html?id=${encodeURIComponent(product.id)}">
      <span class="account-product__image">${imageWithFallback(Data.resolveImage(product.image), product.title, 'cassette')}</span>
      <span class="account-product__title">${escapeHtml(product.title)}</span>
      <span class="account-product__price">${Data.formatPrice(product.price)}</span>
    </a>
  `).join('');

  hydrateImageFallbacks(track);
}

function bindProductCarousel() {
  const track = document.getElementById('accountProductsTrack');
  if (!track || track.children.length < 2) return;

  let paused = false;
  let timer = null;

  const pause = () => { paused = true; };
  const resume = () => { paused = false; };

  track.addEventListener('mouseenter', pause);
  track.addEventListener('mouseleave', resume);
  track.addEventListener('focusin', pause);
  track.addEventListener('focusout', resume);

  timer = window.setInterval(() => {
    if (paused) return;
    const maxScroll = track.scrollWidth - track.clientWidth;
    if (maxScroll <= 0) return;
    track.scrollTo({
      left: track.scrollLeft >= maxScroll - 8 ? 0 : track.scrollLeft + 204,
      behavior: 'smooth',
    });
  }, 3500);

  // Очистка при выгрузке
  window.addEventListener('pagehide', () => {
    if (timer) clearInterval(timer);
  }, { once: true });
}

// ============================================
// 8. ЗАПУСК
// ============================================

async function init() {
  try {
    await Data.load();
  } catch (e) {
    console.error('[account.init] Data.load failed:', e?.message);
  }

  renderProducts();
  bindProductCarousel();

  // Табы
  document.querySelectorAll('.orders-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      state.activeTab = tab.dataset.tab || 'active';
      document.querySelectorAll('.orders-tab').forEach((item) => {
        item.classList.toggle('active', item === tab);
      });
      renderOrderCards();
    });
  });

  // Закрытие модалки
  const overlay = document.getElementById('trackModalOverlay');
  overlay?.addEventListener('click', (event) => {
    if (event.target.id === 'trackModalOverlay' || event.target.closest('[data-modal-close]')) {
      closeOrderDetails();
    }
  });

  // Escape для модалки
  const signal = makeAborter();
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const ov = document.getElementById('trackModalOverlay');
    if (ov?.classList.contains('open')) closeOrderDetails();
  }, { signal });

  // Карусель рекомендаций
  const track = document.getElementById('accountProductsTrack');
  document.getElementById('productsPrev')?.addEventListener('click', () => track?.scrollBy({ left: -280, behavior: 'smooth' }));
  document.getElementById('productsNext')?.addEventListener('click', () => track?.scrollBy({ left: 280, behavior: 'smooth' }));

  // Обновление при изменении авторизации
  Auth.onAuthChange(renderOrders);

  // Первый рендер
  await renderOrders();
}

function bootstrap() {
  if (document.getElementById('header-placeholder')?.children.length) {
    init();
  } else {
    document.addEventListener('lsystem:components-ready', init, { once: true });
    setTimeout(() => { init(); }, 2000);
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}

window.addEventListener('pagehide', abortAll, { once: true });