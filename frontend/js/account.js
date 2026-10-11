// ============================================
// account.js — Личный кабинет LSYSTEM
// ============================================

import * as Auth from './auth.js';
import * as Data from './data.js';
import { getIcon, escapeHtml, apiFetch, imageWithFallback, hydrateImageFallbacks } from './ui.js';

const statusSteps = [
  { key: 'Сборка',         label: 'Сборка',         icon: 'package' },
  { key: 'В пути',         label: 'В пути',         icon: 'truck' },
  { key: 'Можно получать', label: 'Можно получать', icon: 'checkCircle' },
  { key: 'Получен',        label: 'Получен',        icon: 'checkCircle' }
];

let orders = [];
let activeTab = 'active';

// ============================================
// УТИЛИТЫ
// ============================================

function productFor(item) {
  return Data.getProductById(item.id ?? item.productId);
}

function statusOf(order) {
  return String(order.status || 'Сборка');
}

function completed(order) {
  return ['Получен', 'Доставлен', 'Завершён', 'Завершен', 'Отменён', 'Отменен'].includes(statusOf(order));
}

function statusIndex(status) {
  const index = statusSteps.findIndex((step) => step.key === status);
  if (index >= 0) return index;
  return 0;
}

function statusChain(status) {
  const current = statusIndex(status);
  const cancelled = /отмен/i.test(status);
  return `<div class="order-status-chain" aria-label="Статус: ${escapeHtml(status)}">${
    statusSteps.map((step, index) => `
      <div class="chain-step ${cancelled ? 'cancelled' : index < current ? 'done' : index === current ? 'active' : ''}">
        <span class="step-icon">${getIcon(cancelled && index === current ? 'xCircle' : step.icon)}</span>
        <span class="step-label">${step.label}</span>
      </div>
      ${index < statusSteps.length - 1 ? `<span class="chain-arrow">${getIcon('arrowRight')}</span>` : ''}
    `).join('')
  }</div>`;
}

// ============================================
// РЕНДЕР ЗАКАЗОВ
// ============================================

function renderOrderCards() {
  const list = document.getElementById('ordersList');
  if (!list) return;

  const filtered = orders.filter((order) =>
    activeTab === 'completed' ? completed(order) : !completed(order)
  );

  const cards = filtered.flatMap((order) =>
    (order.items?.length ? order.items : [{}]).map((item) => {
      const product = productFor(item);
      const title = product?.title || item.title || `Заказ ${order.id}`;
      const image = Data.resolveImage(product?.image || item.image);
      const imageHtml = imageWithFallback(image, title, 'cassette');

      return `<article class="order-card order-product-card" data-order-id="${escapeHtml(order.id)}">
        <a class="order-product-card__photo" href="${product ? `/pages/card.html?id=${encodeURIComponent(product.id)}` : '#'}" aria-label="Открыть ${escapeHtml(title)}">${imageHtml}</a>
        <div class="order-card__info">
          <div class="order-card__name">${escapeHtml(title)}</div>
          <div class="order-card__meta">Заказ №${escapeHtml(order.id)} · ${item.qty || 1} шт.</div>
        </div>
        ${statusChain(order.status)}
        <button type="button" class="order-details-btn" data-order-details="${escapeHtml(order.id)}">Подробности</button>
      </article>`;
    })
  );

  list.innerHTML = cards.join('') || `<div class="empty-state"><span class="icon">${getIcon('package')}</span>${
    activeTab === 'completed' ? 'Завершённых заказов пока нет' : 'У вас пока нет заказов'
  }</div>`;

  hydrateImageFallbacks(list);

  list.querySelectorAll('[data-order-details], .order-product-card').forEach((el) =>
    el.addEventListener('click', (event) => {
      if (event.target.closest('a')) return;
      openOrderDetails(el.dataset.orderDetails || el.dataset.orderId);
    })
  );
}

