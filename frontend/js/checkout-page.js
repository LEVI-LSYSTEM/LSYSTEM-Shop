// ============================================
// checkout-page.js — Страница оформления заказа LSYSTEM
// ============================================
//
// ОГЛАВЛЕНИЕ
//   1. ИМПОРТЫ
//   2. КОНСТАНТЫ И STATE
//   3. УТИЛИТЫ
//   4. ПОДСЧЁТ ИТОГОВ
//   5. РЕНДЕР ASIDE
//   6. РЕНДЕР СПИСКА ЗАКАЗА
//   7. СПОСОБ ПОЛУЧЕНИЯ / ОПЛАТА
//   8. PREFILL USER
//   9. ФОРМА
//  10. ПРОМОКОД
//  11. SUBMIT
//  12. ЗАПУСК
// ============================================

// ============================================
// 1. ИМПОРТЫ
// ============================================

import * as Data from './data.js';
import * as Cart from './cart.js';
import * as Auth from './auth.js';
import { validatePromocode, errorMessage as promoError } from './promocodes.js';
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
  promocode: null,   // { code, type, value, discount }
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

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
}

function isValidPhone(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 15;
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

  const discountFromPrices = oldTotal - subtotal;
  const promoDiscount = state.promocode?.discount || 0;
  const total = Math.max(0, subtotal - promoDiscount) + DELIVERY_BASE;

  return {
    cart,
    itemsCount,
    weight,
    subtotal,
    discount: discountFromPrices,
    promoDiscount,
    total,
  };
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

  const { cart, itemsCount, weight, discount, promoDiscount, total } = await getTotals();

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

  const totalDiscount = discount + promoDiscount;

  if (discountRow && discountEl) {
    if (totalDiscount > 0) {
      discountRow.style.display = '';
      discountEl.textContent = `-${Data.formatPrice(totalDiscount)}`;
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
  const phoneRequired = document.getElementById('checkoutPhoneRequired');
  const emailRequired = document.getElementById('checkoutEmailRequired');

  if (phoneRequired) phoneRequired.textContent = '*';
  if (emailRequired) emailRequired.textContent = '*';
}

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

function renderPromoStatus(status) {
  const form = document.getElementById('checkoutPromoForm');
  if (!form) return;

  let el = document.getElementById('checkoutPromoStatus');
  if (!el) {
    el = document.createElement('div');
    el.id = 'checkoutPromoStatus';
    el.className = 'checkout-promo-status';
    form.parentNode.appendChild(el);
  }

  if (!status) {
    el.textContent = '';
    el.className = 'checkout-promo-status';
    return;
  }

  el.textContent = status.text;
  el.className = 'checkout-promo-status ' + (status.ok ? 'is-ok' : 'is-error');
}

function bindPromo() {
  const form = document.getElementById('checkoutPromoForm');
  if (!form) return;

  const input = form.querySelector('input[name="promo"]');
  const submitBtn = form.querySelector('button[type="submit"]');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!input) return;

    const code = String(input.value || '').trim().toUpperCase();
    if (!code) {
      state.promocode = null;
      renderPromoStatus(null);
      await renderAside();
      return;
    }

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = '...';
    }

    const { cart } = await getTotals();
    const subtotal = cart.reduce((s, it) => s + it.sum, 0);

    const res = await validatePromocode(code, subtotal);

    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Применить';
    }

    if (res.ok) {
      state.promocode = {
        code: res.code,
        type: res.type,
        value: res.value,
        discount: res.discount,
      };
      renderPromoStatus({ ok: true, text: `Применён: −${Data.formatPrice(res.discount)}` });
      toast('Промокод применён', 'success', 2000);
    } else {
      state.promocode = null;
      renderPromoStatus({ ok: false, text: promoError(res.error) });
      toast(promoError(res.error), 'error', 2500);
    }

    await renderAside();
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

function buildOrderPayload({ receiving, name, phone, email, address, comment }) {
  const customer = { name, phone, email };

  let method = 'courier';
  const delivery = {};

  if (receiving === 'pickup') {
    method = 'pickup';
    delivery.point = 'Самовывоз';
  } else {
    method = 'courier';
    delivery.address = address;
  }

  const items = Cart.getCartItems().map((it) => ({
    id: String(it.id),
    qty: Number(it.qty) || 1,
  }));

  return {
    customer,
    delivery: { method, ...delivery },
    comment,
    items,
  };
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
  const name      = String(fd.get('name') || '').trim();
  const phone     = String(fd.get('phone') || '').trim();
  const email     = String(fd.get('email') || '').trim();
  const address   = String(fd.get('address') || '').trim();
  const comment   = String(fd.get('comment') || '').trim();

  if (!name || name.length < 2) {
    toast('Введите имя (минимум 2 символа)', 'error');
    return;
  }
  if (!isValidPhone(phone)) {
    toast('Введите корректный телефон', 'error');
    return;
  }
  if (!isValidEmail(email)) {
    toast('Введите корректный email', 'error');
    return;
  }
  if (receiving === 'courier' && !address) {
    toast('Введите адрес доставки', 'error');
    return;
  }

  setSubmitting(true);

  try {
    const payload = buildOrderPayload({ receiving, name, phone, email, address, comment });
    if (state.promocode) payload.promocode = state.promocode.code;

    const res = await apiFetch('/api/orders.php?action=create', {
      method: 'POST',
      body: payload,
    });

    toast('Заказ успешно оформлен!', 'success', 3000);

    await Cart.clearCart();

    const orderId = res?.order?.id || '';
    const suffix  = orderId ? `?order=${encodeURIComponent(orderId)}` : '';

    setTimeout(() => {
      window.location.href = `/pages/account.html${suffix}`;
    }, 800);
  } catch (e) {
    console.warn('[checkout.submitOrder] failed:', e?.code || e?.message);

    const messages = {
      invalid_name:             'Проверьте имя',
      invalid_phone:            'Проверьте телефон',
      invalid_email:            'Проверьте email',
      invalid_customer:         'Проверьте контактные данные',
      invalid_delivery:         'Проверьте адрес доставки',
      invalid_delivery_method:  'Выберите способ доставки',
      empty_cart:               'Корзина пуста',
      no_valid_items:           'Товары недоступны',
      csrf_failed:              'Сессия устарела. Обновите страницу',
      too_many_requests:        'Слишком много попыток. Попробуйте через минуту',
      timeout:                  'Превышено время ожидания',
      network_error:            'Нет соединения с сервером',
    };

    toast(messages[e.code] || 'Не удалось оформить заказ', 'error', 3000);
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
  await Cart.ready();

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
    // Перепроверяем промокод при изменении корзины
    if (state.promocode) {
      const { cart } = await getTotals();
      const subtotal = cart.reduce((s, it) => s + it.sum, 0);
      const res = await validatePromocode(state.promocode.code, subtotal);
      if (res.ok) {
        state.promocode = {
          code: res.code,
          type: res.type,
          value: res.value,
          discount: res.discount,
        };
        renderPromoStatus({ ok: true, text: `Применён: −${Data.formatPrice(res.discount)}` });
      } else {
        state.promocode = null;
        renderPromoStatus({ ok: false, text: promoError(res.error) });
      }
    }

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