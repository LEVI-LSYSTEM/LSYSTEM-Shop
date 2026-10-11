// ============================================
// checkout-page.js — Страница оформления заказа LSYSTEM
// ============================================
//
// ОГЛАВЛЕНИЕ
//   1. ИМПОРТЫ
//   2. КОНСТАНТЫ И STATE
//   3. УТИЛИТЫ
//   4. ПОДСЧЁТ ИТОГОВ
//   5. РЕНДЕР ASIDE (правая колонка)
//   6. РЕНДЕР СПИСКА ЗАКАЗА
//   7. СПОСОБ ПОЛУЧЕНИЯ / ОПЛАТА
//   8. PREFILL USER
//   9. ФОРМА
//  10. ПРОМОКОД
//  11. SUBMIT (реальный POST)
//  12. ЗАПУСК
// ============================================

// ============================================
// 1. ИМПОРТЫ
// ============================================

import * as Data from './data.js';
import * as Cart from './cart.js';
import * as Auth from './auth.js';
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
// 2. КОНСТАНТЫ И STATE
// ============================================

const POSTPAY_THRESHOLD = 5000;
const DELIVERY_BASE = 300;

const state = {
  initialized: false,
  submitting: false,
};

function hydrateIcons(root = document) {
  root.querySelectorAll('[data-icon]').forEach((el) => {
    if (el.querySelector('svg')) return;
    el.innerHTML = getIcon(el.getAttribute('data-icon'));
  });
}

// ============================================
// 3. УТИЛИТЫ
// ============================================

function formatWeight(grams) {
  const g = Number(grams) || 0;
  if (g <= 0) return '0 кг';
  if (g < 1000) return `${g} г`;
  const kg = g / 1000;
  return `${kg.toFixed(kg < 10 ? 1 : 0)} кг`;
}

// ============================================
// 4. ПОДСЧЁТ ИТОГОВ
// ============================================

async function getTotals() {
  const cart = await Cart.getCart();

  let itemsCount = 0;
  let weight = 0;
  let subtotal = 0;
  let oldTotal = 0;

  cart.forEach((it) => {
    itemsCount += it.qty;
    weight += (Number(it.product.weight) || 0) * it.qty;
    subtotal += (Number(it.product.price) || 0) * it.qty;
    oldTotal += (Number(it.product.oldPrice) || Number(it.product.price) || 0) * it.qty;
  });

  const discount = oldTotal - subtotal;
  const total = subtotal + DELIVERY_BASE;

  return { cart, itemsCount, weight, subtotal, discount, total };
}

// ============================================
// 5. РЕНДЕР ASIDE
// ============================================

async function renderAside() {
  const itemsCountEl = document.getElementById('checkoutItemsCount');
  const weightEl = document.getElementById('checkoutItemsWeight');
  const itemsEl = document.getElementById('checkoutItems');
  const discountRow = document.getElementById('checkoutDiscountRow');
  const discountEl = document.getElementById('checkoutDiscount');
  const totalEl = document.getElementById('checkoutTotal');
  const deliveryEl = document.getElementById('checkoutDelivery');

  const { cart, itemsCount, weight, discount, total } = await getTotals();

  if (itemsCountEl) {
    itemsCountEl.textContent = `${itemsCount} ${plural(itemsCount, 'товар', 'товара', 'товаров')}`;
  }
  if (weightEl) weightEl.textContent = formatWeight(weight);

  if (itemsEl) {
    itemsEl.innerHTML = cart.map((it) => `
      <div class="checkout-aside__item">
        <span class="checkout-aside__item-title">${escapeHtml(it.product.title)}</span>
        <span class="checkout-aside__item-qty">× ${it.qty}</span>
        <span class="checkout-aside__item-price">${Data.formatPrice(it.product.price)}</span>
      </div>
    `).join('');
  }

  if (discountRow && discountEl) {
    if (discount > 0) {
      discountRow.style.display = '';
      discountEl.textContent = `-${Data.formatPrice(discount)}`;
    } else {
      discountRow.style.display = 'none';
    }
  }

  if (deliveryEl) deliveryEl.textContent = Data.formatPrice(DELIVERY_BASE);
  if (totalEl) totalEl.textContent = Data.formatPrice(total);

  updatePostpayVisibility(total);
}