async function renderOrders() {
  // Загружаем с сервера, если залогинен
  if (!Auth.isLoggedIn()) {
    orders = [];
  } else {
    try {
      const data = await apiFetch('/api/orders.php?action=list');
      orders = data.orders || [];
    } catch (e) {
      console.warn('[account.js] renderOrders:', e.message);
      orders = [];
    }
  }

  const active = orders.filter((order) => !completed(order)).length;
  const done = orders.filter(completed).length;

  document.getElementById('ordersCount').textContent = String(orders.length);
  document.getElementById('activeCount').textContent = active ? `(${active})` : '';
  document.getElementById('completedCount').textContent = done ? `(${done})` : '';

  renderOrderCards();
}

function openOrderDetails(orderId) {
  const order = orders.find((entry) => String(entry.id) === String(orderId));
  if (!order) return;

  const date = new Date(order.createdAt);

  document.getElementById('trackOrderId').textContent = order.id || '—';
  document.getElementById('trackDate').textContent = Number.isNaN(date.getTime())
    ? '—'
    : date.toLocaleDateString('ru-RU');
  document.getElementById('trackStatus').textContent = statusOf(order);
  document.getElementById('trackTotal').textContent = Data.formatPrice(Number(order.total) || 0);
  document.getElementById('trackItems').textContent = `${order.items?.length || 0}`;

  document.getElementById('trackOrderItems').innerHTML = (order.items || []).map((item) => {
    const product = productFor(item);
    return `<div class="track-modal__item"><span>${escapeHtml(product?.title || item.title || 'Товар')}</span><b>${item.qty || 1} шт.</b></div>`;
  }).join('');

  document.getElementById('trackCode').textContent = String(order.id || 'XXXX')
    .replace(/^ord_/, '')
    .slice(-12)
    .toUpperCase();

  document.getElementById('trackModalOverlay').classList.add('open');
}

// ============================================
// РЕКОМЕНДАЦИИ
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
  const pause = () => { paused = true; };
  const resume = () => { paused = false; };

  track.addEventListener('mouseenter', pause);
  track.addEventListener('mouseleave', resume);
  track.addEventListener('focusin', pause);
  track.addEventListener('focusout', resume);

  window.setInterval(() => {
    if (paused) return;
    const maxScroll = track.scrollWidth - track.clientWidth;
    if (maxScroll <= 0) return;
    track.scrollTo({
      left: track.scrollLeft >= maxScroll - 8 ? 0 : track.scrollLeft + 204,
      behavior: 'smooth'
    });
  }, 3500);
}

// ============================================
// ЗАПУСК
// ============================================

async function init() {
  try {
    await Data.load();
  } catch (e) {
    console.error('[account.js] Не удалось загрузить данные:', e);
  }

  renderProducts();
  bindProductCarousel();

  document.querySelectorAll('.orders-tab').forEach((tab) => tab.addEventListener('click', () => {
    activeTab = tab.dataset.tab;
    document.querySelectorAll('.orders-tab').forEach((item) => item.classList.toggle('active', item === tab));
    renderOrderCards();
  }));

  document.getElementById('trackModalOverlay')?.addEventListener('click', (event) => {
    if (event.target.id === 'trackModalOverlay' || event.target.closest('[data-modal-close]')) {
      event.currentTarget.classList.remove('open');
    }
  });

  const track = document.getElementById('accountProductsTrack');
  document.getElementById('productsPrev')?.addEventListener('click', () => track?.scrollBy({ left: -280, behavior: 'smooth' }));
  document.getElementById('productsNext')?.addEventListener('click', () => track?.scrollBy({ left: 280, behavior: 'smooth' }));

  // Обновляем список заказов при изменении авторизации
  Auth.onAuthChange(renderOrders);
  window.addEventListener('lsystem:orders-changed', renderOrders);

  // Первый рендер
  await renderOrders();
}

// Ждём готовности компонентов (header/modals/footer)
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