// ============================================
// 6. РЕНДЕР СПИСКА ЗАКАЗА
// ============================================

async function renderOrderList() {
  const list = document.getElementById('checkoutOrderList');
  if (!list) return;

  const cart = await Cart.getCart();

  if (!cart.length) {
    list.innerHTML = `
      <div class="checkout-order__empty">
        Корзина пуста. <a href="/pages/cart.html">Вернуться в корзину</a>
      </div>
    `;
    return;
  }

  list.innerHTML = cart.map((it) => {
    const img = Data.resolveImage(it.product.image);
    const photo = imageWithFallback(img, it.product.title, 'cassette');

    return `
      <div class="checkout-order__item">
        <div class="checkout-order__photo">${photo}</div>
        <div class="checkout-order__info">
          <div class="checkout-order__title">${escapeHtml(it.product.title)}</div>
          <div class="checkout-order__meta">
            <span>${Data.formatPrice(it.product.price)}</span>
            <span class="checkout-order__qty">× ${it.qty}</span>
          </div>
        </div>
        <div class="checkout-order__sum">${Data.formatPrice(it.sum)}</div>
      </div>
    `;
  }).join('');

  hydrateImageFallbacks(list);
}

// ============================================
// 7. СПОСОБ ПОЛУЧЕНИЯ / ОПЛАТА
// ============================================

function updatePostpayVisibility(total) {
  const block = document.getElementById('checkoutPostpayMethod');
  if (!block) return;

  const input = block.querySelector('input[name="payment"]');

  if (total < POSTPAY_THRESHOLD) {
    block.style.display = '';
  } else {
    block.style.display = 'none';
    if (input?.checked) {
      const fallback = document.querySelector('input[name="payment"][value="ozon"]');
      if (fallback) {
        fallback.checked = true;
        updateRequiredFields();
      }
    }
  }
}

function updateRequiredFields() {
  const payment = document.querySelector('input[name="payment"]:checked')?.value;
  const phoneRequired = document.getElementById('checkoutPhoneRequired');
  const emailRequired = document.getElementById('checkoutEmailRequired');

  if (payment === 'ozon') {
    if (phoneRequired) phoneRequired.textContent = '';
    if (emailRequired) emailRequired.textContent = '';
  } else {
    if (phoneRequired) phoneRequired.textContent = '*';
    if (emailRequired) emailRequired.textContent = '(необязательно)';
  }
}

/**
 * Показать/скрыть блоки адреса по способу получения (courier / pickup).
 * Разметка должна содержать [data-for-receiving="courier"] и [data-for-receiving="pickup"].
 */
function updateReceivingBlocks() {
  const receiving = document.querySelector('input[name="receiving"]:checked')?.value || 'courier';
  document.querySelectorAll('[data-for-receiving]').forEach((el) => {
    const targets = String(el.dataset.forReceiving || '').split(/\s+/);
    el.style.display = targets.includes(receiving) ? '' : 'none';
  });
}

// ============================================
// 8. PREFILL USER
// ============================================

function prefillUser() {
  const user = Auth.getUser();
  if (!user) return;

  const form = document.getElementById('checkoutForm');
  if (!form) return;

  const nameInput = form.querySelector('[name="name"]');
  const emailInput = form.querySelector('[name="email"]');

  if (nameInput && !nameInput.value && user.name) nameInput.value = user.name;
  if (emailInput && !emailInput.value && user.email) emailInput.value = user.email;
}

// ============================================
// 9. ФОРМА
// ============================================

function bindForm() {
  const form = document.getElementById('checkoutForm');
  if (!form) return;

  form.addEventListener('change', (e) => {
    if (e.target.name === 'payment') updateRequiredFields();
    if (e.target.name === 'receiving') updateReceivingBlocks();
  });
}

function bindChangeAddress() {
  const btn = document.getElementById('checkoutChangeAddress');
  if (!btn) return;

  btn.addEventListener('click', () => {
    const addressInput = document.getElementById('checkoutAddress');
    if (addressInput) addressInput.focus();
  });
}

// ============================================
// 10. ПРОМОКОД
// ============================================

function bindPromo() {
  const form = document.getElementById('checkoutPromoForm');
  if (!form) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    toast('Промокоды временно недоступны', 'info', 2000);
  });
}

// ============================================
// 11. SUBMIT
// ============================================

function setSubmitting(flag) {
  state.submitting = flag;
  const btn = document.getElementById('checkoutSubmitBtn');
  if (!btn) return;
  btn.disabled = flag;
  btn.textContent = flag ? 'Отправляем...' : 'Оформить заказ';
}

async function submitOrder() {
  if (state.submitting) return;

  const cart = await Cart.getCart();
  if (!cart.length) {
    toast('Корзина пуста', 'error');
    return;
  }

  const form = document.getElementById('checkoutForm');
  if (!form) return;

  const fd = new FormData(form);

  const receiving = String(fd.get('receiving') || 'courier');
  const payment = String(fd.get('payment') || '');
  const name = String(fd.get('name') || '').trim();
  const phone = String(fd.get('phone') || '').trim();
  const email = String(fd.get('email') || '').trim();
  const address = String(fd.get('address') || '').trim();
  const comment = String(fd.get('comment') || '').trim();

  // Валидация
  if (!name) { toast('Введите имя', 'error'); return; }
  if (!phone) { toast('Введите телефон', 'error'); return; }
  if (payment !== 'ozon' && !email) { toast('Введите email', 'error'); return; }
  if (receiving === 'courier' && !address) { toast('Введите адрес доставки', 'error'); return; }

  setSubmitting(true);

  try {
    const res = await apiFetch('/api/orders.php?action=create', {
      method: 'POST',
      body: {
        receiving,
        payment,
        name,
        phone,
        email,
        address,
        comment,
        items: Cart.getCartItems(),
      },
    });

    toast('Заказ успешно оформлен!', 'success', 3000);

    // Очищаем корзину после успешного заказа
    await Cart.clearCart();

    // Редирект в ЛК (или на страницу успеха)
    const orderId = res?.orderId ? `?order=${encodeURIComponent(res.orderId)}` : '';
    setTimeout(() => {
      window.location.href = `/pages/account.html${orderId}`;
    }, 800);
  } catch (e) {
    console.warn('[checkout.submitOrder] failed:', e?.code || e?.message);
    if (e.code === 'out_of_stock') {
      toast('Некоторые товары закончились', 'error', 3000);
    } else if (e.code === 'unauthorized') {
      toast('Войдите в аккаунт для оформления заказа', 'error', 3000);
    } else if (e.code === 'validation_error') {
      toast('Проверьте правильность заполнения полей', 'error', 3000);
    } else {
      toast('Не удалось оформить заказ. Попробуйте позже.', 'error', 3000);
    }
  } finally {
    setSubmitting(false);
  }
}

function bindSubmit() {
  const btn = document.getElementById('checkoutSubmitBtn');
  if (!btn) return;
  btn.addEventListener('click', (e) => {
    e.preventDefault();
    submitOrder();
  });
}

// ============================================
// 12. ЗАПУСК
// ============================================

async function init() {
  if (state.initialized) return;
  state.initialized = true;

  try {
    await Data.load();
  } catch (e) {
    console.error('[checkout.init] Data.load failed:', e?.message);
  }

  await Cart.refreshAfterAuthChange();

  if (!Cart.getCartCount()) {
    window.location.replace('/pages/cart.html');
    return;
  }

  hydrateIcons();

  await renderAside();
  await renderOrderList();

  updateRequiredFields();
  updateReceivingBlocks();
  bindForm();
  bindChangeAddress();
  bindPromo();
  bindSubmit();
  prefillUser();

  Cart.onCartChange(async () => {
    await renderAside();
    await renderOrderList();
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